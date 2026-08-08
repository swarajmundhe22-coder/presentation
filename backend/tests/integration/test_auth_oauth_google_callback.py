from __future__ import annotations

import base64
from collections.abc import Generator
from datetime import datetime, timedelta, timezone
from urllib.parse import parse_qs, urlparse

import httpx
import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import rsa
from cryptography.hazmat.backends import default_backend
from httpx import AsyncClient

from app.core.config import get_settings

# Generate RSA key pair at module scope
_test_private_key = rsa.generate_private_key(
    public_exponent=65537, key_size=2048, backend=default_backend()
)
_test_public_key = _test_private_key.public_key()
_test_kid = "test-key-id-1"


def _int_to_base64url(n: int) -> str:
    byte_length = (n.bit_length() + 7) // 8
    raw = n.to_bytes(byte_length, "big")
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


def _test_jwks() -> dict:
    pn = _test_public_key.public_numbers()
    return {
        "keys": [
            {
                "kty": "RSA",
                "kid": _test_kid,
                "use": "sig",
                "alg": "RS256",
                "n": _int_to_base64url(pn.n),
                "e": _int_to_base64url(pn.e),
            }
        ]
    }


@pytest.fixture
def configured_google_oauth() -> Generator[None, None, None]:
    settings = get_settings()
    original = {
        "oauth_google_client_id": settings.oauth_google_client_id,
        "oauth_google_client_secret": settings.oauth_google_client_secret,
        "oauth_google_redirect_uri": settings.oauth_google_redirect_uri,
        "oauth_frontend_callback_url": settings.oauth_frontend_callback_url,
    }
    settings.oauth_google_client_id = "google-client-id.apps.googleusercontent.com"
    settings.oauth_google_client_secret = "google-client-secret"
    settings.oauth_google_redirect_uri = "http://localhost:8000/api/v1/auth/oauth/google/callback"
    settings.oauth_frontend_callback_url = "http://localhost:3000/auth/oauth/callback"
    try:
        yield
    finally:
        for k, v in original.items():
            setattr(settings, k, v)


def _qv(url: str, key: str) -> str:
    """Extract a parameter from either the query string or the fragment.

    The backend uses URL fragments (#) for tokens/errors to prevent leakage
    into server logs and Referer headers, so we must check both locations.
    """
    # Check query string first
    v = parse_qs(urlparse(url).query).get(key, [])
    if v:
        return v[0]
    # Check fragment — format is key=value&key2=value2
    parsed = urlparse(url)
    fragment = parsed.fragment
    if fragment:
        # Handle both ? and # prefixed fragments from test clients
        if fragment.startswith("?") or fragment.startswith("#"):
            fragment = fragment[1:]
        fv = parse_qs(fragment).get(key, [])
        if fv:
            return fv[0]
    return ""


def _decode_nonce(state: str) -> str:
    s = get_settings()
    return str(
        jwt.decode(
            state, s.jwt_secret_key,
            algorithms=[s.jwt_algorithm], issuer=s.jwt_issuer,
        ).get("nonce", "")
    )


async def _auth_google(ac: AsyncClient) -> tuple[str, str]:
    r = await ac.get(
        "/api/v1/auth/oauth/google/authorize",
        params={"return_to": "http://localhost:3000/auth/oauth/callback?next=%2Fdashboard"},
    )
    assert r.status_code == 200
    url = r.json()["authorization_url"]
    st = _qv(url, "state")
    assert st
    return url, st


@pytest.mark.asyncio
async def test_oauth_authorize_reports_missing_google_configuration(
    api_client: AsyncClient,
) -> None:
    s = get_settings()
    orig = {
        k: getattr(s, k)
        for k in ("oauth_google_client_id", "oauth_google_client_secret", "oauth_google_redirect_uri")
    }
    for k in orig:
        setattr(s, k, None)
    try:
        r = await api_client.get("/api/v1/auth/oauth/google/authorize")
        assert r.status_code == 503
        d = r.json().get("detail", {})
        assert d.get("code") == "oauth_provider_not_configured"
    finally:
        for k, v in orig.items():
            setattr(s, k, v)


@pytest.mark.asyncio
async def test_oauth_google_callback_success_returns_valid_backend_jwt(
    api_client: AsyncClient,
    monkeypatch: pytest.MonkeyPatch,
    configured_google_oauth: None,
) -> None:
    _, state = await _auth_google(api_client)
    nonce = _decode_nonce(state)
    s = get_settings()
    orig_post = httpx.AsyncClient.post
    orig_get = httpx.AsyncClient.get

    id_token = jwt.encode(
        {
            "iss": "accounts.google.com",
            "sub": "google-subject-123",
            "email": "prod.user@example.com",
            "aud": s.oauth_google_client_id,
            "nonce": nonce,
            "iat": int(datetime.now(timezone.utc).timestamp()),
            "exp": int((datetime.now(timezone.utc) + timedelta(minutes=10)).timestamp()),
        },
        _test_private_key,
        algorithm="RS256",
        headers={"kid": _test_kid},
    )

    async def fp(*a, **kw):  # type: ignore[no-untyped-def]
        u = str(a[1]) if len(a) >= 2 else str(kw.get("url", ""))
        if u == s.oauth_google_token_url:
            return httpx.Response(
                200,
                request=httpx.Request("POST", u),
                json={"access_token": "gat", "id_token": id_token, "token_type": "Bearer"},
            )
        return await orig_post(*a, **kw)

    async def fg(*a, **kw):  # type: ignore[no-untyped-def]
        u = str(a[1]) if len(a) >= 2 else str(kw.get("url", ""))
        if "googleapis.com/oauth2/v3/certs" in u:
            return httpx.Response(200, request=httpx.Request("GET", u), json=_test_jwks())
        if u == s.oauth_google_userinfo_url:
            raise AssertionError("userinfo not expected")
        return await orig_get(*a, **kw)

    monkeypatch.setattr(httpx.AsyncClient, "post", fp)
    monkeypatch.setattr(httpx.AsyncClient, "get", fg)

    cb = await api_client.get(
        "/api/v1/auth/oauth/google/callback",
        params={"state": state, "code": "auth-code"},
        follow_redirects=False,
    )
    assert cb.status_code == 307
    loc = cb.headers["location"]
    assert "access_token=" in loc
    at = _qv(loc, "access_token")
    rt = _qv(loc, "refresh_token")
    assert at and rt
    c = jwt.decode(at, s.jwt_secret_key, algorithms=[s.jwt_algorithm], issuer=s.jwt_issuer)
    assert c["email"] == "prod.user@example.com" and c["type"] == "access"


@pytest.mark.asyncio
async def test_oauth_google_callback_handles_invalid_grant(
    api_client: AsyncClient,
    monkeypatch: pytest.MonkeyPatch,
    configured_google_oauth: None,
) -> None:
    _, state = await _auth_google(api_client)
    s = get_settings()
    op = httpx.AsyncClient.post

    async def fp(*a, **kw):  # type: ignore[no-untyped-def]
        u = str(a[1]) if len(a) >= 2 else str(kw.get("url", ""))
        if u == s.oauth_google_token_url:
            return httpx.Response(
                400, request=httpx.Request("POST", u),
                json={"error": "invalid_grant", "error_description": "expired"},
            )
        return await op(*a, **kw)

    monkeypatch.setattr(httpx.AsyncClient, "post", fp)
    cb = await api_client.get(
        "/api/v1/auth/oauth/google/callback",
        params={"state": state, "code": "ac"},
        follow_redirects=False,
    )
    assert cb.status_code == 307
    assert _qv(cb.headers["location"], "oauth_error_code") == "oauth_invalid_grant"


@pytest.mark.asyncio
async def test_oauth_google_callback_handles_token_exchange_timeout(
    api_client: AsyncClient,
    monkeypatch: pytest.MonkeyPatch,
    configured_google_oauth: None,
) -> None:
    _, state = await _auth_google(api_client)
    s = get_settings()
    op = httpx.AsyncClient.post

    async def fp(*a, **kw):  # type: ignore[no-untyped-def]
        u = str(a[1]) if len(a) >= 2 else str(kw.get("url", ""))
        if u == s.oauth_google_token_url:
            raise httpx.ReadTimeout("timeout")
        return await op(*a, **kw)

    monkeypatch.setattr(httpx.AsyncClient, "post", fp)
    cb = await api_client.get(
        "/api/v1/auth/oauth/google/callback",
        params={"state": state, "code": "ac"},
        follow_redirects=False,
    )
    assert cb.status_code == 307
    assert _qv(cb.headers["location"], "oauth_error_code") == "oauth_token_timeout"


@pytest.mark.asyncio
async def test_oauth_google_callback_rejects_state_provider_mismatch(
    api_client: AsyncClient,
    configured_google_oauth: None,
) -> None:
    s = get_settings()
    now = datetime.now(timezone.utc)
    fs = jwt.encode(
        {
            "iss": s.jwt_issuer,
            "type": "oauth_state",
            "provider": "apple",
            "return_to": "http://localhost:3000/auth/oauth/callback",
            "nonce": "mismatch",
            "iat": int(now.timestamp()),
            "exp": now + timedelta(minutes=5),
        },
        s.jwt_secret_key,
        algorithm=s.jwt_algorithm,
    )
    cb = await api_client.get(
        "/api/v1/auth/oauth/google/callback",
        params={"state": fs, "code": "ac"},
        follow_redirects=False,
    )
    assert cb.status_code == 307
    assert _qv(cb.headers["location"], "oauth_error_code") == "oauth_state_provider_mismatch"
