"""Real-time MQTT sensor data subscriber and connection manager.

Provides persistent MQTT connection with automatic reconnection,
message parsing, and distribution to WebSocket clients.

Usage:
    from app.services.mqtt_sensor_service import mqtt_manager

    # In FastAPI startup:
    await mqtt_manager.start()

    # In FastAPI shutdown:
    await mqtt_manager.stop()
"""

from __future__ import annotations

import json
import logging
import math
import threading
import time
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from collections.abc import Callable
from datetime import UTC, datetime
from typing import Any
from urllib.parse import urlparse

logger = logging.getLogger(__name__)

# Try importing paho-mqtt; gracefully degrade if not installed
try:
    import paho.mqtt.client as mqtt  

    HAS_PAHO = True
except ImportError:
    HAS_PAHO = False
    logger.warning("paho-mqtt not installed — MQTT sensor integration unavailable")


# ── Sensor data models ──────────────────────────────────────────────

class SensorReading:
    """Parsed sensor reading from MQTT message."""

    __slots__ = (
        "sensor_id", "timestamp", "temperature_c", "relative_humidity_pct",
        "chloride_deposition_mg_m2_day", "wind_speed_ms", "rainfall_mm_hr",
        "corrosion_rate_mm_yr", "iso_category", "raw_payload",
    )

    def __init__(
        self,
        sensor_id: str,
        timestamp: str,
        temperature_c: float,
        relative_humidity_pct: float,
        chloride_deposition_mg_m2_day: float,
        wind_speed_ms: float = 0.0,
        rainfall_mm_hr: float = 0.0,
        corrosion_rate_mm_yr: float = 0.0,
        iso_category: str = "C2",
        raw_payload: dict | None = None,
    ) -> None:
        self.sensor_id = sensor_id
        self.timestamp = timestamp
        self.temperature_c = temperature_c
        self.relative_humidity_pct = relative_humidity_pct
        self.chloride_deposition_mg_m2_day = chloride_deposition_mg_m2_day
        self.wind_speed_ms = wind_speed_ms
        self.rainfall_mm_hr = rainfall_mm_hr
        self.corrosion_rate_mm_yr = corrosion_rate_mm_yr
        self.iso_category = iso_category
        self.raw_payload = raw_payload or {}

    def to_dict(self) -> dict[str, Any]:
        return {
            "sensor_id": self.sensor_id,
            "timestamp": self.timestamp,
            "readings": {
                "temperature_c": self.temperature_c,
                "relative_humidity_pct": self.relative_humidity_pct,
                "chloride_deposition_mg_m2_day": self.chloride_deposition_mg_m2_day,
                "wind_speed_ms": self.wind_speed_ms,
                "rainfall_mm_hr": self.rainfall_mm_hr,
            },
            "computed": {
                "corrosion_rate_mm_yr": self.corrosion_rate_mm_yr,
                "iso_category": self.iso_category,
                "risk_score": min(100, int(self.corrosion_rate_mm_yr * 1200)),
            },
        }


# ── ISO 9223 corrosion rate computation ────────────────────────────

# Material base rates (mm/yr) at C4 environment for 20°C reference
MATERIAL_BASE_RATES: dict[str, float] = {
    "carbon_steel": 0.0625,
    "alloy_steel": 0.0580,
    "weathering_steel": 0.0300,
    "stainless": 0.0010,
    "martensitic": 0.0200,
    "ferritic": 0.0080,
    "duplex": 0.0003,
    "super_duplex": 0.0002,
    "super_austenitic": 0.0003,
    "aluminum": 0.0150,
    "copper": 0.0080,
    "nickel": 0.0008,
    "titanium": 0.0001,
    "zirconium": 0.0002,
    "magnesium": 0.0800,
    "cast_iron": 0.0500,
    "galvanized_steel": 0.0350,
    "concrete": 0.0120,
    "precipitation_harden": 0.0006,
}

# Temperature-dependent Arrhenius coefficients per material family
# k = A * exp(-Ea / RT) where Ea is activation energy in kJ/mol
ARRHENIUS_COEFFICIENTS: dict[str, dict[str, float]] = {
    "carbon_steel": {"A": 1.2e8, "Ea_kJ_mol": 40.0, "T_ref": 293.15},
    "alloy_steel": {"A": 1.1e8, "Ea_kJ_mol": 39.0, "T_ref": 293.15},
    "weathering_steel": {"A": 8.0e7, "Ea_kJ_mol": 35.0, "T_ref": 293.15},
    "stainless": {"A": 5.0e6, "Ea_kJ_mol": 35.0, "T_ref": 293.15},
    "martensitic": {"A": 6.0e7, "Ea_kJ_mol": 38.0, "T_ref": 293.15},
    "ferritic": {"A": 4.0e6, "Ea_kJ_mol": 35.0, "T_ref": 293.15},
    "duplex": {"A": 2.0e6, "Ea_kJ_mol": 30.0, "T_ref": 293.15},
    "super_duplex": {"A": 1.5e6, "Ea_kJ_mol": 28.0, "T_ref": 293.15},
    "super_austenitic": {"A": 2.0e6, "Ea_kJ_mol": 29.0, "T_ref": 293.15},
    "aluminum": {"A": 8.0e7, "Ea_kJ_mol": 45.0, "T_ref": 293.15},
    "copper": {"A": 2.0e7, "Ea_kJ_mol": 38.0, "T_ref": 293.15},
    "nickel": {"A": 3.0e6, "Ea_kJ_mol": 28.0, "T_ref": 293.15},
    "titanium": {"A": 1.0e5, "Ea_kJ_mol": 30.0, "T_ref": 293.15},
    "zirconium": {"A": 1.2e6, "Ea_kJ_mol": 28.0, "T_ref": 293.15},
    "magnesium": {"A": 2.0e9, "Ea_kJ_mol": 50.0, "T_ref": 293.15},
    "cast_iron": {"A": 1.0e8, "Ea_kJ_mol": 41.0, "T_ref": 293.15},
    "galvanized_steel": {"A": 6.0e7, "Ea_kJ_mol": 42.0, "T_ref": 293.15},
}

# Universal gas constant
R_GAS = 8.314e-3  # kJ/(mol·K)


def compute_corrosion_rate(
    temperature_c: float,
    humidity_pct: float,
    chloride_mg_m2_day: float,
    material_type: str = "carbon_steel",
    so2_ug_m3: float = 12.0,
) -> float:
    """Compute corrosion rate using ISO 9223 dose-response methodology.

    Steps:
    1. Arrhenius temperature acceleration
    2. Time-of-wetness estimation from humidity
    3. Chloride deposition category mapping
    4. SO2 deposition category mapping
    5. Combined dose-response per ISO 9223 Clause 8

    Args:
        temperature_c: Ambient temperature (°C)
        humidity_pct: Relative humidity (%)
        chloride_mg_m2_day: Chloride deposition (mg/m²/day)
        material_type: Material key from MATERIAL_BASE_RATES
        so2_ug_m3: SO2 deposition (μg/m³)

    Returns:
        Corrosion rate in mm/yr
    """
    t_k = temperature_c + 273.15

    # Step 1: Arrhenius temperature factor
    arrh = ARRHENIUS_COEFFICIENTS.get(material_type, ARRHENIUS_COEFFICIENTS["carbon_steel"])
    temp_factor = math.exp(arrh["Ea_kJ_mol"] / R_GAS * (1 / arrh["T_ref"] - 1 / t_k))

    # Step 2: Time-of-wetness (TOW) estimation per ISO 9223
    if humidity_pct < 40:
        tow_fraction = 0.0
    elif humidity_pct < 60:
        tow_fraction = (humidity_pct - 40) / 20 * 0.15
    elif humidity_pct < 80:
        tow_fraction = 0.15 + (humidity_pct - 60) / 20 * 0.55
    else:
        tow_fraction = 0.70 + (humidity_pct - 80) / 20 * 0.30
    tow_fraction = min(1.0, max(0.0, tow_fraction))

    # Step 3: Chloride deposition category (ISO 9223 Table 2)
    if chloride_mg_m2_day < 5:
        cl_factor = 0.3
    elif chloride_mg_m2_day < 20:
        cl_factor = 0.5
    elif chloride_mg_m2_day < 60:
        cl_factor = 0.7
    elif chloride_mg_m2_day < 300:
        cl_factor = 1.0
    elif chloride_mg_m2_day < 1500:
        cl_factor = 1.3
    else:
        cl_factor = 1.6

    # Step 4: SO2 deposition category (ISO 9223 Table 3)
    if so2_ug_m3 < 12:
        so2_factor = 0.5
    elif so2_ug_m3 < 40:
        so2_factor = 0.7
    elif so2_ug_m3 < 90:
        so2_factor = 0.9
    elif so2_ug_m3 < 250:
        so2_factor = 1.0
    elif so2_ug_m3 < 800:
        so2_factor = 1.2
    else:
        so2_factor = 1.5

    # Step 5: Combined dose-response
    base_rate = MATERIAL_BASE_RATES.get(material_type, MATERIAL_BASE_RATES["carbon_steel"])
    rate = base_rate * temp_factor * tow_fraction * cl_factor * so2_factor

    return round(max(0.0001, min(1.0, rate)), 6)


def classify_iso_category(corrosion_rate_mm_yr: float) -> str:
    """Map corrosion rate to ISO 9223 corrosivity category (carbon steel)."""
    rate_um = corrosion_rate_mm_yr * 1000
    if rate_um <= 1.3:
        return "C1"
    elif rate_um <= 25:
        return "C2"
    elif rate_um <= 50:
        return "C3"
    elif rate_um <= 80:
        return "C4"
    elif rate_um <= 200:
        return "C5"
    else:
        return "CX"


# ── MQTT Message Parser ────────────────────────────────────────────

def parse_mqtt_sensor_message(
    payload: dict[str, Any],
    topic: str = "",
) -> SensorReading | None:
    """Parse an MQTT message payload into a SensorReading.

    Supports multiple payload formats:
    - Standard PCM format: {"sensor_id": "...", "temperature_c": ..., "humidity_pct": ...}
    - Generic IoT format: {"device": "...", "temp": ..., "hum": ...}
    - Raw value format: {"value": 25.3, "unit": "celsius"}

    Returns None if payload cannot be parsed.
    """
    try:
        sensor_id = str(
            payload.get("sensor_id")
            or payload.get("device_id")
            or payload.get("device")
            or payload.get("id")
            or topic.replace("/", "-").lstrip("-")
            or "unknown-sensor"
        )

        # Extract temperature (required)
        temp = None
        for key in ("temperature_c", "temperature", "temp", "temp_c", "t"):
            if key in payload:
                temp = float(payload[key])
                break
        if temp is None:
            return None

        # Extract humidity (required)
        humidity = None
        for key in ("relative_humidity_pct", "humidity_pct", "humidity", "rh", "rh_pct", "h"):
            if key in payload:
                humidity = float(payload[key])
                break
        if humidity is None:
            return None

        # Extract optional fields with defaults
        chloride = 0.0
        for key in ("chloride_deposition_mg_m2_day", "chloride", "cl_deposition", "cl"):
            if key in payload:
                chloride = float(payload[key])
                break

        wind = 0.0
        for key in ("wind_speed_ms", "wind_speed", "wind", "ws"):
            if key in payload:
                wind = float(payload[key])
                break

        rainfall = 0.0
        for key in ("rainfall_mm_hr", "rainfall", "rain", "precip"):
            if key in payload:
                rainfall = float(payload[key])
                break

        so2 = 12.0
        for key in ("so2_ug_m3", "so2", "so2_conc"):
            if key in payload:
                so2 = float(payload[key])
                break

        material_type = str(payload.get("material_type", "carbon_steel"))

        corrosion_rate = compute_corrosion_rate(
            temperature_c=temp,
            humidity_pct=humidity,
            chloride_mg_m2_day=chloride,
            material_type=material_type,
            so2_ug_m3=so2,
        )

        return SensorReading(
            sensor_id=sensor_id,
            timestamp=payload.get("timestamp", datetime.now(UTC).isoformat()),
            temperature_c=round(temp, 2),
            relative_humidity_pct=round(humidity, 1),
            chloride_deposition_mg_m2_day=round(chloride, 1),
            wind_speed_ms=round(wind, 1),
            rainfall_mm_hr=round(rainfall, 1),
            corrosion_rate_mm_yr=corrosion_rate,
            iso_category=classify_iso_category(corrosion_rate),
            raw_payload=payload,
        )
    except (ValueError, TypeError, KeyError) as exc:
        logger.debug("Failed to parse MQTT sensor message: %s", exc)
        return None


# ── MQTT Connection Manager ────────────────────────────────────────

class MQTTSensorManager:
    """Persistent MQTT connection manager with auto-reconnect.

    Manages:
    - Connection lifecycle (start/stop/reconnect)
    - Message parsing and distribution
    - Subscriber callback registration
    - Connection health monitoring
    - Thread-safe message buffer
    """

    def __init__(self) -> None:
        self._client: Any | None = None
        self._connected = False
        self._running = False
        self._subscribers: list[Callable[[SensorReading], None]] = []
        self._ws_subscribers: list[Callable[[dict[str, Any]], None]] = []
        self._last_message_time: float = 0.0
        self._message_count: int = 0
        self._error_count: int = 0
        self._reconnect_delay = 5.0
        self._max_reconnect_delay = 60.0
        self._topic: str = ""
        # Thread-safe buffer for MQTT messages (paho calls from its own thread)
        self._buffer_lock = threading.Lock()
        self._message_buffer: list[dict] = []
        self._buffer_max_size = 50

    @property
    def is_connected(self) -> bool:
        return self._connected

    @property
    def health(self) -> dict[str, Any]:
        return {
            "connected": self._connected,
            "running": self._running,
            "topic": self._topic,
            "message_count": self._message_count,
            "error_count": self._error_count,
            "last_message_age_s": (
                round(time.time() - self._last_message_time, 1)
                if self._last_message_time > 0
                else None
            ),
            "subscriber_count": len(self._subscribers) + len(self._ws_subscribers),
            "buffer_size": len(self._message_buffer),
        }

    @property
    def latest_message(self) -> dict | None:
        """Get the most recent MQTT message (thread-safe)."""
        with self._buffer_lock:
            return self._message_buffer[-1] if self._message_buffer else None

    @property
    def recent_messages(self) -> list[dict]:
        """Get the last 5 MQTT messages (thread-safe)."""
        with self._buffer_lock:
            return list(self._message_buffer[-5:])

    def on_sensor_reading(self, callback: Callable[[SensorReading], None]) -> None:
        """Register a callback for new sensor readings."""
        self._subscribers.append(callback)

    def on_raw_message(self, callback: Callable[[dict[str, Any]], None]) -> None:
        """Register a callback for raw parsed messages (for WebSocket broadcast)."""
        self._ws_subscribers.append(callback)

    def start(
        self,
        broker_url: str,
        topic: str,
        username: str | None = None,
        password: str | None = None,
        tls_enabled: bool = False,
    ) -> None:
        """Start the MQTT connection in background thread."""
        if not HAS_PAHO:
            logger.error("Cannot start MQTT: paho-mqtt not installed")
            return

        if self._running:
            logger.warning("MQTT manager already running")
            return

        self._topic = topic
        self._running = True

        parsed = urlparse(broker_url)
        host = parsed.hostname or "localhost"
        port = parsed.port or (8883 if tls_enabled or parsed.scheme in {"mqtts", "ssl"} else 1883)

        self._client = mqtt.Client(
            client_id=f"pcm-sensor-{int(time.time())}",
            protocol=mqtt.MQTTv5,
        )

        if username:
            self._client.username_pw_set(username, password)
        if tls_enabled:
            self._client.tls_set()

        self._client.on_connect = self._on_connect
        self._client.on_disconnect = self._on_disconnect
        self._client.on_message = self._on_message

        try:
            self._client.connect(host, port, keepalive=60)
            self._client.loop_start()
            logger.info("MQTT client connecting to %s:%d topic=%s", host, port, topic)
        except Exception as exc:
            logger.error("MQTT connection failed: %s", exc)
            self._running = False
            self._error_count += 1

    def stop(self) -> None:
        """Stop the MQTT connection gracefully."""
        self._running = False
        if self._client:
            try:
                self._client.loop_stop()
                self._client.disconnect()
            except Exception:  # nosec B110
                pass
            self._client = None
        self._connected = False
        logger.info("MQTT manager stopped")

    def _on_connect(self, client: Any, userdata: Any, flags: Any, rc: Any, properties: Any = None) -> None:
        """Handle MQTT connection event."""
        if rc == 0:
            self._connected = True
            self._reconnect_delay = 5.0
            client.subscribe(self._topic)
            logger.info("MQTT connected, subscribed to %s", self._topic)
        else:
            self._connected = False
            self._error_count += 1
            logger.error("MQTT connection failed with code: %s", rc)

    def _on_disconnect(self, client: Any, userdata: Any, rc: Any, properties: Any = None) -> None:
        """Handle MQTT disconnection with auto-reconnect."""
        self._connected = False
        if self._running and rc != 0:
            self._error_count += 1
            logger.warning("MQTT disconnected (rc=%s), reconnecting in %.1fs", rc, self._reconnect_delay)
            if self._reconnect_delay < self._max_reconnect_delay:
                self._reconnect_delay = min(self._reconnect_delay * 2, self._max_reconnect_delay)

    def _on_message(self, client: Any, userdata: Any, msg: Any) -> None:
        """Handle incoming MQTT message (called from paho's network thread)."""
        try:
            payload_bytes = msg.payload
            payload = json.loads(payload_bytes.decode("utf-8"))
        except (json.JSONDecodeError, UnicodeDecodeError):
            logger.debug("Non-JSON MQTT message on topic %s", msg.topic)
            return

        if not isinstance(payload, dict):
            return

        self._last_message_time = time.time()
        self._message_count += 1

        # Parse into SensorReading
        reading = parse_mqtt_sensor_message(payload, topic=msg.topic)
        if reading is None:
            return

        # Thread-safe buffer update
        reading_dict = reading.to_dict()
        with self._buffer_lock:
            self._message_buffer.append(reading_dict)
            if len(self._message_buffer) > self._buffer_max_size:
                self._message_buffer.pop(0)

        # Notify subscribers (from paho thread — safe for sync callbacks)
        for callback in self._subscribers:
            try:
                callback(reading)
            except Exception as exc:
                logger.error("Sensor reading callback error: %s", exc)

        # Notify WebSocket subscribers
        for callback in self._ws_subscribers:
            try:
                callback(reading_dict)
            except Exception as exc:
                logger.error("WebSocket subscriber callback error: %s", exc)


# ── Singleton ──────────────────────────────────────────────────────

mqtt_manager = MQTTSensorManager()
