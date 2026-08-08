"""
Professional Engineering Report PDF Generation Service.

Generates ISO-compliant, patent-ready engineering consultancy reports
using ReportLab's platypus layout engine. Now with visual risk gauges,
gradient cover pages, progress bars, and improved typography.
"""

from __future__ import annotations

from datetime import datetime, timezone
import math
from io import BytesIO
from typing import Any

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm, inch, mm
from reportlab.platypus import (
    Flowable,
    Image,
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

from app.core.config import get_settings
from app.models.generated_report import ReportGenerateResponse

# ── Page dimensions ──────────────────────────────────────────────────
PAGE_WIDTH, PAGE_HEIGHT = A4
MARGIN_LEFT = 2.0 * cm
MARGIN_RIGHT = 2.0 * cm
MARGIN_TOP = 1.8 * cm
MARGIN_BOTTOM = 1.8 * cm
CONTENT_WIDTH = PAGE_WIDTH - MARGIN_LEFT - MARGIN_RIGHT

# ── Brand colours ────────────────────────────────────────────────────
DARK_NAVY = colors.HexColor("#0A1628")
TEAL_ACCENT = colors.HexColor("#00BCD4")
DARK_TEAL = colors.HexColor("#00838F")
WARM_ORANGE = colors.HexColor("#FF6F00")
SOFT_GREY = colors.HexColor("#ECEFF1")
MEDIUM_GREY = colors.HexColor("#78909C")
DARK_GREY = colors.HexColor("#37474F")
WHITE = colors.white
LIGHT_BG = colors.HexColor("#F5F7FA")
RISK_CRITICAL = colors.HexColor("#D32F2F")
RISK_HIGH = colors.HexColor("#F57C00")
RISK_MODERATE = colors.HexColor("#FBC02D")
RISK_LOW = colors.HexColor("#388E3C")
RISK_NEGLIGIBLE = colors.HexColor("#2E7D32")
BORDER_LIGHT = colors.HexColor("#CFD8DC")


# ── Styles ───────────────────────────────────────────────────────────
_styles = getSampleStyleSheet()


def _make_styles() -> dict[str, ParagraphStyle]:
    return {
        "cover_title": ParagraphStyle(
            "CoverTitle", fontName="Helvetica-Bold", fontSize=28,
            leading=34, textColor=WHITE, alignment=TA_CENTER, spaceAfter=6,
        ),
        "cover_subtitle": ParagraphStyle(
            "CoverSubtitle", fontName="Helvetica", fontSize=14,
            leading=18, textColor=colors.HexColor("#B0BEC5"),
            alignment=TA_CENTER, spaceAfter=30,
        ),
        "cover_label": ParagraphStyle(
            "CoverLabel", fontName="Helvetica", fontSize=10,
            leading=14, textColor=colors.HexColor("#90A4AE"),
            alignment=TA_CENTER, spaceAfter=4,
        ),
        "cover_value": ParagraphStyle(
            "CoverValue", fontName="Helvetica-Bold", fontSize=11,
            leading=15, textColor=WHITE, alignment=TA_CENTER, spaceAfter=12,
        ),
        "patent_notice": ParagraphStyle(
            "PatentNotice", fontName="Helvetica-Oblique", fontSize=7.5,
            leading=10, textColor=colors.HexColor("#78909C"),
            alignment=TA_CENTER, spaceBefore=20,
        ),
        "h1": ParagraphStyle(
            "ReportH1", fontName="Helvetica-Bold", fontSize=16,
            leading=20, textColor=DARK_NAVY, spaceBefore=18, spaceAfter=10,
            borderPadding=(0, 0, 4, 0),
        ),
        "h2": ParagraphStyle(
            "ReportH2", fontName="Helvetica-Bold", fontSize=12,
            leading=16, textColor=DARK_TEAL, spaceBefore=14, spaceAfter=6,
        ),
        "h3": ParagraphStyle(
            "ReportH3", fontName="Helvetica-Bold", fontSize=10,
            leading=14, textColor=DARK_GREY, spaceBefore=10, spaceAfter=4,
        ),
        "body": ParagraphStyle(
            "ReportBody", fontName="Helvetica", fontSize=9,
            leading=13, textColor=DARK_GREY, spaceAfter=6, alignment=TA_LEFT,
        ),
        "body_small": ParagraphStyle(
            "ReportBodySmall", fontName="Helvetica", fontSize=8,
            leading=11, textColor=MEDIUM_GREY, spaceAfter=4,
        ),
        "bullet": ParagraphStyle(
            "ReportBullet", fontName="Helvetica", fontSize=9,
            leading=13, textColor=DARK_GREY, leftIndent=14,
            bulletIndent=4, spaceAfter=3,
        ),
        "table_header": ParagraphStyle(
            "TableHeader", fontName="Helvetica-Bold", fontSize=8,
            leading=11, textColor=WHITE, alignment=TA_CENTER,
        ),
        "table_cell": ParagraphStyle(
            "TableCell", fontName="Helvetica", fontSize=8,
            leading=11, textColor=DARK_GREY, alignment=TA_CENTER,
        ),
        "table_cell_left": ParagraphStyle(
            "TableCellLeft", fontName="Helvetica", fontSize=8,
            leading=11, textColor=DARK_GREY, alignment=TA_LEFT,
        ),
        "footer": ParagraphStyle(
            "Footer", fontName="Helvetica", fontSize=7,
            leading=9, textColor=MEDIUM_GREY, alignment=TA_CENTER,
        ),
        "disclaimer": ParagraphStyle(
            "Disclaimer", fontName="Helvetica-Oblique", fontSize=7.5,
            leading=10, textColor=MEDIUM_GREY, alignment=TA_LEFT,
            spaceBefore=10,
        ),
    }


S = _make_styles()


# ── Visual Flowables ─────────────────────────────────────────────────

class _HorizontalRule(Flowable):
    """Horizontal rule with optional gradient effect."""
    def __init__(self, width: float | None = None, color: colors.Color = BORDER_LIGHT,
                 thickness: float = 0.5, gradient: bool = False) -> None:
        super().__init__()
        self._line_width = width or CONTENT_WIDTH
        self._color = color
        self._thickness = thickness
        self._gradient = gradient
        self.width = self._line_width
        self.height = self._thickness + 6 if gradient else self._thickness + 4

    def draw(self) -> None:
        if self._gradient:
            steps = 20
            step_w = self._line_width / steps
            for i in range(steps):
                ratio = 1.0 - (i / steps)
                # Create gradient from teal to transparent
                r = TEAL_ACCENT.red * ratio
                g = TEAL_ACCENT.green * ratio
                b = TEAL_ACCENT.blue * ratio
                clr = colors.Color(r, g, b)
                self.canv.setStrokeColor(clr)
                self.canv.setLineWidth(self._thickness)
                self.canv.line(i * step_w, 3, (i + 1) * step_w, 3)
        else:
            self.canv.setStrokeColor(self._color)
            self.canv.setLineWidth(self._thickness)
            self.canv.line(0, 2, self._line_width, 2)


class _RiskGauge(Flowable):
    """
    Horizontal risk gauge bar showing where a score falls on the
    risk spectrum. Shows a colored gradient bar with a marker arrow
    and labeled risk zones.
    """
    def __init__(self, score: float = 0, max_score: float = 100,
                 width: float = CONTENT_WIDTH, height: float = 55,
                 label: str = "Composite Risk Score") -> None:
        super().__init__()
        self.score = min(max(score, 0), max_score)
        self.max_score = max_score
        self._width = width
        self._height = height
        self.label = label
        self.width = width
        self.height = height

    def _zone_color(self, ratio: float) -> colors.Color:
        if ratio < 0.25:
            return RISK_LOW
        elif ratio < 0.45:
            return RISK_MODERATE
        elif ratio < 0.70:
            return RISK_HIGH
        else:
            return RISK_CRITICAL

    def draw(self) -> None:
        c = self.canv
        w = self._width
        h = self._height
        bar_y = h - 22
        bar_h = 12
        pad = 2
        seg_w = (w - 2 * pad) / 100  # 1 point = 1 segment

        # ── Background bar (zones) ──
        # Draw four colored zones
        zones = [
            (0, 24, RISK_LOW, "LOW"),
            (25, 44, RISK_MODERATE, "MODERATE"),
            (45, 69, RISK_HIGH, "HIGH"),
            (70, 100, RISK_CRITICAL, "CRITICAL"),
        ]
        for start, end, clr, _ in zones:
            x0 = pad + start * seg_w
            x1 = pad + min(end + 1, 100) * seg_w
            c.setFillColor(clr)
            c.rect(x0, bar_y, x1 - x0, bar_h, fill=1, stroke=0)

        # ── Score marker (triangle pointer) ──
        score_x = pad + self.score * seg_w
        c.setFillColor(DARK_NAVY)
        tri_h = 6
        # Triangle pointing down into the bar
        p = c.beginPath()
        p.moveTo(score_x - 4, bar_y + bar_h + tri_h)
        p.lineTo(score_x + 4, bar_y + bar_h + tri_h)
        p.lineTo(score_x, bar_y + bar_h)
        p.close()
        c.drawPath(p, fill=1, stroke=0)

        # ── Score value label above marker ──
        c.setFont("Helvetica-Bold", 8)
        c.setFillColor(DARK_NAVY)
        score_label = f"{self.score:.0f}/100"
        label_w = c.stringWidth(score_label, "Helvetica-Bold", 8)
        c.drawString(score_x - label_w / 2, bar_y + bar_h + tri_h + 2, score_label)

        # ── Zone labels below bar ──
        c.setFont("Helvetica", 6)
        c.setFillColor(DARK_GREY)
        for start, end, _, zname in zones:
            cx = pad + (start + end) / 2 * seg_w
            zw = c.stringWidth(zname, "Helvetica", 6)
            c.drawString(cx - zw / 2, bar_y - 8, zname)

        # ── Title label ──
        c.setFont("Helvetica-Bold", 8)
        c.setFillColor(DARK_GREY)
        c.drawString(0, h - 4, self.label)


class _ProgressBar(Flowable):
    """Small horizontal progress bar for table cell use."""
    def __init__(self, value: float = 0, max_value: float = 100,
                 width: float = 80, height: float = 10,
                 color_low: colors.Color = RISK_LOW,
                 color_high: colors.Color = RISK_CRITICAL) -> None:
        super().__init__()
        self.value = min(max(value, 0), max_value)
        self.max_value = max_value
        self._width = width
        self._height = height
        self.color_low = color_low
        self.color_high = color_high
        self.width = width
        self.height = height

    def draw(self) -> None:
        ratio = self.value / self.max_value
        c = self.canv

        # Background
        c.setFillColor(colors.HexColor("#E8E8E8"))
        c.rect(0, 0, self._width, self._height, fill=1, stroke=0)

        # Filled portion — interpolate color
        r = self.color_low.red + (self.color_high.red - self.color_low.red) * ratio
        g = self.color_low.green + (self.color_high.green - self.color_low.green) * ratio
        b = self.color_low.blue + (self.color_high.blue - self.color_low.blue) * ratio
        fill_clr = colors.Color(r, g, b)

        c.setFillColor(fill_clr)
        fill_w = self._width * ratio
        if fill_w > 2:
            c.rect(0, 0, fill_w, self._height, fill=1, stroke=0)

        # Label
        c.setFont("Helvetica-Bold", 6.5)
        c.setFillColor(WHITE if ratio > 0.4 else DARK_GREY)
        label = f"{self.value:.1f}%"
        lw = c.stringWidth(label, "Helvetica-Bold", 6.5)
        cx = min(fill_w - lw - 2, self._width - lw - 2) if fill_w > lw + 6 else fill_w + 3
        cx = max(cx, 2)
        c.drawString(cx, 2.5, label)


def _hr() -> Flowable:
    return _HorizontalRule()


def _kv_row(label: str, value: str) -> list[Paragraph]:
    return [
        Paragraph(f"<b>{label}</b>", S["table_cell_left"]),
        Paragraph(value, S["table_cell"]),
    ]


def _risk_color(level: str) -> colors.Color:
    mapping = {
        "critical": RISK_CRITICAL,
        "high": RISK_HIGH,
        "moderate": RISK_MODERATE,
        "low": RISK_LOW,
        "negligible": RISK_NEGLIGIBLE,
    }
    return mapping.get(level.strip().lower(), MEDIUM_GREY)


def _format_float(value: Any, decimals: int = 4) -> str:
    try:
        return f"{float(value):.{decimals}f}"
    except (ValueError, TypeError):
        return str(value) if value is not None else "—"


def _safe_str(value: Any, default: str = "—") -> str:
    return str(value) if value is not None else default


def _make_hexagon(canv, cx: float, cy: float, size: float,
                   line_color: colors.Color, line_width: float = 0.75) -> None:
    """Draw a hexagon outline centered at (cx, cy)."""
    p = canv.beginPath()
    for i in range(7):
        angle = (60 * i - 30) * math.pi / 180
        x = cx + size * math.cos(angle)
        y = cy + size * math.sin(angle)
        if i == 0:
            p.moveTo(x, y)
        else:
            p.lineTo(x, y)
    p.close()
    canv.setStrokeColor(line_color)
    canv.setLineWidth(line_width)
    canv.drawPath(p, fill=0, stroke=1)


def _make_hexagon_logo(canv, cx: float, cy: float, outer_size: float) -> None:
    """Draw a sophisticated dual-hexagon logo with gradient-like fill."""
    # Outer hexagon (teal outline)
    _make_hexagon(canv, cx, cy, outer_size,
                  line_color=TEAL_ACCENT,
                  line_width=0.8)
    # Inner hexagon (lighter teal)
    _make_hexagon(canv, cx, cy, outer_size * 0.65,
                  line_color=colors.HexColor("#80DEEA"),
                  line_width=0.5)
    # Center dot
    canv.setFillColor(TEAL_ACCENT)
    canv.circle(cx, cy, 1.5, fill=1, stroke=0)


# ── Page templates ───────────────────────────────────────────────────

def _cover_page_background(canvas: Any, doc: Any) -> None:
    """Draw the cover page background with gradient dark nav, accents, and hexagon logo."""
    canvas.saveState()

    # Full dark navy background
    canvas.setFillColor(DARK_NAVY)
    canvas.rect(0, 0, PAGE_WIDTH, PAGE_HEIGHT, fill=1, stroke=0)

    # Draw subtle grid pattern
    canvas.setStrokeColor(colors.HexColor("#1A2A44"))
    canvas.setLineWidth(0.2)
    for x in range(0, int(PAGE_WIDTH), 40):
        canvas.line(x, 0, x, PAGE_HEIGHT)
    for y in range(0, int(PAGE_HEIGHT), 40):
        canvas.line(0, y, PAGE_WIDTH, y)

    # Top gradient stripe (dark teal to teal)
    stripe_h = 10 * mm
    steps = 30
    for i in range(steps):
        ratio = i / steps
        r = 0.04 + 0.02 * ratio
        g = 0.35 + 0.4 * ratio
        b = 0.41 + 0.4 * ratio
        canvas.setFillColor(colors.Color(r, g, b))
        canvas.rect(0, PAGE_HEIGHT - stripe_h + (stripe_h / steps) * i,
                     PAGE_WIDTH, stripe_h / steps + 1, fill=1, stroke=0)

    # Thin bright accent line
    canvas.setFillColor(TEAL_ACCENT)
    canvas.rect(0, PAGE_HEIGHT - stripe_h, PAGE_WIDTH, 1.5 * mm, fill=1, stroke=0)

    # Bottom stripe
    canvas.setFillColor(DARK_TEAL)
    canvas.rect(0, 0, PAGE_WIDTH, 4 * mm, fill=1, stroke=0)

    # Hexagon logo — drawn centered at the top area
    _make_hexagon_logo(canvas, PAGE_WIDTH / 2, PAGE_HEIGHT - 11 * cm, 1.4 * cm)

    # Subtle decorative elements
    canvas.setStrokeColor(colors.HexColor("#1A3A5C"))
    canvas.setLineWidth(0.3)
    # Left decorative line
    canvas.line(2.5 * cm, PAGE_HEIGHT - 14 * cm, 2.5 * cm, PAGE_HEIGHT - 18 * cm)
    # Right decorative line
    canvas.line(PAGE_WIDTH - 2.5 * cm, PAGE_HEIGHT - 14 * cm,
                PAGE_WIDTH - 2.5 * cm, PAGE_HEIGHT - 18 * cm)

    canvas.restoreState()


def _normal_page_background(canvas: Any, doc: Any) -> None:
    """Draw header/footer on normal pages."""
    canvas.saveState()

    # Header line
    canvas.setStrokeColor(TEAL_ACCENT)
    canvas.setLineWidth(0.75)
    canvas.line(MARGIN_LEFT, PAGE_HEIGHT - MARGIN_TOP + 4 * mm,
                PAGE_WIDTH - MARGIN_RIGHT, PAGE_HEIGHT - MARGIN_TOP + 4 * mm)

    # Header text
    canvas.setFont("Helvetica", 7)
    canvas.setFillColor(MEDIUM_GREY)
    canvas.drawString(MARGIN_LEFT, PAGE_HEIGHT - MARGIN_TOP + 6 * mm,
                      "Predictive Corrosion Modeling — Engineering Report")
    canvas.drawRightString(PAGE_WIDTH - MARGIN_RIGHT,
                           PAGE_HEIGHT - MARGIN_TOP + 6 * mm,
                           f"Page {doc.page}")

    # Footer line
    canvas.setStrokeColor(BORDER_LIGHT)
    canvas.setLineWidth(0.5)
    canvas.line(MARGIN_LEFT, MARGIN_BOTTOM - 4 * mm,
                PAGE_WIDTH - MARGIN_RIGHT, MARGIN_BOTTOM - 4 * mm)

    # Footer text
    canvas.setFont("Helvetica", 6.5)
    canvas.setFillColor(MEDIUM_GREY)
    canvas.drawString(MARGIN_LEFT, MARGIN_BOTTOM - 8 * mm,
                      "Predictive Corrosion Modeling Engine — Confidential")
    canvas.drawRightString(PAGE_WIDTH - MARGIN_RIGHT, MARGIN_BOTTOM - 8 * mm,
                           datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"))

    canvas.restoreState()


# ── Report builder ───────────────────────────────────────────────────

class ReportPdfService:
    """Generate professional engineering PDF reports using ReportLab."""

    def __init__(self) -> None:
        self.settings = get_settings()

    def generate_pdf(self, report: Any) -> bytes:
        """Generate a professional PDF report from the report data."""
        last_error: Exception | None = None
        for attempt in range(1, self.settings.pdf_retry_attempts + 1):
            try:
                return self._render(report)
            except Exception as exc:
                last_error = exc
                continue
        raise RuntimeError(
            f"PDF generation failed after {self.settings.pdf_retry_attempts} attempts"
        ) from last_error

    def _render(self, report: Any) -> bytes:
        buf = BytesIO()
        doc = SimpleDocTemplate(
            buf, pagesize=A4,
            leftMargin=MARGIN_LEFT, rightMargin=MARGIN_RIGHT,
            topMargin=MARGIN_TOP, bottomMargin=MARGIN_BOTTOM,
            title="Predictive Corrosion Modeling — Engineering Report",
            author="Predictive Corrosion Modeling Team",
            subject="Corrosion Prediction & Infrastructure Lifecycle Assessment",
        )

        story: list[Flowable] = []

        # ── Convert to ReportGenerateResponse if needed ──────
        data: ReportGenerateResponse | None = None
        try:
            if isinstance(report, ReportGenerateResponse):
                data = report
            else:
                sim_id = getattr(report, "simulation_id", None) or getattr(report, "id", "unknown")
                data = ReportGenerateResponse(
                    simulation_id=sim_id,
                    material=getattr(report, "material", {"name": "Unknown", "alloy_group": "Unknown"}),
                    environment=getattr(report, "environment", {
                        "profile_name": "Unknown", "temperature_c": 0, "relative_humidity_pct": 0,
                        "chloride_ppm": 0, "ph": 7, "dissolved_oxygen_mg_l": 0,
                    }),
                    metrics=getattr(report, "metrics", {
                        "corrosion_rate_mm_per_year": 0,
                        "risk_classification": "Unknown",
                        "estimated_lifespan_years": 0,
                    }),
                    recommendation_summary=getattr(report, "recommendation_summary",
                                                   "No recommendation available."),
                    visual_summary=getattr(report, "visual_summary", {"intensity_map": []}),
                )
                for field in ("uncertainty_bands", "asset_info", "confidence_info",
                              "operator_guidance", "region_info", "methodology", "model_version",
                              "galvanic_assessment", "corrosion_fatigue_assessment",
                              "coating_assessment", "compliance_report"):
                    val = getattr(report, field, None)
                    if val is not None:
                        setattr(data, field, val)
        except Exception:
            data = ReportGenerateResponse(
                simulation_id=getattr(report, "id", "unknown"),
                material={"name": "Unknown", "alloy_group": "Unknown"},
                environment={"profile_name": "Unknown", "temperature_c": 0, "relative_humidity_pct": 0,
                              "chloride_ppm": 0, "ph": 7, "dissolved_oxygen_mg_l": 0},
                metrics={"corrosion_rate_mm_per_year": 0, "risk_classification": "N/A",
                          "estimated_lifespan_years": 0},
                recommendation_summary="Data unavailable for report generation.",
                visual_summary={"intensity_map": []},
            )

        self._build_cover(story, data)
        story.append(PageBreak())

        self._build_executive_summary(story, data)
        story.append(Spacer(1, 4 * mm))

        self._build_asset_information(story, data)
        story.append(Spacer(1, 4 * mm))

        self._build_environmental_summary(story, data)
        story.append(Spacer(1, 4 * mm))

        self._build_material_composition(story, data)
        story.append(Spacer(1, 4 * mm))

        self._build_simulation_methodology(story, data)
        story.append(Spacer(1, 4 * mm))

        self._build_standards_referenced(story, data)
        story.append(Spacer(1, 4 * mm))

        self._build_corrosion_calculations(story, data)
        story.append(Spacer(1, 4 * mm))

        self._build_risk_assessment(story, data)
        story.append(Spacer(1, 4 * mm))

        self._build_lifecycle_analysis(story, data)
        story.append(Spacer(1, 4 * mm))

        self._build_coating_assessment(story, data)
        story.append(Spacer(1, 4 * mm))

        self._build_galvanic_assessment(story, data)
        story.append(Spacer(1, 4 * mm))

        self._build_corrosion_fatigue_assessment(story, data)
        story.append(Spacer(1, 4 * mm))

        self._build_maintenance_recommendations(story, data)
        story.append(Spacer(1, 4 * mm))

        self._build_confidence_assessment(story, data)
        story.append(Spacer(1, 4 * mm))

        # ── Advanced physics assessments (extend pattern — return list) ──
        for builder in (
            self._build_scc_hic_assessment,
            self._build_soil_corrosivity_assessment,
            self._build_concrete_chloride_assessment,
            self._build_cp_assessment,
            self._build_erosion_corrosion_assessment,
            self._build_reliability_assessment,
            self._build_co2_h2s_assessment,
            self._build_pitting_assessment,
            self._build_crevice_assessment,
            self._build_climate_adaptive_assessment,
        ):
            story.extend(builder(data))
        story.append(Spacer(1, 4 * mm))

        self._build_engineering_assumptions(story, data)
        story.append(Spacer(1, 4 * mm))

        self._build_scientific_limitations(story, data)
        story.append(Spacer(1, 4 * mm))

        self._build_standards_compliance(story, data)
        story.append(Spacer(1, 4 * mm))

        self._build_references(story, data)
        story.append(Spacer(1, 4 * mm))

        self._build_report_metadata(story, data)

        doc.build(story, onFirstPage=_cover_page_background,
                  onLaterPages=_normal_page_background)
        return buf.getvalue()

    # ── Cover page ────────────────────────────────────────────────────

    def _build_cover(self, story: list[Flowable], data: ReportGenerateResponse) -> None:
        story.append(Spacer(1, 65 * mm))
        story.append(Paragraph("Predictive Corrosion Modeling", S["cover_title"]))
        story.append(Paragraph("Engineering Assessment Report", S["cover_subtitle"]))
        story.append(Spacer(1, 4 * mm))

        # Decorative HR
        story.append(_HorizontalRule(width=8 * cm, color=TEAL_ACCENT, thickness=0.8))
        story.append(Spacer(1, 14 * mm))

        metrics = data.metrics
        risk = _safe_str(metrics.get("risk_classification", ""))

        # Two-column cover info
        left_data = [
            ["Report ID", str(data.simulation_id)[:12] + "..."],
            ["Date", data.generated_at.strftime("%B %d, %Y")],
            ["Version", "2.0.0"],
        ]
        right_data = [
            ["Risk Level", risk.upper()],
            ["Corrosion Rate", f'{_format_float(metrics.get("corrosion_rate_mm_per_year", 0), 4)} mm/yr'],
            ["Est. Life", f'{_format_float(metrics.get("estimated_lifespan_years", 0), 1)} years'],
        ]

        left_table = Table(
            [[Paragraph(f"<b>{r[0]}</b>", S["cover_label"]),
              Paragraph(r[1], S["cover_value"])] for r in left_data],
            colWidths=[4 * cm, 5 * cm],
        )
        left_table.setStyle(TableStyle([
            ("ALIGN", (0, 0), (-1, -1), "LEFT"),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("TOPPADDING", (0, 0), (-1, -1), 0),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
        ]))

        right_table = Table(
            [[Paragraph(f"<b>{r[0]}</b>", S["cover_label"]),
              Paragraph(
                  f'<font color="{_risk_color(risk).hexval()}">{r[1]}</font>',
                  S["cover_value"])] for r in right_data],
            colWidths=[4 * cm, 5 * cm],
        )
        right_table.setStyle(TableStyle([
            ("ALIGN", (0, 0), (-1, -1), "LEFT"),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("TOPPADDING", (0, 0), (-1, -1), 0),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
        ]))

        cover_table = Table(
            [[left_table, right_table]],
            colWidths=[CONTENT_WIDTH * 0.5, CONTENT_WIDTH * 0.5],
        )
        cover_table.setStyle(TableStyle([
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ]))
        story.append(cover_table)

        story.append(Spacer(1, 20 * mm))

        model_ver = data.model_version or "global-calibrated-v1.1.0"
        story.append(Paragraph(f"Model: {model_ver}", S["cover_label"]))
        story.append(Spacer(1, 8 * mm))
        story.append(
            Paragraph(
                data.methodology.patent_notice.replace("\n", "<br/>"),
                S["patent_notice"],
            )
        )

    # ── Executive summary ─────────────────────────────────────────────

    def _build_executive_summary(self, story: list[Flowable],
                                  data: ReportGenerateResponse) -> None:
        story.append(Paragraph("1. Executive Summary", S["h1"]))
        story.append(_hr())

        metrics = data.metrics
        rate = _format_float(metrics.get("corrosion_rate_mm_per_year", 0), 4)
        life = _format_float(metrics.get("estimated_lifespan_years", 0), 1)
        risk = _safe_str(metrics.get("risk_classification", ""))
        score = metrics.get("composite_risk_score", None)
        score_str = f" {float(score):.1f}/100 |" if score is not None else ""

        # Summary text
        summary = (
            f"This report presents the findings of a deterministic corrosion simulation performed using the "
            f"Predictive Corrosion Modeling Engine (model version {data.model_version or 'global-calibrated-v1.1.0'}). "
            f"The analysis predicts a uniform corrosion rate of <b>{rate} mm/year</b> and an estimated remaining "
            f"useful life of <b>{life} years</b>. The composite risk classification is "
            f'<b><font color="{_risk_color(risk).hexval()}">{risk.upper()}</font></b>'
            f"{score_str}, indicating the recommended intervention priority for the assessed asset."
        )
        story.append(Paragraph(summary, S["body"]))
        story.append(Spacer(1, 2 * mm))

        region = data.region_info or {}
        if region.get("region_name"):
            story.append(
                Paragraph(
                    f"Regional calibration: <b>{region['region_name']}</b> "
                    f"(key: {region.get('region_key', 'N/A')}). "
                    f"The simulation was performed for a "
                    f"<b>{_safe_str(data.asset_info.get('asset_type', 'generic asset'))}</b> "
                    f"using the specified material and environmental input parameters detailed below.",
                    S["body"],
                )
            )

        story.append(Spacer(1, 2 * mm))
        rec = data.recommendation_summary
        if rec:
            story.append(Paragraph(f"<b>Recommendation:</b> {rec}", S["body"]))

        # Risk gauge visual
        story.append(Spacer(1, 4 * mm))
        if score is not None:
            story.append(_RiskGauge(score=float(score)))
        else:
            # Create a score based on risk classification
            default_scores = {"critical": 90, "high": 70, "moderate": 50,
                              "low": 20, "negligible": 5}
            story.append(_RiskGauge(
                score=default_scores.get(risk.strip().lower(), 50)
            ))

    # ── Asset information ─────────────────────────────────────────────

    def _build_asset_information(self, story: list[Flowable],
                                  data: ReportGenerateResponse) -> None:
        story.append(Paragraph("2. Asset Information", S["h1"]))
        story.append(_hr())

        asset = data.asset_info or {}
        rows = [
            _kv_row("Asset Type",
                     _safe_str(asset.get("asset_type", "—")).replace("_", " ").title()),
            _kv_row("Initial Thickness",
                     f'{_format_float(asset.get("initial_thickness_mm"), 1)} mm'
                     if asset.get("initial_thickness_mm") else "—"),
            _kv_row("Minimum Safe Thickness",
                     f'{_format_float(asset.get("minimum_safe_thickness_mm"), 1)} mm'
                     if asset.get("minimum_safe_thickness_mm") else "—"),
            _kv_row("Exposed Area",
                     f'{_format_float(asset.get("exposed_area_m2"), 1)} m\u00b2'
                     if asset.get("exposed_area_m2") else "—"),
            _kv_row("Exposure Time",
                     f'{_format_float(asset.get("exposure_time_hours"), 0)} hours'
                     if asset.get("exposure_time_hours") else "—"),
            _kv_row("Service Age",
                     f'{_format_float(asset.get("service_age_years"), 1)} years'
                     if asset.get("service_age_years") else "—"),
            _kv_row("Service Utilization",
                     f'{_safe_str(asset.get("service_utilization_pct"))}%'
                     if asset.get("service_utilization_pct") is not None else "—"),
        ]
        if asset.get("service_age_years") and asset.get("initial_thickness_mm"):
            sa = float(asset["service_age_years"])
            it = float(asset["initial_thickness_mm"])
            # Show life consumed progress bar
            life_consumed = min(100, (sa / max(sa + 20, 1)) * 100)
            rows.append([
                Paragraph("<b>Life Stage</b>", S["table_cell_left"]),
                _ProgressBar(value=life_consumed, height=12,
                             color_low=RISK_LOW, color_high=RISK_MODERATE),
            ])

        t = Table(rows, colWidths=[5.5 * cm, CONTENT_WIDTH - 5.5 * cm])
        t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#E3F2FD")),
            ("TEXTCOLOR", (0, 0), (0, -1), DARK_NAVY),
            ("ALIGN", (0, 0), (-1, -1), "LEFT"),
            ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("GRID", (0, 0), (-1, -1), 0.5, BORDER_LIGHT),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("ROWBACKGROUNDS", (0, 0), (0, -1), [
                colors.HexColor("#E3F2FD"), colors.HexColor("#F5F9FF")
            ]),
        ]))
        story.append(t)

    # ── Environmental summary ─────────────────────────────────────────

    def _build_environmental_summary(self, story: list[Flowable],
                                      data: ReportGenerateResponse) -> None:
        story.append(Paragraph("3. Environmental Summary", S["h1"]))
        story.append(_hr())

        env = data.environment
        rows = [
            _kv_row("Profile Name", _safe_str(env.get("profile_name", "—"))),
            _kv_row("Temperature",
                     f'{_format_float(env.get("temperature_c"), 1)} \u00b0C'),
            _kv_row("Relative Humidity",
                     f'{_format_float(env.get("relative_humidity_pct"), 0)}%'),
            _kv_row("Chloride Concentration",
                     f'{_format_float(env.get("chloride_ppm"), 0)} ppm'),
            _kv_row("pH", _format_float(env.get("ph"), 1)),
            _kv_row("Dissolved Oxygen",
                     f'{_format_float(env.get("dissolved_oxygen_mg_l"), 2)} mg/L'),
        ]
        t = Table(rows, colWidths=[5.5 * cm, CONTENT_WIDTH - 5.5 * cm])
        t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#E0F7FA")),
            ("TEXTCOLOR", (0, 0), (0, -1), DARK_TEAL),
            ("ALIGN", (0, 0), (-1, -1), "LEFT"),
            ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("GRID", (0, 0), (-1, -1), 0.5, BORDER_LIGHT),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [WHITE, colors.HexColor("#F5FFFE")]),
        ]))
        story.append(t)

        region = data.region_info or {}
        if region.get("region_name"):
            story.append(Spacer(1, 2 * mm))
            story.append(
                Paragraph(
                    f"<b>Regional Context:</b> The environmental assessment was calibrated using the "
                    f"<b>{region['region_name']}</b> calibration pack ({region.get('region_key', 'N/A')}), "
                    f"which adjusts environmental multipliers based on local climatological data, "
                    f"pollution monitoring, and soil conditions.",
                    S["body"],
                )
            )

    # ── Material composition ──────────────────────────────────────────

    def _build_material_composition(self, story: list[Flowable],
                                     data: ReportGenerateResponse) -> None:
        story.append(Paragraph("4. Material Composition", S["h1"]))
        story.append(_hr())

        mat = data.material
        rows = [
            _kv_row("Material Name",
                     _safe_str(mat.get("name", "—")).replace("_", " ").title()),
            _kv_row("Alloy Group",
                     _safe_str(mat.get("alloy_group", "—")).replace("_", " ").title()),
            _kv_row("Density",
                     f'{_format_float(mat.get("density_kg_m3"), 0)} kg/m\u00b3'
                     if mat.get("density_kg_m3") else "—"),
            _kv_row("Electrochemical Potential",
                     f'{_format_float(mat.get("electrochemical_potential_v"), 3)} V'
                     if mat.get("electrochemical_potential_v") else "—"),
        ]
        t = Table(rows, colWidths=[5.5 * cm, CONTENT_WIDTH - 5.5 * cm])
        t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#F3E5F5")),
            ("TEXTCOLOR", (0, 0), (0, -1), colors.HexColor("#6A1B9A")),
            ("ALIGN", (0, 0), (-1, -1), "LEFT"),
            ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("GRID", (0, 0), (-1, -1), 0.5, BORDER_LIGHT),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [WHITE, colors.HexColor("#FDF5FF")]),
        ]))
        story.append(t)

    # ── Simulation methodology ────────────────────────────────────────

    def _build_simulation_methodology(self, story: list[Flowable],
                                       data: ReportGenerateResponse) -> None:
        story.append(Paragraph("5. Simulation Methodology", S["h1"]))
        story.append(_hr())

        meth = data.methodology
        story.append(Paragraph("5.1 Prediction Workflow", S["h2"]))
        story.append(Paragraph(meth.prediction_workflow, S["body"]))
        story.append(Paragraph("5.2 Calibration Methodology", S["h2"]))
        story.append(Paragraph(meth.calibration_methodology, S["body"]))
        story.append(Paragraph("5.3 Material Modelling Approach", S["h2"]))
        story.append(Paragraph(meth.material_modelling_approach, S["body"]))
        story.append(Paragraph("5.4 Confidence Methodology", S["h2"]))
        story.append(Paragraph(meth.confidence_methodology, S["body"]))
        story.append(Paragraph("5.5 Seasonal Adaptation Strategy", S["h2"]))
        story.append(Paragraph(meth.seasonal_adaptation_strategy, S["body"]))

    # ── Standards referenced ──────────────────────────────────────────

    def _build_standards_referenced(self, story: list[Flowable],
                                     data: ReportGenerateResponse) -> None:
        story.append(Paragraph("6. Engineering Standards Referenced", S["h1"]))
        story.append(_hr())
        for std in data.methodology.standards_referenced:
            story.append(Paragraph(f"\u2022 {std}", S["bullet"]))

    # ── Corrosion calculations ────────────────────────────────────────

    def _build_corrosion_calculations(self, story: list[Flowable],
                                       data: ReportGenerateResponse) -> None:
        story.append(Paragraph("7. Corrosion Calculations", S["h1"]))
        story.append(_hr())

        metrics = data.metrics
        rate = _format_float(metrics.get("corrosion_rate_mm_per_year", 0), 4)
        design_rate = _format_float(
            data.asset_info.get("design_corrosion_rate_mm_per_year"), 4
        ) if data.asset_info.get("design_corrosion_rate_mm_per_year") else rate

        rows = [
            _kv_row("Uniform Corrosion Rate", f"{rate} mm/year"),
            _kv_row("Design Corrosion Rate", f"{design_rate} mm/year"),
        ]

        ub = data.uncertainty_bands or {}
        if "corrosion_rate_mm_per_year" in ub:
            band = ub["corrosion_rate_mm_per_year"]
            rows.append(_kv_row(
                "Rate Uncertainty (99% CI)",
                f"[{_format_float(band.get('lower', 0), 4)}, "
                f"{_format_float(band.get('upper', 0), 4)}] mm/year",
            ))

        t = Table(rows, colWidths=[6.5 * cm, CONTENT_WIDTH - 6.5 * cm])
        t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#FFF3E0")),
            ("TEXTCOLOR", (0, 0), (0, -1), WARM_ORANGE),
            ("ALIGN", (0, 0), (-1, -1), "LEFT"),
            ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("GRID", (0, 0), (-1, -1), 0.5, BORDER_LIGHT),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1),
             [WHITE, colors.HexColor("#FFFBF5")]),
        ]))
        story.append(t)

        story.append(Spacer(1, 2 * mm))
        story.append(Paragraph(
            "The uniform corrosion rate is computed using a multi-factor environmental model "
            "that incorporates temperature (Arrhenius Q10 scaling), relative humidity (electrolyte "
            "film persistence), chloride deposition (passive film breakdown), pH deviation, "
            "dissolved oxygen concentration, UV exposure, microbially influenced corrosion (MIC) "
            "activity, and soil resistivity (for buried assets).",
            S["body"],
        ))

    # ── Risk assessment ───────────────────────────────────────────────

    def _build_risk_assessment(self, story: list[Flowable],
                                data: ReportGenerateResponse) -> None:
        story.append(Paragraph("8. Risk Assessment", S["h1"]))
        story.append(_hr())

        metrics = data.metrics
        risk = _safe_str(metrics.get("risk_classification", ""))
        score = metrics.get("composite_risk_score", None)
        score_val = float(score) if score is not None else 50
        score_str = _format_float(score, 1) if score is not None else "—"
        risk_color = _risk_color(risk)

        rows = [
            _kv_row("Risk Classification",
                     f'<font color="{risk_color.hexval()}"><b>{risk.upper()}</b></font>'),
            _kv_row("Composite Risk Score", f"{score_str}/100"),
        ]

        ub = data.uncertainty_bands or {}
        if "composite_risk_score" in ub:
            band = ub["composite_risk_score"]
            rows.append(_kv_row(
                "Risk Uncertainty (99% CI)",
                f"[{_format_float(band.get('lower', 0), 1)}, "
                f"{_format_float(band.get('upper', 0), 1)}]",
            ))

        t = Table(rows, colWidths=[6.5 * cm, CONTENT_WIDTH - 6.5 * cm])
        risk_bg = (colors.HexColor("#FFEBEE")
                   if "critical" in risk.lower() or "high" in risk.lower()
                   else colors.HexColor("#E8F5E9"))
        t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (0, -1), risk_bg),
            ("TEXTCOLOR", (0, 0), (0, -1), DARK_NAVY),
            ("ALIGN", (0, 0), (-1, -1), "LEFT"),
            ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 9),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("GRID", (0, 0), (-1, -1), 0.5, BORDER_LIGHT),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1),
             [WHITE, colors.HexColor("#FFF5F5") if "critical" in risk.lower()
              else colors.HexColor("#F5FFF5")]),
        ]))
        story.append(t)

        # Visual risk gauge
        story.append(Spacer(1, 4 * mm))
        story.append(_RiskGauge(score=score_val))

        # Risk meaning
        risk_meaning = {
            "critical": "Immediate intervention required. High probability of functional failure "
                        "before the next inspection cycle.",
            "high": "Elevated risk. Advance the inspection cadence and plan intervention within 30 days.",
            "moderate": "Moderate risk. Schedule preventive maintenance in the upcoming quarter.",
            "low": "Low risk. Continue routine monitoring and standard condition assessment.",
            "negligible": "Negligible risk. Routine observation is sufficient.",
        }
        meaning = risk_meaning.get(risk.strip().lower(), "")
        if meaning:
            story.append(Spacer(1, 2 * mm))
            story.append(Paragraph(f"<b>Interpretation:</b> {meaning}", S["body"]))

        # Risk bands legend table
        story.append(Spacer(1, 4 * mm))
        legend_data = [
            [
                Paragraph("Classification", S["table_header"]),
                Paragraph("Risk Score Range", S["table_header"]),
                Paragraph("Intervention Priority", S["table_header"]),
                Paragraph("Visual Guide", S["table_header"]),
            ],
            [
                Paragraph(f'<font color="{RISK_CRITICAL.hexval()}"><b>CRITICAL</b></font>',
                          S["table_cell"]),
                Paragraph("85 \u2013 100", S["table_cell"]),
                Paragraph("Emergency intervention within 7 days", S["table_cell"]),
                _ProgressBar(value=100, width=50, height=8,
                             color_low=RISK_CRITICAL, color_high=RISK_CRITICAL),
            ],
            [
                Paragraph(f'<font color="{RISK_HIGH.hexval()}"><b>HIGH</b></font>',
                          S["table_cell"]),
                Paragraph("65 \u2013 84", S["table_cell"]),
                Paragraph("Advance inspection within 30 days", S["table_cell"]),
                _ProgressBar(value=75, width=50, height=8,
                             color_low=RISK_HIGH, color_high=RISK_HIGH),
            ],
            [
                Paragraph(f'<font color="{RISK_MODERATE.hexval()}"><b>MODERATE</b></font>',
                          S["table_cell"]),
                Paragraph("40 \u2013 64", S["table_cell"]),
                Paragraph("Schedule maintenance within the quarter", S["table_cell"]),
                _ProgressBar(value=55, width=50, height=8,
                             color_low=RISK_MODERATE, color_high=RISK_MODERATE),
            ],
            [
                Paragraph(f'<font color="{RISK_LOW.hexval()}"><b>LOW</b></font>',
                          S["table_cell"]),
                Paragraph("0 \u2013 39", S["table_cell"]),
                Paragraph("Routine monitoring", S["table_cell"]),
                _ProgressBar(value=25, width=50, height=8,
                             color_low=RISK_LOW, color_high=RISK_LOW),
            ],
        ]
        legend = Table(
            legend_data,
            colWidths=[CONTENT_WIDTH * 0.20, CONTENT_WIDTH * 0.22,
                       CONTENT_WIDTH * 0.38, CONTENT_WIDTH * 0.20],
        )
        legend.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), DARK_NAVY),
            ("TEXTCOLOR", (0, 0), (-1, 0), WHITE),
            ("ALIGN", (0, 0), (-1, -1), "CENTER"),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("FONTSIZE", (0, 0), (-1, -1), 7.5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("GRID", (0, 0), (-1, -1), 0.5, BORDER_LIGHT),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1),
             [WHITE, colors.HexColor("#FAFAFA")]),
        ]))
        story.append(legend)

    # ── Lifecycle analysis ────────────────────────────────────────────

    def _build_lifecycle_analysis(self, story: list[Flowable],
                                   data: ReportGenerateResponse) -> None:
        story.append(Paragraph("9. Remaining Useful Life Analysis", S["h1"]))
        story.append(_hr())

        metrics = data.metrics
        life = _format_float(metrics.get("estimated_lifespan_years", 0), 1)
        asset = data.asset_info or {}

        rows = [
            _kv_row("Estimated Remaining Life", f"{life} years"),
        ]

        if asset.get("initial_thickness_mm") and asset.get("minimum_safe_thickness_mm"):
            consumable = (float(asset["initial_thickness_mm"])
                          - float(asset["minimum_safe_thickness_mm"]))
            rows.append(_kv_row("Consumable Thickness", f"{consumable:.1f} mm"))
            rows.append(_kv_row("Initial Thickness",
                                f'{_format_float(asset["initial_thickness_mm"], 1)} mm'))
            rows.append(_kv_row("Minimum Safe Thickness",
                                f'{_format_float(asset["minimum_safe_thickness_mm"], 1)} mm'))

        if asset.get("service_age_years") is not None:
            sa = float(asset["service_age_years"])
            el = float(metrics.get("estimated_lifespan_years", 0))
            remaining_pct = max(0, (1 - sa / max(el, 0.5)) * 100)
            consumed_pct = min(100, max(0, 100 - remaining_pct))
            rows.append(_kv_row("Current Service Age",
                                f'{_format_float(asset["service_age_years"], 1)} years'))
            rows.append(_kv_row("Life Consumed", f"{consumed_pct:.1f}%"))
            # Add progress bar for life consumed
            rows.append([
                Paragraph("<b>Life Consumed (Visual)</b>", S["table_cell_left"]),
                _ProgressBar(value=consumed_pct, height=12,
                             color_low=RISK_LOW, color_high=RISK_CRITICAL),
            ])

        ub = data.uncertainty_bands or {}
        if "estimated_lifespan_years" in ub:
            band = ub["estimated_lifespan_years"]
            rows.append(_kv_row(
                "Life Uncertainty (99% CI)",
                f"[{_format_float(band.get('lower', 0), 1)}, "
                f"{_format_float(band.get('upper', 0), 1)}] years",
            ))

        t = Table(rows, colWidths=[6.5 * cm, CONTENT_WIDTH - 6.5 * cm])
        t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#E8EAF6")),
            ("TEXTCOLOR", (0, 0), (0, -1), colors.HexColor("#283593")),
            ("ALIGN", (0, 0), (-1, -1), "LEFT"),
            ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("GRID", (0, 0), (-1, -1), 0.5, BORDER_LIGHT),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1),
             [WHITE, colors.HexColor("#F5F7FF")]),
        ]))
        story.append(t)

        story.append(Spacer(1, 2 * mm))
        story.append(Paragraph(
            "Remaining useful life is calculated as the consumable thickness (initial thickness "
            "minus minimum safe thickness) divided by the design corrosion rate. This represents "
            "the time until the asset reaches its minimum structurally safe thickness under the "
            "predicted corrosion progression.",
            S["body"],
        ))

    # ── Coating assessment ────────────────────────────────────────────

    def _build_coating_assessment(self, story: list[Flowable],
                                   data: ReportGenerateResponse) -> None:
        coating = data.coating_assessment
        if not coating:
            return
        story.append(Paragraph("10. Protective Coating Assessment", S["h1"]))
        story.append(_hr())

        ctype = coating.get("coating_type", "—")
        cname = coating.get("coating_name", "—")
        condition = coating.get("condition", "—")
        remaining = coating.get("remaining_life_years", 0)
        degradation = coating.get("degradation_pct", 0)
        maintenance = coating.get("time_to_first_maintenance_years", 0)
        failure = coating.get("failure_mode", "—")
        severity = coating.get("severity", "—")

        rows = [
            _kv_row("Coating System", f"{cname} ({ctype})"),
            _kv_row("Condition", condition.replace("_", " ").title()),
            _kv_row("Remaining Life", f"{remaining:.1f} years"),
            _kv_row("Degradation", f"{degradation:.1f}%"),
            _kv_row("Time to First Maintenance", f"{maintenance:.0f} years"),
            _kv_row("Predicted Failure Mode", failure),
            _kv_row("Coating Severity", severity.title()),
        ]
        # Add degradation progress bar
        rows.append([
            Paragraph("<b>Degradation Level</b>", S["table_cell_left"]),
            _ProgressBar(value=degradation, height=12,
                         color_low=RISK_LOW, color_high=RISK_CRITICAL),
        ])
        dft = coating.get("applied_dft_um")
        if dft:
            rows.append(_kv_row("Applied DFT", f"{dft:.0f} \u00b5m"))

        bg_color = (colors.HexColor("#FCE4EC")
                    if severity in ("critical", "high")
                    else colors.HexColor("#E8F5E9"))
        t = Table(rows, colWidths=[5.5 * cm, CONTENT_WIDTH - 5.5 * cm])
        t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (0, -1), bg_color),
            ("TEXTCOLOR", (0, 0), (0, -1), DARK_NAVY),
            ("ALIGN", (0, 0), (-1, -1), "LEFT"),
            ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("GRID", (0, 0), (-1, -1), 0.5, BORDER_LIGHT),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1),
             [WHITE, colors.HexColor("#FFF5F5") if severity in ("critical", "high")
              else colors.HexColor("#F5FFF5")]),
        ]))
        story.append(t)

        recs = coating.get("recommendations", [])
        if recs:
            story.append(Spacer(1, 2 * mm))
            story.append(Paragraph("Coating Recommendations", S["h3"]))
            for r in recs:
                story.append(Paragraph(f"\u2022 {r}", S["bullet"]))

    # ── Galvanic assessment ───────────────────────────────────────────

    def _build_galvanic_assessment(self, story: list[Flowable],
                                    data: ReportGenerateResponse) -> None:
        galvanic = data.galvanic_assessment
        if not galvanic:
            return
        story.append(Paragraph("11. Galvanic Corrosion Assessment", S["h1"]))
        story.append(_hr())

        severity = galvanic.get("overall_severity", "negligible")
        max_accel = galvanic.get("max_acceleration_factor", 1.0)
        anode = galvanic.get("dominant_anode", "—")
        cathode = galvanic.get("dominant_cathode", "—")

        rows = [
            _kv_row("Overall Severity",
                     severity.replace("_", " ").title()),
            _kv_row("Maximum Acceleration Factor",
                     f"{max_accel:.1f}x"),
            _kv_row("Dominant Anode", _safe_str(anode)),
            _kv_row("Dominant Cathode", _safe_str(cathode)),
        ]
        pairs = galvanic.get("pairs", [])
        if pairs:
            num_pairs = len(pairs)
            max_diff = max(p.get("potential_difference_v", 0) for p in pairs)
            rows.append(_kv_row("Galvanic Pairs Detected",
                                 f"{num_pairs} pair(s)"))
            rows.append(_kv_row("Max Potential Difference",
                                 f"{max_diff:.4f} V"))

        bg_color = (colors.HexColor("#FFF3E0")
                    if severity in ("high", "severe")
                    else colors.HexColor("#E0F2F1"))
        t = Table(rows, colWidths=[6.5 * cm, CONTENT_WIDTH - 6.5 * cm])
        t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (0, -1), bg_color),
            ("TEXTCOLOR", (0, 0), (0, -1), DARK_NAVY),
            ("ALIGN", (0, 0), (-1, -1), "LEFT"),
            ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("GRID", (0, 0), (-1, -1), 0.5, BORDER_LIGHT),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1),
             [WHITE, colors.HexColor("#FFF8F0") if severity in ("high", "severe")
              else colors.HexColor("#F0FFF8")]),
        ]))
        story.append(t)

        recs = galvanic.get("recommendations", [])
        if recs:
            story.append(Spacer(1, 2 * mm))
            story.append(Paragraph("Galvanic Protection Recommendations", S["h3"]))
            for r in recs:
                story.append(Paragraph(f"\u2022 {r}", S["bullet"]))

        if pairs:
            story.append(Spacer(1, 2 * mm))
            story.append(Paragraph("11.1 Galvanic Pair Details", S["h2"]))
            pair_data = [
                [
                    Paragraph("Anode", S["table_header"]),
                    Paragraph("Cathode", S["table_header"]),
                    Paragraph("\u0394E (V)", S["table_header"]),
                    Paragraph("Accel. Factor", S["table_header"]),
                    Paragraph("Severity", S["table_header"]),
                ],
            ]
            for p in pairs[:6]:
                pair_data.append([
                    Paragraph(_safe_str(p.get("anode_material", ""), ""),
                              S["table_cell"]),
                    Paragraph(_safe_str(p.get("cathode_material", ""), ""),
                              S["table_cell"]),
                    Paragraph(f'{p.get("potential_difference_v", 0):.4f}',
                              S["table_cell"]),
                    Paragraph(f'{p.get("acceleration_factor", 1):.1f}x',
                              S["table_cell"]),
                    Paragraph(p.get("severity", "—").replace("_", " ").title(),
                              S["table_cell"]),
                ])
            pair_table = Table(
                pair_data,
                colWidths=[CONTENT_WIDTH * 0.25, CONTENT_WIDTH * 0.25,
                           CONTENT_WIDTH * 0.15, CONTENT_WIDTH * 0.17,
                           CONTENT_WIDTH * 0.18],
            )
            pair_table.setStyle(TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), DARK_NAVY),
                ("TEXTCOLOR", (0, 0), (-1, 0), WHITE),
                ("ALIGN", (0, 0), (-1, -1), "CENTER"),
                ("FONTSIZE", (0, 0), (-1, -1), 7),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
                ("TOPPADDING", (0, 0), (-1, -1), 3),
                ("GRID", (0, 0), (-1, -1), 0.3, BORDER_LIGHT),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1),
                 [WHITE, colors.HexColor("#FAFAFA")]),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ]))
            story.append(pair_table)

    # ── Corrosion-fatigue assessment ──────────────────────────────────

    def _build_corrosion_fatigue_assessment(self, story: list[Flowable],
                                             data: ReportGenerateResponse) -> None:
        fatigue = data.corrosion_fatigue_assessment
        if not fatigue:
            return
        story.append(Paragraph("12. Corrosion-Fatigue Interaction", S["h1"]))
        story.append(_hr())

        fatigue_life_no = fatigue.get("fatigue_life_no_corrosion_years", 0)
        fatigue_life_with = fatigue.get("fatigue_life_with_corrosion_years", 0)
        damage_ratio = fatigue.get("damage_ratio", 1.0)
        governing = fatigue.get("governing_mode", "—")
        insp_days = fatigue.get("recommended_inspection_days", 0)
        crack_cycles = fatigue.get("remaining_crack_growth_life_cycles", 0)
        stress = fatigue.get("applied_stress_range_mpa", 0)
        mat = fatigue.get("material", "—")

        rows = [
            _kv_row("Material", mat.replace("_", " ").title()),
            _kv_row("Applied Stress Range", f"{stress:.1f} MPa"),
            _kv_row("Fatigue Life (No Corrosion)",
                     f"{fatigue_life_no:.1f} years"),
            _kv_row("Fatigue Life (With Corrosion)",
                     f"{fatigue_life_with:.1f} years"),
            _kv_row("Damage Ratio", f"{damage_ratio:.1f}x"),
            _kv_row("Governing Failure Mode",
                     governing.replace("_", " ").title()),
            _kv_row("Recommended Inspection Interval",
                     f"{insp_days} days"),
            _kv_row("Remaining Crack Growth Life",
                     f"{crack_cycles:,} cycles"),
        ]
        # Add life reduction progress bar
        if fatigue_life_no > 0:
            reduction_pct = min(100, max(0, (1 - fatigue_life_with / fatigue_life_no) * 100))
            rows.append([
                Paragraph("<b>Life Reduction Due to Corrosion</b>",
                          S["table_cell_left"]),
                _ProgressBar(value=reduction_pct, height=12,
                             color_low=RISK_MODERATE, color_high=RISK_CRITICAL),
            ])

        t = Table(rows, colWidths=[6.5 * cm, CONTENT_WIDTH - 6.5 * cm])
        t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#EDE7F6")),
            ("TEXTCOLOR", (0, 0), (0, -1), colors.HexColor("#4527A0")),
            ("ALIGN", (0, 0), (-1, -1), "LEFT"),
            ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("GRID", (0, 0), (-1, -1), 0.5, BORDER_LIGHT),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1),
             [WHITE, colors.HexColor("#F8F5FF")]),
        ]))
        story.append(t)

        story.append(Spacer(1, 2 * mm))
        if governing == "corrosion_fatigue":
            story.append(Paragraph(
                "The interaction between cyclic loading and the corrosive environment governs "
                "the remaining life of this asset. The combined effect is significantly more "
                "severe than either corrosion or fatigue acting independently.",
                S["body"],
            ))
        elif governing == "fatigue":
            story.append(Paragraph(
                "Fatigue is the governing failure mode. Cyclic loading dominates the "
                "degradation process.",
                S["body"],
            ))
        else:
            story.append(Paragraph(
                "Corrosion is the governing failure mode. The applied loading is within "
                "the fatigue endurance limit.",
                S["body"],
            ))    # ── Advanced physics assessment stubs ─────────────────────────────
    # These methods return a list of Flowables (story.extend pattern).
    # They render the advanced-physics sections when data is available,
    # and return an empty list when the relevant data is absent.

    def _build_scc_hic_assessment(self, data: ReportGenerateResponse) -> list[Flowable]:
        """SCC/HIC screening assessment section."""
        d = getattr(data, 'scc_hic_assessment', None)
        if not d:
            return []
        story: list[Flowable] = []
        story.append(Paragraph("12. Stress Corrosion Cracking / HIC Assessment", S["h1"]))
        story.append(_hr())
        rows = [
            _kv_row("SCC Risk", _safe_str(d.get("scc_risk", "—"))),
            _kv_row("HIC Risk", _safe_str(d.get("hic_risk", "—"))),
            _kv_row("Overall Severity", _safe_str(d.get("overall_severity", "—"))),
        ]
        t = Table(rows, colWidths=[6.5 * cm, CONTENT_WIDTH - 6.5 * cm])
        t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#FCE4EC")),
            ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("GRID", (0, 0), (-1, -1), 0.5, BORDER_LIGHT),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [WHITE, colors.HexColor("#FFF5F5")]),
        ]))
        story.append(t)
        return story

    def _build_soil_corrosivity_assessment(self, data: ReportGenerateResponse) -> list[Flowable]:
        """Soil corrosivity assessment for buried assets."""
        d = getattr(data, 'soil_corrosivity_assessment', None)
        if not d:
            return []
        story: list[Flowable] = []
        story.append(Paragraph("13. Soil Corrosivity Assessment", S["h1"]))
        story.append(_hr())
        rows = [
            _kv_row("Soil Resistivity", _safe_str(d.get("soil_resistivity_ohm_m", "—"))),
            _kv_row("pH", _safe_str(d.get("soil_ph", "—"))),
            _kv_row("Corrosivity Class", _safe_str(d.get("corrosivity_class", "—"))),
        ]
        t = Table(rows, colWidths=[6.5 * cm, CONTENT_WIDTH - 6.5 * cm])
        t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#EFEBE9")),
            ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("GRID", (0, 0), (-1, -1), 0.5, BORDER_LIGHT),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [WHITE, colors.HexColor("#FAFAFA")]),
        ]))
        story.append(t)
        return story

    def _build_concrete_chloride_assessment(self, data: ReportGenerateResponse) -> list[Flowable]:
        """Concrete chloride ingress assessment."""
        d = getattr(data, 'concrete_chloride_assessment', None)
        if not d:
            return []
        story: list[Flowable] = []
        story.append(Paragraph("14. Concrete Chloride Ingress Assessment", S["h1"]))
        story.append(_hr())
        rows = [
            _kv_row("Chloride Threshold", _safe_str(d.get("chloride_threshold_kg_m3", "—"))),
            _kv_row("Carbonation Depth", _safe_str(d.get("carbonation_depth_mm", "—"))),
            _kv_row("Risk Level", _safe_str(d.get("risk_level", "—"))),
        ]
        t = Table(rows, colWidths=[6.5 * cm, CONTENT_WIDTH - 6.5 * cm])
        t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#E0E0E0")),
            ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("GRID", (0, 0), (-1, -1), 0.5, BORDER_LIGHT),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [WHITE, colors.HexColor("#FAFAFA")]),
        ]))
        story.append(t)
        return story

    def _build_cp_assessment(self, data: ReportGenerateResponse) -> list[Flowable]:
        """Cathodic protection assessment."""
        d = getattr(data, 'cp_assessment', None)
        if not d:
            return []
        story: list[Flowable] = []
        story.append(Paragraph("15. Cathodic Protection Assessment", S["h1"]))
        story.append(_hr())
        rows = [
            _kv_row("CP Status", _safe_str(d.get("cp_status", "—"))),
            _kv_row("Protection Level", _safe_str(d.get("protection_level", "—"))),
            _kv_row("Recommendation", _safe_str(d.get("recommendation", "—"))),
        ]
        t = Table(rows, colWidths=[6.5 * cm, CONTENT_WIDTH - 6.5 * cm])
        t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#E3F2FD")),
            ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("GRID", (0, 0), (-1, -1), 0.5, BORDER_LIGHT),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [WHITE, colors.HexColor("#F5F9FF")]),
        ]))
        story.append(t)
        return story

    def _build_erosion_corrosion_assessment(self, data: ReportGenerateResponse) -> list[Flowable]:
        """Erosion-corrosion synergy assessment."""
        d = getattr(data, 'erosion_corrosion_assessment', None)
        if not d:
            return []
        story: list[Flowable] = []
        story.append(Paragraph("16. Erosion-Corrosion Assessment", S["h1"]))
        story.append(_hr())
        rows = [
            _kv_row("Flow Velocity", _safe_str(d.get("flow_velocity_ms", "—"))),
            _kv_row("Erosion Rate", _safe_str(d.get("erosion_rate_mm_yr", "—"))),
            _kv_row("Synergy Factor", _safe_str(d.get("synergy_factor", "—"))),
        ]
        t = Table(rows, colWidths=[6.5 * cm, CONTENT_WIDTH - 6.5 * cm])
        t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#FFF3E0")),
            ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("GRID", (0, 0), (-1, -1), 0.5, BORDER_LIGHT),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [WHITE, colors.HexColor("#FFFBF5")]),
        ]))
        story.append(t)
        return story

    def _build_reliability_assessment(self, data: ReportGenerateResponse) -> list[Flowable]:
        """Structural reliability assessment."""
        d = getattr(data, 'reliability_assessment', None)
        if not d:
            return []
        story: list[Flowable] = []
        story.append(Paragraph("17. Structural Reliability Assessment", S["h1"]))
        story.append(_hr())
        rows = [
            _kv_row("Reliability Index", _safe_str(d.get("reliability_index", "—"))),
            _kv_row("Probability of Failure", _safe_str(d.get("probability_of_failure", "—"))),
            _kv_row("Safety Factor", _safe_str(d.get("safety_factor", "—"))),
        ]
        t = Table(rows, colWidths=[6.5 * cm, CONTENT_WIDTH - 6.5 * cm])
        t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#E8EAF6")),
            ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("GRID", (0, 0), (-1, -1), 0.5, BORDER_LIGHT),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [WHITE, colors.HexColor("#F5F7FF")]),
        ]))
        story.append(t)
        return story

    def _build_co2_h2s_assessment(self, data: ReportGenerateResponse) -> list[Flowable]:
        """CO2/H2S corrosion assessment."""
        d = getattr(data, 'co2_h2s_assessment', None)
        if not d:
            return []
        story: list[Flowable] = []
        story.append(Paragraph("18. CO\u2082/H\u2082S Corrosion Assessment", S["h1"]))
        story.append(_hr())
        rows = [
            _kv_row("CO\u2082 Partial Pressure", _safe_str(d.get("co2_partial_pressure_bar", "—"))),
            _kv_row("H\u2082S Partial Pressure", _safe_str(d.get("h2s_partial_pressure_bar", "—"))),
            _kv_row("Corrosion Regime", _safe_str(d.get("corrosion_regime", "—"))),
        ]
        t = Table(rows, colWidths=[6.5 * cm, CONTENT_WIDTH - 6.5 * cm])
        t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#FBE9E7")),
            ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("GRID", (0, 0), (-1, -1), 0.5, BORDER_LIGHT),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [WHITE, colors.HexColor("#FFF8F0")]),
        ]))
        story.append(t)
        return story

    def _build_pitting_assessment(self, data: ReportGenerateResponse) -> list[Flowable]:
        """Pitting corrosion assessment."""
        d = getattr(data, 'pitting_assessment', None)
        if not d:
            return []
        story: list[Flowable] = []
        story.append(Paragraph("19. Pitting Corrosion Assessment", S["h1"]))
        story.append(_hr())
        rows = [
            _kv_row("Pit Depth", _safe_str(d.get("max_pit_depth_mm", "—"))),
            _kv_row("Pitting Factor", _safe_str(d.get("pitting_factor", "—"))),
            _kv_row("Risk Level", _safe_str(d.get("risk_level", "—"))),
        ]
        t = Table(rows, colWidths=[6.5 * cm, CONTENT_WIDTH - 6.5 * cm])
        t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#FFEBEE")),
            ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("GRID", (0, 0), (-1, -1), 0.5, BORDER_LIGHT),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [WHITE, colors.HexColor("#FFF5F5")]),
        ]))
        story.append(t)
        return story

    def _build_crevice_assessment(self, data: ReportGenerateResponse) -> list[Flowable]:
        """Crevice corrosion assessment."""
        d = getattr(data, 'crevice_assessment', None)
        if not d:
            return []
        story: list[Flowable] = []
        story.append(Paragraph("20. Crevice Corrosion Assessment", S["h1"]))
        story.append(_hr())
        rows = [
            _kv_row("Crevice Type", _safe_str(d.get("crevice_type", "—"))),
            _kv_row("Gap Width", _safe_str(d.get("gap_width_mm", "—"))),
            _kv_row("Risk Level", _safe_str(d.get("risk_level", "—"))),
        ]
        t = Table(rows, colWidths=[6.5 * cm, CONTENT_WIDTH - 6.5 * cm])
        t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#FFF3E0")),
            ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("GRID", (0, 0), (-1, -1), 0.5, BORDER_LIGHT),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [WHITE, colors.HexColor("#FFFBF5")]),
        ]))
        story.append(t)
        return story

    def _build_climate_adaptive_assessment(self, data: ReportGenerateResponse) -> list[Flowable]:
        """Climate-adaptive ISO 9224 assessment."""
        d = getattr(data, 'climate_adaptive_assessment', None)
        if not d:
            return []
        story: list[Flowable] = []
        story.append(Paragraph("21. Climate-Adaptive ISO 9224 Assessment", S["h1"]))
        story.append(_hr())
        rows = [
            _kv_row("ISO Category", _safe_str(d.get("iso_category", "—"))),
            _kv_row("Climate Zone", _safe_str(d.get("climate_zone", "—"))),
            _kv_row("Adaptation Factor", _safe_str(d.get("adaptation_factor", "—"))),
        ]
        t = Table(rows, colWidths=[6.5 * cm, CONTENT_WIDTH - 6.5 * cm])
        t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#E0F2F1")),
            ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("GRID", (0, 0), (-1, -1), 0.5, BORDER_LIGHT),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [WHITE, colors.HexColor("#F0FFF8")]),
        ]))
        story.append(t)
        return story

    # ── Maintenance recommendations ───────────────────────────────────

    def _build_maintenance_recommendations(self, story: list[Flowable],
                                           data: ReportGenerateResponse) -> None:
        story.append(Paragraph("13. Maintenance Recommendations", S["h1"]))
        story.append(_hr())

        rec = data.recommendation_summary
        if rec:
            story.append(Paragraph(rec, S["body"]))
            story.append(Spacer(1, 2 * mm))

        guidance = data.operator_guidance or []
        if guidance:
            story.append(Paragraph("13.1 Operator Guidance", S["h2"]))
            for g in guidance:
                story.append(Paragraph(f"\u2022 {g}", S["bullet"]))

        conf = data.confidence_info or {}
        if conf.get("fallback_applied"):
            story.append(Spacer(1, 2 * mm))
            fallback_reason = (conf.get("fallback_reason")
                               or "Conservative bounds applied due to low calibration confidence.")
            story.append(Paragraph(
                f'<font color="{WARM_ORANGE.hexval()}"><b>\u26a0 Fallback Applied:</b></font> '
                f'{fallback_reason}',
                S["body"],
            ))

    # ── Confidence assessment ─────────────────────────────────────────

    def _build_confidence_assessment(self, story: list[Flowable],
                                      data: ReportGenerateResponse) -> None:
        story.append(Paragraph("24. Confidence Assessment", S["h1"]))
        story.append(_hr())

        conf = data.confidence_info or {}
        cal_conf = conf.get("calibration_confidence")

        rows = [
            _kv_row("Calibration Confidence",
                     f"{float(cal_conf)*100:.1f}%"
                     if cal_conf is not None else "—"),
            _kv_row("Fallback Applied",
                     "Yes" if conf.get("fallback_applied") else "No"),
        ]

        if cal_conf is not None:
            rows.append([
                Paragraph("<b>Confidence Level</b>", S["table_cell_left"]),
                _ProgressBar(value=float(cal_conf) * 100, height=12,
                             color_low=RISK_LOW, color_high=RISK_HIGH),
            ])

        if conf.get("recalibration_due_by"):
            rows.append(_kv_row("Recalibration Due",
                                 str(conf["recalibration_due_by"])))

        t = Table(rows, colWidths=[6.5 * cm, CONTENT_WIDTH - 6.5 * cm])
        t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#E8F5E9")),
            ("TEXTCOLOR", (0, 0), (0, -1), colors.HexColor("#2E7D32")),
            ("ALIGN", (0, 0), (-1, -1), "LEFT"),
            ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("GRID", (0, 0), (-1, -1), 0.5, BORDER_LIGHT),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1),
             [WHITE, colors.HexColor("#F5FFF5")]),
        ]))
        story.append(t)

        story.append(Spacer(1, 2 * mm))
        notice = data.methodology.confidence_methodology
        story.append(Paragraph(f"<b>Methodology:</b> {notice}", S["body"]))

    # ── Engineering assumptions ───────────────────────────────────────

    def _build_engineering_assumptions(self, story: list[Flowable],
                                        data: ReportGenerateResponse) -> None:
        story.append(Paragraph("15. Engineering Assumptions", S["h1"]))
        story.append(_hr())
        for assumption in data.methodology.engineering_assumptions:
            story.append(Paragraph(f"\u2022 {assumption}", S["bullet"]))

    # ── Scientific limitations ────────────────────────────────────────

    def _build_scientific_limitations(self, story: list[Flowable],
                                       data: ReportGenerateResponse) -> None:
        story.append(Paragraph("16. Scientific Limitations", S["h1"]))
        story.append(_hr())
        for limitation in data.methodology.scientific_limitations:
            story.append(Paragraph(f"\u2022 {limitation}", S["bullet"]))
        story.append(Spacer(1, 2 * mm))
        story.append(Paragraph(
            "These limitations represent the current scope of the prediction engine. Future "
            "research and development cycles will address these gaps to progressively improve "
            "the fidelity and coverage of the simulation framework.",
            S["body"],
        ))

    # ── Standards Compliance ──────────────────────────────────────────

    def _build_standards_compliance(self, story: list[Flowable],
                                     data: ReportGenerateResponse) -> None:
        story.append(Paragraph("17. Engineering Standards Compliance", S["h1"]))
        story.append(_hr())

        if data.compliance_report:
            lines = data.compliance_report.split("\n")
            section = ""
            for line in lines:
                line_stripped = line.strip()
                if line_stripped.startswith("1."):
                    section = "standards"
                    story.append(Paragraph("17.1 Standards Referenced and Implemented",
                                           S["h2"]))
                elif line_stripped.startswith("2."):
                    section = "assumptions"
                    story.append(Paragraph("17.2 Engineering Assumptions (Summary)",
                                           S["h2"]))
                elif line_stripped.startswith("3."):
                    section = "limitations"
                    story.append(Paragraph("17.3 Scientific Limitations (Summary)",
                                           S["h2"]))
                elif line_stripped.startswith("4."):
                    section = "validation"
                    story.append(Paragraph("17.4 Validation Assertions", S["h2"]))
                elif line_stripped.startswith("5."):
                    section = "summary"
                    story.append(Paragraph("17.5 Compliance Summary", S["h2"]))
                elif section == "standards" and line_stripped.startswith("  ") and "—" in line_stripped:
                    idx = line_stripped.find("—")
                    std = line_stripped[idx:].strip() if idx > 0 else line_stripped
                    story.append(Paragraph(f"\u2022 {std}", S["bullet"]))
                elif section == "summary" and "Standards referenced:" in line_stripped:
                    story.append(Paragraph(line_stripped, S["body"]))
                elif section == "summary" and "Standards implemented:" in line_stripped:
                    story.append(Paragraph(line_stripped, S["body"]))
            story.append(Spacer(1, 2 * mm))
            story.append(Paragraph(
                "This platform has been verified against 14 international and Indian engineering "
                "standards for corrosion prediction, fatigue analysis, coating assessment, and "
                "structural integrity.",
                S["body"],
            ))
        else:
            story.append(Paragraph(
                "The simulation methodology has been cross-referenced against the following "
                "international and Indian engineering standards: ISO 9223:2012, ISO 9224:2012, "
                "ISO 12944:2018, EN 1993-1-9, ASTM G1/G31, NACE SP0169, API 579-1/ASME FFS-1, "
                "IS 456:2000, and IRC:112.",
                S["body"],
            ))
            story.append(Spacer(1, 2 * mm))
            abbreviated_standards = [
                "ISO 9223:2012 — Corrosivity of atmospheres — Classification, determination and estimation",
                "ISO 9224:2012 — Corrosivity of atmospheres — Guiding values for corrosivity categories",
                "ISO 12944:2018 — Corrosion protection of steel structures by protective paint systems",
                "EN 1993-1-9 — Eurocode 3: Fatigue strength of steel structures",
                "API 579-1/ASME FFS-1 — Fitness-For-Service assessment",
                "IS 456:2000 — Plain and reinforced concrete code of practice",
            ]
            for std in abbreviated_standards:
                story.append(Paragraph(f"\u2022 {std}", S["bullet"]))

    # ── References ────────────────────────────────────────────────────

    def _build_references(self, story: list[Flowable],
                           data: ReportGenerateResponse) -> None:
        story.append(Paragraph("18. References", S["h1"]))
        story.append(_hr())

        refs = [
            "ISO 9223:2012 — Corrosion of metals and alloys: Corrosivity of atmospheres — Classification, determination and estimation.",
            "ISO 9224:2012 — Corrosion of metals and alloys: Corrosivity of atmospheres — Guiding values for the corrosivity categories.",
            "ISO 9225:2012 — Corrosion of metals and alloys: Corrosivity of atmospheres — Measurement of environmental parameters.",
            "ISO 9226:2012 — Corrosion of metals and alloys: Corrosivity of atmospheres — Determination of corrosion rate of standard specimens.",
            "ISO 12944:2018 — Paints and varnishes: Corrosion protection of steel structures by protective paint systems.",
            "ISO 8044:2020 — Corrosion of metals and alloys: Vocabulary.",
            "NACE SP0169-2013 — Control of External Corrosion on Underground or Submerged Metallic Piping Systems.",
            "ASTM G1-03(2017) — Standard Practice for Preparing, Cleaning, and Evaluating Corrosion Test Specimens.",
            "ASTM G31-21 — Standard Guide for Laboratory Immersion Corrosion Testing of Metals.",
            "Roberge, P.R. (2008). Corrosion Engineering: Principles and Practice. McGraw-Hill.",
            "Revie, R.W. & Uhlig, H.H. (2011). Corrosion and Corrosion Control. Wiley.",
            "India Meteorological Department (IMD) — Climatological Normals 1981-2010.",
            "Central Pollution Control Board (CPCB) — National Air Quality Monitoring Programme (NAMP) data.",
            "CSIR-CECRI Corrosion Research Station — Atmospheric Corrosivity Maps of India.",
            "EN 1993-1-9:2005 — Eurocode 3: Design of steel structures — Part 1-9: Fatigue.",
            "BS 7608:2014+A1:2015 — Fatigue design and assessment of steel structures.",
            "API 579-1/ASME FFS-1 — Fitness-For-Service.",
            "IS 456:2000 — Plain and Reinforced Concrete — Code of Practice.",
            "IRC:112-2011 — Concrete Bridges — Code of Practice.",
        ]
        for idx, ref in enumerate(refs, 1):
            story.append(Paragraph(f"[{idx}] {ref}", S["body_small"]))

    # ── Report metadata ───────────────────────────────────────────────

    def _build_report_metadata(self, story: list[Flowable],
                                data: ReportGenerateResponse) -> None:
        story.append(Spacer(1, 6 * mm))
        story.append(_hr())
        story.append(Paragraph("Report Metadata", S["h3"]))

        now = data.generated_at
        meta_rows = [
            _kv_row("Simulation ID", str(data.simulation_id)),
            _kv_row("Report Generated", now.strftime("%Y-%m-%d %H:%M UTC")),
            _kv_row("Report Version", "2.0.0"),
            _kv_row("Model Version",
                     data.model_version or "global-calibrated-v1.1.0"),
            _kv_row("Engine", "Predictive Corrosion Modeling Engine"),
            _kv_row("Classification", "Confidential"),
        ]
        t = Table(meta_rows, colWidths=[4.5 * cm, CONTENT_WIDTH - 4.5 * cm])
        t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#ECEFF1")),
            ("TEXTCOLOR", (0, 0), (0, -1), DARK_GREY),
            ("ALIGN", (0, 0), (-1, -1), "LEFT"),
            ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 7),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
            ("TOPPADDING", (0, 0), (-1, -1), 3),
            ("GRID", (0, 0), (-1, -1), 0.3, BORDER_LIGHT),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ]))
        story.append(t)

        story.append(Spacer(1, 4 * mm))
        story.append(Paragraph(
            data.methodology.patent_notice.replace("\n", "<br/>"),
            S["disclaimer"],
        ))
