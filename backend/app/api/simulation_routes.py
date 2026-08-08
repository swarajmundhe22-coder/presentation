from datetime import datetime
from uuid import UUID

import asyncio
from fastapi import APIRouter, Depends, HTTPException, Response, status

from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencies import (
    get_audit_log_repository,
    get_simulation_repository,
    get_tenant_repository,
    get_visualization_repository,
)
from app.api.security import require_roles
from app.api.security_utils import safe_error_response
from app.database.session import get_db_session
from app.models.auth import AuthPrincipal, UserRole
from app.models.pagination import PaginatedResponse, SimulationListQuery
from app.models.simulation import (
    SimulationCreate,
    SimulationRead,
    SimulationRequest,
    SimulationResult,
    SimulationUpdate,
)
from app.repositories.exceptions import (
    ConcurrencyError,
    ConflictError,
    EntityNotFoundError,
    PersistenceError,
)
from app.services.quota_service import QuotaService, QuotaExceededError
from app.services.simulation_record_service import SimulationRecordService
from app.services.simulation_service import SimulationService
from app.repositories.tenant_repository import TenantRepository
from app.repositories.visualization_repository import VisualizationRepository
from app.repositories.audit_log_repository import AuditLogRepository
from app.core.simulation_retry_helper import (
    execute_with_retry,
    RetryPolicy,
    get_user_error_message,
    FallbackResult,
)

router = APIRouter(prefix="/simulation", tags=["simulation"])

# Phase 2.2: Retry policy with exponential backoff (1s -> 2s -> 4s), 15s timeout
_SIMULATION_RETRY_POLICY = RetryPolicy(
    max_attempts=3,
    base_delay_seconds=1.0,
    max_delay_seconds=4.0,
    timeout_seconds=15.0,
    backoff_factor=2.0,
    jitter=True,
    enable_fallback=True,
    fallback_on_timeout=True,
    fallback_on_any_error=False,
)


def get_simulation_record_service(
    repository=Depends(get_simulation_repository),
    tenant_repository: TenantRepository = Depends(get_tenant_repository),
    visualization_repository: VisualizationRepository = Depends(get_visualization_repository),
) -> SimulationRecordService:
    return SimulationRecordService(
        repository=repository,
        tenant_repository=tenant_repository,
        visualization_repository=visualization_repository,
    )


@router.post("", response_model=SimulationRead, status_code=status.HTTP_201_CREATED)
async def create_simulation(
    payload: SimulationCreate,
    principal: AuthPrincipal = Depends(require_roles(UserRole.admin, UserRole.engineer)),
    service: SimulationRecordService = Depends(get_simulation_record_service),
) -> SimulationRead:
    try:
        return await service.create_simulation(payload, user_id=principal.user_id)
    except ConflictError as exc:
        raise safe_error_response(exc, status_code=status.HTTP_409_CONFLICT, context="simulation routes py")
    except PersistenceError as exc:
        raise safe_error_response(exc, status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, context="simulation routes py")


@router.get("/{simulation_id}", response_model=SimulationRead)
async def get_simulation(
    simulation_id: UUID,
    _principal: AuthPrincipal = Depends(require_roles(UserRole.admin, UserRole.engineer, UserRole.viewer)),
    service: SimulationRecordService = Depends(get_simulation_record_service),
) -> SimulationRead:
    try:
        return await service.get_simulation(simulation_id, user_id=_principal.user_id)
    except EntityNotFoundError as exc:
        raise safe_error_response(exc, status_code=status.HTTP_404_NOT_FOUND, context="simulation routes py")


@router.get("", response_model=PaginatedResponse[SimulationRead])
async def list_simulations(
    page: int = 1,
    page_size: int = 25,
    material_id: UUID | None = None,
    environment_id: UUID | None = None,
    risk_level: str | None = None,
    created_from: datetime | None = None,
    created_to: datetime | None = None,
    _principal: AuthPrincipal = Depends(require_roles(UserRole.admin, UserRole.engineer, UserRole.viewer)),
    service: SimulationRecordService = Depends(get_simulation_record_service),
) -> PaginatedResponse[SimulationRead]:
    query = SimulationListQuery(
        page=page,
        page_size=page_size,
        material_id=material_id,
        environment_id=environment_id,
        risk_level=risk_level,
        created_from=created_from,
        created_to=created_to,
    )
    return await service.list_simulations(query)


@router.put("/{simulation_id}", response_model=SimulationRead)
async def update_simulation(
    simulation_id: UUID,
    payload: SimulationUpdate,
    _principal: AuthPrincipal = Depends(require_roles(UserRole.admin, UserRole.engineer)),
    service: SimulationRecordService = Depends(get_simulation_record_service),
) -> SimulationRead:
    try:
        return await service.update_simulation(simulation_id, payload, user_id=_principal.user_id)
    except EntityNotFoundError as exc:
        raise safe_error_response(exc, status_code=status.HTTP_404_NOT_FOUND, context="simulation routes py")
    except ConcurrencyError as exc:
        raise safe_error_response(exc, status_code=status.HTTP_409_CONFLICT, context="simulation routes py")
    except ConflictError as exc:
        raise safe_error_response(exc, status_code=status.HTTP_409_CONFLICT, context="simulation routes py")


@router.delete("/{simulation_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_simulation(
    simulation_id: UUID,
    _principal: AuthPrincipal = Depends(require_roles(UserRole.admin, UserRole.engineer)),
    service: SimulationRecordService = Depends(get_simulation_record_service),
) -> Response:
    try:
        await service.delete_simulation(simulation_id, user_id=_principal.user_id)
        return Response(status_code=status.HTTP_204_NO_CONTENT)
    except EntityNotFoundError as exc:
        raise safe_error_response(exc, status_code=status.HTTP_404_NOT_FOUND, context="simulation routes py")


async def _run_simulation_with_retry(
    payload: SimulationRequest,
    construction_material_key: str | None = None,
) -> SimulationResult:
    """Execute simulation with Phase 2.2 retry, timeout, and fallback recovery."""
    service = SimulationService()

    async def _run() -> SimulationResult:
        return await asyncio.to_thread(
            service.run_simulation,
            payload,
            construction_material_key=construction_material_key,
            retry_attempts=0,
        )

    async def _fallback_run() -> SimulationResult:
        """Fallback: deterministic local computation with conservative defaults."""
        result = await asyncio.to_thread(
            service.run_simulation,
            payload,
            construction_material_key=construction_material_key,
            retry_attempts=3,
        )
        result.fallback_triggered = True
        return result

    result = await execute_with_retry(
        _run,
        policy=_SIMULATION_RETRY_POLICY,
        context="simulation",
        fallback_operation=_fallback_run,
    )

    if isinstance(result, FallbackResult):
        sim_result: SimulationResult = result.result
        sim_result.fallback_triggered = True
        sim_result.retry_attempts_made = result.retry_attempts_made
        if result.original_error:
            sim_result.fallback_reason = (
                f"Fallback triggered after {result.retry_attempts_made} retries: {result.original_error}"
            )
        return sim_result

    return result


@router.post("/predict", response_model=SimulationResult)
async def predict_simulation(
    payload: SimulationRequest,
    principal: AuthPrincipal = Depends(require_roles(UserRole.admin, UserRole.engineer)),
    audit_logs: AuditLogRepository = Depends(get_audit_log_repository),
    session: AsyncSession = Depends(get_db_session),
) -> SimulationResult:
    try:
        quota = QuotaService(session)
        await quota.check_simulation_quota(payload.tenant_id)
        result = await _run_simulation_with_retry(payload)
        await audit_logs.create(
            event_type="SIMULATION_RUN",
            tenant_id=payload.tenant_id,
            user_id=principal.user_id,
            user_email=principal.email,
            success=True,
            detail=f"endpoint=predict;simulation_id={result.simulation_id}",
        )
        return result
    except QuotaExceededError as exc:
        raise safe_error_response(exc, status_code=status.HTTP_429_TOO_MANY_REQUESTS, context="simulation routes py")
    except Exception as exc:
        error_info = get_user_error_message(exc)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=error_info,
        ) from exc


@router.post("/simulate", response_model=SimulationResult)
async def simulate(
    payload: SimulationRequest,
    principal: AuthPrincipal = Depends(require_roles(UserRole.admin, UserRole.engineer)),
    audit_logs: AuditLogRepository = Depends(get_audit_log_repository),
    session: AsyncSession = Depends(get_db_session),
) -> SimulationResult:
    try:
        quota = QuotaService(session)
        await quota.check_simulation_quota(payload.tenant_id)
        result = await _run_simulation_with_retry(payload)
        await audit_logs.create(
            event_type="SIMULATION_RUN",
            tenant_id=payload.tenant_id,
            user_id=principal.user_id,
            user_email=principal.email,
            success=True,
            detail=f"endpoint=simulate;simulation_id={result.simulation_id}",
        )
        return result
    except QuotaExceededError as exc:
        raise safe_error_response(exc, status_code=status.HTTP_429_TOO_MANY_REQUESTS, context="simulation routes py")
    except Exception as exc:
        error_info = get_user_error_message(exc)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=error_info,
        ) from exc
