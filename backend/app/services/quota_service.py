"""
Subscription quota enforcement service.

Enforces plan-based usage limits on simulations, API calls, and reports.
Tiers: free (10 sims/day), pro (100 sims/day), enterprise (unlimited).
"""
from __future__ import annotations

import logging
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database.models import SimulationEntity, TenantEntity

logger = logging.getLogger("pcm.quota.service")

# ── Tier Limits ───────────────────────────────────────────────────────

TIER_LIMITS: dict[str, dict[str, int | float]] = {
    "free": {
        "simulations_per_day": 10,
        "concurrent_simulations": 1,
        "max_assets": 50,
        "max_reports": 5,
        "api_rate_per_minute": 30,
        "max_tenants": 1,
    },
    "pro": {
        "simulations_per_day": 100,
        "concurrent_simulations": 5,
        "max_assets": 500,
        "max_reports": 100,
        "api_rate_per_minute": 120,
        "max_tenants": 5,
    },
    "enterprise": {
        "simulations_per_day": -1,  # unlimited
        "concurrent_simulations": -1,
        "max_assets": -1,
        "max_reports": -1,
        "api_rate_per_minute": -1,
        "max_tenants": -1,
    },
}


class QuotaExceededError(Exception):
    """Raised when a tenant has exceeded their subscription quota."""

    def __init__(self, tier: str, limit_name: str, limit_value: int | float, current: int) -> None:
        self.tier = tier
        self.limit_name = limit_name
        self.limit_value = limit_value
        self.current = current
        msg = (
            f"Tenant tier '{tier}' exceeded {limit_name} limit "
            f"({current}/{limit_value}). Upgrade your plan to increase limits."
        )
        super().__init__(msg)


class QuotaService:
    """Check and enforce tenant subscription quotas."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def get_tenant_tier(self, tenant_id: UUID | None) -> str:
        """Resolve the subscription tier for a tenant."""
        if tenant_id is None:
            return "free"
        result = await self._session.get(TenantEntity, tenant_id)
        if result is None or result.subscription_status != "active":
            return "free"
        return result.subscription_tier

    def _is_unlimited(self, value: int | float) -> bool:
        return value < 0

    async def check_simulation_quota(
        self, tenant_id: UUID | None
    ) -> None:
        """Check if tenant can run another simulation today."""
        tier = await self.get_tenant_tier(tenant_id)
        limits = TIER_LIMITS.get(tier, TIER_LIMITS["free"])
        daily_limit = limits["simulations_per_day"]

        if self._is_unlimited(daily_limit):
            return

        today_start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
        stmt = select(func.count()).select_from(SimulationEntity).where(
            SimulationEntity.created_at >= today_start,
        )
        result = await self._session.execute(stmt)
        today_count = result.scalar_one()

        if today_count >= daily_limit:
            raise QuotaExceededError(
                tier=tier,
                limit_name="simulations_per_day",
                limit_value=daily_limit,
                current=today_count,
            )

    async def check_api_quota(
        self, tenant_id: UUID | None, current_usage: int
    ) -> None:
        """Check API rate limit for a tenant."""
        tier = await self.get_tenant_tier(tenant_id)
        limits = TIER_LIMITS.get(tier, TIER_LIMITS["free"])
        rate_limit = limits["api_rate_per_minute"]

        if self._is_unlimited(rate_limit):
            return

        if current_usage >= rate_limit:
            raise QuotaExceededError(
                tier=tier,
                limit_name="api_rate_per_minute",
                limit_value=rate_limit,
                current=current_usage,
            )
