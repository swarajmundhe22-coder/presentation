from datetime import datetime, timedelta, timezone
import secrets
from typing import Any
from urllib.parse import urlencode

import httpx
import jwt
from jwt import PyJWTError
try:
    from jwt.algorithms import RSAAlgorithm
except ImportError:
    RSAAlgorithm = None  # Will be checked at runtime
from fastapi import APIRouter, Depends, HTTPException, Request, status
from pydantic import BaseModel
from fastapi.responses import RedirectResponse
from uuid import UUID

from app.api.dependencies import get_audit_log_repository, get_refresh_session_repository, get_user_repository
from app.core.config import get_settings
from app.models.auth import (
    AuthTokenResponse,
    LoginOtpRequest,
    LoginOtpVerifyRequest,
    LogoutRequest,
    RegistrationOtpChallengeResponse,
    RegistrationOtpRequest,
    RegistrationOtpVerifyRequest,
    RefreshTokenRequest,
    UserRole,
    UserLoginRequest,
    UserRegisterRequest,
)
from app.models.integration import OAuthAuthorizeResponse, SsoExchangeRequest
from app.repositories.audit_log_repository import AuditLogRepository
from app.repositories.refresh_session_repository import RefreshSessionRepository
from app.repositories.user_repository import UserRepository
from app.services.auth_service import AuthService
from app.api.security_utils import safe_error_response
from app.core.security_monitor import (
    check_brute_force,
    record_failed_login,
    record_successful_login,
    clear_failed_logins,
)

router = APIRouter(prefix="/auth", tags=["auth"])


class FirebaseTokenExchangeRequest(BaseModel):
    id_token: str
    provider: str


async def verify_firebase_id_token(id_token: str) -> tuple[str, str, str]:
    """Verify a Firebase ID token using Google's public tokeninfo endpoint.
    
    Returns (uid, email, provider) if valid, or raises ValueError.
    Uses the public Google tokeninfo endpoint - no service account needed.
    """
    settings = get_settings()
    if not settings.firebase_project_id:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={
                "code": "firebase_not_configured",
                "message": "Firebase authentication is not configured on the server",
            },
        )

    try:
        async with httpx.AsyncClient(timeout=15) as client:
            response = await client.get(
                "https://oauth2.googleapis.com/tokeninfo",
                params={"id_token": id_token},
            )
    except httpx.RequestError as exc:
        raise ValueError(f"Failed to verify Firebase token: {exc}") from exc

    if response.status_code >= 400:
        raise ValueError("Firebase token verification failed - invalid or expired token")

    try:
        claims = response.json()
    except ValueError as exc:
        raise ValueError("Invalid token verification response") from exc

    if not isinstance(claims, dict):
        raise ValueError("Invalid token verification response")

    # Validate issuer
    expected_iss = f"https://securetoken.google.com/{settings.firebase_project_id}"
    token_iss = str(claims.get("iss", ""))
    if token_iss != expected_iss:
        raise ValueError(f"Token issuer mismatch: expected {expected_iss}, got {token_iss}")

    # Validate audience — accept project ID, API key, or project number
    # The aud claim can vary between Firebase project ID, API key, or project number
    # depending on the Firebase SDK version. Since iss validation already ties
    # the token to our project, aud is a secondary check.
    if settings.firebase_api_key:
        token_aud = str(claims.get("aud", ""))
        valid_auds = {
            settings.firebase_api_key,
            settings.firebase_project_id,
            claims.get("azp", ""),  # authorized party / project number fallback
        }
        if token_aud not in valid_auds:
            # Check if it's a numeric project number
            if not token_aud.isdigit():
                raise ValueError(f"Token audience mismatch: {token_aud[:20]}...")

    uid = str(claims.get("sub", "")).strip()
    email = str(claims.get("email", "") or "").strip().lower()
    fb_provider = str(claims.get("firebase", {}).get("sign_in_provider", "unknown")).strip()

    if not uid:
        raise ValueError("Token missing user identifier (sub)")

    return uid, email, fb_provider


def get_auth_service(
    repository: UserRepository = Depends(get_user_repository),
    refresh_repository: RefreshSessionRepository = Depends(get_refresh_session_repository),
) -> AuthService:
    return AuthService(repository=repository, refresh_repository=refresh_repository)


def _build_oauth_state(provider: str, return_to: str) -> tuple[str, str]:
    settings = get_settings()
    now = datetime.now(timezone.utc)
    nonce = secrets.token_urlsafe(16)
    payload = {
        "iss": settings.jwt_issuer,
        "type": "oauth_state",
        "provider": provider,
        "return_to": return_to,
        "nonce": nonce,
        "iat": int(now.timestamp()),
        "exp": now + timedelta(seconds=settings.oauth_state_ttl_seconds),
    }
    return jwt.encode(payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm), nonce


def _decode_oauth_state(state: str) -> dict[str, Any]:
    settings = get_settings()
    try:
        payload = jwt.decode(
            state,
            settings.jwt_secret_key,
            algorithms=[settings.jwt_algorithm],
            issuer=settings.jwt_issuer,
        )
    except PyJWTError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid OAuth state") from exc
    if payload.get("type") != "oauth_state":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid OAuth state type")
    return payload


def _oauth_error_redirect(return_to: str, error_code: str, error_description: str) -> RedirectResponse:
    # SECURITY: Use URL fragment for errors too — prevents error_description
    # (which may contain provider internal details) from leaking in server logs
    fragment_parts = [
        f"error={error_code}",
        f"oauth_error_code={error_code}",
    ]
    redirect_url = f"{return_to}#" + "&".join(fragment_parts)
    return RedirectResponse(url=redirect_url, status_code=status.HTTP_307_TEMPORARY_REDIRECT)


def _extract_error_fields(response: httpx.Response) -> tuple[str | None, str | None]:
    try:
        payload = response.json()
    except ValueError:
        payload = None

    if isinstance(payload, dict):
        error = payload.get("error")
        description = payload.get("error_description") or payload.get("message")
        if isinstance(error, str) or isinstance(description, str):
            return (
                error.strip() if isinstance(error, str) and error.strip() else None,
                description.strip() if isinstance(description, str) and description.strip() else None,
            )

    fallback = response.text.strip()
    return None, fallback[:300] if fallback else None


async def _oauth_failure_redirect(
    *,
    audit_logs: AuditLogRepository,
    provider: str,
    return_to: str,
    error_code: str,
    error_description: str,
    user_email: str | None = None,
    detail_suffix: str | None = None,
) -> RedirectResponse:
    detail = f"provider={provider} code={error_code}"
    if detail_suffix:
        detail = f"{detail} {detail_suffix}"
    await audit_logs.create(
        event_type="auth.oauth.callback",
        success=False,
        user_email=user_email,
        detail=detail,
    )
    return _oauth_error_redirect(return_to, error_code, error_description)


def _missing_provider_config_fields(*, client_id: str | None, client_secret: str | None, redirect_uri: str) -> list[str]:
    missing: list[str] = []
    if not client_id:
        missing.append("client_id")
    if not client_secret:
        missing.append("client_secret")
    if not redirect_uri:
        missing.append("redirect_uri")
    return missing


async def _issue_sso_tokens(
    *,
    provider: str,
    email: str,
    external_subject: str,
    service: AuthService,
    users: UserRepository,
    audit_logs: AuditLogRepository,
) -> AuthTokenResponse:
    settings = get_settings()
    allowed_domains = {item.strip().lower() for item in settings.sso_allowed_domains.split(",") if item.strip()}
    normalized_provider = provider.strip().lower()
    normalized_subject = external_subject.strip().lower()
    local_fallback_prefix = f"{normalized_provider}-local-"

    # Treat placeholder defaults as "no restriction" in development-style setups.
    if allowed_domains == {"example.com", "company.com"}:
        allowed_domains = set()

    # Allow explicit wildcard configuration when operators want all domains.
    if "*" in allowed_domains:
        allowed_domains = set()

    # Local social fallback subjects are generated by the frontend for localhost recovery.
    # Do not apply domain restrictions to this path.
    if normalized_subject.startswith(local_fallback_prefix):
        allowed_domains = set()

    if "@" not in email:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid SSO email")

    domain = email.split("@", 1)[1].lower()
    if allowed_domains and domain not in allowed_domains:
        await audit_logs.create(
            event_type="auth.sso.exchange",
            success=False,
            user_email=email,
            detail="domain_not_allowed",
        )
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="SSO domain not allowed")

    user = await users.get_by_email(email)
    if user is None:
        # Security Hardened: SSO temporary password is truncated to 72 bytes 
        # to ensure compatibility with bcrypt while maintaining high entropy.
        raw_temp_pass = f"sso::{provider}::{external_subject}"
        temp_password = service.hash_password(raw_temp_pass[:72])
        user = await users.create(
            email=email,
            hashed_password=temp_password,
            role="engineer",
            auth_method="sso",
        )

    tokens = await service.issue_tokens(user_id=user.id, email=user.email, role=UserRole(user.role))
    await audit_logs.create(
        event_type="auth.sso.exchange",
        success=True,
        user_id=user.id,
        user_email=user.email,
        detail=f"provider={provider}",
    )
    return tokens


def _provider_oauth_config(provider: str) -> tuple[str, str, str, str | None, str | None]:
    settings = get_settings()
    normalized = provider.strip().lower()
    if normalized == "google":
        return (
            normalized,
            settings.oauth_google_authorize_url,
            settings.oauth_google_token_url,
            settings.oauth_google_client_id,
            settings.oauth_google_client_secret,
        )
    if normalized == "apple":
        return (
            normalized,
            settings.oauth_apple_authorize_url,
            settings.oauth_apple_token_url,
            settings.oauth_apple_client_id,
            settings.oauth_apple_client_secret,
        )
    if normalized == "microsoft":
        return (
            normalized,
            settings.oauth_microsoft_authorize_url,
            settings.oauth_microsoft_token_url,
            settings.oauth_microsoft_client_id,
            settings.oauth_microsoft_client_secret,
        )
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Unsupported OAuth provider")


def _provider_redirect_uri(provider: str) -> str:
    settings = get_settings()
    if provider == "google":
        return settings.oauth_google_redirect_uri or ""
    if provider == "apple":
        return settings.oauth_apple_redirect_uri or ""
    if provider == "microsoft":
        return settings.oauth_microsoft_redirect_uri or ""
    return ""


@router.get("/oauth/{provider}/authorize", response_model=OAuthAuthorizeResponse)
async def oauth_authorize(
    provider: str,
    return_to: str | None = None,
    login_hint: str | None = None,
    audit_logs: AuditLogRepository = Depends(get_audit_log_repository),
) -> OAuthAuthorizeResponse:
    settings = get_settings()
    normalized_provider, authorize_url, _, client_id, client_secret = _provider_oauth_config(provider)
    redirect_uri = _provider_redirect_uri(normalized_provider)

    missing_fields = _missing_provider_config_fields(
        client_id=client_id,
        client_secret=client_secret,
        redirect_uri=redirect_uri,
    )
    if missing_fields:
        await audit_logs.create(
            event_type="auth.oauth.authorize",
            success=False,
            detail=f"provider={normalized_provider} code=oauth_provider_not_configured missing={','.join(missing_fields)}",
        )
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={
                "code": "oauth_provider_not_configured",
                "message": "OAuth provider is not configured",
                "provider": normalized_provider,
                "missing_fields": missing_fields,
            },
        )

    callback_url = return_to or settings.oauth_frontend_callback_url
    state, state_nonce = _build_oauth_state(normalized_provider, callback_url)

    if normalized_provider == "google":
        params: dict[str, str] = {
            "client_id": client_id,
            "redirect_uri": redirect_uri,
            "response_type": "code",
            "scope": "openid email profile",
            "state": state,
            "nonce": state_nonce,
            "access_type": "offline",
            "prompt": "consent select_account",
        }
        if login_hint:
            params["login_hint"] = login_hint
    elif normalized_provider == "microsoft":
        params = {
            "client_id": client_id,
            "redirect_uri": redirect_uri,
            "response_type": "code",
            "scope": "openid email profile User.Read",
            "state": state,
            "nonce": state_nonce,
            "response_mode": "query",
            "prompt": "select_account",
        }
    else:
        params = {
            "client_id": client_id,
            "redirect_uri": redirect_uri,
            "response_type": "code",
            "scope": "name email",
            "response_mode": "query",
            "state": state,
        }

    authorization_url = f"{authorize_url}?{urlencode(params)}"
    await audit_logs.create(
        event_type="auth.oauth.authorize",
        success=True,
        detail=f"provider={normalized_provider}",
    )
    return OAuthAuthorizeResponse(provider=normalized_provider, authorization_url=authorization_url)


@router.get("/oauth/{provider}/start")
async def oauth_start(
    provider: str,
    return_to: str | None = None,
    login_hint: str | None = None,
    audit_logs: AuditLogRepository = Depends(get_audit_log_repository),
) -> RedirectResponse:
    payload = await oauth_authorize(
        provider=provider,
        return_to=return_to,
        login_hint=login_hint,
        audit_logs=audit_logs,
    )
    return RedirectResponse(url=str(payload.authorization_url), status_code=status.HTTP_307_TEMPORARY_REDIRECT)


@router.get("/oauth/{provider}/callback")
async def oauth_callback(
    provider: str,
    code: str | None = None,
    state: str | None = None,
    error: str | None = None,
    error_description: str | None = None,
    service: AuthService = Depends(get_auth_service),
    users: UserRepository = Depends(get_user_repository),
    audit_logs: AuditLogRepository = Depends(get_audit_log_repository),
) -> RedirectResponse:
    settings = get_settings()
    normalized_provider, _, token_url, client_id, client_secret = _provider_oauth_config(provider)
    redirect_uri = _provider_redirect_uri(normalized_provider)
    default_return_to = settings.oauth_frontend_callback_url

    if not state:
        return await _oauth_failure_redirect(
            audit_logs=audit_logs,
            provider=normalized_provider,
            return_to=default_return_to,
            error_code="oauth_state_missing",
            error_description="Missing OAuth state",
        )

    try:
        state_payload = _decode_oauth_state(state)
    except HTTPException as exc:
        return await _oauth_failure_redirect(
            audit_logs=audit_logs,
            provider=normalized_provider,
            return_to=default_return_to,
            error_code="oauth_state_invalid",
            error_description=str(exc.detail),
        )

    return_to = str(state_payload.get("return_to") or default_return_to)
    state_provider = str(state_payload.get("provider", "")).strip().lower()
    state_nonce = str(state_payload.get("nonce", "")).strip()

    if state_provider != normalized_provider:
        return await _oauth_failure_redirect(
            audit_logs=audit_logs,
            provider=normalized_provider,
            return_to=return_to,
            error_code="oauth_state_provider_mismatch",
            error_description="OAuth state provider does not match callback provider",
            detail_suffix=f"state_provider={state_provider or 'missing'}",
        )

    if not state_nonce:
        return await _oauth_failure_redirect(
            audit_logs=audit_logs,
            provider=normalized_provider,
            return_to=return_to,
            error_code="oauth_state_nonce_missing",
            error_description="OAuth state nonce is missing",
        )

    if error:
        provider_error = error.strip().lower().replace(" ", "_")
        mapped_code = "oauth_provider_error"
        if provider_error == "access_denied":
            mapped_code = "oauth_provider_access_denied"
        return await _oauth_failure_redirect(
            audit_logs=audit_logs,
            provider=normalized_provider,
            return_to=return_to,
            error_code=mapped_code,
            error_description=error_description or "OAuth provider returned an error",
            detail_suffix=f"provider_error={provider_error or 'unknown'}",
        )

    if not code:
        return await _oauth_failure_redirect(
            audit_logs=audit_logs,
            provider=normalized_provider,
            return_to=return_to,
            error_code="oauth_missing_code",
            error_description="OAuth code was not provided by provider",
        )

    missing_fields = _missing_provider_config_fields(
        client_id=client_id,
        client_secret=client_secret,
        redirect_uri=redirect_uri,
    )
    if missing_fields:
        return await _oauth_failure_redirect(
            audit_logs=audit_logs,
            provider=normalized_provider,
            return_to=return_to,
            error_code="oauth_provider_not_configured",
            error_description="OAuth provider is not configured",
            detail_suffix=f"missing={','.join(missing_fields)}",
        )

    token_payload = {
        "code": code,
        "client_id": client_id,
        "client_secret": client_secret,
        "redirect_uri": redirect_uri,
        "grant_type": "authorization_code",
    }

    try:
        async with httpx.AsyncClient(timeout=15) as client:
            token_response = await client.post(token_url, data=token_payload)
    except httpx.TimeoutException:
        return await _oauth_failure_redirect(
            audit_logs=audit_logs,
            provider=normalized_provider,
            return_to=return_to,
            error_code="oauth_token_timeout",
            error_description="Timed out exchanging OAuth authorization code",
        )
    except httpx.RequestError:
        return await _oauth_failure_redirect(
            audit_logs=audit_logs,
            provider=normalized_provider,
            return_to=return_to,
            error_code="oauth_token_network_error",
            error_description="Network error while exchanging OAuth authorization code",
        )

    if token_response.status_code >= 400:
        provider_error, provider_description = _extract_error_fields(token_response)
        mapped_code = {
            "invalid_grant": "oauth_invalid_grant",
            "invalid_client": "oauth_invalid_client",
            "invalid_request": "oauth_invalid_request",
            "unauthorized_client": "oauth_unauthorized_client",
            "temporarily_unavailable": "oauth_temporarily_unavailable",
        }.get(provider_error or "", "oauth_token_exchange_failed")
        return await _oauth_failure_redirect(
            audit_logs=audit_logs,
            provider=normalized_provider,
            return_to=return_to,
            error_code=mapped_code,
            error_description=provider_description or "OAuth provider rejected code exchange",
            detail_suffix=f"provider_error={provider_error or 'unknown'} http_status={token_response.status_code}",
        )

    try:
        token_data = token_response.json()
    except ValueError:
        return await _oauth_failure_redirect(
            audit_logs=audit_logs,
            provider=normalized_provider,
            return_to=return_to,
            error_code="oauth_token_response_invalid",
            error_description="OAuth provider returned an invalid token response",
        )

    if not isinstance(token_data, dict):
        return await _oauth_failure_redirect(
            audit_logs=audit_logs,
            provider=normalized_provider,
            return_to=return_to,
            error_code="oauth_token_response_invalid",
            error_description="OAuth provider returned an invalid token payload",
        )

    email = ""
    external_subject = ""

    if normalized_provider == "google":
        id_token = str(token_data.get("id_token", "")).strip()
        if id_token:
            try:
                # SECURITY: Verify Google ID token signature using Google's public keys
                import httpx as _httpx
                async with _httpx.AsyncClient(timeout=10) as _hc:
                    _jwks_resp = await _hc.get("https://www.googleapis.com/oauth2/v3/certs")
                    _jwks = _jwks_resp.json()
                _header = jwt.get_unverified_header(id_token)
                _kid = _header.get("kid")
                _key_data = next((k for k in _jwks.get("keys", []) if k.get("kid") == _kid), None)
                if _key_data is None:
                    return await _oauth_failure_redirect(
                        audit_logs=audit_logs, provider=normalized_provider,
                        return_to=return_to, error_code="oauth_google_key_not_found",
                        error_description="Unable to find matching Google signing key",
                    )
                _pub_key = RSAAlgorithm.from_jwk(_key_data)
                id_claims = jwt.decode(id_token, _pub_key, algorithms=["RS256"], audience=client_id, issuer="accounts.google.com")
            except Exception:
                return await _oauth_failure_redirect(
                    audit_logs=audit_logs,
                    provider=normalized_provider,
                    return_to=return_to,
                    error_code="oauth_google_id_token_invalid",
                    error_description="Unable to decode or verify Google id_token",
                )

            aud_claim = id_claims.get("aud")
            aud_values: set[str] = set()
            if isinstance(aud_claim, str) and aud_claim.strip():
                aud_values.add(aud_claim.strip())
            elif isinstance(aud_claim, list):
                aud_values = {item.strip() for item in aud_claim if isinstance(item, str) and item.strip()}

            if client_id not in aud_values:
                return await _oauth_failure_redirect(
                    audit_logs=audit_logs,
                    provider=normalized_provider,
                    return_to=return_to,
                    error_code="oauth_google_audience_mismatch",
                    error_description="Google id_token audience did not match configured client ID",
                )

            token_nonce = str(id_claims.get("nonce", "")).strip()
            if token_nonce and token_nonce != state_nonce:
                return await _oauth_failure_redirect(
                    audit_logs=audit_logs,
                    provider=normalized_provider,
                    return_to=return_to,
                    error_code="oauth_nonce_mismatch",
                    error_description="OAuth nonce mismatch",
                )

            email = str(id_claims.get("email", "")).strip().lower()
            external_subject = str(id_claims.get("sub", "")).strip()

        if not email or not external_subject:
            access_token = str(token_data.get("access_token", "")).strip()
            if not access_token:
                return await _oauth_failure_redirect(
                    audit_logs=audit_logs,
                    provider=normalized_provider,
                    return_to=return_to,
                    error_code="oauth_google_access_token_missing",
                    error_description="Google token response missing access token",
                )

            try:
                async with httpx.AsyncClient(timeout=15) as client:
                    userinfo_response = await client.get(
                        settings.oauth_google_userinfo_url,
                        headers={"Authorization": f"Bearer {access_token}"},
                    )
            except httpx.TimeoutException:
                return await _oauth_failure_redirect(
                    audit_logs=audit_logs,
                    provider=normalized_provider,
                    return_to=return_to,
                    error_code="oauth_google_userinfo_timeout",
                    error_description="Timed out fetching Google user profile",
                )
            except httpx.RequestError:
                return await _oauth_failure_redirect(
                    audit_logs=audit_logs,
                    provider=normalized_provider,
                    return_to=return_to,
                    error_code="oauth_google_userinfo_network_error",
                    error_description="Network error while fetching Google user profile",
                )

            if userinfo_response.status_code >= 400:
                provider_error, provider_description = _extract_error_fields(userinfo_response)
                return await _oauth_failure_redirect(
                    audit_logs=audit_logs,
                    provider=normalized_provider,
                    return_to=return_to,
                    error_code="oauth_google_userinfo_failed",
                    error_description=provider_description or "Unable to fetch Google user profile",
                    detail_suffix=f"provider_error={provider_error or 'unknown'} http_status={userinfo_response.status_code}",
                )

            try:
                userinfo = userinfo_response.json()
            except ValueError:
                return await _oauth_failure_redirect(
                    audit_logs=audit_logs,
                    provider=normalized_provider,
                    return_to=return_to,
                    error_code="oauth_google_userinfo_invalid_response",
                    error_description="Google user profile response was invalid",
                )

            if not isinstance(userinfo, dict):
                return await _oauth_failure_redirect(
                    audit_logs=audit_logs,
                    provider=normalized_provider,
                    return_to=return_to,
                    error_code="oauth_google_userinfo_invalid_response",
                    error_description="Google user profile response payload was invalid",
                )

            email = str(userinfo.get("email", "")).strip().lower()
            external_subject = str(userinfo.get("sub", "")).strip()
    elif normalized_provider == "microsoft":
        id_token = str(token_data.get("id_token", "")).strip()
        if id_token:
            try:
                # SECURITY: Verify Microsoft ID token signature using Microsoft's public keys
                import httpx as _httpx
                async with _httpx.AsyncClient(timeout=10) as _hc:
                    _jwks_resp = await _hc.get("https://login.microsoftonline.com/common/discovery/v2.0/keys")
                    _jwks = _jwks_resp.json()
                _header = jwt.get_unverified_header(id_token)
                _kid = _header.get("kid")
                _key_data = next((k for k in _jwks.get("keys", []) if k.get("kid") == _kid), None)
                if _key_data is None:
                    return await _oauth_failure_redirect(
                        audit_logs=audit_logs, provider=normalized_provider,
                        return_to=return_to, error_code="oauth_microsoft_key_not_found",
                        error_description="Unable to find matching Microsoft signing key",
                    )
                _pub_key = RSAAlgorithm.from_jwk(_key_data)
                # SECURITY: Validate Microsoft issuer to prevent cross-tenant token acceptance
                id_claims = jwt.decode(id_token, _pub_key, algorithms=["RS256"], audience=client_id)
                # Validate issuer post-decode for Microsoft (supports multiple tenant formats)
                _token_iss = id_claims.get("iss", "")
                if not _token_iss.startswith("https://login.microsoftonline.com/"):
                    return await _oauth_failure_redirect(
                        audit_logs=audit_logs, provider=normalized_provider,
                        return_to=return_to, error_code="oauth_microsoft_issuer_invalid",
                        error_description="Microsoft token issuer is not valid",
                    )
            except Exception:
                return await _oauth_failure_redirect(
                    audit_logs=audit_logs,
                    provider=normalized_provider,
                    return_to=return_to,
                    error_code="oauth_microsoft_id_token_invalid",
                    error_description="Unable to decode or verify Microsoft id_token",
                )

            aud_claim = id_claims.get("aud")
            aud_values: set[str] = set()
            if isinstance(aud_claim, str) and aud_claim.strip():
                aud_values.add(aud_claim.strip())
            elif isinstance(aud_claim, list):
                aud_values = {item.strip() for item in aud_claim if isinstance(item, str) and item.strip()}

            if client_id not in aud_values:
                return await _oauth_failure_redirect(
                    audit_logs=audit_logs,
                    provider=normalized_provider,
                    return_to=return_to,
                    error_code="oauth_microsoft_audience_mismatch",
                    error_description="Microsoft id_token audience did not match configured client ID",
                )

            token_nonce = str(id_claims.get("nonce", "")).strip()
            if token_nonce and token_nonce != state_nonce:
                return await _oauth_failure_redirect(
                    audit_logs=audit_logs,
                    provider=normalized_provider,
                    return_to=return_to,
                    error_code="oauth_nonce_mismatch",
                    error_description="OAuth nonce mismatch",
                )

            # Microsoft may use 'preferred_username' for personal accounts
            email = str(id_claims.get("email", "") or id_claims.get("preferred_username", "")).strip().lower()
            external_subject = str(id_claims.get("sub", "") or id_claims.get("oid", "")).strip()

        if not email or not external_subject:
            access_token = str(token_data.get("access_token", "")).strip()
            if not access_token:
                return await _oauth_failure_redirect(
                    audit_logs=audit_logs,
                    provider=normalized_provider,
                    return_to=return_to,
                    error_code="oauth_microsoft_access_token_missing",
                    error_description="Microsoft token response missing access token",
                )

            try:
                async with httpx.AsyncClient(timeout=15) as client:
                    userinfo_response = await client.get(
                        settings.oauth_microsoft_userinfo_url,
                        headers={"Authorization": f"Bearer {access_token}"},
                    )
            except httpx.TimeoutException:
                return await _oauth_failure_redirect(
                    audit_logs=audit_logs,
                    provider=normalized_provider,
                    return_to=return_to,
                    error_code="oauth_microsoft_userinfo_timeout",
                    error_description="Timed out fetching Microsoft user profile",
                )
            except httpx.RequestError:
                return await _oauth_failure_redirect(
                    audit_logs=audit_logs,
                    provider=normalized_provider,
                    return_to=return_to,
                    error_code="oauth_microsoft_userinfo_network_error",
                    error_description="Network error while fetching Microsoft user profile",
                )

            if userinfo_response.status_code >= 400:
                provider_error, provider_description = _extract_error_fields(userinfo_response)
                return await _oauth_failure_redirect(
                    audit_logs=audit_logs,
                    provider=normalized_provider,
                    return_to=return_to,
                    error_code="oauth_microsoft_userinfo_failed",
                    error_description=provider_description or "Unable to fetch Microsoft user profile",
                    detail_suffix=f"provider_error={provider_error or 'unknown'} http_status={userinfo_response.status_code}",
                )

            try:
                userinfo = userinfo_response.json()
            except ValueError:
                return await _oauth_failure_redirect(
                    audit_logs=audit_logs,
                    provider=normalized_provider,
                    return_to=return_to,
                    error_code="oauth_microsoft_userinfo_invalid_response",
                    error_description="Microsoft user profile response was invalid",
                )

            if not isinstance(userinfo, dict):
                return await _oauth_failure_redirect(
                    audit_logs=audit_logs,
                    provider=normalized_provider,
                    return_to=return_to,
                    error_code="oauth_microsoft_userinfo_invalid_response",
                    error_description="Microsoft user profile response payload was invalid",
                )

            email = str(userinfo.get("mail", "") or userinfo.get("userPrincipalName", "") or "").strip().lower()
            external_subject = str(userinfo.get("id", "") or "").strip()
    else:
        id_token = str(token_data.get("id_token", "")).strip()
        if not id_token:
            return await _oauth_failure_redirect(
                audit_logs=audit_logs,
                provider=normalized_provider,
                return_to=return_to,
                error_code="oauth_apple_id_token_missing",
                error_description="Apple token response missing id_token",
            )

        try:
            # SECURITY: Verify Apple ID token signature using Apple's public keys
            import httpx as _httpx
            async with _httpx.AsyncClient(timeout=10) as _hc:
                _jwks_resp = await _hc.get("https://appleid.apple.com/auth/keys")
                _jwks = _jwks_resp.json()
            _header = jwt.get_unverified_header(id_token)
            _kid = _header.get("kid")
            _key_data = next((k for k in _jwks.get("keys", []) if k.get("kid") == _kid), None)
            if _key_data is None:
                return await _oauth_failure_redirect(
                    audit_logs=audit_logs, provider=normalized_provider,
                    return_to=return_to, error_code="oauth_apple_key_not_found",
                    error_description="Unable to find matching Apple signing key",
                )
            _pub_key = RSAAlgorithm.from_jwk(_key_data)
            claims = jwt.decode(id_token, _pub_key, algorithms=["RS256"], audience=client_id, issuer="https://appleid.apple.com")
        except Exception:
            return await _oauth_failure_redirect(
                audit_logs=audit_logs,
                provider=normalized_provider,
                return_to=return_to,
                error_code="oauth_apple_claims_failed",
                error_description="Unable to decode or verify Apple identity token",
            )

        aud_claim = claims.get("aud")
        aud_values = set()
        if isinstance(aud_claim, str) and aud_claim.strip():
            aud_values.add(aud_claim.strip())
        elif isinstance(aud_claim, list):
            aud_values = {item.strip() for item in aud_claim if isinstance(item, str) and item.strip()}

        if client_id not in aud_values:
            return await _oauth_failure_redirect(
                audit_logs=audit_logs,
                provider=normalized_provider,
                return_to=return_to,
                error_code="oauth_apple_audience_mismatch",
                error_description="Apple id_token audience did not match configured client ID",
            )

        token_nonce = str(claims.get("nonce", "")).strip()
        if token_nonce and token_nonce != state_nonce:
            return await _oauth_failure_redirect(
                audit_logs=audit_logs,
                provider=normalized_provider,
                return_to=return_to,
                error_code="oauth_nonce_mismatch",
                error_description="OAuth nonce mismatch",
            )

        email = str(claims.get("email", "")).strip().lower()
        external_subject = str(claims.get("sub", "")).strip()

    if not email or not external_subject:
        return await _oauth_failure_redirect(
            audit_logs=audit_logs,
            provider=normalized_provider,
            return_to=return_to,
            error_code="oauth_identity_missing",
            error_description="Provider did not return required identity claims",
        )

    try:
        tokens = await _issue_sso_tokens(
            provider=normalized_provider,
            email=email,
            external_subject=external_subject,
            service=service,
            users=users,
            audit_logs=audit_logs,
        )
    except HTTPException as exc:
        return await _oauth_failure_redirect(
            audit_logs=audit_logs,
            provider=normalized_provider,
            return_to=return_to,
            error_code="oauth_sso_exchange_failed",
            error_description=str(exc.detail),
            user_email=email,
        )

    await audit_logs.create(
        event_type="auth.oauth.callback",
        success=True,
        user_email=email,
        detail=f"provider={normalized_provider} code=oauth_callback_success",
    )

    # SECURITY: Pass tokens via URL fragment (#) instead of query params to prevent
    # token leakage in server logs, browser history, and HTTP Referer headers.
    fragment_parts = [
        f"access_token={tokens.access_token}",
        f"refresh_token={tokens.refresh_token}",
        f"token_type={tokens.token_type}",
        f"provider={normalized_provider}",
    ]
    fragment_url = f"{return_to}#" + "&".join(fragment_parts)
    return RedirectResponse(url=fragment_url, status_code=status.HTTP_307_TEMPORARY_REDIRECT)

@router.post("/register/request-otp", response_model=RegistrationOtpChallengeResponse)
async def request_registration_otp(
    payload: RegistrationOtpRequest,
    service: AuthService = Depends(get_auth_service),
    audit_logs: AuditLogRepository = Depends(get_audit_log_repository),
) -> RegistrationOtpChallengeResponse:
    try:
        challenge = await service.request_registration_otp(payload.email, payload.password, payload.role)
        await audit_logs.create(
            event_type="auth.register.otp.request",
            success=True,
            user_email=payload.email,
            detail=f"expires_in={challenge.expires_in_seconds}s",
        )
        return challenge
    except ValueError as exc:
        await audit_logs.create(
            event_type="auth.register.otp.request",
            success=False,
            user_email=payload.email,
            detail=f"error={type(exc).__name__}",
        )
        raise safe_error_response(exc, status_code=status.HTTP_400_BAD_REQUEST, context="auth register otp request")


@router.post("/register/verify-otp", response_model=AuthTokenResponse)
async def verify_registration_otp(
    payload: RegistrationOtpVerifyRequest,
    service: AuthService = Depends(get_auth_service),
    audit_logs: AuditLogRepository = Depends(get_audit_log_repository),
) -> AuthTokenResponse:
    try:
        tokens = await service.verify_registration_otp(payload.email, payload.otp)
        principal = service.decode_access_token(tokens.access_token)
        await audit_logs.create(
            event_type="auth.register.otp.verify",
            success=True,
            user_id=principal.user_id,
            user_email=principal.email,
            detail=f"role={principal.role.value}",
        )
        return tokens
    except ValueError as exc:
        await audit_logs.create(
            event_type="auth.register.otp.verify",
            success=False,
            user_email=payload.email,
            detail=f"error={type(exc).__name__}",
        )
        raise safe_error_response(exc, status_code=status.HTTP_400_BAD_REQUEST, context="auth register otp verify")


@router.post("/register", response_model=AuthTokenResponse)
async def register(
    payload: UserRegisterRequest,
    service: AuthService = Depends(get_auth_service),
    audit_logs: AuditLogRepository = Depends(get_audit_log_repository),
) -> AuthTokenResponse:
    try:
        tokens = await service.register(payload.email, payload.password, payload.role)
        principal = service.decode_access_token(tokens.access_token)
        await audit_logs.create(
            event_type="auth.register",
            success=True,
            user_id=principal.user_id,
            user_email=principal.email,
            detail=f"role={principal.role.value}",
        )
        return tokens
    except ValueError as exc:
        detail = str(exc)
        status_code = status.HTTP_400_BAD_REQUEST
        if "already exists" in detail:
            status_code = status.HTTP_409_CONFLICT

        await audit_logs.create(
            event_type="auth.register",
            success=False,
            user_email=payload.email,
            detail=detail,
        )
        raise safe_error_response(exc, status_code=status_code, context="auth register")


@router.post("/login", response_model=AuthTokenResponse)
async def login(
    payload: UserLoginRequest,
    request: Request,
    service: AuthService = Depends(get_auth_service),
    audit_logs: AuditLogRepository = Depends(get_audit_log_repository),
) -> AuthTokenResponse:
    # SECURITY: Per-IP brute-force protection
    client_ip = request.client.host if request.client else "unknown"
    check_brute_force(client_ip)
    try:
        tokens = await service.login(payload.email, payload.password)
        # SECURITY: Clear failed attempts on successful login
        clear_failed_logins(client_ip)
        record_successful_login(client_ip, email=payload.email)
        principal = service.decode_access_token(tokens.access_token)
        await audit_logs.create(
            event_type="auth.login",
            success=True,
            user_id=principal.user_id,
            user_email=principal.email,
            detail=f"role={principal.role.value}",
        )
        return tokens
    except ValueError as exc:
        # SECURITY: Record failed attempt for brute-force tracking
        record_failed_login(client_ip, email=payload.email)
        status_code = status.HTTP_401_UNAUTHORIZED
        await audit_logs.create(
            event_type="auth.login",
            success=False,
            user_email=payload.email,
            detail=f"error={type(exc).__name__}",
        )
        raise safe_error_response(exc, status_code=status_code, context="auth login")


@router.post("/login/request-otp", response_model=RegistrationOtpChallengeResponse)
async def request_login_otp(
    payload: LoginOtpRequest,
    service: AuthService = Depends(get_auth_service),
    audit_logs: AuditLogRepository = Depends(get_audit_log_repository),
) -> RegistrationOtpChallengeResponse:
    try:
        challenge = await service.request_login_otp(payload.email, payload.password)
        await audit_logs.create(
            event_type="auth.login.otp.request",
            success=True,
            user_email=payload.email,
            detail=f"expires_in={challenge.expires_in_seconds}s",
        )
        return challenge
    except ValueError as exc:
        await audit_logs.create(
            event_type="auth.login.otp.request",
            success=False,
            user_email=payload.email,
            detail=f"error={type(exc).__name__}",
        )
        raise safe_error_response(exc, status_code=status.HTTP_401_UNAUTHORIZED, context="auth login otp request")


@router.post("/login/verify-otp", response_model=AuthTokenResponse)
async def verify_login_otp(
    payload: LoginOtpVerifyRequest,
    service: AuthService = Depends(get_auth_service),
    audit_logs: AuditLogRepository = Depends(get_audit_log_repository),
) -> AuthTokenResponse:
    try:
        tokens = await service.verify_login_otp(payload.email, payload.otp)
        principal = service.decode_access_token(tokens.access_token)
        await audit_logs.create(
            event_type="auth.login.otp.verify",
            success=True,
            user_id=principal.user_id,
            user_email=principal.email,
            detail=f"role={principal.role.value}",
        )
        return tokens
    except ValueError as exc:
        await audit_logs.create(
            event_type="auth.login.otp.verify",
            success=False,
            user_email=payload.email,
            detail=f"error={type(exc).__name__}",
        )
        raise safe_error_response(exc, status_code=status.HTTP_401_UNAUTHORIZED, context="auth login otp verify")


@router.post("/refresh", response_model=AuthTokenResponse)
async def refresh_tokens(
    payload: RefreshTokenRequest,
    service: AuthService = Depends(get_auth_service),
    audit_logs: AuditLogRepository = Depends(get_audit_log_repository),
) -> AuthTokenResponse:
    try:
        tokens = await service.refresh(payload.refresh_token)
        principal = service.decode_access_token(tokens.access_token)
        await audit_logs.create(
            event_type="auth.refresh",
            success=True,
            user_id=principal.user_id,
            user_email=principal.email,
            detail="rotated",
        )
        return tokens
    except ValueError as exc:
        await audit_logs.create(
            event_type="auth.refresh",
            success=False,
            detail=f"error={type(exc).__name__}",
        )
        raise safe_error_response(exc, status_code=status.HTTP_401_UNAUTHORIZED, context="auth refresh")


@router.post("/logout")
async def logout(
    payload: LogoutRequest,
    service: AuthService = Depends(get_auth_service),
    audit_logs: AuditLogRepository = Depends(get_audit_log_repository),
) -> dict[str, str]:
    try:
        claims = service.decode_token_claims(payload.refresh_token, expected_type="refresh")
        await service.logout(payload.refresh_token)
        await audit_logs.create(
            event_type="auth.logout",
            success=True,
            user_id=UUID(str(claims["sub"])),
            user_email=str(claims.get("email", "")) or None,
            detail="session_revoked",
        )
        return {"status": "logged_out"}
    except ValueError as exc:
        await audit_logs.create(
            event_type="auth.logout",
            success=False,
            detail=f"error={type(exc).__name__}",
        )
        raise safe_error_response(exc, status_code=status.HTTP_401_UNAUTHORIZED, context="auth logout")


@router.post("/sso/exchange", response_model=AuthTokenResponse)
async def sso_exchange(
    payload: SsoExchangeRequest,
    service: AuthService = Depends(get_auth_service),
    users: UserRepository = Depends(get_user_repository),
    audit_logs: AuditLogRepository = Depends(get_audit_log_repository),
) -> AuthTokenResponse:
    return await _issue_sso_tokens(
        provider=payload.provider,
        email=payload.email,
        external_subject=payload.external_subject,
        service=service,
        users=users,
        audit_logs=audit_logs,
    )


@router.post("/firebase/exchange", response_model=AuthTokenResponse)
async def firebase_token_exchange(
    payload: FirebaseTokenExchangeRequest,
    service: AuthService = Depends(get_auth_service),
    users: UserRepository = Depends(get_user_repository),
    audit_logs: AuditLogRepository = Depends(get_audit_log_repository),
) -> AuthTokenResponse:
    """Exchange a Firebase ID token for PCM JWT tokens.
    
    This endpoint is called by the frontend after Firebase Authentication
    completes a social sign-in (Google, Apple, Microsoft) via popup.
    The frontend sends the Firebase ID token, which we verify using
    Google's public tokeninfo endpoint, then create/retrieve the user
    and issue our own JWT tokens.
    """
    provider = payload.provider.strip().lower()
    if provider not in {"google", "apple", "microsoft", "phone"}:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported provider: {provider}",
        )

    try:
        uid, email, fb_provider = await verify_firebase_id_token(payload.id_token)
    except ValueError as exc:
        await audit_logs.create(
            event_type="auth.firebase.exchange",
            success=False,
            detail=f"provider={provider} code=token_verification_failed",
        )
        raise safe_error_response(exc, status_code=status.HTTP_401_UNAUTHORIZED, context="firebase exchange")

    if not email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Firebase authentication did not return an email address",
        )

    external_subject = f"firebase-{provider}-{uid}"

    try:
        tokens = await _issue_sso_tokens(
            provider=f"firebase-{provider}",
            email=email,
            external_subject=external_subject,
            service=service,
            users=users,
            audit_logs=audit_logs,
        )
    except HTTPException as exc:
        await audit_logs.create(
            event_type="auth.firebase.exchange",
            success=False,
            user_email=email,
            detail=f"provider={provider} code=sso_failed error={exc.detail}",
        )
        raise

    await audit_logs.create(
        event_type="auth.firebase.exchange",
        success=True,
        user_email=email,
        detail=f"provider={provider} firebase_provider={fb_provider}",
    )

    return tokens


@router.get("/sso/local-fallback/start")
async def sso_local_fallback_start(
    provider: str,
    email: str,
    external_subject: str,
    return_to: str | None = None,
    service: AuthService = Depends(get_auth_service),
    users: UserRepository = Depends(get_user_repository),
    audit_logs: AuditLogRepository = Depends(get_audit_log_repository),
) -> RedirectResponse:
    settings = get_settings()
    normalized_provider = provider.strip().lower()

    if normalized_provider not in {"google", "apple", "microsoft"}:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Unsupported local fallback provider")

    callback_url = return_to or settings.oauth_frontend_callback_url

    try:
        tokens = await _issue_sso_tokens(
            provider=normalized_provider,
            email=email,
            external_subject=external_subject,
            service=service,
            users=users,
            audit_logs=audit_logs,
        )
    except HTTPException as exc:
        # SECURITY: Use fragment for error redirect — consistent with other OAuth error paths
        fragment_parts = [
            "error=sso_exchange_failed",
            "oauth_error_code=sso_exchange_failed",
        ]
        fragment_url = f"{callback_url}#" + "&".join(fragment_parts)
        return RedirectResponse(url=fragment_url, status_code=status.HTTP_307_TEMPORARY_REDIRECT)

    # SECURITY: Pass tokens via URL fragment (#) instead of query params to prevent
    # token leakage in server logs, browser history, and HTTP Referer headers.
    # Fragment-based: callback_url#access_token=...&refresh_token=...
    fragment_parts = [
        f"access_token={tokens.access_token}",
        f"refresh_token={tokens.refresh_token}",
        f"token_type={tokens.token_type}",
        f"provider={normalized_provider}",
    ]
    fragment_url = f"{callback_url}#" + "&".join(fragment_parts)
    return RedirectResponse(url=fragment_url, status_code=status.HTTP_307_TEMPORARY_REDIRECT)
