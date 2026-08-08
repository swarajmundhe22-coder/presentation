from __future__ import annotations

import hashlib
import hmac
from datetime import UTC, datetime
from time import monotonic
from typing import Any

import httpx

from app.core.config import get_settings
from app.core.resilience import get_resilience_controller


class SatelliteProviderClientService:
    # Circuit breaker path for monitoring
    CIRCUIT_PATH = "/api/v1/satellite"

    def __init__(self) -> None:
        self.settings = get_settings()
        self._resilience = get_resilience_controller()

    async def fetch_imagery(self, *, provider: str, region: str) -> dict[str, Any]:
        base_url = self.settings.satellite_provider_base_url
        if not base_url:
            if self.settings.satellite_provider_mock_mode:
                self._log_warning("No satellite provider base_url configured; returning simulated response.")
                return self._mock_provider_response(provider=provider, region=region)
            raise ValueError(
                "Satellite provider base_url is not configured and mock mode is disabled. "
                "Set SATELLITE_PROVIDER_BASE_URL or enable SATELLITE_PROVIDER_MOCK_MODE=true to proceed."
            )

        # Circuit breaker check before external API call
        allowed, reason = self._resilience.admit(path=self.CIRCUIT_PATH)
        if not allowed:
            if self.settings.satellite_provider_mock_mode:
                self._log_warning(f"Circuit breaker open for satellite provider; falling back to mock. Reason: {reason}")
                return self._mock_provider_response(provider=provider, region=region)
            raise RuntimeError(
                f"Satellite provider is temporarily unavailable (circuit breaker open). Reason: {reason}. "
                "Enable SATELLITE_PROVIDER_MOCK_MODE=true for offline operation."
            )

        timestamp = datetime.now(UTC).isoformat()
        signature_payload = f"{provider}:{region}:{timestamp}".encode("utf-8")

        signature = ""
        if self.settings.satellite_provider_hmac_secret:
            signature = hmac.new(
                self.settings.satellite_provider_hmac_secret.encode("utf-8"),
                signature_payload,
                hashlib.sha256,
            ).hexdigest()

        headers = {
            "X-OnLooker-Provider": provider,
            "X-OnLooker-Timestamp": timestamp,
            "X-OnLooker-Signature": signature,
            "Content-Type": "application/json",
        }
        if self.settings.satellite_provider_api_key:
            headers["Authorization"] = f"Bearer {self.settings.satellite_provider_api_key}"

        try:
            start = monotonic()
            async with httpx.AsyncClient(timeout=float(self.settings.satellite_provider_timeout_seconds)) as client:
                response = await client.post(
                    f"{base_url.rstrip('/')}/providers/{provider}/imagery/sync",
                    json={"region": region},
                    headers=headers,
                )
            latency_ms = (monotonic() - start) * 1000

            if response.status_code >= 400:
                self._resilience.release(
                    path=self.CIRCUIT_PATH,
                    status_code=response.status_code,
                    latency_ms=latency_ms,
                )
                raise ValueError(f"Satellite provider request failed: {response.status_code}")

            self._resilience.release(
                path=self.CIRCUIT_PATH,
                status_code=response.status_code,
                latency_ms=latency_ms,
            )

            payload = response.json()
            if not isinstance(payload, dict):
                raise ValueError("Satellite provider response must be an object")
            return payload
        except httpx.TimeoutException:
            self._resilience.release(
                path=self.CIRCUIT_PATH,
                status_code=504,
                latency_ms=float(self.settings.satellite_provider_timeout_seconds) * 1000,
            )
            if self.settings.satellite_provider_mock_mode:
                self._log_warning("Satellite provider timed out; falling back to mock response.")
                return self._mock_provider_response(provider=provider, region=region)
            raise RuntimeError(
                f"Satellite provider request timed out after {self.settings.satellite_provider_timeout_seconds}s"
            ) from None

    @staticmethod
    def _log_warning(message: str) -> None:
        import logging
        logging.getLogger("pcm.satellite").warning(message)

    @staticmethod
    def _mock_provider_response(*, provider: str, region: str) -> dict[str, Any]:
        digest = hashlib.sha256(f"{provider}:{region}".encode("utf-8")).hexdigest()
        seed = int(digest[:6], 16)
        severity_index = round(min(1.0, ((seed % 800) / 1000) + 0.15), 3)
        return {
            "provider": provider,
            "region": region,
            "severity_index": severity_index,
            "frames": [
                {"frame_id": f"{provider}-a", "cloud_pct": (seed % 40) + 10, "quality": "high"},
                {"frame_id": f"{provider}-b", "cloud_pct": (seed % 35) + 15, "quality": "medium"},
            ],
        }
