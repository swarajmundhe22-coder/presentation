# PREDICTIVE CORROSION MODELING — PDF Report Generator
## Production Specification v3.2 | Patent-Ready Output

---

## 1. OVERVIEW

This system generates professional, legally-defensible PDF reports for infrastructure corrosion assessment. It includes:

- **CLI PDF Generator** — standalone Python script with JSON input
- **FastAPI API** — REST endpoints with WebSocket real-time data streaming
- **SQLite Database** — report history with full audit trail
- **React Frontend** — modern dashboard with WebSocket feed

---

## 2. SETUP

```bash
pip install -r requirements.txt
```

---

## 3. CLI USAGE

```bash
# Default built-in data
python corrosion_report.py

# Load from JSON file
python corrosion_report.py --input report_data.json

# Custom output filename
python corrosion_report.py --input report_data.json --output MyReport.pdf

# Validate JSON only (no PDF generation)
python corrosion_report.py --validate-only --input report_data.json

# Batch mode (all JSON files in a directory)
python corrosion_report.py --batch ./reports/ --batch-output ./output/
```

### Output
- `Professional_Corrosion_Report.pdf` (default, 8 pages, A4)
- `batch_summary.json` (batch mode)

---

## 4. API USAGE

```bash
# Start the API server
uvicorn api:app --reload --host 0.0.0.0 --port 8000
```

### Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/generate` | Generate PDF from JSON body |
| POST | `/api/generate-file` | Generate PDF from uploaded JSON file |
| POST | `/api/generate-batch` | Batch generate (returns ZIP) |
| GET | `/api/reports` | List report history |
| GET | `/api/reports/{report_id}` | Get single report |
| DELETE | `/api/reports/{report_id}` | Delete a report |
| GET | `/api/stats` | Aggregate report statistics |
| POST | `/api/sensor` | Ingest sensor reading |
| GET | `/api/sensors` | List recent sensor readings |
| GET | `/api/sensor-stats` | Sensor aggregate statistics |
| GET | `/api/health` | Health check |
| GET | `/api/schema` | JSON schema |
| WS | `/ws` | WebSocket — real-time events |
| WS | `/ws/sensors` | WebSocket — sensor data stream |

### Authentication
All endpoints except `/api/health` and `/api/schema` require `x-api-key` header.
Default key: `dev-key-change-me` (set `API_KEY` env var).

### WebSocket Messages

**Subscribe:** `{"type": "subscribe", "channel": "all"}`
**Ping:** `{"type": "ping"}`
**Ingest sensor:** `{"type": "ingest_sensor", "sensor_id": "...", ...}`
**Generate report:** `{"type": "generate_report", "data": {...}}`

---

## 5. REACT FRONTEND

```bash
cd report-ui
npm install
npm run dev
```

Opens at `http://localhost:5173` with:
- **Dashboard** — KPIs, recent reports, live WebSocket feed
- **Generate** — form to create reports, auto-downloads PDF
- **History** — paginated report browser with delete
- **Sensors** — ingest and view sensor readings in real-time

---

## 6. DATABASE

SQLite database (`report_history.db`) stores:
- **reports** — all generated report metadata, hashes, PDF paths
- **sensor_readings** — WebSocket-ingested sensor data

Auto-created on first import.

---

## 7. REPORT STRUCTURE (8 PAGES)

| Page | Content |
|------|---------|
| 1 | Cover: Vector logo, brand, metadata, classification |
| 2 | Executive Summary: Risk score, health index, RUL |
| 3 | Asset & Material Composition: Details + material table |
| 4 | Environmental Analysis: Parameters, key drivers |
| 5 | Methodology: Seasonal rates, 5-step process |
| 6 | Recommendations: Actions, confidence metrics |
| 7 | ISO 9223:2012 Reference: C1-CX table |
| 8 | Recent Assessments & Document Provenance |

---

## 8. DESIGN SYSTEM

- Colors: Primary #1a1a2e, Accent #c9a227, Success #28a745, Warning #fd7e14, Danger #dc3545
- Typography: Helvetica Bold (headers), Helvetica Regular (body)
- Watermark: 4% opacity, 45 rotation, vector hexagon logo
- Header: Pages 2-8 (vector logo + brand + engine, gold+gray lines)
- Footer: All pages (DOC ID + brand + page X of Y + patent notice)
- Cover: Dark navy background with centered vector logo

---

## 9. JSON SCHEMA

Input files validated against `schema.json`. Required fields:
- asset, location, classification, risk_score, health_index
- remaining_life, confidence, iso_category
- annual_rate, dry_rate, monsoon_rate
- materials (array), environment (array), recent (array)

See `report_data.json` for a complete example.

---

## 10. FILE STRUCTURE

```
project/
├── corrosion_report.py   # PDF generator (CLI + library)
├── api.py                # FastAPI with WebSocket + DB
├── database.py           # SQLite report history
├── schema.json           # JSON validation schema
├── report_data.json      # Sample input data
├── requirements.txt      # Python dependencies
├── INSTRUCTIONS.md       # This file
└── report-ui/            # React frontend
    ├── package.json
    ├── src/App.tsx
    └── src/index.css
```

---

## 11. TESTING CHECKLIST

- [ ] `python corrosion_report.py` generates 8-page PDF
- [ ] `python corrosion_report.py --input report_data.json` works
- [ ] `python corrosion_report.py --validate-only` validates correctly
- [ ] `python corrosion_report.py --batch` generates multiple PDFs
- [ ] `uvicorn api:app` starts without errors
- [ ] WebSocket connects and receives events
- [ ] Database creates tables on first run
- [ ] React frontend loads at localhost:5173
- [ ] PDF opens in Adobe Acrobat without errors
- [ ] Watermark visible on all pages at 4% opacity
- [ ] Header appears on pages 2-8 only
- [ ] Footer shows DOC ID + page numbers

---

## 12. ENVIRONMENT VARIABLES

| Variable | Default | Description |
|----------|---------|-------------|
| `API_KEY` | `dev-key-change-me` | API authentication key |
| `REPORT_DB_PATH` | `report_history.db` | SQLite database path |
| `SMTP_HOST` | `smtp.gmail.com` | SMTP server |
| `SMTP_PORT` | `587` | SMTP port |
| `SMTP_USER` | (empty) | SMTP username |
| `SMTP_PASS` | (empty) | SMTP password |
