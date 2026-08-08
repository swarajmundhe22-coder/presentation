"""PREDICTIVE CORROSION MODELING - Report History Database"""
from __future__ import annotations
import hashlib, json, os, sqlite3, uuid
from datetime import datetime, timezone

DB_PATH = os.environ.get("REPORT_DB_PATH", "report_history.db")

def _utcnow() -> str:
    return datetime.now(timezone.utc).isoformat()

def get_connection(db_path: str | None = None) -> sqlite3.Connection:
    path = db_path or DB_PATH
    conn = sqlite3.connect(path)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA foreign_keys=ON")
    return conn

def init_db(db_path: str | None = None) -> None:
    conn = get_connection(db_path)
    conn.executescript("""
        CREATE TABLE IF NOT EXISTS reports (
            id TEXT PRIMARY KEY, report_id TEXT NOT NULL UNIQUE,
            asset_name TEXT NOT NULL, location TEXT NOT NULL,
            classification TEXT NOT NULL, risk_score REAL NOT NULL,
            health_index REAL NOT NULL, remaining_life TEXT NOT NULL,
            confidence REAL NOT NULL, iso_category TEXT NOT NULL,
            doc_hash TEXT NOT NULL, input_json TEXT NOT NULL,
            pdf_path TEXT, pdf_size_bytes INTEGER,
            status TEXT NOT NULL DEFAULT 'generated',
            generated_at TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_r_rid ON reports(report_id);
        CREATE INDEX IF NOT EXISTS idx_r_gen ON reports(generated_at);
        CREATE INDEX IF NOT EXISTS idx_r_cls ON reports(classification);
        CREATE TABLE IF NOT EXISTS sensor_readings (
            id TEXT PRIMARY KEY, sensor_id TEXT NOT NULL,
            sensor_type TEXT NOT NULL, value REAL NOT NULL, unit TEXT NOT NULL,
            location TEXT, metadata_json TEXT DEFAULT '{}',
            recorded_at TEXT NOT NULL, received_at TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_s_sid ON sensor_readings(sensor_id);
        CREATE INDEX IF NOT EXISTS idx_s_type ON sensor_readings(sensor_type);
        CREATE INDEX IF NOT EXISTS idx_s_rec ON sensor_readings(recorded_at);
        CREATE TABLE IF NOT EXISTS pdf_cache (
            id TEXT PRIMARY KEY,
            cache_key TEXT NOT NULL UNIQUE,
            report_id TEXT,
            file_path TEXT NOT NULL,
            file_size_bytes INTEGER NOT NULL,
            content_hash TEXT NOT NULL,
            generated_at TEXT NOT NULL,
            expires_at TEXT NOT NULL,
            access_count INTEGER DEFAULT 0,
            last_accessed_at TEXT,
            input_json TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_pc_key ON pdf_cache(cache_key);
        CREATE INDEX IF NOT EXISTS idx_pc_rid ON pdf_cache(report_id);
        CREATE INDEX IF NOT EXISTS idx_pc_exp ON pdf_cache(expires_at);
        CREATE TABLE IF NOT EXISTS metrics_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            total_requests INTEGER NOT NULL,
            total_errors INTEGER NOT NULL,
            avg_latency_ms REAL NOT NULL,
            p50_latency_ms REAL NOT NULL,
            p95_latency_ms REAL NOT NULL,
            p99_latency_ms REAL NOT NULL,
            requests_per_second REAL NOT NULL,
            uptime_seconds REAL NOT NULL,
            recorded_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            email TEXT NOT NULL UNIQUE,
            name TEXT NOT NULL,
            password_hash TEXT NOT NULL,
            role TEXT NOT NULL DEFAULT 'user',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_u_email ON users(email);
    """)
    conn.commit(); conn.close()

def insert_report(rd: dict, pdf_path: str | None = None, pdf_size: int | None = None, db_path: str | None = None) -> dict:
    now = _utcnow()
    rid = rd.get("report_id", f"sim-{int(datetime.now(timezone.utc).timestamp()*1000)}")
    dh = rd.get("doc_hash") or hashlib.sha256(f"{rid}{now}".encode()).hexdigest()[:16].upper()
    r = {"id": str(uuid.uuid4()), "report_id": rid,
         "asset_name": rd.get("asset", "Unknown"), "location": rd.get("location", "Unknown"),
         "classification": rd.get("classification", "UNKNOWN"),
         "risk_score": rd.get("risk_score", 0), "health_index": rd.get("health_index", 0),
         "remaining_life": rd.get("remaining_life", "N/A"), "confidence": rd.get("confidence", 0),
         "iso_category": rd.get("iso_category", "N/A"), "doc_hash": dh,
         "input_json": json.dumps(rd, default=str), "pdf_path": pdf_path,
         "pdf_size_bytes": pdf_size, "status": "generated",
         "generated_at": now, "created_at": now, "updated_at": now}
    conn = get_connection(db_path)
    conn.execute("INSERT INTO reports (id,report_id,asset_name,location,classification,risk_score,health_index,remaining_life,confidence,iso_category,doc_hash,input_json,pdf_path,pdf_size_bytes,status,generated_at,created_at,updated_at) VALUES (:id,:report_id,:asset_name,:location,:classification,:risk_score,:health_index,:remaining_life,:confidence,:iso_category,:doc_hash,:input_json,:pdf_path,:pdf_size_bytes,:status,:generated_at,:created_at,:updated_at)", r)
    conn.commit(); conn.close()
    return r

def get_report(report_id: str, db_path: str | None = None) -> dict | None:
    conn = get_connection(db_path)
    row = conn.execute("SELECT * FROM reports WHERE report_id=?", (report_id,)).fetchone()
    conn.close(); return dict(row) if row else None

def list_reports(page: int = 1, page_size: int = 25, asset_filter: str | None = None,
                 classification_filter: str | None = None, sort_by: str = "generated_at",
                 sort_order: str = "DESC", db_path: str | None = None) -> dict:
    conn = get_connection(db_path)
    w, p = [], []
    if asset_filter: w.append("asset_name LIKE ?"); p.append(f"%{asset_filter}%")
    if classification_filter: w.append("classification=?"); p.append(classification_filter.upper())
    ws = " AND ".join(w) if w else "1=1"
    sb = sort_by if sort_by in {"generated_at","created_at","risk_score","asset_name"} else "generated_at"
    sd = "DESC" if sort_order.upper()=="DESC" else "ASC"
    total = conn.execute(f"SELECT COUNT(*) as t FROM reports WHERE {ws}", p).fetchone()["t"]
    off = (page-1)*page_size
    rows = conn.execute(f"SELECT * FROM reports WHERE {ws} ORDER BY {sb} {sd} LIMIT ? OFFSET ?", p+[page_size,off]).fetchall()
    conn.close()
    return {"reports":[dict(r) for r in rows],"total":total,"page":page,"page_size":page_size,"total_pages":max(1,-(-total//page_size))}

def delete_report(report_id: str, db_path: str | None = None) -> bool:
    conn = get_connection(db_path)
    c = conn.execute("DELETE FROM reports WHERE report_id=?", (report_id,))
    conn.commit(); d = c.rowcount > 0; conn.close(); return d

def get_report_stats(db_path: str | None = None) -> dict:
    conn = get_connection(db_path)
    s = {"total_reports": conn.execute("SELECT COUNT(*) as c FROM reports").fetchone()["c"]}
    s["avg_risk"] = round(conn.execute("SELECT AVG(risk_score) as v FROM reports").fetchone()["v"] or 0, 2)
    rows = conn.execute("SELECT classification, COUNT(*) as c FROM reports GROUP BY classification").fetchall()
    s["by_class"] = {r["classification"]: r["c"] for r in rows}
    conn.close(); return s

def insert_sensor_reading(sensor_id: str, sensor_type: str, value: float, unit: str,
                          location: str | None = None, recorded_at: str | None = None,
                          db_path: str | None = None) -> dict:
    now = _utcnow()
    r = {"id": str(uuid.uuid4()), "sensor_id": sensor_id, "sensor_type": sensor_type,
         "value": value, "unit": unit, "location": location, "metadata_json": "{}",
         "recorded_at": recorded_at or now, "received_at": now}
    conn = get_connection(db_path)
    conn.execute("INSERT INTO sensor_readings (id,sensor_id,sensor_type,value,unit,location,metadata_json,recorded_at,received_at) VALUES (:id,:sensor_id,:sensor_type,:value,:unit,:location,:metadata_json,:recorded_at,:received_at)", r)
    conn.commit(); conn.close(); return r

def get_recent_readings(sensor_type: str | None = None, limit: int = 100, db_path: str | None = None) -> list[dict]:
    conn = get_connection(db_path)
    if sensor_type:
        rows = conn.execute("SELECT * FROM sensor_readings WHERE sensor_type=? ORDER BY recorded_at DESC LIMIT ?", (sensor_type,limit)).fetchall()
    else:
        rows = conn.execute("SELECT * FROM sensor_readings ORDER BY recorded_at DESC LIMIT ?", (limit,)).fetchall()
    conn.close(); return [dict(r) for r in rows]

def get_sensor_stats(db_path: str | None = None) -> dict:
    conn = get_connection(db_path)
    s = {"total": conn.execute("SELECT COUNT(*) as c FROM sensor_readings").fetchone()["c"]}
    rows = conn.execute("SELECT sensor_type, COUNT(*) as c, AVG(value) as avg_v FROM sensor_readings GROUP BY sensor_type").fetchall()
    s["by_type"] = {r["sensor_type"]: {"count": r["c"], "avg": round(r["avg_v"] or 0, 4)} for r in rows}
    conn.close(); return s


# ============================================================
# PDF CACHE FUNCTIONS (Server-Side Persistent PDF Storage)
# ============================================================

# Default cache settings
PDF_CACHE_DIR = os.environ.get("PDF_CACHE_DIR", "pdf_cache")
PDF_CACHE_TTL_HOURS = int(os.environ.get("PDF_CACHE_TTL_HOURS", "24"))  # 24 hours default
PDF_CACHE_MAX_SIZE_MB = int(os.environ.get("PDF_CACHE_MAX_SIZE_MB", "500"))  # 500MB max

def _ensure_cache_dir(db_path: str | None = None) -> str:
    """Ensure the PDF cache directory exists. Returns the path."""
    cache_dir = os.path.join(os.path.dirname(db_path or DB_PATH), PDF_CACHE_DIR)
    os.makedirs(cache_dir, exist_ok=True)
    return cache_dir

def _generate_cache_key(data_dict: dict) -> str:
    """Generate a deterministic cache key from report data (excluding volatile fields)."""
    uf = {k: v for k, v in data_dict.items() if k not in ("report_id", "date", "time", "doc_hash", "generated_at", "created_at", "updated_at")}
    return hashlib.sha256(json.dumps(uf, sort_keys=True, default=str).encode()).hexdigest()[:32]

def _generate_content_hash(pdf_bytes: bytes) -> str:
    """Generate SHA-256 hash of PDF content for integrity verification."""
    return hashlib.sha256(pdf_bytes).hexdigest()[:16].upper()

def store_pdf_cache(data_dict: dict, pdf_bytes: bytes, ttl_hours: int | None = None, db_path: str | None = None) -> dict:
    """Store a generated PDF in the persistent cache.
    
    Args:
        data_dict: The report data dictionary
        pdf_bytes: The PDF file content as bytes
        ttl_hours: Time-to-live in hours (default: 24)
        db_path: Optional custom database path
    
    Returns:
        dict with cache entry details
    """
    now = datetime.now(timezone.utc)
    ttl = ttl_hours or PDF_CACHE_TTL_HOURS
    expires_at = now.replace(hour=(now.hour + ttl) % 24, minute=0, second=0, microsecond=0)
    if now.hour + ttl >= 24:
        expires_at = expires_at.replace(day=expires_at.day + 1)
    
    cache_key = _generate_cache_key(data_dict)
    content_hash = _generate_content_hash(pdf_bytes)
    report_id = data_dict.get("report_id", "unknown")
    
    # Check if already cached with same content
    conn = get_connection(db_path)
    existing = conn.execute(
        "SELECT * FROM pdf_cache WHERE cache_key=? AND content_hash=?", 
        (cache_key, content_hash)
    ).fetchone()
    
    if existing:
        # Update access count and expiry
        conn.execute(
            "UPDATE pdf_cache SET access_count=access_count+1, last_accessed_at=?, expires_at=? WHERE id=?",
            (now.isoformat(), expires_at.isoformat(), existing["id"])
        )
        conn.commit(); conn.close()
        return dict(existing)
    
    # Save PDF to disk
    cache_dir = _ensure_cache_dir(db_path)
    file_name = f"{report_id}_{cache_key[:8]}.pdf"
    file_path = os.path.join(cache_dir, file_name)
    
    with open(file_path, 'wb') as f:
        f.write(pdf_bytes)
    
    # Store metadata in database
    entry = {
        "id": str(uuid.uuid4()),
        "cache_key": cache_key,
        "report_id": report_id,
        "file_path": file_path,
        "file_size_bytes": len(pdf_bytes),
        "content_hash": content_hash,
        "generated_at": now.isoformat(),
        "expires_at": expires_at.isoformat(),
        "access_count": 1,
        "last_accessed_at": now.isoformat(),
        "input_json": json.dumps(data_dict, default=str)
    }
    
    conn.execute(
        """INSERT INTO pdf_cache 
           (id, cache_key, report_id, file_path, file_size_bytes, content_hash, 
            generated_at, expires_at, access_count, last_accessed_at, input_json)
           VALUES (:id, :cache_key, :report_id, :file_path, :file_size_bytes, :content_hash,
                   :generated_at, :expires_at, :access_count, :last_accessed_at, :input_json)""",
        entry
    )
    conn.commit(); conn.close()
    
    # Enforce max size limit
    _enforce_cache_limit(db_path)
    
    return entry

def get_pdf_cache(cache_key: str, db_path: str | None = None) -> tuple[bytes, dict] | None:
    """Retrieve a cached PDF by cache key.
    
    Returns:
        Tuple of (pdf_bytes, metadata_dict) if found and not expired, None otherwise.
    """
    conn = get_connection(db_path)
    row = conn.execute("SELECT * FROM pdf_cache WHERE cache_key=?", (cache_key,)).fetchone()
    
    if not row:
        conn.close()
        return None
    
    entry = dict(row)
    
    # Check expiry
    expires_at = datetime.fromisoformat(entry["expires_at"])
    if datetime.now(timezone.utc) > expires_at:
        # Expired - delete
        _delete_pdf_entry(entry, db_path)
        conn.close()
        return None
    
    # Check file exists
    if not os.path.exists(entry["file_path"]):
        conn.execute("DELETE FROM pdf_cache WHERE id=?", (entry["id"],))
        conn.commit(); conn.close()
        return None
    
    # Update access stats
    now = datetime.now(timezone.utc)
    conn.execute(
        "UPDATE pdf_cache SET access_count=access_count+1, last_accessed_at=? WHERE id=?",
        (now.isoformat(), entry["id"])
    )
    conn.commit(); conn.close()
    
    # Read PDF
    with open(entry["file_path"], 'rb') as f:
        pdf_bytes = f.read()
    
    return (pdf_bytes, entry)

def get_pdf_by_report_id(report_id: str, db_path: str | None = None) -> tuple[bytes, dict] | None:
    """Retrieve a cached PDF by report ID."""
    conn = get_connection(db_path)
    row = conn.execute("SELECT * FROM pdf_cache WHERE report_id=? ORDER BY generated_at DESC LIMIT 1", (report_id,)).fetchone()
    conn.close()
    
    if not row:
        return None
    
    entry = dict(row)
    
    # Check expiry
    expires_at = datetime.fromisoformat(entry["expires_at"])
    if datetime.now(timezone.utc) > expires_at:
        _delete_pdf_entry(entry, db_path)
        return None
    
    # Check file exists
    if not os.path.exists(entry["file_path"]):
        return None
    
    # Read PDF
    with open(entry["file_path"], 'rb') as f:
        pdf_bytes = f.read()
    
    return (pdf_bytes, entry)

def list_pdf_cache(page: int = 1, page_size: int = 25, 
                   search: str | None = None, db_path: str | None = None) -> dict:
    """List all cached PDFs with pagination and search.
    
    Returns:
        dict with reports list, total count, pagination info.
    """
    conn = get_connection(db_path)
    w, p = [], []
    
    if search:
        w.append("(report_id LIKE ? OR cache_key LIKE ?)")
        p.extend([f"%{search}%", f"%{search}%"])
    
    ws = " AND ".join(w) if w else "1=1"
    
    total = conn.execute(f"SELECT COUNT(*) as t FROM pdf_cache WHERE {ws}", p).fetchone()["t"]
    off = (page-1)*page_size
    
    rows = conn.execute(
        f"""SELECT id, cache_key, report_id, file_size_bytes, content_hash, 
                   generated_at, expires_at, access_count, last_accessed_at
            FROM pdf_cache WHERE {ws} 
            ORDER BY generated_at DESC LIMIT ? OFFSET ?""",
        p + [page_size, off]
    ).fetchall()
    
    conn.close()
    
    return {
        "cached_pdfs": [dict(r) for r in rows],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": max(1, -(-total // page_size))
    }

def get_pdf_cache_stats(db_path: str | None = None) -> dict:
    """Get comprehensive PDF cache statistics.
    
    Returns:
        dict with cache metrics including size, counts, and efficiency.
    """
    conn = get_connection(db_path)
    
    # Total count and size
    stats_row = conn.execute(
        "SELECT COUNT(*) as total, COALESCE(SUM(file_size_bytes), 0) as total_size, "
        "COALESCE(MAX(file_size_bytes), 0) as max_size, COALESCE(AVG(file_size_bytes), 0) as avg_size "
        "FROM pdf_cache"
    ).fetchone()
    
    # Active (non-expired) count
    now = datetime.now(timezone.utc).isoformat()
    active_row = conn.execute(
        "SELECT COUNT(*) as active FROM pdf_cache WHERE expires_at > ?", (now,)
    ).fetchone()
    
    # Expired count
    expired_row = conn.execute(
        "SELECT COUNT(*) as expired FROM pdf_cache WHERE expires_at <= ?", (now,)
    ).fetchone()
    
    # Top accessed
    top_accessed = conn.execute(
        "SELECT report_id, access_count FROM pdf_cache ORDER BY access_count DESC LIMIT 5"
    ).fetchall()
    
    # Disk usage
    cache_dir = _ensure_cache_dir(db_path)
    disk_size = 0
    file_count = 0
    if os.path.exists(cache_dir):
        for f in os.scandir(cache_dir):
            if f.is_file():
                disk_size += f.stat().st_size
                file_count += 1
    
    conn.close()
    
    return {
        "total_entries": stats_row["total"],
        "active_entries": active_row["active"],
        "expired_entries": expired_row["expired"],
        "total_size_bytes": stats_row["total_size"],
        "total_size_mb": round(stats_row["total_size"] / (1024 * 1024), 2),
        "max_size_bytes": stats_row["max_size"],
        "avg_size_bytes": round(stats_row["avg_size"]),
        "disk_size_bytes": disk_size,
        "disk_size_mb": round(disk_size / (1024 * 1024), 2),
        "disk_file_count": file_count,
        "cache_dir": cache_dir,
        "max_size_mb": PDF_CACHE_MAX_SIZE_MB,
        "ttl_hours": PDF_CACHE_TTL_HOURS,
        "top_accessed": [{"report_id": r["report_id"], "access_count": r["access_count"]} for r in top_accessed]
    }

def purge_expired_pdfs(db_path: str | None = None) -> dict:
    """Delete all expired PDFs from cache.
    
    Returns:
        dict with purge results.
    """
    conn = get_connection(db_path)
    now = datetime.now(timezone.utc).isoformat()
    
    # Find expired entries
    expired = conn.execute(
        "SELECT * FROM pdf_cache WHERE expires_at <= ?", (now,)
    ).fetchall()
    
    deleted_count = 0
    freed_bytes = 0
    
    for entry in expired:
        entry_dict = dict(entry)
        _delete_pdf_entry(entry_dict, db_path)
        deleted_count += 1
        freed_bytes += entry_dict.get("file_size_bytes", 0)
    
    # Also delete entries with missing files
    all_entries = conn.execute("SELECT * FROM pdf_cache").fetchall()
    for entry in all_entries:
        entry_dict = dict(entry)
        if not os.path.exists(entry_dict["file_path"]):
            conn.execute("DELETE FROM pdf_cache WHERE id=?", (entry_dict["id"],))
            deleted_count += 1
            freed_bytes += entry_dict.get("file_size_bytes", 0)
    
    conn.commit(); conn.close()
    
    return {
        "deleted_count": deleted_count,
        "freed_bytes": freed_bytes,
        "freed_mb": round(freed_bytes / (1024 * 1024), 2),
        "timestamp": datetime.now(timezone.utc).isoformat()
    }

def delete_pdf_cache(report_id: str, db_path: str | None = None) -> bool:
    """Delete a specific cached PDF by report ID.
    
    Returns:
        True if deleted, False if not found.
    """
    conn = get_connection(db_path)
    row = conn.execute("SELECT * FROM pdf_cache WHERE report_id=?", (report_id,)).fetchone()
    
    if not row:
        conn.close()
        return False
    
    entry_dict = dict(row)
    _delete_pdf_entry(entry_dict, db_path)
    conn.close()
    
    return True

def delete_pdf_cache_by_key(cache_key: str, db_path: str | None = None) -> bool:
    """Delete a specific cached PDF by cache key.
    
    Returns:
        True if deleted, False if not found.
    """
    conn = get_connection(db_path)
    row = conn.execute("SELECT * FROM pdf_cache WHERE cache_key=?", (cache_key,)).fetchone()
    
    if not row:
        conn.close()
        return False
    
    entry_dict = dict(row)
    _delete_pdf_entry(entry_dict, db_path)
    conn.close()
    
    return True

def _delete_pdf_entry(entry: dict, db_path: str | None = None) -> None:
    """Delete a PDF entry from both disk and database."""
    # Delete from disk
    file_path = entry.get("file_path")
    if file_path and os.path.exists(file_path):
        try:
            os.remove(file_path)
        except OSError:
            pass
    
    # Delete from database
    conn = get_connection(db_path)
    conn.execute("DELETE FROM pdf_cache WHERE id=?", (entry["id"],))
    conn.commit(); conn.close()

def _enforce_cache_limit(db_path: str | None = None) -> None:
    """Enforce the maximum cache size by deleting oldest entries."""
    conn = get_connection(db_path)
    
    total_size = conn.execute(
        "SELECT COALESCE(SUM(file_size_bytes), 0) as total FROM pdf_cache"
    ).fetchone()["total"]
    
    max_size_bytes = PDF_CACHE_MAX_SIZE_MB * 1024 * 1024
    
    if total_size <= max_size_bytes:
        conn.close()
        return
    
    # Find oldest entries to delete until under limit
    excess = total_size - max_size_bytes
    deleted_size = 0
    
    rows = conn.execute(
        "SELECT * FROM pdf_cache ORDER BY access_count ASC, generated_at ASC"
    ).fetchall()
    
    for row in rows:
        if deleted_size >= excess:
            break
        entry_dict = dict(row)
        _delete_pdf_entry(entry_dict, db_path)
        deleted_size += entry_dict.get("file_size_bytes", 0)
    
    conn.close()

def generate_pdf_report(data_dict: dict, output_path: str) -> str:
    """Generate a PDF report and store it in the cache.
    
    Args:
        data_dict: Report data dictionary
        output_path: Where to save the PDF file
    
    Returns:
        Path to the generated PDF
    """
    from corrosion_report import generate_report_pdf
    
    # Generate PDF
    generate_report_pdf(data_dict, output_path)
    
    # Read the generated PDF
    with open(output_path, 'rb') as f:
        pdf_bytes = f.read()
    
    # Store in cache
    store_pdf_cache(data_dict, pdf_bytes)
    
    return output_path

def generate_pdf_bytes(data_dict: dict, db_path: str | None = None) -> bytes:
    """Generate PDF bytes with caching.
    
    Args:
        data_dict: Report data dictionary
        db_path: Optional custom database path
    
    Returns:
        PDF content as bytes
    """
    import tempfile
    
    cache_key = _generate_cache_key(data_dict)
    
    # Check cache first
    cached = get_pdf_cache(cache_key, db_path)
    if cached:
        return cached[0]
    
    # Generate new PDF
    out = os.path.join(tempfile.gettempdir(), f"report_{data_dict['report_id']}.pdf")
    from corrosion_report import generate_report_pdf
    generate_report_pdf(data_dict, out)
    
    with open(out, 'rb') as f:
        pdf_bytes = f.read()
    
    # Clean up temp file
    try:
        os.remove(out)
    except OSError:
        pass
    
    # Store in cache
    store_pdf_cache(data_dict, pdf_bytes, db_path=db_path)
    
    return pdf_bytes

init_db()
