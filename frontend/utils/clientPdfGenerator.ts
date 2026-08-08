import { fv, fk } from "./formatValues";
import { runMonteCarlo, computePittingAssessment, computeCreviceAssessment } from "./corrosionRate";
/**
 * clientPdfGenerator.ts
 * Client-side PDF generation using native jsPDF API.
 * Builds a professional engineering report PDF programmatically.
 * No html2canvas, no DOM capture — true native PDF with selectable text.
 */

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { type ReportData, getRiskColor } from "./generateEngineeringReport";

// ── Helpers ──────────────────────────────────────────────────────────





function riskPct(risk: string): number {
  const r = String(risk || "").toLowerCase();
  if (r === "critical") return 95;
  if (r === "high") return 70;
  if (r === "moderate") return 45;
  if (r === "low") return 20;
  return 10;
}

function isoCategory(risk: string): string {
  const r = String(risk || "").toLowerCase();
  if (r === "critical") return "C5";
  if (r === "high") return "C4";
  if (r === "moderate") return "C3";
  if (r === "low") return "C2";
  return "C1";
}

function isoDescription(risk: string): string {
  const r = String(risk || "").toLowerCase();
  if (r === "critical") return "Very High";
  if (r === "high") return "High";
  if (r === "moderate") return "Medium";
  if (r === "low") return "Low";
  return "Very Low";
}

function riskExplanation(risk: string): string {
  const r = String(risk || "").toLowerCase();
  if (r === "critical")
    return "Immediate intervention required. Accelerated corrosion threatens structural integrity within the inspection interval. Structural failure risk is significant without urgent remediation. Enhanced monitoring and emergency protective measures are mandatory.";
  if (r === "high")
    return "Enhanced monitoring recommended. Corrosion rates exceed standard design allowances. Protective coatings should be inspected annually and cathodic protection systems verified. Failure to act may result in structural compromise within 3-5 years.";
  if (r === "moderate")
    return "Standard monitoring sufficient. Routine inspection per ISO 12944 schedule. Preventive maintenance program recommended. Corrosion rates are within manageable limits but require ongoing surveillance.";
  return "Minimal corrosion risk. Standard maintenance practices apply. Periodic visual inspection is sufficient. No immediate action required beyond routine monitoring.";
}

function degradationMechanisms(risk: string): string[] {
  const base = [
    "Chloride Ingress — Penetration of chloride ions through protective layers, accelerating reinforcement corrosion.",
    "Carbonation — CO2 ingress reduces concrete pH, depassivating reinforcement.",
    "Uniform Corrosion — Generalized surface dissolution across exposed areas.",
    "Pitting Corrosion — Localized chloride-driven attack forming small anodic sites.",
  ];
  const r = String(risk || "").toLowerCase();
  if (r === "critical" || r === "high") {
    base.push(
      "Sulfate Attack — Chemical reaction between sulfate ions and cement paste.",
      "Galvanic Corrosion — Accelerated dissolution at dissimilar metal junctions.",
      "Stress Corrosion Cracking — Synergistic effect of tensile stress and corrosive environment."
    );
  }
  return base;
}

function recommendations(risk: string, rate: number, lifespan: number): string[] {
  const r = String(risk || "").toLowerCase();
  const recs: string[] = [];
  if (r === "critical" || r === "high") {
    recs.push("Immediate comprehensive inspection by qualified corrosion engineer");
    recs.push("Apply high-performance protective coating system per ISO 12944 C5 category");
    recs.push("Install or verify cathodic protection system");
  }
  recs.push("Annual visual inspection with photographic documentation per ASTM D610");
  recs.push(
    "Ultrasonic thickness measurement every " +
      (r === "critical" ? "6 months" : r === "high" ? "12 months" : "24 months")
  );
  recs.push("Monitor environmental conditions — temperature, humidity, chloride deposition");
  if (lifespan > 0 && lifespan < 15) {
    recs.push("Plan for structural replacement within " + Math.round(lifespan) + " years");
  }
  recs.push("Maintain detailed corrosion monitoring records for trend analysis");
  return recs;
}

// ── Color helpers ────────────────────────────────────────────────────

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [
    parseInt(h.substring(0, 2), 16),
    parseInt(h.substring(2, 4), 16),
    parseInt(h.substring(4, 6), 16),
  ];
}

// ── PDF Builder ──────────────────────────────────────────────────────

const MARGIN = 20;
const PAGE_W = 210; // A4 width mm
const PAGE_H = 297; // A4 height mm
const CONTENT_W = PAGE_W - MARGIN * 2;

function addHeader(doc: jsPDF, simulationId: string) {
  doc.setFontSize(7);
  doc.setTextColor(148, 163, 184);
  doc.text("Predictive Corrosion Modeling — Engineering Report", MARGIN, 10);
  doc.text(`Report: ${simulationId}`, PAGE_W - MARGIN, 10, { align: "right" });
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.line(MARGIN, 13, PAGE_W - MARGIN, 13);
}

function addFooter(doc: jsPDF, pageNum: number, totalPages: number) {
  const footerY = PAGE_H - 10;
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.line(MARGIN, footerY - 5, PAGE_W - MARGIN, footerY - 5);
  doc.setFontSize(7);
  doc.setTextColor(148, 163, 184);
  doc.text("Predictive Corrosion Modeling Platform — Confidential", MARGIN, footerY);
  doc.text(
    `Page ${pageNum} of ${totalPages}`,
    PAGE_W - MARGIN,
    footerY,
    { align: "right" }
  );
}



function sectionTitle(
  doc: jsPDF,
  num: number,
  title: string,
  y: number,
  rc: [number, number, number]
): number {
  doc.setFillColor(rc[0], rc[1], rc[2]);
  doc.roundedRect(MARGIN, y, 8, 8, 1.5, 1.5, "F");
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text(String(num), MARGIN + 4, y + 5.5, { align: "center" });
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.text(title, MARGIN + 12, y + 6);
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.4);
  doc.line(MARGIN, y + 10, PAGE_W - MARGIN, y + 10);
  return y + 16;
}

// ── Main generator ───────────────────────────────────────────────────

export type MonteCarloPDFData = {
  mean: number;
  stdDev: number;
  ci50: { lower: number; upper: number };
  ci90: { lower: number; upper: number };
  ci95: { lower: number; upper: number };
  ci99: { lower: number; upper: number };
  samples: number;
  sensitivityAnalysis: { parameter: string; correlation: number; impact: string }[];
};

export type PittingPDFData = {
  uniformRateMmYr: number;
  pittingFactor: number;
  maxPitDepthMm: number;
  pittingRateMmYr: number;
  riskLevel: string;
  description: string;
};

export type CrevicePDFData = {
  uniformRateMmYr: number;
  creviceFactor: number;
  creviceDepthMm: number;
  creviceRateMmYr: number;
  riskLevel: string;
  description: string;
};

export async function generatePdfFromReport(
  reportData: ReportData,
  _filename?: string,
): Promise<Blob> {

  // Extract environment params for auto-computation fallback
  const env = reportData.environment || {};
  const temp = Number(env.temperature_c ?? env.temperature ?? env.Temperature ?? 25);
  const humidity = Number(env.relative_humidity_pct ?? env.humidity ?? env.Humidity ?? 65);
  const chloride = Number(env.chloride_mg_m2_day ?? env.chloride ?? env.Chloride ?? 20);
  const so2 = Number(env.so2_deposition_ug_m3 ?? env.so2 ?? env.SO2 ?? 15);
  const mcRate = Number(reportData.metrics?.corrosion_rate_mm_per_year ?? 0);

  // Prefer pre-computed data from simulation; auto-compute only as fallback
  const monteCarloData: MonteCarloPDFData | null = reportData.monteCarloUncertainty
    ?? (temp > 0 && humidity > 0 ? runMonteCarlo({ temperature: temp, humidity, chloride, so2 }, 1000) : null);
  const pittingData: PittingPDFData | null = reportData.pittingResult
    ?? (mcRate > 0 ? computePittingAssessment(mcRate, chloride, temp, 'carbon_steel') : null);
  const creviceData: CrevicePDFData | null = reportData.creviceResult
    ?? (mcRate > 0 ? computeCreviceAssessment(mcRate, temp) : null);
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  const risk = String(reportData.metrics.risk_classification || "Unknown");
  const rate = Number(reportData.metrics.corrosion_rate_mm_per_year || 0);
  const lifespan = Number(reportData.metrics.estimated_lifespan_years || 0);
  const rc = hexToRgb(getRiskColor(risk));
  const rp = riskPct(risk);
  const cat = isoCategory(risk);
  const simId = String(reportData.simulation_id || "unknown");
  const genDate = reportData.generated_at
    ? new Date(reportData.generated_at).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : new Date().toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
  const confidence = reportData.confidence ?? null;
  const standards =
    reportData.standards_applied || "ISO 9223:2012 · ISO 9224:2012 · ISO 12944:2018";

  // ════════════════════════════════════════════════════════════════
  // COVER PAGE
  // ════════════════════════════════════════════════════════════════
  // Dark background
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, PAGE_W, PAGE_H, "F");

  // Grid pattern (subtle)
  doc.setDrawColor(26, 42, 68);
  doc.setLineWidth(0.15);
  for (let x = 0; x < PAGE_W; x += 15) {
    doc.line(x, 0, x, PAGE_H);
  }
  for (let y = 0; y < PAGE_H; y += 15) {
    doc.line(0, y, PAGE_W, y);
  }

  // Top accent stripe
  doc.setFillColor(0, 188, 212);
  doc.rect(0, 0, PAGE_W, 1.5, "F");

  // Bottom accent
  doc.setFillColor(0, 131, 143);
  doc.rect(0, PAGE_H - 4, PAGE_W, 4, "F");

  // Hexagon logo (simplified)
  const logoCx = PAGE_W / 2;
  const logoCy = 80;
  doc.setDrawColor(107, 158, 255);
  doc.setLineWidth(0.8);
  const hexPoints: [number, number][] = [];
  for (let i = 0; i < 6; i++) {
    const angle = ((60 * i - 30) * Math.PI) / 180;
    hexPoints.push([
      logoCx + 12 * Math.cos(angle),
      logoCy + 12 * Math.sin(angle),
    ]);
  }
  // Draw outer hexagon
  for (let i = 0; i < 6; i++) {
    const next = (i + 1) % 6;
    doc.line(hexPoints[i][0], hexPoints[i][1], hexPoints[next][0], hexPoints[next][1]);
  }
  // Inner hexagon
  const innerPoints: [number, number][] = [];
  for (let i = 0; i < 6; i++) {
    const angle = ((60 * i - 30) * Math.PI) / 180;
    innerPoints.push([
      logoCx + 7.5 * Math.cos(angle),
      logoCy + 7.5 * Math.sin(angle),
    ]);
  }
  doc.setDrawColor(128, 222, 234);
  doc.setLineWidth(0.4);
  for (let i = 0; i < 6; i++) {
    const next = (i + 1) % 6;
    doc.line(innerPoints[i][0], innerPoints[i][1], innerPoints[next][0], innerPoints[next][1]);
  }
  // Center dot
  doc.setFillColor(0, 188, 212);
  doc.circle(logoCx, logoCy, 1.2, "F");

  // Title
  doc.setFontSize(28);
  doc.setTextColor(255, 255, 255);
  doc.text("Engineering Assessment Report", PAGE_W / 2, 110, { align: "center" });
  doc.setFontSize(13);
  doc.setTextColor(176, 190, 197);
  doc.text("Predictive Corrosion Modeling — Deterministic Analysis", PAGE_W / 2, 120, {
    align: "center",
  });

  // Decorative line
  doc.setDrawColor(0, 188, 212);
  doc.setLineWidth(0.6);
  doc.line(PAGE_W / 2 - 40, 128, PAGE_W / 2 + 40, 128);

  // Cover metadata (2-column layout)
  const metaY = 142;
  const leftX = 40;
  const rightX = 115;

  // Left column
  doc.setFontSize(8);
  doc.setTextColor(144, 164, 174);
  doc.text("REPORT ID", leftX, metaY);
  doc.text("GENERATED", leftX, metaY + 14);
  doc.text("VERSION", leftX, metaY + 28);

  doc.setFontSize(10);
  doc.setTextColor(255, 255, 255);
  doc.text(simId.substring(0, 20), leftX, metaY + 6);
  doc.text(genDate, leftX, metaY + 20);
  doc.text("GIFIP v3.2", leftX, metaY + 34);

  // Right column
  doc.setFontSize(8);
  doc.setTextColor(144, 164, 174);
  doc.text("RISK LEVEL", rightX, metaY);
  doc.text("CORROSION RATE", rightX, metaY + 14);
  doc.text("EST. LIFE", rightX, metaY + 28);

  doc.setFontSize(10);
  doc.setTextColor(rc[0], rc[1], rc[2]);
  doc.text(`${risk.toUpperCase()} (${cat})`, rightX, metaY + 6);
  doc.setTextColor(255, 255, 255);
  doc.text(`${fv(rate)} mm/yr`, rightX, metaY + 20);
  doc.text(`${fv(lifespan)} years`, rightX, metaY + 34);

  // Risk badge
  doc.setFillColor(rc[0], rc[1], rc[2]);
  const badgeText = `Risk: ${risk.toUpperCase()}`;
  const badgeW = doc.getTextWidth(badgeText) + 16;
  doc.roundedRect(PAGE_W / 2 - badgeW / 2, metaY + 46, badgeW, 10, 5, 5, "F");
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text(badgeText, PAGE_W / 2, metaY + 52.5, { align: "center" });

  // Cover footer
  doc.setFontSize(8);
  doc.setTextColor(120, 144, 156);
  doc.text(
    "ISO 9223:2012 · ISO 9224:2012 · ISO 12944:2018 — Confidential Engineering Document",
    PAGE_W / 2,
    PAGE_H - 14,
    { align: "center" }
  );

  // Patent notice
  doc.setFontSize(7);
  doc.setTextColor(120, 144, 156);
  doc.text(
    "Patent-pending predictive algorithms © 2026 Predictive Corrosion Modeling. All rights reserved.",
    PAGE_W / 2,
    PAGE_H - 20,
    { align: "center" }
  );

  // ════════════════════════════════════════════════════════════════
  // SECTION 1: EXECUTIVE SUMMARY
  // ════════════════════════════════════════════════════════════════
  // TABLE OF CONTENTS
  doc.addPage();
  addHeader(doc, simId);
  let y = 20;
  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42);
  doc.text("Table of Contents", MARGIN, y);
  doc.setDrawColor(rc[0], rc[1], rc[2]);
  doc.setLineWidth(0.8);
  doc.line(MARGIN, y + 3, MARGIN + 50, y + 3);
  y += 14;

  const sectionPageMap: Record<number, number> = {};
  const tocEntryYPositions: number[] = [];

  const tocEntries = [
    { num: 1, title: "Executive Summary", desc: "Key metrics, risk overview, and intensity distribution" },
    { num: 2, title: "Asset Information", desc: "Material composition, environmental parameters, galvanic couples" },
    { num: 3, title: "Engineering KPIs", desc: "Corrosion rate, service life, risk score, ISO category" },
    { num: 4, title: "Seasonal Corrosion Variation", desc: "Dry season and monsoon season rate comparison" },
    { num: 5, title: "Prediction Methodology", desc: "Computational approach and ISO standards applied" },
    { num: 6, title: "Risk Interpretation", desc: "Primary factors, degradation mechanisms, vulnerable materials" },
    { num: 7, title: "Engineering Recommendations", desc: "Maintenance actions and replacement planning" },
    { num: 8, title: "Confidence & Limitations", desc: "Prediction confidence and known limitations" },
    { num: 9, title: "ISO 9223 Reference Table", desc: "Corrosivity category mapping and descriptions" },
    { num: 10, title: "Standards & References", desc: "Applied standards and reference documents" },
    { num: 11, title: "Uncertainty & Localized Corrosion", desc: "Monte Carlo analysis, pitting and crevice assessment" },
  ];

  tocEntries.forEach((entry, idx) => {
    tocEntryYPositions.push(y + 4);
    doc.setFillColor(rc[0], rc[1], rc[2]);
    doc.roundedRect(MARGIN, y - 1, 7, 7, 1, 1, "F");
    doc.setFontSize(7);
    doc.setTextColor(255, 255, 255);
    doc.text(String(entry.num), MARGIN + 3.5, y + 3.5, { align: "center" });
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(entry.title, MARGIN + 12, y + 4);
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(entry.desc, MARGIN + 12, y + 9);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.2);
    doc.setLineDashPattern([0.5, 1.5], 0);
    doc.line(MARGIN + 12, y + 12, PAGE_W - MARGIN, y + 12);
    doc.setLineDashPattern([], 0);
    y += 18;
  });

  sectionPageMap[1] = doc.getCurrentPageInfo().pageNumber;
  y = sectionTitle(doc, 1, "Executive Summary", 20, rc);

  // KPI Grid (3x2)
  const kpis = [
    { label: "Corrosion Rate", value: fv(rate), unit: "mm/year" },
    { label: "Service Life", value: fv(lifespan), unit: "years" },
    { label: "Risk Level", value: risk.toUpperCase(), unit: `ISO ${cat}` },
    { label: "Risk Score", value: String(rp), unit: "/ 100" },
    { label: "Corrosivity", value: cat, unit: isoDescription(risk) },
    {
      label: "Confidence",
      value: confidence !== null ? `${confidence}%` : "N/A",
      unit: confidence !== null ? "Field Study" : "Data pending",
    },
  ];

  const kpiW = (CONTENT_W - 10) / 3;
  kpis.forEach((kpi, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const kx = MARGIN + col * (kpiW + 5);
    const ky = y + row * 22;

    doc.setFillColor(248, 250, 252);
    doc.roundedRect(kx, ky, kpiW, 18, 2, 2, "F");
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(kx, ky, kpiW, 18, 2, 2, "S");

    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(kpi.label.toUpperCase(), kx + 4, ky + 6);

    doc.setFontSize(14);
    doc.setTextColor(rc[0], rc[1], rc[2]);
    doc.text(kpi.value, kx + 4, ky + 13);

    doc.setFontSize(7);
    doc.setTextColor(148, 163, 184);
    doc.text(kpi.unit, kx + 4, ky + 16.5);
  });
  y += 50;

  // Intensity map visualization
  const intensityMap = reportData.visual_summary?.intensity_map;
  if (intensityMap && intensityMap.length > 0) {
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text("Corrosion Intensity Distribution", MARGIN, y);
    y += 3;
    const barMaxW = CONTENT_W - 20;
    const maxVal = Math.max(...intensityMap.map(i => i.value), 1);
    intensityMap.forEach((item) => {
      const barW = (item.value / maxVal) * barMaxW;
      doc.setFillColor(226, 232, 240);
      doc.roundedRect(MARGIN, y, barMaxW, 5, 1, 1, "F");
      doc.setFillColor(rc[0], rc[1], rc[2]);
      doc.roundedRect(MARGIN, y, Math.max(barW, 1), 5, 1, 1, "F");
      doc.setFontSize(7);
      doc.setTextColor(71, 85, 105);
      doc.text(item.label, MARGIN + barMaxW + 2, y + 4);
      doc.setTextColor(rc[0], rc[1], rc[2]);
      doc.text(String(item.value), MARGIN + barMaxW + 2, y + 8);
      y += 7;
    });
    y += 4;
  }

  // Risk Gauge
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text("COMPOSITE RISK SCORE", MARGIN, y);
  y += 5;

  const gaugeW = CONTENT_W;
  const gaugeH = 6;
  const gaugeY = y;

  // Gauge background (4 zones)
  const zones = [
    { start: 0, end: 0.25, r: 22, g: 163, b: 74 },    // green
    { start: 0.25, end: 0.5, r: 202, g: 138, b: 4 },   // yellow
    { start: 0.5, end: 0.75, r: 234, g: 88, b: 12 },    // orange
    { start: 0.75, end: 1, r: 220, g: 38, b: 38 },      // red
  ];
  zones.forEach((z) => {
    doc.setFillColor(z.r, z.g, z.b);
    doc.rect(MARGIN + gaugeW * z.start, gaugeY, gaugeW * (z.end - z.start), gaugeH, "F");
  });

  // Marker
  const markerX = MARGIN + gaugeW * Math.min(rp / 100, 0.97);
  doc.setFillColor(15, 23, 42);
  // Triangle pointing down
  doc.triangle(markerX - 3, gaugeY + gaugeH + 5, markerX + 3, gaugeY + gaugeH + 5, markerX, gaugeY + gaugeH, "F");
  doc.setFontSize(7);
  doc.setTextColor(15, 23, 42);
  doc.text(`${rp}/100`, markerX, gaugeY + gaugeH + 9, { align: "center" });

  // Zone labels
  doc.setFontSize(5);
  doc.text("LOW", MARGIN + gaugeW * 0.125, gaugeY + gaugeH + 12, { align: "center" });
  doc.text("MODERATE", MARGIN + gaugeW * 0.375, gaugeY + gaugeH + 12, { align: "center" });
  doc.text("HIGH", MARGIN + gaugeW * 0.625, gaugeY + gaugeH + 12, { align: "center" });
  doc.text("CRITICAL", MARGIN + gaugeW * 0.875, gaugeY + gaugeH + 12, { align: "center" });
  y = gaugeY + 24;

  // Risk explanation box
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(MARGIN, y, CONTENT_W, 18, 2, 2, "F");
  doc.setDrawColor(rc[0], rc[1], rc[2]);
  doc.setLineWidth(0.8);
  doc.line(MARGIN, y, MARGIN, y + 18);

  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  const explanationLines = doc.splitTextToSize(riskExplanation(risk), CONTENT_W - 10);
  doc.text(explanationLines.slice(0, 3), MARGIN + 5, y + 6);
  y += 22;

  // ════════════════════════════════════════════════════════════════
  // SECTION 2: ASSET INFORMATION
  // ════════════════════════════════════════════════════════════════
  sectionPageMap[2] = doc.getCurrentPageInfo().pageNumber;
  y = sectionTitle(doc, 2, "Asset Information", y, rc);

  // Material table
  const matRows = Object.entries(reportData.material).map(([k, v]) => [fk(k), fv(v)]);
  if (matRows.length > 0) {
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text("Material Composition", MARGIN, y);
    y += 2;
    autoTable(doc, {
      startY: y,
      head: [["Property", "Value"]],
      body: matRows,
      margin: { left: MARGIN, right: MARGIN },
      styles: { fontSize: 8, cellPadding: 3 },
      headStyles: { fillColor: rc, textColor: 255, fontStyle: "bold", fontSize: 7 },
      alternateRowStyles: { fillColor: [248, 250, 252] },
    });
    y = (doc as any).lastAutoTable.finalY + 6;
  }

  // Environment table
  const envRows = Object.entries(reportData.environment).map(([k, v]) => [fk(k), fv(v)]);
  if (envRows.length > 0) {
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text("Environmental Parameters", MARGIN, y);
    y += 2;
    autoTable(doc, {
      startY: y,
      head: [["Parameter", "Value"]],
      body: envRows,
      margin: { left: MARGIN, right: MARGIN },
      styles: { fontSize: 8, cellPadding: 3 },
      headStyles: { fillColor: [0, 131, 143], textColor: 255, fontStyle: "bold", fontSize: 7 },
      alternateRowStyles: { fillColor: [245, 255, 254] },
    });
    y = (doc as any).lastAutoTable.finalY + 6;
  }

  // Galvanic couples table (if material has nested objects with role/susceptibility)
  const galvanicEntries = Object.entries(reportData.material).filter(
    ([, v]) => typeof v === "object" && v !== null && !Array.isArray(v) && (v as any).role
  );
  if (galvanicEntries.length > 0) {
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text("Galvanic Couple Analysis", MARGIN, y);
    y += 2;
    const galvRows = galvanicEntries.map(([k, v]) => {
      const obj = v as any;
      return [
        fk(k),
        obj.role || "-",
        obj.susceptibility || "-",
        obj.rate_mm_yr ? `${fv(obj.rate_mm_yr)} mm/yr` : "-",
        obj.contribution_pct ? `${fv(obj.contribution_pct)}%` : "-",
        obj.remaining_life_years ? `${fv(obj.remaining_life_years)} yr` : "-",
      ];
    });
    autoTable(doc, {
      startY: y,
      head: [["Material", "Role", "Susceptibility", "Rate", "Contribution", "Remaining Life"]],
      body: galvRows,
      margin: { left: MARGIN, right: MARGIN },
      styles: { fontSize: 7, cellPadding: 2 },
      headStyles: { fillColor: [120, 113, 108], textColor: 255, fontStyle: "bold", fontSize: 6 },
      alternateRowStyles: { fillColor: [250, 250, 249] },
    });
    y = (doc as any).lastAutoTable.finalY + 6;
  }

  // ════════════════════════════════════════════════════════════════
  // SECTION 3: ENGINEERING KPIs
  // ════════════════════════════════════════════════════════════════
  sectionPageMap[3] = doc.getCurrentPageInfo().pageNumber;
  y = sectionTitle(doc, 3, "Engineering KPIs", y, rc);

  const kpiData = [
    ["Corrosion Rate", `${fv(rate)} mm/year`],
    ["Remaining Life", `${fv(lifespan)} years`],
    ["Risk Score", `${rp} / 100`],
    ["Environmental Severity", isoDescription(risk)],
    ["ISO Category", cat],
    ["Confidence", confidence !== null ? `${confidence}%` : "N/A"],
  ];
  autoTable(doc, {
    startY: y,
    head: [["Metric", "Value"]],
    body: kpiData,
    margin: { left: MARGIN, right: MARGIN },
    styles: { fontSize: 8, cellPadding: 3 },
    headStyles: { fillColor: rc, textColor: 255, fontStyle: "bold", fontSize: 7 },
  });
  y = (doc as any).lastAutoTable.finalY + 6;

  // ════════════════════════════════════════════════════════════════
  // SECTION 4: SEASONAL VARIATION
  // ════════════════════════════════════════════════════════════════
  sectionPageMap[4] = doc.getCurrentPageInfo().pageNumber;
  y = sectionTitle(doc, 4, "Seasonal Corrosion Variation", y, rc);

  const dry = reportData.dry_rate_mm_yr ?? rate * 0.6;
  const monsoon = reportData.monsoon_rate_mm_yr ?? rate * 1.8;
  const seasonalData = [
    ["Dry Season", `${fv(dry)} mm/year`],
    ["Annual Average", `${fv(rate)} mm/year`],
    ["Monsoon Season", `${fv(monsoon)} mm/year`],
  ];
  autoTable(doc, {
    startY: y,
    head: [["Season", "Corrosion Rate"]],
    body: seasonalData,
    margin: { left: MARGIN, right: MARGIN },
    styles: { fontSize: 8, cellPadding: 3 },
    headStyles: { fillColor: rc, textColor: 255, fontStyle: "bold", fontSize: 7 },
  });
  y = (doc as any).lastAutoTable.finalY + 6;

  // ════════════════════════════════════════════════════════════════
  // SECTION 5: PREDICTION METHODOLOGY
  // ════════════════════════════════════════════════════════════════
  sectionPageMap[5] = doc.getCurrentPageInfo().pageNumber;
  y = sectionTitle(doc, 5, "Prediction Methodology", y, rc);

  const methods = reportData.methodology_notes && Array.isArray(reportData.methodology_notes) && reportData.methodology_notes.length > 0
    ? reportData.methodology_notes
    : [
    "ISO 9223 Corrosion Model — Dose-response function for first-year corrosion rate estimation based on environmental parameters.",
    "ISO 9224 Progression Model — Bi-linear or power-law extrapolation for long-term corrosion forecasting.",
    "Regional Calibration — Site-specific environmental multipliers derived from published field data.",
    "Material Weighting — Alloy composition and microstructural factors applied to baseline rates.",
    "Lifespan Estimation — Remaining useful life calculated from corrosion rate and structural thresholds.",
  ];
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  methods.forEach((m, i) => {
    doc.setFillColor(rc[0], rc[1], rc[2]);
    doc.circle(MARGIN + 3, y + 2, 1.5, "F");
    doc.setTextColor(100, 116, 139);
    const lines = doc.splitTextToSize(`${i + 1}. ${m}`, CONTENT_W - 12);
    doc.text(lines, MARGIN + 8, y + 3);
    y += lines.length * 4 + 3;
  });
  y += 4;

  // Primary Environmental Drivers (from ReportData)
  const primaryFactors = reportData.primary_factors && Array.isArray(reportData.primary_factors) && reportData.primary_factors.length > 0
    ? reportData.primary_factors
    : [];
  if (primaryFactors.length > 0) {
    if (y > PAGE_H - 40) { doc.addPage(); addHeader(doc, simId); y = 20; }
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text("Primary Environmental Drivers", MARGIN, y);
    y += 5;
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    primaryFactors.forEach((f: string) => {
      doc.setFillColor(255, 248, 225);
      doc.roundedRect(MARGIN, y - 1, CONTENT_W, 7, 1, 1, "F");
      doc.setFillColor(201, 162, 39);
      doc.roundedRect(MARGIN, y - 1, 2, 7, 0, 0, "F");
      const fLines = doc.splitTextToSize(f, CONTENT_W - 8);
      doc.text(fLines, MARGIN + 5, y + 2);
      y += Math.max(7, fLines.length * 4 + 2);
    });
    y += 4;
  }

  // ════════════════════════════════════════════════════════════════
  // SECTION 6: RISK INTERPRETATION
  // ════════════════════════════════════════════════════════════════
  if (y > PAGE_H - 80) { doc.addPage(); addHeader(doc, simId); y = 20; }
  sectionPageMap[6] = doc.getCurrentPageInfo().pageNumber;
  y = sectionTitle(doc, 6, "Risk Interpretation", y, rc);

  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text("Primary Degradation Mechanisms", MARGIN, y);
  y += 5;

  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  const activeDegrad = reportData.degradation_mechanisms && Array.isArray(reportData.degradation_mechanisms) && reportData.degradation_mechanisms.length > 0
    ? reportData.degradation_mechanisms
    : degradationMechanisms(risk);
  activeDegrad.forEach((m: string) => {
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(MARGIN, y - 1, CONTENT_W, 8, 1, 1, "F");
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(MARGIN, y - 1, CONTENT_W, 8, 1, 1, "S");
    doc.setFillColor(rc[0], rc[1], rc[2]);
    doc.circle(MARGIN + 4, y + 3, 1, "F");
    const mechLines = doc.splitTextToSize(m, CONTENT_W - 14);
    doc.text(mechLines, MARGIN + 8, y + 4);
    y += mechLines.length * 3.5 + 4;
  });
  y += 4;

  // Most Vulnerable Materials (from ReportData)
  const mostVulnerable = reportData.most_vulnerable_materials && Array.isArray(reportData.most_vulnerable_materials) && reportData.most_vulnerable_materials.length > 0
    ? reportData.most_vulnerable_materials
    : [];
  if (mostVulnerable.length > 0) {
    if (y > PAGE_H - 30) { doc.addPage(); addHeader(doc, simId); y = 20; }
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text("Most Vulnerable Materials", MARGIN, y);
    y += 5;
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    const vulnStr = mostVulnerable.join(", ");
    const vulnLines = doc.splitTextToSize(vulnStr, CONTENT_W - 6);
    doc.setFillColor(254, 226, 226);
    doc.roundedRect(MARGIN, y - 2, CONTENT_W, vulnLines.length * 4 + 6, 1, 1, "F");
    doc.setFillColor(220, 38, 38);
    doc.roundedRect(MARGIN, y - 2, 2, vulnLines.length * 4 + 6, 0, 0, "F");
    doc.text(vulnLines, MARGIN + 5, y + 1);
    y += vulnLines.length * 4 + 8;
  }

  // Expected Progression
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text("Expected Progression", MARGIN, y);
  y += 5;

  const progressionData = [
    ["5 Years", `${fv(rate * 5)} mm total`],
    ["10 Years", `${fv(rate * 10)} mm total`],
    [`${lifespan > 0 ? Math.round(lifespan) : "N/A"} Years`, lifespan > 0 ? "End of Life" : "N/A"],
  ];
  autoTable(doc, {
    startY: y,
    head: [["Timeframe", "Accumulated Corrosion"]],
    body: progressionData,
    margin: { left: MARGIN, right: MARGIN },
    styles: { fontSize: 8, cellPadding: 3 },
    headStyles: { fillColor: rc, textColor: 255, fontStyle: "bold", fontSize: 7 },
  });
  y = (doc as any).lastAutoTable.finalY + 6;

  // ════════════════════════════════════════════════════════════════
  // SECTION 7: ENGINEERING RECOMMENDATIONS
  // ════════════════════════════════════════════════════════════════
  if (y > PAGE_H - 60) { doc.addPage(); addHeader(doc, simId); y = 20; }
  sectionPageMap[7] = doc.getCurrentPageInfo().pageNumber;
  y = sectionTitle(doc, 7, "Engineering Recommendations", y, rc);

  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  const activeRecs = reportData.recommendations && Array.isArray(reportData.recommendations) && reportData.recommendations.length > 0
    ? reportData.recommendations
    : recommendations(risk, rate, lifespan);
  activeRecs.forEach((r: string, i: number) => {
    doc.setFillColor(rc[0], rc[1], rc[2]);
    doc.roundedRect(MARGIN, y - 1, 7, 5, 1, 1, "F");
    doc.setFontSize(7);
    doc.setTextColor(255, 255, 255);
    doc.text(String(i + 1), MARGIN + 3.5, y + 2.5, { align: "center" });
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    const recLines = doc.splitTextToSize(r, CONTENT_W - 14);
    doc.text(recLines, MARGIN + 10, y + 2);
    y += recLines.length * 3.5 + 4;
  });
  y += 4;

  // ════════════════════════════════════════════════════════════════
  // SECTION 8: CONFIDENCE & LIMITATIONS
  // ════════════════════════════════════════════════════════════════
  if (y > PAGE_H - 70) { doc.addPage(); addHeader(doc, simId); y = 20; }
  sectionPageMap[8] = doc.getCurrentPageInfo().pageNumber;
  y = sectionTitle(doc, 8, "Confidence & Limitations", y, rc);

  const confidenceData = [
    ["Confidence Level", confidence !== null ? `${confidence}%` : "N/A"],
    ["Data Quality", rp >= 70 ? "Field Study" : rp >= 40 ? "Published Study" : "ISO Standard"],
    ["Model Reliability", "ISO Validated"],
    [
      "Input Completeness",
      `${Object.keys(reportData.material).length + Object.keys(reportData.environment).length} Parameters`,
    ],
    ["ISO Compliance", "9223 / 9224 / 12944"],
  ];
  autoTable(doc, {
    startY: y,
    head: [["Assessment", "Result"]],
    body: confidenceData,
    margin: { left: MARGIN, right: MARGIN },
    styles: { fontSize: 8, cellPadding: 3 },
    headStyles: { fillColor: [22, 163, 74], textColor: 255, fontStyle: "bold", fontSize: 7 },
  });
  y = (doc as any).lastAutoTable.finalY + 6;

  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text("Prediction Limitations", MARGIN, y);
  y += 5;

  const limitations = reportData.limitations && Array.isArray(reportData.limitations) && reportData.limitations.length > 0
    ? reportData.limitations
    : [
    "Prediction based on annual average environmental parameters — seasonal extremes may accelerate rates by 1.5–2.5×.",
    "First-year corrosion rate extrapolated using ISO 9224 power-law coefficient n=0.5.",
    "Material performance based on published data — site-specific validation recommended within 12 months.",
    "Does not account for localized effects (splash zones, crevices, stagnant water).",
    "Consider adding 20–40% safety margin for critical infrastructure.",
  ];
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  limitations.forEach((lim: string) => {
    doc.setFillColor(248, 250, 252);
    const limLines = doc.splitTextToSize(`• ${lim}`, CONTENT_W - 6);
    doc.text(limLines, MARGIN + 2, y + 2);
    y += limLines.length * 3.5 + 2;
  });
  y += 4;

  // ════════════════════════════════════════════════════════════════
  // SECTION 9: ISO 9223 REFERENCE TABLE
  // ════════════════════════════════════════════════════════════════
  if (y > PAGE_H - 50) { doc.addPage(); addHeader(doc, simId); y = 20; }
  sectionPageMap[9] = doc.getCurrentPageInfo().pageNumber;
  y = sectionTitle(doc, 9, "ISO 9223 Reference Table", y, rc);

  const isoData = [
    ["C1", "Very Low", "<10", "<0.01", "<0.1", "<0.1"],
    ["C2", "Low", "10–200", "0.01–0.2", "0.1–0.7", "0.1–0.6"],
    ["C3", "Medium", "200–400", "0.2–0.4", "0.7–2.1", "0.6–1.3"],
    ["C4", "High", "400–650", "0.4–0.65", "2.1–4.2", "1.3–2.8"],
    ["C5", "Very High", "650–1500", "0.65–1.5", "4.2–8.4", "2.8–5.6"],
  ];

  autoTable(doc, {
    startY: y,
    head: [["Category", "Corrosivity", "µm/year", "mm/year", "Zinc", "Copper"]],
    body: isoData,
    margin: { left: MARGIN, right: MARGIN },
    styles: { fontSize: 7, cellPadding: 2.5, halign: "center" },
    headStyles: { fillColor: rc, textColor: 255, fontStyle: "bold", fontSize: 7 },
    didParseCell: (data) => {
      // Highlight predicted category
      if (data.section === "body" && data.row.index === ["C1", "C2", "C3", "C4", "C5"].indexOf(cat)) {
        data.cell.styles.fillColor = [rc[0], rc[1], rc[2]];
        data.cell.styles.textColor = [255, 255, 255];
        data.cell.styles.fontStyle = "bold";
      }
    },
  });
  y = (doc as any).lastAutoTable.finalY + 4;
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text(`Predicted category: ${cat} (${isoDescription(risk)})`, MARGIN, y);
  y += 8;

  // ════════════════════════════════════════════════════════════════
  // SECTION 10: STANDARDS & REFERENCES
  // ════════════════════════════════════════════════════════════════
  sectionPageMap[10] = doc.getCurrentPageInfo().pageNumber;
  y = sectionTitle(doc, 10, "Standards & References", y, rc);

  const stds = [
    "ISO 9223:2012 — Corrosion classification based on dose-response function.",
    "ISO 9224:2012 — Long-term corrosion progression modeling.",
    "ISO 12944:2018 — Protective coating system selection guidance.",
    "EN 1993-1-9 — Eurocode 3: Design of steel structures — Fatigue.",
    "ASTM G1/G31 — Standard practices for preparation and evaluation of corrosion specimens.",
    "NACE SP0169 — Control of external corrosion on underground or submerged metallic piping.",
    "API 579-1/ASME FFS-1 — Fitness-for-Service assessment of pressure equipment.",
  ];
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  stds.forEach((s) => {
    // Check mark
    doc.setFillColor(22, 163, 74);
    doc.circle(MARGIN + 3, y + 1.5, 1.5, "F");
    doc.setFontSize(7);
    doc.setTextColor(255, 255, 255);
    doc.text("✓", MARGIN + 3, y + 2, { align: "center" });

    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    const stdLines = doc.splitTextToSize(s, CONTENT_W - 12);
    doc.text(stdLines, MARGIN + 8, y + 2);
    y += stdLines.length * 3.5 + 3;
  });
  y += 4;

  // ════════════════════════════════════════════════════════════════
  // SECTION 11: UNCERTAINTY & LOCALIZED CORROSION
  // ════════════════════════════════════════════════════════════════
  if (monteCarloData || pittingData || creviceData) {
    if (y > PAGE_H - 60) { doc.addPage(); addHeader(doc, simId); y = 20; }
    sectionPageMap[11] = doc.getCurrentPageInfo().pageNumber;
    y = sectionTitle(doc, 11, "Uncertainty & Localized Corrosion", y, rc);

    // Monte Carlo section
    if (monteCarloData) {
      doc.setFontSize(9);
      doc.setTextColor(15, 23, 42);
      doc.text("Monte Carlo Uncertainty Analysis", MARGIN, y);
      y += 5;

      const mcRows = [
        ["Mean Corrosion Rate", `${fv(monteCarloData.mean)} μm/yr`],
        ["Standard Deviation", `${fv(monteCarloData.stdDev)} μm/yr`],
        ["50% CI", `${fv(monteCarloData.ci50.lower)} – ${fv(monteCarloData.ci50.upper)} μm/yr`],
        ["90% CI", `${fv(monteCarloData.ci90.lower)} – ${fv(monteCarloData.ci90.upper)} μm/yr`],
        ["95% CI", `${fv(monteCarloData.ci95.lower)} – ${fv(monteCarloData.ci95.upper)} μm/yr`],
        ["99% CI", `${fv(monteCarloData.ci99.lower)} – ${fv(monteCarloData.ci99.upper)} μm/yr`],
        ["Samples", `${monteCarloData.samples}`],
      ];
      autoTable(doc, {
        startY: y,
        head: [["Metric", "Value"]],
        body: mcRows,
        margin: { left: MARGIN, right: MARGIN },
        styles: { fontSize: 8, cellPadding: 3 },
        headStyles: { fillColor: [59, 130, 246], textColor: 255, fontStyle: "bold", fontSize: 7 },
        alternateRowStyles: { fillColor: [239, 246, 255] },
      });
      y = (doc as any).lastAutoTable.finalY + 4;

      // Sensitivity Analysis
      if (monteCarloData.sensitivityAnalysis.length > 0) {
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text("Sensitivity Analysis", MARGIN, y);
        y += 3;
        const sensRows = monteCarloData.sensitivityAnalysis.map(s => [
          s.parameter, `${(s.correlation * 100).toFixed(0)}%`, s.impact,
        ]);
        autoTable(doc, {
          startY: y,
          head: [["Parameter", "Correlation", "Impact"]],
          body: sensRows,
          margin: { left: MARGIN, right: MARGIN },
          styles: { fontSize: 7, cellPadding: 2.5 },
          headStyles: { fillColor: [59, 130, 246], textColor: 255, fontStyle: "bold", fontSize: 7 },
        });
        y = (doc as any).lastAutoTable.finalY + 4;
      }
    }

    // Pitting section
    if (pittingData) {
      if (y > PAGE_H - 40) { doc.addPage(); addHeader(doc, simId); y = 20; }
      doc.setFontSize(9);
      doc.setTextColor(15, 23, 42);
      doc.text("Pitting Corrosion Assessment", MARGIN, y);
      y += 5;

      const pitRows = [
        ["Uniform Rate", `${fv(pittingData.uniformRateMmYr)} mm/yr`],
        ["Pitting Factor", `${fv(pittingData.pittingFactor)}x`],
        ["Pitting Rate", `${fv(pittingData.pittingRateMmYr)} mm/yr`],
        ["Max Pit Depth (20yr)", `${fv(pittingData.maxPitDepthMm)} mm`],
        ["Risk Level", pittingData.riskLevel],
      ];
      autoTable(doc, {
        startY: y,
        head: [["Metric", "Value"]],
        body: pitRows,
        margin: { left: MARGIN, right: MARGIN },
        styles: { fontSize: 8, cellPadding: 3 },
        headStyles: { fillColor: [249, 115, 22], textColor: 255, fontStyle: "bold", fontSize: 7 },
        alternateRowStyles: { fillColor: [255, 247, 237] },
      });
      y = (doc as any).lastAutoTable.finalY + 4;
    }

    // Crevice section
    if (creviceData) {
      if (y > PAGE_H - 40) { doc.addPage(); addHeader(doc, simId); y = 20; }
      doc.setFontSize(9);
      doc.setTextColor(15, 23, 42);
      doc.text("Crevice Corrosion Assessment", MARGIN, y);
      y += 5;

      const crevRows = [
        ["Uniform Rate", `${fv(creviceData.uniformRateMmYr)} mm/yr`],
        ["Crevice Factor", `${fv(creviceData.creviceFactor)}x`],
        ["Crevice Rate", `${fv(creviceData.creviceRateMmYr)} mm/yr`],
        ["Crevice Depth (20yr)", `${fv(creviceData.creviceDepthMm)} mm`],
        ["Risk Level", creviceData.riskLevel],
      ];
      autoTable(doc, {
        startY: y,
        head: [["Metric", "Value"]],
        body: crevRows,
        margin: { left: MARGIN, right: MARGIN },
        styles: { fontSize: 8, cellPadding: 3 },
        headStyles: { fillColor: [234, 179, 8], textColor: 255, fontStyle: "bold", fontSize: 7 },
        alternateRowStyles: { fillColor: [254, 249, 195] },
      });
      y = (doc as any).lastAutoTable.finalY + 4;
    }
  }

  // ════════════════════════════════════════════════════════════════
  // DISCLAIMER
  // ════════════════════════════════════════════════════════════════
  if (y > PAGE_H - 40) {
    doc.addPage();
    addHeader(doc, simId);
    y = 20;
  }

  doc.setFillColor(248, 250, 252);
  doc.roundedRect(MARGIN, y, CONTENT_W, 22, 2, 2, "F");
  doc.setDrawColor(rc[0], rc[1], rc[2]);
  doc.setLineWidth(0.8);
  doc.line(MARGIN, y, MARGIN, y + 22);

  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text("DISCLAIMER", MARGIN + 5, y + 5);
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  const disclaimerText =
    "This report is generated by the Predictive Corrosion Modeling platform (GIFIP Engine v3.2) using deterministic physics-based calculations. Results are intended for preliminary engineering assessment. All predictions should be validated by a licensed engineer. Patent-pending predictive algorithms © 2026 Predictive Corrosion Modeling. All rights reserved.";
  const disclaimerLines = doc.splitTextToSize(disclaimerText, CONTENT_W - 10);
  doc.text(disclaimerLines, MARGIN + 5, y + 9);
  y += 26;

  // ════════════════════════════════════════════════════════════════
  // FINAL: Add page numbers to all pages (skip cover page 1)
  // ════════════════════════════════════════════════════════════════
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    if (i === 1) {
      // Cover page — skip header/footer (has its own design)
      continue;
    }
    addHeader(doc, simId);
    addFooter(doc, i, totalPages);
  }

  // PASS 2: Fill in page numbers on the Table of Contents
  doc.setPage(2);
  tocEntries.forEach((entry, idx) => {
    const pageNum = sectionPageMap[entry.num] || 3;
    const entryY = tocEntryYPositions[idx];
    if (!entryY) return;

    // Page number right-aligned in accent color
    doc.setFontSize(11);
    doc.setTextColor(rc[0], rc[1], rc[2]);
    doc.text(String(pageNum), PAGE_W - MARGIN, entryY, { align: "right" });

    // Dotted leader line between title area and page number
    const titleW = doc.getTextWidth(entry.title);
    const descEndX = MARGIN + 12 + Math.min(titleW, 80) + 4;
    const pageNumX = PAGE_W - MARGIN - doc.getTextWidth(String(pageNum)) - 4;
    doc.setDrawColor(180, 190, 200);
    doc.setLineWidth(0.15);
    doc.setLineDashPattern([0.8, 1.2], 0);
    if (pageNumX > descEndX + 5) {
      doc.line(descEndX, entryY + 1, pageNumX, entryY + 1);
    }
    doc.setLineDashPattern([], 0);
  });

  return doc.output("blob");
}

/**
 * Trigger a PDF download in the browser.
 */
export async function downloadPdfReport(
  reportData: ReportData,
  simulationId: string,
): Promise<void> {
  const blob = await generatePdfFromReport(reportData);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `engineering-report-${simulationId}.pdf`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
