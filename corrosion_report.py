#!/usr/bin/env python3
"""
PREDICTIVE CORROSION MODELING — PDF Report Generator v3.2
Production Specification | Patent-Ready Output

Generates professional 8-page A4 PDF reports for infrastructure corrosion assessment.

Usage:
    python corrosion_report.py                          # default built-in data
    python corrosion_report.py --input report.json      # load from JSON
    python corrosion_report.py --output MyReport.pdf    # custom output name
    python corrosion_report.py --batch ./reports/       # batch mode
    python corrosion_report.py --batch ./reports/ --batch-output ./output/
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import os
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib.colors import HexColor, white, black, Color
from reportlab.lib.enums import TA_LEFT, TA_CENTER, TA_RIGHT, TA_JUSTIFY
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle,
    PageBreak, PageTemplate, Frame, KeepTogether,
)

# ============================================================
# CONFIGURATION
# ============================================================
BRAND = "PREDICTIVE CORROSION MODELING"
ENGINE = "GIFIP ENGINE V3.2"
TOTAL_PAGES = 8

# Color Palette
CP = HexColor("#1a1a2e")    # Primary - Deep navy
CA = HexColor("#c9a227")    # Accent - Gold
CS = HexColor("#28a745")    # Success - Green
CW = HexColor("#fd7e14")    # Warning - Orange
CD = HexColor("#dc3545")    # Danger - Red
CM = HexColor("#6c757d")    # Muted - Gray
CL = HexColor("#f8f9fa")    # Light - Light gray
CGL = HexColor("#fff8e1")   # Gold Light - Highlight

# Page dimensions
PW, PH = A4
ML, MR, MT, MB = 20 * mm, 20 * mm, 30 * mm, 25 * mm
FW, FH = PW - ML - MR, PH - MT - MB

# ============================================================
# CLI ARGUMENT PARSING
# ============================================================

def parse_args() -> argparse.Namespace:
    """Parse command-line arguments."""
    parser = argparse.ArgumentParser(
        description="Generate professional PDF corrosion assessment reports",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog=(
            "Examples:\n"
            "  python corrosion_report.py\n"
            "  python corrosion_report.py --input data.json --output Report.pdf\n"
            "  python corrosion_report.py --batch ./reports/ --batch-output ./pdfs/\n"
        ),
    )
    parser.add_argument(
        "--input", "-i", type=str, default=None,
        help="Path to JSON file with report data (default: built-in sample)",
    )
    parser.add_argument(
        "--output", "-o", type=str, default="Professional_Corrosion_Report.pdf",
        help="Output PDF filename (default: Professional_Corrosion_Report.pdf)",
    )
    parser.add_argument(
        "--batch", "-b", type=str, default=None,
        help="Directory containing JSON files for batch generation",
    )
    parser.add_argument(
        "--batch-output", type=str, default="batch_output",
        help="Output directory for batch mode (default: batch_output)",
    )
    parser.add_argument(
        "--validate-only", action="store_true",
        help="Validate JSON input without generating PDF",
    )
    parser.add_argument(
        "--schema", type=str, default=None,
        help="Path to JSON schema file (default: schema.json in script directory)",
    )
    return parser.parse_args()


# ============================================================
# JSON SCHEMA VALIDATION
# ============================================================

def load_schema(schema_path: str | Path | None = None) -> dict | None:
    """Load JSON schema from file."""
    if schema_path is None:
        schema_path = Path(__file__).parent / "schema.json"
    else:
        schema_path = Path(schema_path)
    if not schema_path.exists():
        return None
    try:
        with open(schema_path, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return None


def validate_data(data: dict, schema: dict | None = None) -> tuple[bool, list[str]]:
    """Validate report data against JSON schema. Returns (is_valid, errors)."""
    if schema is None:
        schema = load_schema()
    if schema is None:
        return True, []  # No schema = pass validation

    errors: list[str] = []

    # Check required fields
    for field in schema.get("required", []):
        if field not in data:
            errors.append(f"Missing required field: {field}")

    # Check field types and constraints
    props = schema.get("properties", {})
    for field, spec in props.items():
        if field not in data:
            continue
        val = data[field]
        ftype = spec.get("type")

        if ftype == "string" and not isinstance(val, str):
            errors.append(f"Field '{field}' must be a string")
        elif ftype == "number" and not isinstance(val, (int, float)):
            errors.append(f"Field '{field}' must be a number")
        elif ftype == "array" and not isinstance(val, list):
            errors.append(f"Field '{field}' must be an array")
        elif "enum" in spec and val not in spec["enum"]:
            errors.append(f"Field '{field}' must be one of {spec['enum']}")
        elif "minimum" in spec and isinstance(val, (int, float)) and val < spec["minimum"]:
            errors.append(f"Field '{field}' must be >= {spec['minimum']}")
        elif "maximum" in spec and isinstance(val, (int, float)) and val > spec["maximum"]:
            errors.append(f"Field '{field}' must be <= {spec['maximum']}")

        # Nested array item validation
        if ftype == "array" and isinstance(val, list) and "items" in spec:
            item_spec = spec["items"]
            item_props = item_spec.get("properties", {})
            item_required = item_spec.get("required", [])
            for idx, item in enumerate(val):
                if item_spec.get("type") == "object" and not isinstance(item, dict):
                    errors.append(f"Field '{field}[{idx}]' must be an object")
                    continue
                for r in item_required:
                    if r not in item:
                        errors.append(f"Field '{field}[{idx}]' missing required: {r}")
                for ip, ispec in item_props.items():
                    if ip not in item:
                        continue
                    iv = item[ip]
                    if ispec.get("type") == "string" and not isinstance(iv, str):
                        errors.append(f"Field '{field}[{idx}].{ip}' must be a string")
                    elif ispec.get("type") == "number" and not isinstance(iv, (int, float)):
                        errors.append(f"Field '{field}[{idx}].{ip}' must be a number")
                    elif "enum" in ispec and iv not in ispec["enum"]:
                        errors.append(f"Field '{field}[{idx}].{ip}' must be one of {ispec['enum']}")

    return len(errors) == 0, errors


# ============================================================
# DATA LOADING
# ============================================================

def get_default_data() -> dict:
    """Return default report data when no JSON file is provided."""
    now = datetime.now(timezone.utc)
    report_id = "sim-1784231071492"
    doc_hash = hashlib.sha256(f"{report_id}{now.isoformat()}".encode()).hexdigest()[:16]
    return {
        "report_id": report_id,
        "date": now.strftime("%d %B %Y"),
        "time": now.strftime("%H:%M:%S"),
        "doc_hash": doc_hash,
        "asset": "High-Rise Tower",
        "location": "Mumbai, India",
        "classification": "MODERATE",
        "risk_score": 62,
        "health_index": 71,
        "remaining_life": "8.2 years",
        "confidence": 87,
        "iso_category": "C4",
        "annual_rate": 0.0625,
        "dry_rate": 0.045,
        "monsoon_rate": 0.089,
        "asset_type": "High-Rise Commercial Building",
        "year_constructed": "2015",
        "design_life": "50 years",
        "exposure_class": "XC3/XD1 (Coastal Urban)",
        "materials": [
            {"name": "Carbon Steel", "role": "Primary Structure", "susceptibility": "HIGH", "rate": 0.0625, "contribution": 45.0, "risk": 72},
            {"name": "Galvanized Steel", "role": "Cladding", "susceptibility": "MODERATE", "rate": 0.0320, "contribution": 20.0, "risk": 45},
            {"name": "Aluminum 6061", "role": "Window Frames", "susceptibility": "LOW", "rate": 0.0180, "contribution": 15.0, "risk": 28},
            {"name": "Copper", "role": "Electrical", "susceptibility": "LOW", "rate": 0.0120, "contribution": 10.0, "risk": 18},
            {"name": "Stainless 316", "role": "Fasteners", "susceptibility": "LOW", "rate": 0.0080, "contribution": 7.0, "risk": 12},
            {"name": "Concrete Rebar", "role": "Reinforcement", "susceptibility": "MODERATE", "rate": 0.0450, "contribution": 3.0, "risk": 55},
        ],
        "environment": [
            {"param": "Temperature", "value": "27.3 C", "range": "18-35 C", "impact": "MODERATE"},
            {"param": "Relative Humidity", "value": "72%", "range": "45-95%", "impact": "HIGH"},
            {"param": "Rainfall", "value": "2,200 mm/yr", "range": "1,500-3,000", "impact": "HIGH"},
            {"param": "SO2 Concentration", "value": "12 ug/m3", "range": "5-25 ug/m3", "impact": "MODERATE"},
            {"param": "Chloride Deposition", "value": "35 mg/m2/day", "range": "10-80 mg/m2/day", "impact": "MODERATE"},
            {"param": "pH (Rain)", "value": "5.8", "range": "4.5-6.5", "impact": "MODERATE"},
            {"param": "Solar Radiation", "value": "5.2 kWh/m2/day", "range": "3-7 kWh/m2/day", "impact": "LOW"},
            {"param": "Wind Speed", "value": "12 km/h", "range": "5-25 km/h", "impact": "LOW"},
        ],
        "recent": [
            {"name": "Andheri Bridge", "location": "Mumbai", "iso": "C4", "life": "6.1 yr", "date": "2026-06-15", "risk": "HIGH"},
            {"name": "Worli Sea Link", "location": "Mumbai", "iso": "C5", "life": "4.8 yr", "date": "2026-05-20", "risk": "CRITICAL"},
            {"name": "Bandra Station", "location": "Mumbai", "iso": "C3", "life": "12.3 yr", "date": "2026-04-10", "risk": "LOW"},
            {"name": "Dadar Flyover", "location": "Mumbai", "iso": "C4", "life": "7.5 yr", "date": "2026-03-05", "risk": "MODERATE"},
            {"name": "Colaba Depot", "location": "Mumbai", "iso": "C3", "life": "15.2 yr", "date": "2026-02-18", "risk": "LOW"},
        ],
        "key_findings": [
            "Primary carbon steel structure shows accelerated corrosion during monsoon season (0.089 mm/yr)",
            "ISO C4 classification confirms high corrosivity environment requiring protective coatings",
            "Remaining useful life of 8.2 years assumes current degradation rate without intervention",
            "Cathodic protection recommended for submerged foundation elements",
            "Annual inspection cycle recommended given coastal proximity and humidity exposure",
        ],
        "environmental_drivers": [
            {"title": "High Humidity (72%)", "text": "Persistent moisture accelerates electrochemical corrosion reactions."},
            {"title": "Heavy Rainfall (2,200 mm/yr)", "text": "Monsoon conditions create cyclic wet-dry exposure."},
            {"title": "Chloride Deposition (35 mg/m2/day)", "text": "Coastal proximity introduces chloride ions."},
            {"title": "SO2 Concentration (12 ug/m3)", "text": "Urban pollution contributes to acid rain formation."},
        ],
        "recommendations": [
            {"priority": "Immediate (0-3 months)", "text": "Apply zinc-rich primer coating to exposed carbon steel elements."},
            {"priority": "Short-term (3-12 months)", "text": "Install cathodic protection system for foundation elements."},
            {"priority": "Medium-term (1-3 years)", "text": "Replace galvanized cladding panels with 5083-H321 aluminum."},
            {"priority": "Long-term (3-5 years)", "text": "Implement SHM system with embedded corrosion sensors."},
            {"priority": "Ongoing", "text": "Quarterly visual inspection with annual ultrasonic thickness measurements."},
        ],
        "limitations": [
            "Predictions assume constant environmental conditions.",
            "Micro-climatic variations may produce localized higher rates.",
            "Coating degradation models are simplified.",
            "Electrolytic interference from nearby structures not modeled.",
        ],
        "confidence_metrics": [
            {"metric": "Overall Confidence", "value": "87%", "assessment": "High"},
            {"metric": "Data Quality", "value": "85%", "assessment": "Good"},
            {"metric": "Model Accuracy", "value": "92%", "assessment": "Excellent"},
            {"metric": "Input Completeness", "value": "88%", "assessment": "Standard"},
            {"metric": "Calibration Quality", "value": "82%", "assessment": "Good"},
        ],
    }


def load_data(input_path: str | None = None) -> dict:
    """Load report data from JSON file or return defaults."""
    defaults = get_default_data()
    if input_path and os.path.exists(input_path):
        try:
            with open(input_path, "r", encoding="utf-8") as f:
                data = json.load(f)
        except json.JSONDecodeError as e:
            print(f"ERROR: Invalid JSON in {input_path}: {e}", file=sys.stderr)
            return defaults
        except Exception as e:
            print(f"ERROR: Cannot read {input_path}: {e}", file=sys.stderr)
            return defaults

        # Validate against schema
        schema = load_schema()
        is_valid, errors = validate_data(data, schema)
        if not is_valid:
            print(f"WARNING: Validation errors in {input_path}:", file=sys.stderr)
            for e in errors:
                print(f"  - {e}", file=sys.stderr)
            print("Using defaults for missing fields...", file=sys.stderr)

        # Ensure computed fields exist
        now = datetime.now(timezone.utc)
        data.setdefault("report_id", f"sim-{int(now.timestamp() * 1000)}")
        data.setdefault("date", now.strftime("%d %B %Y"))
        data.setdefault("time", now.strftime("%H:%M:%S"))
        data.setdefault("doc_hash", hashlib.sha256(
            f"{data['report_id']}{now.isoformat()}".encode()
        ).hexdigest()[:16])

        # Ensure ALL required fields exist
        for key in [
            "asset", "location", "classification", "risk_score", "health_index",
            "remaining_life", "confidence", "iso_category", "annual_rate",
            "dry_rate", "monsoon_rate", "materials", "environment", "recent",
        ]:
            data.setdefault(key, defaults.get(key))
        for key in [
            "key_findings", "environmental_drivers", "recommendations",
            "limitations", "confidence_metrics",
        ]:
            data.setdefault(key, defaults.get(key))

        print(f"Loaded report data from: {input_path}")
        return data

    return defaults


# ============================================================
# STYLES
# ============================================================
S_TITLE = ParagraphStyle(
    "Title", fontName="Helvetica-Bold", fontSize=28, textColor=white,
    leading=34, alignment=TA_CENTER,
)
S_SUBTITLE = ParagraphStyle(
    "Subtitle", fontName="Helvetica", fontSize=14, textColor=white,
    leading=18, alignment=TA_CENTER,
)
S_H = ParagraphStyle(
    "SectionHeader", fontName="Helvetica-Bold", fontSize=14, textColor=CP,
    leading=18, spaceBefore=20, spaceAfter=10,
)
S_H2 = ParagraphStyle(
    "SubHeader", fontName="Helvetica-Bold", fontSize=11, textColor=CP,
    leading=14, spaceBefore=12, spaceAfter=6,
)
S_BODY = ParagraphStyle(
    "Body", fontName="Helvetica", fontSize=9.5, textColor=black,
    leading=13, alignment=TA_JUSTIFY,
)
S_BULLET = ParagraphStyle(
    "Bullet", fontName="Helvetica", fontSize=9.5, textColor=black,
    leading=13, leftIndent=15, bulletIndent=5,
)
S_TH = ParagraphStyle(
    "TableHeader", fontName="Helvetica-Bold", fontSize=8.5, textColor=white,
    leading=11, alignment=TA_LEFT,
)
S_THC = ParagraphStyle(
    "TableHeaderCenter", fontName="Helvetica-Bold", fontSize=8.5, textColor=white,
    leading=11, alignment=TA_CENTER,
)
S_TC = ParagraphStyle(
    "TableCell", fontName="Helvetica", fontSize=8.5, textColor=black,
    leading=11, alignment=TA_LEFT,
)
S_TCC = ParagraphStyle(
    "TableCellCenter", fontName="Helvetica", fontSize=8.5, textColor=black,
    leading=11, alignment=TA_CENTER,
)
S_TCB = ParagraphStyle(
    "TableCellBold", fontName="Helvetica-Bold", fontSize=8.5, textColor=black,
    leading=11, alignment=TA_LEFT,
)
S_TCCB = ParagraphStyle(
    "TableCellBoldCenter", fontName="Helvetica-Bold", fontSize=8.5, textColor=black,
    leading=11, alignment=TA_CENTER,
)
S_PROVB = ParagraphStyle(
    "ProvenanceBold", fontName="Helvetica-Bold", fontSize=8, textColor=CP,
    leading=11, alignment=TA_LEFT,
)
S_PROV = ParagraphStyle(
    "Provenance", fontName="Helvetica", fontSize=8, textColor=black,
    leading=11, alignment=TA_LEFT,
)
S_METRIC = ParagraphStyle(
    "Metric", fontName="Helvetica-Bold", fontSize=36, textColor=CP,
    leading=42, alignment=TA_CENTER,
)
S_METRIC_G = ParagraphStyle(
    "MetricGreen", fontName="Helvetica-Bold", fontSize=36, textColor=CS,
    leading=42, alignment=TA_CENTER,
)
S_METRIC_R = ParagraphStyle(
    "MetricR", fontName="Helvetica-Bold", fontSize=28, textColor=CP,
    leading=36, alignment=TA_CENTER,
)
S_METRIC_LABEL = ParagraphStyle(
    "MetricLabel", fontName="Helvetica", fontSize=9, textColor=CM,
    leading=12, alignment=TA_CENTER,
)


# ============================================================
# HELPER FUNCTIONS
# ============================================================

def get_badge_color(risk: str) -> HexColor:
    """Return color based on risk level."""
    r = risk.upper()
    if r in ("CRITICAL", "HIGH"):
        return CD
    elif r == "MODERATE":
        return CW
    else:
        return CS


def badge(text: str, color: HexColor) -> Paragraph:
    """Create a colored badge paragraph."""
    style = ParagraphStyle(
        "Badge", fontName="Helvetica-Bold", fontSize=8, textColor=color,
        leading=10, alignment=TA_CENTER,
    )
    return Paragraph(f'<font color="#{color.hexval()[2:]}">{text}</font>', style)


def _table_style_base() -> list:
    """Common table style elements."""
    return [
        ("BACKGROUND", (0, 0), (-1, 0), CP),
        ("ALIGN", (0, 0), (0, -1), "LEFT"),
        ("ALIGN", (1, 0), (-1, -1), "CENTER"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 8),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
        ("LEFTPADDING", (0, 0), (-1, -1), 8),
        ("RIGHTPADDING", (0, 0), (-1, -1), 8),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [white, CL]),
        ("LINEBELOW", (0, 0), (-1, -2), 0.5, CM),
        ("LINEABOVE", (0, 0), (-1, 0), 1.5, CP),
        ("LINEBELOW", (0, -1), (-1, -1), 1.5, CP),
    ]


# ============================================================
# VECTOR LOGO
# ============================================================

def _draw_vector_logo(canvas: Any, cx: float, cy: float, size: float,
                       alpha: float = 1.0, sw: float = 1.5) -> None:
    """Draw the vector hexagon logo centered at (cx, cy)."""
    canvas.saveState()
    # Outer ring - dashed
    canvas.setStrokeColor(Color(0.1, 0.1, 0.18, alpha=alpha))
    canvas.setLineWidth(sw * 1.2)
    canvas.setDash(6, 3)
    p = canvas.beginPath()
    for i in range(6):
        a = math.radians(60 * i - 30)
        x, y = cx + size * 1.15 * math.cos(a), cy + size * 1.15 * math.sin(a)
        if i == 0:
            p.moveTo(x, y)
        else:
            p.lineTo(x, y)
    p.close()
    canvas.drawPath(p, fill=0, stroke=1)
    canvas.setDash()
    # Solid outer hexagon
    canvas.setStrokeColor(Color(0.1, 0.1, 0.18, alpha=alpha))
    canvas.setLineWidth(sw)
    p = canvas.beginPath()
    for i in range(6):
        a = math.radians(60 * i - 30)
        x, y = cx + size * 0.95 * math.cos(a), cy + size * 0.95 * math.sin(a)
        if i == 0:
            p.moveTo(x, y)
        else:
            p.lineTo(x, y)
    p.close()
    canvas.drawPath(p, fill=0, stroke=1)
    # Inner hexagon
    canvas.setLineWidth(sw * 0.8)
    p = canvas.beginPath()
    for i in range(6):
        a = math.radians(60 * i - 30)
        x, y = cx + size * 0.70 * math.cos(a), cy + size * 0.70 * math.sin(a)
        if i == 0:
            p.moveTo(x, y)
        else:
            p.lineTo(x, y)
    p.close()
    canvas.drawPath(p, fill=0, stroke=1)
    # 6 radiating lines
    canvas.setStrokeColor(Color(0.1, 0.1, 0.18, alpha=alpha * 0.6))
    canvas.setLineWidth(sw * 0.5)
    for i in range(6):
        a = math.radians(60 * i - 30)
        canvas.line(
            cx + size * 0.35 * math.cos(a), cy + size * 0.35 * math.sin(a),
            cx + size * 1.25 * math.cos(a), cy + size * 1.25 * math.sin(a),
        )
    # Red center dot
    canvas.setFillColor(Color(0.86, 0.21, 0.27, alpha=alpha))
    canvas.circle(cx, cy, size * 0.10, fill=1, stroke=0)
    # PCM text
    canvas.setFillColor(Color(0.1, 0.1, 0.18, alpha=alpha))
    canvas.setFont("Helvetica-Bold", size * 0.18)
    canvas.drawCentredString(cx, cy - size * 1.45, "PCM")
    canvas.restoreState()


def _draw_watermark(canvas: Any) -> None:
    """Draw the faint watermark on all pages."""
    canvas.saveState()
    canvas.translate(PW / 2, PH / 2)
    canvas.rotate(45)
    _draw_vector_logo(canvas, 0, 0, 100, alpha=0.04, sw=2)
    canvas.restoreState()


def _draw_header_logo(canvas: Any, x: float, y: float, size: float = 10 * mm) -> None:
    """Draw small vector logo in header."""
    _draw_vector_logo(canvas, x + size / 2, y + size / 2, size * 0.38, alpha=1.0, sw=0.6)


# ============================================================
# PAGE TEMPLATES
# ============================================================

def _make_header_footer(report_data_ref: dict):
    """Create header/footer callback with data reference."""
    def header_footer(canvas: Any, doc: Any) -> None:
        _draw_watermark(canvas)
        canvas.saveState()

        # Header (pages 2+)
        if doc.page > 1:
            # Vector logo in header
            _draw_header_logo(canvas, ML, PH - 15 * mm, size=10 * mm)
            # Brand name
            canvas.setFont("Helvetica-Bold", 8)
            canvas.setFillColor(CP)
            canvas.drawString(ML + 12 * mm, PH - 12 * mm, BRAND)
            # Engine version (right-aligned)
            canvas.setFont("Helvetica", 7)
            canvas.setFillColor(CM)
            canvas.drawRightString(PW - MR, PH - 12 * mm, ENGINE)
            # Gold line
            canvas.setStrokeColor(CA)
            canvas.setLineWidth(1.5)
            canvas.line(ML, PH - 16 * mm, PW - MR, PH - 16 * mm)
            # Gray line
            canvas.setStrokeColor(CM)
            canvas.setLineWidth(0.5)
            canvas.line(ML, PH - 17 * mm, PW - MR, PH - 17 * mm)

        # Footer (all pages)
        canvas.setStrokeColor(CM)
        canvas.setLineWidth(0.5)
        canvas.line(ML, 18 * mm, PW - MR, 18 * mm)
        # DOC ID
        canvas.setFont("Helvetica", 7)
        canvas.setFillColor(CM)
        canvas.drawString(ML, 13 * mm, f"DOC ID: {report_data_ref.get('report_id', 'N/A')}")
        # Brand (center)
        canvas.setFont("Helvetica-Bold", 7)
        canvas.setFillColor(CP)
        canvas.drawCentredString(PW / 2, 13 * mm, BRAND)
        # Page X of Y
        canvas.setFont("Helvetica", 7)
        canvas.setFillColor(CM)
        canvas.drawRightString(PW - MR, 13 * mm, f"Page {doc.page} of {TOTAL_PAGES}")
        # Patent notice
        canvas.setFont("Helvetica-Oblique", 6)
        canvas.setFillColor(CM)
        canvas.drawCentredString(
            PW / 2, 8 * mm,
            "Patent Pending \u00b7 Deterministic Corrosion Intelligence",
        )
        canvas.restoreState()

    return header_footer


def _cover_background(canvas: Any, doc: Any) -> None:
    """Draw the dark navy cover page background with vector logo."""
    canvas.saveState()
    # Full dark background
    canvas.setFillColor(CP)
    canvas.rect(0, 0, PW, PH, fill=1, stroke=0)
    canvas.restoreState()
    _draw_watermark(canvas)
    # Centered vector logo above title
    _draw_vector_logo(canvas, PW / 2, PH - 100 * mm, size=28, alpha=1.0, sw=1.0)


# ============================================================
# PAGE BUILDERS
# ============================================================

def _build_cover(rd: dict) -> list:
    """Page 1: Cover / Title Page."""
    elements = []
    elements.append(Spacer(1, 38 * mm))
    elements.append(Paragraph("PREDICTIVE CORROSION MODELING", S_TITLE))
    elements.append(Spacer(1, 8 * mm))
    elements.append(Paragraph("Engineering Assessment Report", S_SUBTITLE))
    elements.append(Spacer(1, 12 * mm))
    # Gold divider
    line_style = ParagraphStyle(
        "Line", fontName="Helvetica", fontSize=14, textColor=CA,
        leading=14, alignment=TA_CENTER,
    )
    elements.append(Paragraph("\u2500" * 45, line_style))
    elements.append(Spacer(1, 12 * mm))
    # Metadata
    meta_style = ParagraphStyle(
        "Meta", fontName="Helvetica", fontSize=11, textColor=white,
        leading=16, alignment=TA_CENTER,
    )
    elements.append(Paragraph(f"<b>Asset:</b>        {rd['asset']}", meta_style))
    elements.append(Paragraph(f"<b>Location:</b>     {rd['location']}", meta_style))
    elements.append(Paragraph(f"<b>Report ID:</b>    {rd['report_id']}", meta_style))
    elements.append(Paragraph(f"<b>Date:</b>         {rd['date']}", meta_style))
    elements.append(Spacer(1, 8 * mm))
    class_style = ParagraphStyle(
        "Classification", fontName="Helvetica-Bold", fontSize=12, textColor=CA,
        leading=16, alignment=TA_CENTER,
    )
    elements.append(Paragraph(f"Classification: {rd['classification']}", class_style))
    elements.append(Spacer(1, 15 * mm))
    notice_style = ParagraphStyle(
        "Notice", fontName="Helvetica", fontSize=8, textColor=HexColor("#aaaaaa"),
        leading=11, alignment=TA_CENTER,
    )
    elements.append(Paragraph("CONFIDENTIAL \u2014 Patent Pending", notice_style))
    elements.append(Paragraph(
        "Distribution restricted to authorized engineering personnel", notice_style,
    ))
    return elements


def _build_executive_summary(rd: dict) -> list:
    """Page 2: Executive Summary."""
    elements = []
    elements.append(Paragraph("EXECUTIVE SUMMARY", S_H))
    elements.append(Spacer(1, 8 * mm))
    # Big metrics row
    metrics = [
        [
            Paragraph(f"<font size='36' color='#1a1a2e'><b>{rd['risk_score']}</b></font>", S_METRIC),
            Paragraph(f"<font size='36' color='#28a745'><b>{rd['health_index']}</b></font>", S_METRIC_G),
            Paragraph(f"<font size='28' color='#1a1a2e'><b>{rd['remaining_life']}</b></font>", S_METRIC_R),
        ],
        [
            Paragraph("RISK SCORE (0-100)", S_METRIC_LABEL),
            Paragraph("HEALTH INDEX (%)", S_METRIC_LABEL),
            Paragraph("REMAINING USEFUL LIFE", S_METRIC_LABEL),
        ],
    ]
    mt = Table(metrics, colWidths=[FW / 3] * 3, rowHeights=[50 * mm, 8 * mm])
    mt.setStyle(TableStyle([
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ("LINEBELOW", (0, 0), (-1, 0), 1, CM),
    ]))
    elements.append(mt)
    elements.append(Spacer(1, 10 * mm))
    elements.append(Paragraph(
        f"This assessment evaluates the corrosion risk for <b>{rd['asset']}</b> located in "
        f"<b>{rd['location']}</b>. The analysis identifies an ISO {rd['iso_category']} ({rd['classification']}) "
        f"corrosivity classification with a composite risk score of <b>{rd['risk_score']}/100</b>. "
        f"The structural health index stands at <b>{rd['health_index']}%</b>, indicating moderate degradation "
        f"requiring attention within the next <b>{rd['remaining_life']}</b>.",
        S_BODY,
    ))
    elements.append(Spacer(1, 8 * mm))
    elements.append(Paragraph("<b>KEY FINDINGS</b>", S_H2))
    for f in rd.get("key_findings", []):
        elements.append(Paragraph(f"\u2022  {f}", S_BULLET))
    return elements


def _build_asset_materials(rd: dict) -> list:
    """Page 3: Asset & Material Composition."""
    elements = []
    elements.append(Paragraph("ASSET & MATERIAL COMPOSITION", S_H))
    elements.append(Spacer(1, 5 * mm))
    elements.append(Paragraph("<b>Asset Details</b>", S_H2))
    ad = [
        [Paragraph("Parameter", S_TH), Paragraph("Value", S_TH)],
        [Paragraph("Asset Name", S_TC), Paragraph(rd["asset"], S_TC)],
        [Paragraph("Location", S_TC), Paragraph(rd["location"], S_TC)],
        [Paragraph("Asset Type", S_TC), Paragraph(rd.get("asset_type", "N/A"), S_TC)],
        [Paragraph("Year Constructed", S_TC), Paragraph(rd.get("year_constructed", "N/A"), S_TC)],
        [Paragraph("Design Life", S_TC), Paragraph(rd.get("design_life", "N/A"), S_TC)],
        [Paragraph("ISO Category", S_TC), Paragraph(f"{rd['iso_category']} (High Corrosivity)", S_TC)],
        [Paragraph("Exposure Class", S_TC), Paragraph(rd.get("exposure_class", "N/A"), S_TC)],
    ]
    at = Table(ad, colWidths=[50 * mm, 110 * mm])
    at.setStyle(TableStyle(_table_style_base()))
    elements.append(at)
    elements.append(Spacer(1, 10 * mm))
    elements.append(Paragraph("<b>Material Breakdown</b>", S_H2))
    mh = [
        Paragraph("MATERIAL", S_TH), Paragraph("ROLE", S_TH),
        Paragraph("SUSCEPTIBILITY", S_THC), Paragraph("RATE (mm/yr)", S_THC),
        Paragraph("CONTRIBUTION", S_THC), Paragraph("RISK", S_THC),
    ]
    rows = [mh]
    for m in rd["materials"]:
        sc = get_badge_color(m["susceptibility"])
        risk_level = "HIGH" if m["risk"] > 60 else ("MODERATE" if m["risk"] > 30 else "LOW")
        rows.append([
            Paragraph(m["name"], S_TCB),
            Paragraph(m["role"], S_TC),
            Paragraph(
                f'<font color="#{sc.hexval()[2:]}">{m["susceptibility"]}</font>',
                ParagraphStyle("SC", fontName="Helvetica-Bold", fontSize=8.5,
                               textColor=sc, leading=11, alignment=TA_CENTER),
            ),
            Paragraph(f'{m["rate"]:.4f}', S_TCC),
            Paragraph(f'{m["contribution"]:.1f}%', S_TCC),
            badge(f'{m["risk"]}/100', get_badge_color(risk_level)),
        ])
    mt = Table(rows, colWidths=[30 * mm, 28 * mm, 28 * mm, 25 * mm, 25 * mm, 24 * mm])
    mt.setStyle(TableStyle(_table_style_base()))
    elements.append(mt)
    return elements


def _build_environmental(rd: dict) -> list:
    """Page 4: Environmental Analysis."""
    elements = []
    elements.append(Paragraph("ENVIRONMENTAL ANALYSIS", S_H))
    elements.append(Spacer(1, 5 * mm))
    eh = [
        Paragraph("PARAMETER", S_TH), Paragraph("VALUE", S_THC),
        Paragraph("RANGE", S_THC), Paragraph("IMPACT", S_THC),
    ]
    rows = [eh]
    for e in rd["environment"]:
        ic = get_badge_color(e["impact"])
        rows.append([
            Paragraph(e["param"], S_TCB),
            Paragraph(e["value"], S_TCCB),
            Paragraph(e["range"], S_TCC),
            Paragraph(
                f'<font color="#{ic.hexval()[2:]}">{e["impact"]}</font>',
                ParagraphStyle("IC", fontName="Helvetica-Bold", fontSize=8.5,
                               textColor=ic, leading=11, alignment=TA_CENTER),
            ),
        ])
    et = Table(rows, colWidths=[40 * mm, 35 * mm, 40 * mm, 45 * mm])
    et.setStyle(TableStyle(_table_style_base()))
    elements.append(et)
    elements.append(Spacer(1, 10 * mm))
    elements.append(Paragraph("<b>KEY ENVIRONMENTAL DRIVERS</b>", S_H2))
    elements.append(Spacer(1, 3 * mm))
    for d in rd.get("environmental_drivers", []):
        elements.append(Paragraph(f"\u2022  <b>{d['title']}:</b> {d['text']}", S_BULLET))
        elements.append(Spacer(1, 3 * mm))
    return elements


def _build_methodology(rd: dict) -> list:
    """Page 5: Corrosion Prediction & Methodology."""
    elements = []
    elements.append(Paragraph("CORROSION PREDICTION & METHODOLOGY", S_H))
    elements.append(Spacer(1, 5 * mm))
    elements.append(Paragraph("<b>Seasonal Corrosion Rates</b>", S_H2))
    sd = [
        [Paragraph("SEASON", S_TH), Paragraph("DURATION", S_THC),
         Paragraph("RATE (mm/yr)", S_THC), Paragraph("CONFIDENCE", S_THC)],
        [Paragraph("Dry Season", S_TC), Paragraph("Oct \u2013 Feb", S_TCC),
         Paragraph(f'{rd["dry_rate"]:.4f}', S_TCCB), Paragraph("\u00b18%", S_TCC)],
        [Paragraph("Annual Average", S_TCB), Paragraph("12 months", S_TCC),
         Paragraph(f'{rd["annual_rate"]:.4f}', S_TCCB), Paragraph("\u00b15%", S_TCC)],
        [Paragraph("Monsoon Season", S_TC), Paragraph("Jun \u2013 Sep", S_TCC),
         Paragraph(f'{rd["monsoon_rate"]:.4f}', S_TCCB), Paragraph("\u00b112%", S_TCC)],
    ]
    st = Table(sd, colWidths=[40 * mm, 35 * mm, 40 * mm, 45 * mm])
    st.setStyle(TableStyle(_table_style_base() + [
        ("BACKGROUND", (0, 3), (-1, 3), HexColor("#ffebee")),
    ]))
    elements.append(st)
    elements.append(Spacer(1, 10 * mm))
    elements.append(Paragraph("<b>Methodology Steps</b>", S_H2))
    steps = [
        "Environmental dose quantification (TDD, SO2, chloride per ISO 9223 Annex B)",
        "ISO category mapping via dose-response curves (C1-CX)",
        "Material-susceptibility weighting by alloy composition",
        "Seasonal modulation using 10-year meteorological coefficients",
        "RUL projection via ISO 9224 bi-linear degradation model",
    ]
    for i, step in enumerate(steps, 1):
        elements.append(Paragraph(f"<b>{i}.</b> {step}", S_BULLET))
    return elements


def _build_recommendations(rd: dict) -> list:
    """Page 6: Recommendations & Confidence."""
    elements = []
    elements.append(Paragraph("RECOMMENDATIONS & CONFIDENCE", S_H))
    elements.append(Spacer(1, 5 * mm))
    elements.append(Paragraph("<b>Recommended Actions</b>", S_H2))
    for rec in rd.get("recommendations", []):
        if isinstance(rec, dict):
            elements.append(Paragraph(
                f"\u2022  <b>{rec.get('priority', '')}:</b> {rec.get('text', '')}", S_BULLET,
            ))
        else:
            elements.append(Paragraph(f"\u2022  {rec}", S_BULLET))
    elements.append(Spacer(1, 10 * mm))
    elements.append(Paragraph("<b>Confidence Metrics</b>", S_H2))
    cm_header = [
        Paragraph("METRIC", S_TH), Paragraph("VALUE", S_THC),
        Paragraph("ASSESSMENT", S_THC),
    ]
    cm_rows = [cm_header]
    for cm in rd.get("confidence_metrics", []):
        cm_rows.append([
            Paragraph(cm["metric"], S_TCB),
            Paragraph(cm["value"], S_TCCB),
            Paragraph(cm["assessment"], S_TCC),
        ])
    cmt = Table(cm_rows, colWidths=[55 * mm, 35 * mm, 70 * mm])
    cmt.setStyle(TableStyle(_table_style_base()))
    elements.append(cmt)
    elements.append(Spacer(1, 8 * mm))
    elements.append(Paragraph("<b>Limitations</b>", S_H2))
    for lim in rd.get("limitations", []):
        elements.append(Paragraph(f"\u2022  {lim}", S_BULLET))
    return elements


def _build_iso_reference(rd: dict) -> list:
    """Page 7: ISO 9223:2012 Reference Table."""
    elements = []
    elements.append(Paragraph(
        "ISO 9223:2012 REFERENCE \u2014 FIRST-YEAR CORROSION RATES (CARBON STEEL)", S_H,
    ))
    elements.append(Spacer(1, 5 * mm))
    # C4 highlight style
    S_C4 = ParagraphStyle(
        "C4HL", fontName="Helvetica-Bold", fontSize=9, textColor=CA,
        alignment=TA_CENTER, leading=12,
    )
    iso_data = [
        [Paragraph("CATEGORY", S_THC), Paragraph("CORROSIVITY", S_TH),
         Paragraph("\u03bcm/yr", S_THC), Paragraph("mm/yr", S_THC),
         Paragraph("Zinc (\u03bcm/yr)", S_THC), Paragraph("Copper (\u03bcm/yr)", S_THC)],
        [Paragraph("C1", S_TCC), Paragraph("Very Low", S_TC),
         Paragraph("\u2264 1.3", S_TCC), Paragraph("\u2264 0.0013", S_TCC),
         Paragraph("\u2264 0.1", S_TCC), Paragraph("\u2264 0.1", S_TCC)],
        [Paragraph("C2", S_TCC), Paragraph("Low", S_TC),
         Paragraph("1.3 \u2013 25", S_TCC), Paragraph("0.0013 \u2013 0.025", S_TCC),
         Paragraph("0.1 \u2013 0.7", S_TCC), Paragraph("0.1 \u2013 0.6", S_TCC)],
        [Paragraph("C3", S_TCC), Paragraph("Medium", S_TC),
         Paragraph("25 \u2013 50", S_TCC), Paragraph("0.025 \u2013 0.050", S_TCC),
         Paragraph("0.7 \u2013 2.1", S_TCC), Paragraph("0.6 \u2013 1.3", S_TCC)],
        [Paragraph("C4", S_C4), Paragraph("High", S_C4),
         Paragraph("50 \u2013 80", S_C4), Paragraph("0.050 \u2013 0.080", S_C4),
         Paragraph("2.1 \u2013 4.2", S_C4), Paragraph("1.3 \u2013 2.8", S_C4)],
        [Paragraph("C5", S_TCC), Paragraph("Very High", S_TC),
         Paragraph("80 \u2013 200", S_TCC), Paragraph("0.080 \u2013 0.200", S_TCC),
         Paragraph("4.2 \u2013 8.4", S_TCC), Paragraph("2.8 \u2013 5.6", S_TCC)],
        [Paragraph("CX", S_TCC), Paragraph("Extreme", S_TC),
         Paragraph("200 \u2013 700", S_TCC), Paragraph("0.200 \u2013 0.700", S_TCC),
         Paragraph("8.4 \u2013 25", S_TCC), Paragraph("5.6 \u2013 10", S_TCC)],
    ]
    iso_t = Table(iso_data, colWidths=[22 * mm, 28 * mm, 25 * mm, 30 * mm, 32 * mm, 32 * mm])
    iso_t.setStyle(TableStyle(_table_style_base() + [
        ("BACKGROUND", (0, 4), (-1, 4), CGL),
        ("LINEABOVE", (0, 4), (-1, 4), 1, CA),
        ("LINEBELOW", (0, 4), (-1, 4), 1, CA),
    ]))
    elements.append(iso_t)
    elements.append(Spacer(1, 8 * mm))
    elements.append(Paragraph(
        f'<font color="#{CA.hexval()[2:]}">'
        f'\u25b6 This simulation result: ISO C4 (High) \u2014 highlighted above.</font>',
        ParagraphStyle("HN", fontName="Helvetica-Bold", fontSize=9,
                       textColor=CA, leading=14),
    ))
    return elements


def _build_provenance(rd: dict) -> list:
    """Page 8: Recent Assessments & Document Provenance."""
    elements = []
    elements.append(Paragraph("RECENT ASSESSMENTS", S_H))
    elements.append(Spacer(1, 5 * mm))
    rh = [
        Paragraph("ASSET", S_TH), Paragraph("LOCATION", S_THC),
        Paragraph("ISO", S_THC), Paragraph("RUL", S_THC),
        Paragraph("DATE", S_THC), Paragraph("RISK", S_THC),
    ]
    rr = [rh]
    for a in rd["recent"]:
        rc = get_badge_color(a["risk"])
        rr.append([
            Paragraph(a["name"], S_TCB), Paragraph(a["location"], S_TCC),
            Paragraph(a["iso"], S_TCC), Paragraph(a["life"], S_TCC),
            Paragraph(a["date"], S_TCC), badge(a["risk"], rc),
        ])
    rt = Table(rr, colWidths=[40 * mm, 30 * mm, 20 * mm, 25 * mm, 25 * mm, 30 * mm])
    rt.setStyle(TableStyle(_table_style_base()))
    elements.append(rt)
    elements.append(Spacer(1, 15 * mm))
    elements.append(Paragraph("DOCUMENT PROVENANCE", S_H))
    elements.append(Spacer(1, 5 * mm))
    prov = [
        [Paragraph("ALGORITHM VERSION", S_PROVB), Paragraph(ENGINE, S_PROV)],
        [Paragraph("DETERMINISTIC MODEL", S_PROVB),
         Paragraph("ISO 9223 dose-response + ISO 9224 bi-linear progression", S_PROV)],
        [Paragraph("CALIBRATION DATASET", S_PROVB),
         Paragraph("Mumbai Regional (published environmental data)", S_PROV)],
        [Paragraph("CONFIDENCE LEVEL", S_PROVB),
         Paragraph(f"{rd.get('confidence', 'N/A')}% (High data quality)", S_PROV)],
        [Paragraph("OUTPUT TIMESTAMP", S_PROVB),
         Paragraph(f"{rd.get('date', 'N/A')} {rd.get('time', 'N/A')} UTC", S_PROV)],
        [Paragraph("DOCUMENT HASH", S_PROVB),
         Paragraph(rd.get("doc_hash", "N/A"), S_PROV)],
        [Paragraph("CLASSIFICATION", S_PROVB),
         Paragraph("CONFIDENTIAL \u2014 Patent Pending", S_PROV)],
    ]
    pt = Table(prov, colWidths=[50 * mm, 110 * mm])
    pt.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ("LEFTPADDING", (0, 0), (-1, -1), 8),
        ("RIGHTPADDING", (0, 0), (-1, -1), 8),
        ("BACKGROUND", (0, 0), (-1, -1), CL),
        ("LINEBELOW", (0, 0), (-1, -2), 0.5, CM),
        ("LINEABOVE", (0, 0), (-1, 0), 1.5, CP),
        ("LINEBELOW", (0, -1), (-1, -1), 1.5, CP),
    ]))
    elements.append(pt)
    elements.append(Spacer(1, 12 * mm))
    elements.append(Paragraph(
        "<b>LEGAL NOTICE</b><br/>"
        "This report was generated by deterministic algorithms without human intervention. "
        "All predictions, classifications, and recommendations are derived from ISO-standardized "
        "corrosion models calibrated to regional environmental datasets. All calculations are "
        "reproducible given identical input parameters. Patent pending.",
        ParagraphStyle("LegalNotice", fontName="Helvetica", fontSize=8,
                       textColor=CM, leading=12, alignment=TA_JUSTIFY),
    ))
    return elements


# ============================================================
# PDF GENERATION (programmatic API)
# ============================================================

def generate_report_pdf(report_data: dict, output_path: str) -> str:
    """
    Generate a professional 8-page PDF report from report data.

    Args:
        report_data: Dictionary with all report fields.
        output_path: Path to write the PDF file.

    Returns:
        Absolute path of the generated PDF.
    """
    rd = report_data  # shorthand
    output_path = str(output_path)

    try:
        doc = SimpleDocTemplate(
            output_path,
            pagesize=A4,
            rightMargin=MR,
            leftMargin=ML,
            topMargin=MT,
            bottomMargin=MB,
            title=f"Corrosion Report: {rd.get('asset', 'Unknown')}",
            author=BRAND,
            subject="Corrosion Assessment Report",
        )
    except Exception as e:
        raise RuntimeError(f"Cannot create PDF document: {e}") from e

    # Build story
    story: list = []
    story.extend(_build_cover(rd))
    story.append(PageBreak())
    story.extend(_build_executive_summary(rd))
    story.append(PageBreak())
    story.extend(_build_asset_materials(rd))
    story.append(PageBreak())
    story.extend(_build_environmental(rd))
    story.append(PageBreak())
    story.extend(_build_methodology(rd))
    story.append(PageBreak())
    story.extend(_build_recommendations(rd))
    story.append(PageBreak())
    story.extend(_build_iso_reference(rd))
    story.append(PageBreak())
    story.extend(_build_provenance(rd))

    # Build PDF
    try:
        doc.build(
            story,
            onFirstPage=_cover_background,
            onLaterPages=_make_header_footer(rd),
        )
    except Exception as e:
        raise RuntimeError(f"PDF build failed: {e}") from e

    return os.path.abspath(output_path)


# ============================================================
# BATCH MODE
# ============================================================

def run_batch(batch_dir: str, output_dir: str) -> dict:
    """Generate PDFs for all JSON files in a directory."""
    batch_path = Path(batch_dir)
    out_path = Path(output_dir)
    out_path.mkdir(parents=True, exist_ok=True)

    results = {"total": 0, "success": 0, "failed": 0, "files": []}
    json_files = sorted(batch_path.glob("*.json"))

    if not json_files:
        print(f"No JSON files found in {batch_dir}")
        return results

    for jf in json_files:
        results["total"] += 1
        try:
            data = load_data(str(jf))
            pdf_name = f"{data['report_id']}.pdf"
            pdf_path = out_path / pdf_name
            generate_report_pdf(data, str(pdf_path))
            results["success"] += 1
            results["files"].append({"file": jf.name, "output": str(pdf_path), "status": "success"})
            print(f"  OK: {jf.name} -> {pdf_path}")
        except Exception as e:
            results["failed"] += 1
            results["files"].append({"file": jf.name, "status": "error", "error": str(e)})
            print(f"  FAIL: {jf.name}: {e}", file=sys.stderr)

    # Write summary
    summary_path = out_path / "batch_summary.json"
    with open(summary_path, "w", encoding="utf-8") as f:
        json.dump(results, f, indent=2)
    print(f"\nBatch summary: {summary_path}")

    return results


# ============================================================
# MAIN
# ============================================================

def main() -> None:
    """CLI entry point."""
    args = parse_args()

    # Batch mode
    if args.batch:
        print(f"Batch mode: {args.batch} -> {args.batch_output}")
        results = run_batch(args.batch, args.batch_output)
        print(f"\nBatch complete: {results['success']}/{results['total']} succeeded")
        return

    # Load data
    rd = load_data(args.input)

    # Validate-only mode
    if args.validate_only:
        schema = load_schema(args.schema)
        is_valid, errors = validate_data(rd, schema)
        if is_valid:
            print("Validation PASSED")
        else:
            print("Validation FAILED:")
            for e in errors:
                print(f"  - {e}")
            sys.exit(1)
        return

    # Generate PDF
    output_path = args.output
    try:
        result_path = generate_report_pdf(rd, output_path)
        print(f"\n{'=' * 60}")
        print(f"PDF GENERATED: {result_path}")
        print(f"  Report ID: {rd['report_id']}")
        print(f"  Document Hash: {rd.get('doc_hash', 'N/A')}")
        print(f"  Pages: {TOTAL_PAGES}")
        print(f"{'=' * 60}")
    except RuntimeError as e:
        print(f"ERROR: {e}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
