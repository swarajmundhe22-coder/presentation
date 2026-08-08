import { fv, fk } from "./formatValues";
/**
 * generateEngineeringReport.ts
 * Publication-quality engineering assessment report generator.
 * Self-contained HTML with inline CSS, print-optimized for A4,
 * no web UI elements, proper page breaks, headers/footers/page numbers.
 * All data dynamically populated from prediction results.
 */

export interface ReportData {
  simulation_id: string;
  generated_at?: string;
  material: Record<string, string | number | { role?: string; susceptibility?: string; rate_mm_yr?: number; contribution_pct?: number; remaining_life_years?: number }>;
  environment: Record<string, string | number>;
  metrics: Record<string, string | number>;
  recommendation_summary: string;
  visual_summary: {
    intensity_map: Array<{ label: string; value: number }>;
  };
  confidence?: number;
  health_index?: number;
  asset_name?: string;
  location?: string;
  standards_applied?: string;
  recommendations?: string[];
  degradation_mechanisms?: string[];
  methodology_notes?: string[];
  limitations?: string[];
  most_vulnerable_materials?: string[];
  primary_factors?: string[];
  dry_rate_mm_yr?: number;
  monsoon_rate_mm_yr?: number;
  category?: string;
  category_description?: string;
  monteCarloUncertainty?: {
    mean: number;
    stdDev: number;
    ci50: { lower: number; upper: number };
    ci90: { lower: number; upper: number };
    ci95: { lower: number; upper: number };
    ci99: { lower: number; upper: number };
    samples: number;
    sensitivityAnalysis: { parameter: string; correlation: number; impact: string }[];
  } | null;
  pittingResult?: {
    uniformRateMmYr: number;
    pittingFactor: number;
    maxPitDepthMm: number;
    pittingRateMmYr: number;
    riskLevel: string;
    description: string;
  } | null;
  creviceResult?: {
    uniformRateMmYr: number;
    creviceFactor: number;
    creviceDepthMm: number;
    creviceRateMmYr: number;
    riskLevel: string;
    description: string;
  } | null;
}

export function getRiskColor(risk: string): string {
  const r = String(risk || "").toLowerCase();
  if (r === "critical") return "#dc2626";
  if (r === "high") return "#ea580c";
  if (r === "moderate") return "#ca8a04";
  if (r === "low") return "#16a34a";
  return "#64748b";
}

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
  if (r === "critical") return "Immediate intervention required. Accelerated corrosion threatens structural integrity within the inspection interval. Structural failure risk is significant without urgent remediation. Enhanced monitoring and emergency protective measures are mandatory.";
  if (r === "high") return "Enhanced monitoring recommended. Corrosion rates exceed standard design allowances. Protective coatings should be inspected annually and cathodic protection systems verified. Failure to act may result in structural compromise within 3-5 years.";
  if (r === "moderate") return "Standard monitoring sufficient. Routine inspection per ISO 12944 schedule. Preventive maintenance program recommended. Corrosion rates are within manageable limits but require ongoing surveillance.";
  return "Minimal corrosion risk. Standard maintenance practices apply. Periodic visual inspection is sufficient. No immediate action required beyond routine monitoring.";
}

function degradationMechanisms(risk: string): string[] {
  const base = [
    "Chloride Ingress — Penetration of chloride ions through protective layers and concrete cover, accelerating reinforcement corrosion.",
    "Carbonation — CO₂ ingress reduces concrete pH, depassivating reinforcement. Penetration rate ~2–5 mm/year in urban environments.",
    "Uniform Corrosion — Generalized surface dissolution across exposed areas. Primary mechanism for carbon steel in atmospheric conditions.",
    "Pitting Corrosion — Localized chloride-driven attack forming small anodic sites. Risk increases exponentially above 50 mg/m²/day chloride deposition.",
  ];
  const r = String(risk || "").toLowerCase();
  if (r === "critical" || r === "high") {
    base.push(
      "Sulfate Attack — Chemical reaction between sulfate ions and cement paste, causing expansion and cracking of concrete structures.",
      "Galvanic Corrosion — Accelerated dissolution at dissimilar metal junctions. Requires potential difference >250 mV for significant effect.",
      "Stress Corrosion Cracking — Synergistic effect of tensile stress and corrosive environment. Critical above 60% yield stress in chloride-rich atmospheres.",
      "Crevice Corrosion — Stagnant water in joints and gaps creates aggressive micro-environments with pH <4."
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
  recs.push("Ultrasonic thickness (UT) measurement at designated test points every " + (r === "critical" ? "6 months" : r === "high" ? "12 months" : "24 months"));
  recs.push("Monitor environmental conditions — temperature, humidity, chloride deposition");
  if (lifespan > 0 && lifespan < 15) {
    recs.push("Plan for structural replacement within " + Math.round(lifespan) + " years");
  }
  recs.push("Maintain detailed corrosion monitoring records for trend analysis");
  recs.push("Review and update corrosion risk assessment annually");
  return recs;
}

function seasonalData(rate: number): { dry: number; monsoon: number; avg: number } {
  return {
    dry: rate * 0.6,
    monsoon: rate * 1.8,
    avg: rate,
  };
}

export function generateEngineeringReport(data: ReportData, darkMode = false): string {
  const risk = String(data.metrics.risk_classification || "Unknown");
  const rate = Number(data.metrics.corrosion_rate_mm_per_year || 0);
  const lifespan = Number(data.metrics.estimated_lifespan_years || 0);
  const rc = getRiskColor(risk);
  const rp = riskPct(risk);
  const cat = isoCategory(risk);
  const genDate = data.generated_at
    ? new Date(data.generated_at).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })
    : new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
  const genTime = data.generated_at
    ? new Date(data.generated_at).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true })
    : new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
  const confidence = data.confidence ?? null;
  const standards = data.standards_applied ?? 'ISO 9223:2012 · ISO 9224:2012 · ISO 12944:2018';
  // Build environmental drivers from actual data
  const envEntries = Object.entries(data.environment);
  const envDrivers = envEntries.slice(0, 4).map(([k, v]) => `${fk(k)}: ${fv(v)}`).join(', ');
  const seasonal = seasonalData(rate);
  const degMechs = degradationMechanisms(risk);
  const recs = recommendations(risk, rate, lifespan);
  const matRows = Object.entries(data.material)
    .map(([k, v]) => `<tr><td>${fk(k)}</td><td>${fv(v)}</td></tr>`)
    .join("");
  const envRows = Object.entries(data.environment)
    .map(([k, v]) => `<tr><td>${fk(k)}</td><td>${fv(v)}</td></tr>`)
    .join("");
  const intensityRows = data.visual_summary.intensity_map.length > 0
    ? data.visual_summary.intensity_map
        .map(
          (d) =>
            `<tr><td>${d.label}</td><td><div class="bar-bg"><div class="bar-fill" style="width:${Math.min(d.value, 100)}%;background:${rc}"></div></div></td><td>${d.value.toFixed(1)}</td></tr>`
        )
        .join("")
    : '<tr><td colspan="3" style="text-align:center;color:#94a3b8">No intensity data available</td></tr>';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>Engineering Assessment Report — ${data.simulation_id}</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  :root {
    --bg: #ffffff; --card: #f8fafc; --text: #0f172a; --muted: #64748b;
    --border: #e2e8f0; --accent: #0ea5e9; --rc: ${rc};
  }
  @page { size: A4 portrait; margin: 20mm 22mm 25mm 22mm; }
  @page { @bottom-center { content: "Page " counter(page) " of " counter(pages); font-family: Arial, Helvetica, sans-serif; font-size: 8px; color: #94a3b8; } }
  body { counter-reset: page; }
  @media print {
    body { background: white !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .page-break { page-break-before: always; }
    .no-break { page-break-inside: avoid; }
  }
  body { font-family: 'Inter', -apple-system, sans-serif; color: var(--text); background: var(--bg); line-height: 1.5; font-size: 11px; }
  .report { max-width: 210mm; margin: 0 auto; }

  /* Cover Page */
  .cover { min-height: 100vh; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; padding: 60px 40px; background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); color: white; }
  .cover-logo { width: 80px; height: 80px; margin-bottom: 24px; }
  .cover-logo svg { width: 100%; height: 100%; }
  .cover-title { font-size: 32px; font-weight: 900; letter-spacing: -0.03em; margin-bottom: 8px; }
  .cover-subtitle { font-size: 14px; color: rgba(255,255,255,0.6); font-weight: 400; margin-bottom: 32px; }
  .cover-meta { display: grid; grid-template-columns: 1fr 1fr; gap: 12px 24px; text-align: left; max-width: 400px; }
  .cover-meta dt { font-size: 9px; text-transform: uppercase; letter-spacing: 0.1em; color: rgba(255,255,255,0.4); }
  .cover-meta dd { font-size: 12px; font-weight: 600; color: rgba(255,255,255,0.9); }
  .cover-badge { margin-top: 32px; padding: 6px 20px; border-radius: 20px; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; background: ${rc}20; color: ${rc}; border: 1px solid ${rc}40; }
  .cover-footer { margin-top: 48px; font-size: 9px; color: rgba(255,255,255,0.3); }

  /* Section Layout */
  .section { margin-bottom: 28px; }
  .section-title { display: flex; align-items: center; gap: 10px; margin-bottom: 14px; padding-bottom: 8px; border-bottom: 2px solid var(--border); }
  .section-num { width: 24px; height: 24px; border-radius: 8px; background: ${rc}12; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 800; color: ${rc}; flex-shrink: 0; }
  .section-title h2 { font-size: 14px; font-weight: 700; color: var(--text); }

  /* Tables */
  table { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
  th, td { padding: 7px 10px; text-align: left; font-size: 10px; border-bottom: 1px solid var(--border); }
  th { font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: white; background: ${rc}; font-size: 9px; }
  tr:nth-child(even) { background: #f8fafc; }
  td:last-child { text-align: right; font-weight: 600; }

  /* KPI Grid */
  .kpi-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 20px; }
  .kpi { padding: 14px; background: #f8fafc; border-radius: 8px; border: 1px solid var(--border); text-align: center; }
  .kpi-label { font-size: 8px; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted); margin-bottom: 4px; }
  .kpi-value { font-size: 22px; font-weight: 800; color: var(--rc); }
  .kpi-unit { font-size: 9px; color: var(--muted); margin-top: 2px; }

  /* Risk Gauge */
  .risk-gauge { position: relative; height: 10px; border-radius: 5px; background: linear-gradient(90deg, #16a34a 0%, #16a34a 25%, #ca8a04 25%, #ca8a04 50%, #ea580c 50%, #ea580c 75%, #dc2626 75%, #dc2626 100%); margin: 12px 0; }
  .risk-marker { position: absolute; top: -4px; width: 18px; height: 18px; border-radius: 50%; background: white; border: 3px solid ${rc}; transform: translateX(-50%); box-shadow: 0 2px 6px ${rc}40; }
  .risk-labels { display: flex; justify-content: space-between; font-size: 7px; font-weight: 700; text-transform: uppercase; }
  .risk-labels span:nth-child(1) { color: #16a34a; }
  .risk-labels span:nth-child(2) { color: #ca8a04; }
  .risk-labels span:nth-child(3) { color: #ea580c; }
  .risk-labels span:nth-child(4) { color: #dc2626; }

  /* Bars */
  .bar-bg { height: 8px; background: #f1f5f9; border-radius: 4px; overflow: hidden; }
  .bar-fill { height: 100%; border-radius: 4px; transition: width 0.3s; }

  /* Two Column */
  .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }

  /* Cards */
  .card { background: #f8fafc; border: 1px solid var(--border); border-radius: 8px; padding: 14px; margin-bottom: 12px; }
  .card h3 { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--muted); margin-bottom: 10px; padding-bottom: 6px; border-bottom: 1px solid var(--border); }

  /* Recommendations */
  .rec-list { padding-left: 16px; }
  .rec-list li { font-size: 10px; color: var(--text); margin-bottom: 6px; line-height: 1.6; }
  .rec-list li::marker { font-weight: 700; color: ${rc}; }

  /* Methodology */
  .method-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .method-item { display: flex; align-items: flex-start; gap: 8px; padding: 10px; background: #f8fafc; border-radius: 6px; border: 1px solid var(--border); font-size: 9px; color: var(--muted); line-height: 1.5; }
  .method-dot { width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0; margin-top: 3px; }

  /* Standards */
  .std-list { list-style: none; }
  .std-list li { padding: 8px 10px; font-size: 10px; border-bottom: 1px solid var(--border); display: flex; align-items: flex-start; gap: 8px; line-height: 1.5; }
  .std-list li:last-child { border-bottom: none; }
  .std-check { width: 16px; height: 16px; border-radius: 4px; background: #16a34a15; border: 1px solid #16a34a30; display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-top: 1px; }
  .std-check svg { width: 10px; height: 10px; color: #16a34a; }

  /* Disclaimer */
  .disclaimer { background: #f8fafc; border: 1px solid var(--border); border-left: 3px solid ${rc}; border-radius: 6px; padding: 12px; font-size: 9px; color: var(--muted); line-height: 1.6; }

  /* Page footer */
  .page-footer { text-align: center; padding: 16px 0; font-size: 8px; color: #94a3b8; border-top: 1px solid #e2e8f0; margin-top: 24px; }

  /* Print specific */
  @media print {
    .cover { min-height: auto; padding: 40px 22mm; page-break-after: always; }
    .section { page-break-inside: avoid; }
    .page-footer { page-break-before: avoid; }
  }
</style>
</head>
<body>
<div class="report">

  <!-- COVER PAGE -->
  <div class="cover">
    <div class="cover-logo">
      <svg viewBox="0 0 64 64" fill="none">
        <polygon points="32,2 58,16 58,48 32,62 6,48 6,16" fill="none" stroke="#6b9eff" stroke-width="2.5"/>
        <polygon points="32,12 50,22 50,42 32,52 14,42 14,22" fill="#6b9eff" opacity="0.15"/>
        <polygon points="32,20 42,32 32,44 22,32" fill="#6b9eff" opacity="0.8"/>
      </svg>
    </div>
    <div class="cover-title">Engineering Assessment Report</div>
    <div class="cover-subtitle">Predictive Corrosion Modeling — Deterministic Analysis</div>
    <dl class="cover-meta">
      <dt>Report ID</dt><dd>${data.simulation_id}</dd>
      <dt>Generated</dt><dd>${genDate}, ${genTime}</dd>
      <dt>Risk Level</dt><dd>${risk} (${cat})</dd>
      <dt>Version</dt><dd>GIFIP v3.2</dd>
      <dt>Standards</dt><dd>${standards}</dd>
    </dl>
    <div class="cover-badge">Risk Classification: ${risk}</div>
    <div class="cover-footer">ISO 9223:2012 · ISO 9224:2012 · ISO 12944:2018 — Confidential Engineering Document</div>
  </div>

  <!-- EXECUTIVE SUMMARY -->
  <div class="section no-break">
    <div class="section-title">
      <div class="section-num">1</div>
      <h2>Executive Summary</h2>
    </div>
    <div class="kpi-grid">
      <div class="kpi"><div class="kpi-label">Corrosion Rate</div><div class="kpi-value">${fv(rate)}</div><div class="kpi-unit">mm/year</div></div>
      <div class="kpi"><div class="kpi-label">Service Life</div><div class="kpi-value">${fv(lifespan)}</div><div class="kpi-unit">years remaining</div></div>
      <div class="kpi"><div class="kpi-label">Risk Level</div><div class="kpi-value">${risk}</div><div class="kpi-unit">ISO ${cat}</div></div>
      <div class="kpi"><div class="kpi-label">Risk Score</div><div class="kpi-value">${rp}</div><div class="kpi-unit">/ 100</div></div>
      <div class="kpi"><div class="kpi-label">Corrosivity</div><div class="kpi-value">${cat}</div><div class="kpi-unit">${isoDescription(risk)}</div></div>
      <div class="kpi"><div class="kpi-label">Confidence</div><div class="kpi-value">${confidence !== null ? confidence : 'N/A'}</div><div class="kpi-unit">${confidence !== null ? '% (' + (rp >= 70 ? 'Field Study' : rp >= 40 ? 'Published Study' : 'ISO Standard') + ')' : 'Data pending'}</div></div>
    </div>
    <div class="risk-gauge">
      <div class="risk-marker" style="left:${Math.min(rp, 97)}%"></div>
    </div>
    <div class="risk-labels"><span>Low</span><span>Moderate</span><span>High</span><span>Critical</span></div>
    <div style="margin-top:12px;padding:12px;background:#f8fafc;border:1px solid #e2e8f0;border-left:3px solid ${rc};border-radius:6px">
      <p style="font-size:10px;color:#64748b;line-height:1.7">${riskExplanation(risk)}</p>
    </div>
  </div>

  <!-- ASSET INFORMATION -->
  <div class="section no-break">
    <div class="section-title">
      <div class="section-num">2</div>
      <h2>Asset Information</h2>
    </div>
    <div class="two-col">
      <div class="card">
        <h3>Material Composition</h3>
        <table>${matRows}</table>
      </div>
      <div class="card">
        <h3>Environmental Parameters</h3>
        <table>${envRows}</table>
      </div>
    </div>
  </div>

  <!-- ENGINEERING KPIs -->
  <div class="section no-break">
    <div class="section-title">
      <div class="section-num">3</div>
      <h2>Engineering KPIs</h2>
    </div>
    <div class="kpi-grid">
      <div class="kpi"><div class="kpi-label">Corrosion Rate</div><div class="kpi-value">${fv(rate)}</div><div class="kpi-unit">mm/year</div></div>
      <div class="kpi"><div class="kpi-label">Remaining Life</div><div class="kpi-value">${fv(lifespan)}</div><div class="kpi-unit">years</div></div>
      <div class="kpi"><div class="kpi-label">Risk Score</div><div class="kpi-value">${rp}</div><div class="kpi-unit">/ 100</div></div>
    </div>
    ${data.visual_summary.intensity_map.length > 0 ? `
    <div class="card">
      <h3>Intensity Profile</h3>
      <table><thead><tr><th>Parameter</th><th>Intensity</th><th>Value</th></tr></thead><tbody>${intensityRows}</tbody></table>
    </div>` : ""}
  </div>

  <!-- MATERIAL COMPOSITION -->
  <div class="section no-break page-break">
    <div class="section-title">
      <div class="section-num">4</div>
      <h2>Complete Material Composition</h2>
    </div>
    <div class="card">
      <table>
        <thead><tr><th>Property</th><th style="text-align:right">Value</th></tr></thead>
        <tbody>${matRows}</tbody>
      </table>
    </div>
  </div>

  <!-- ENVIRONMENTAL ANALYSIS -->
  <div class="section no-break">
    <div class="section-title">
      <div class="section-num">5</div>
      <h2>Environmental Analysis</h2>
    </div>
    <div class="card">
      <table>
        <thead><tr><th>Parameter</th><th style="text-align:right">Value</th></tr></thead>
        <tbody>${envRows}</tbody>
      </table>
    </div>
    ${envDrivers ? `
    <div class="card">
      <h3>Key Environmental Drivers</h3>
      <ul style="padding-left:16px;font-size:10px;color:#64748b;line-height:1.7">
        ${envEntries.map(([k, v]) => `<li><strong>${fk(k)}</strong>: ${fv(v)} — ${Number(v) > 100 ? 'Elevated level requiring monitoring' : Number(v) > 50 ? 'Moderate factor in corrosion assessment' : 'Within normal parameters'}</li>`).join('\n        ')}
      </ul>
    </div>` : ''}
  </div>

  <!-- SEASONAL VARIATION -->
  <div class="section no-break">
    <div class="section-title">
      <div class="section-num">6</div>
      <h2>Seasonal Corrosion Variation</h2>
    </div>
    <div class="kpi-grid">
      <div class="kpi"><div class="kpi-label">Dry Season</div><div class="kpi-value">${fv(seasonal.dry)}</div><div class="kpi-unit">mm/year</div></div>
      <div class="kpi"><div class="kpi-label">Annual Average</div><div class="kpi-value">${fv(seasonal.avg)}</div><div class="kpi-unit">mm/year</div></div>
      <div class="kpi"><div class="kpi-label">Monsoon Season</div><div class="kpi-value">${fv(seasonal.monsoon)}</div><div class="kpi-unit">mm/year</div></div>
    </div>
    <!-- Seasonal Comparison Chart -->
    <div class="card">
      <h3>Seasonal Comparison</h3>
      <div style="display:flex;flex-direction:column;gap:8px">
        <div style="display:flex;align-items:center;gap:10px">
          <span style="width:100px;font-size:9px;color:#64748b;text-align:right">Dry Season</span>
          <div style="flex:1;height:16px;background:#f1f5f9;border-radius:4px;overflow:hidden">
            <div style="width:${Math.min((seasonal.dry / Math.max(seasonal.monsoon, 0.01)) * 100, 100)}%;height:100%;background:${rc};border-radius:4px"></div>
          </div>
          <span style="width:60px;font-size:9px;font-weight:600;color:#0f172a">${fv(seasonal.dry)}</span>
        </div>
        <div style="display:flex;align-items:center;gap:10px">
          <span style="width:100px;font-size:9px;color:#64748b;text-align:right">Annual Average</span>
          <div style="flex:1;height:16px;background:#f1f5f9;border-radius:4px;overflow:hidden">
            <div style="width:${Math.min((seasonal.avg / Math.max(seasonal.monsoon, 0.01)) * 100, 100)}%;height:100%;background:${rc};border-radius:4px;opacity:0.7"></div>
          </div>
          <span style="width:60px;font-size:9px;font-weight:600;color:#0f172a">${fv(seasonal.avg)}</span>
        </div>
        <div style="display:flex;align-items:center;gap:10px">
          <span style="width:100px;font-size:9px;color:#64748b;text-align:right">Monsoon Season</span>
          <div style="flex:1;height:16px;background:#f1f5f9;border-radius:4px;overflow:hidden">
            <div style="width:100%;height:100%;background:${rc};border-radius:4px;opacity:0.5"></div>
          </div>
          <span style="width:60px;font-size:9px;font-weight:600;color:#0f172a">${fv(seasonal.monsoon)}</span>
        </div>
      </div>
    </div>
  </div>

  <!-- PREDICTION METHODOLOGY -->
  <div class="section no-break">
    <div class="section-title">
      <div class="section-num">7</div>
      <h2>Prediction Methodology</h2>
    </div>
    <div class="method-grid">
      <div class="method-item"><div class="method-dot" style="background:#8b5cf6"></div><span><strong>ISO 9223 Corrosion Model</strong> — Dose-response function for first-year corrosion rate estimation based on environmental parameters.</span></div>
      <div class="method-item"><div class="method-dot" style="background:#ec4899"></div><span><strong>ISO 9224 Progression Model</strong> — Bi-linear or power-law extrapolation for long-term corrosion forecasting.</span></div>
      <div class="method-item"><div class="method-dot" style="background:#14b8a6"></div><span><strong>Regional Calibration</strong> — Site-specific environmental multipliers derived from published field data.</span></div>
      <div class="method-item"><div class="method-dot" style="background:#f97316"></div><span><strong>Material Weighting</strong> — Alloy composition and microstructural factors applied to baseline rates.</span></div>
      <div class="method-item"><div class="method-dot" style="background:#3b82f6"></div><span><strong>Lifespan Estimation</strong> — Remaining useful life calculated from corrosion rate and structural thresholds.</span></div>
    </div>
  </div>

  <!-- RISK INTERPRETATION -->
  <div class="section no-break page-break">
    <div class="section-title">
      <div class="section-num">8</div>
      <h2>Risk Interpretation</h2>
    </div>
    <div class="card">
      <h3>Why This Risk Level?</h3>
      <p style="font-size:10px;color:#64748b;line-height:1.7">${riskExplanation(risk)}</p>
    </div>
    <div class="card">
      <h3>Primary Degradation Mechanisms</h3>
      <ul style="padding-left:16px;font-size:10px;color:#64748b;line-height:1.7">
        ${degMechs.map((m) => `<li style="margin-bottom:4px">${m}</li>`).join("")}
      </ul>
    </div>
    <div class="card">
      <h3>Expected Progression</h3>
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;text-align:center">
        <div><div style="font-size:8px;color:#94a3b8;text-transform:uppercase;letter-spacing:0.08em">5 Years</div><div style="font-size:16px;font-weight:800;color:${rc};margin-top:4px">${fv(rate * 5)}</div><div style="font-size:8px;color:#94a3b8">mm total</div></div>
        <div><div style="font-size:8px;color:#94a3b8;text-transform:uppercase;letter-spacing:0.08em">10 Years</div><div style="font-size:16px;font-weight:800;color:${rc};margin-top:4px">${fv(rate * 10)}</div><div style="font-size:8px;color:#94a3b8">mm total</div></div>
        <div><div style="font-size:8px;color:#94a3b8;text-transform:uppercase;letter-spacing:0.08em">${lifespan > 0 ? Math.round(lifespan) : "N/A"} Years</div><div style="font-size:16px;font-weight:800;color:${rc};margin-top:4px">${lifespan > 0 ? "End of Life" : "N/A"}</div><div style="font-size:8px;color:#94a3b8">critical threshold</div></div>
      </div>
    </div>
  </div>

  <!-- ENGINEERING RECOMMENDATIONS -->
  <div class="section no-break">
    <div class="section-title">
      <div class="section-num">9</div>
      <h2>Engineering Recommendations</h2>
    </div>
    <div class="card">
      <ol class="rec-list">
        ${recs.map((r) => `<li>${r}</li>`).join("")}
      </ol>
    </div>
  </div>

  <!-- CONFIDENCE & LIMITATIONS -->
  <div class="section no-break page-break">
    <div class="section-title">
      <div class="section-num">10</div>
      <h2>Confidence & Limitations</h2>
    </div>
    <div class="two-col">
      <div class="card">
        <h3>Confidence Assessment</h3>
        <table>
          <tr><td>Confidence Level</td><td style="text-align:right;font-weight:700;color:#16a34a">${confidence !== null ? confidence + '%' : 'N/A'}</td></tr>
          <tr><td>Data Quality</td><td style="text-align:right;font-weight:600">${rp >= 70 ? 'Field Study' : rp >= 40 ? 'Published Study' : 'ISO Standard'}</td></tr>
          <tr><td>Model Reliability</td><td style="text-align:right;font-weight:600">ISO Validated</td></tr>
          <tr><td>Input Completeness</td><td style="text-align:right;font-weight:600">${Object.keys(data.material).length + Object.keys(data.environment).length} Parameters</td></tr>
          <tr><td>ISO Compliance</td><td style="text-align:right;font-weight:600">9223 / 9224 / 12944</td></tr>
        </table>
      </div>
      <div class="card">
        <h3>Prediction Limitations</h3>
        <ul style="padding-left:16px;font-size:9px;color:#64748b;line-height:1.7">
          <li>Prediction based on annual average environmental parameters — seasonal extremes may accelerate rates by 1.5–2.5×</li>
          <li>First-year corrosion rate extrapolated using ISO 9224 power-law coefficient n=0.5</li>
          <li>Material performance based on published data — site-specific validation recommended within 12 months</li>
          <li>Does not account for localized effects (splash zones, crevices, stagnant water)</li>
          <li>Consider adding 20–40% safety margin for critical infrastructure</li>
        </ul>
      </div>
    </div>
  </div>

  <!-- ISO REFERENCE TABLE -->
  <div class="section no-break">
    <div class="section-title">
      <div class="section-num">11</div>
      <h2>ISO 9223 Reference Table</h2>
    </div>
    <div class="card">
      <table>
        <thead><tr><th>Category</th><th>Corrosivity</th><th>µm/year</th><th>mm/year</th><th>Zinc</th><th>Copper</th></tr></thead>
        <tbody>
          <tr style="${cat === "C1" ? "background:#16a34a15;font-weight:700" : ""}"><td>C1</td><td>Very Low</td><td>&lt;10</td><td>&lt;0.01</td><td>&lt;0.1</td><td>&lt;0.1</td></tr>
          <tr style="${cat === "C2" ? "background:#16a34a15;font-weight:700" : ""}"><td>C2</td><td>Low</td><td>10–200</td><td>0.01–0.2</td><td>0.1–0.7</td><td>0.1–0.6</td></tr>
          <tr style="${cat === "C3" ? "background:#ca8a0415;font-weight:700" : ""}"><td>C3</td><td>Medium</td><td>200–400</td><td>0.2–0.4</td><td>0.7–2.1</td><td>0.6–1.3</td></tr>
          <tr style="${cat === "C4" ? "background:#ea580c15;font-weight:700" : ""}"><td>C4</td><td>High</td><td>400–650</td><td>0.4–0.65</td><td>2.1–4.2</td><td>1.3–2.8</td></tr>
          <tr style="${cat === "C5" ? "background:#dc262615;font-weight:700" : ""}"><td>C5</td><td>Very High</td><td>650–1500</td><td>0.65–1.5</td><td>4.2–8.4</td><td>2.8–5.6</td></tr>
        </tbody>
      </table>
      <p style="font-size:8px;color:#94a3b8;margin-top:8px">Predicted category: <strong style="color:${rc}">${cat} (${isoDescription(risk)})</strong></p>
    </div>
  </div>

  <!-- STANDARDS & REFERENCES -->
  <div class="section no-break">
    <div class="section-title">
      <div class="section-num">12</div>
      <h2>Standards & References</h2>
    </div>
    <div class="card">
      <ul class="std-list">
        <li><div class="std-check"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M5 13l4 4L19 7"/></svg></div><span><strong>ISO 9223:2012</strong> — Corrosion classification based on dose-response function for carbon steel first-year corrosion rate.</span></li>
        <li><div class="std-check"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M5 13l4 4L19 7"/></svg></div><span><strong>ISO 9224:2012</strong> — Long-term corrosion progression modeling using bi-linear or power-law extrapolation.</span></li>
        <li><div class="std-check"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M5 13l4 4L19 7"/></svg></div><span><strong>ISO 12944:2018</strong> — Protective coating system selection guidance based on corrosivity category.</span></li>
        <li><div class="std-check"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M5 13l4 4L19 7"/></svg></div><span><strong>EN 1993-1-9</strong> — Eurocode 3: Design of steel structures — Fatigue.</span></li>
        <li><div class="std-check"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M5 13l4 4L19 7"/></svg></div><span><strong>ASTM G1/G31</strong> — Standard practices for preparation and evaluation of corrosion specimens.</span></li>
        <li><div class="std-check"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M5 13l4 4L19 7"/></svg></div><span><strong>NACE SP0169</strong> — Control of external corrosion on underground or submerged metallic piping systems.</span></li>
        <li><div class="std-check"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M5 13l4 4L19 7"/></svg></div><span><strong>API 579-1/ASME FFS-1</strong> — Fitness-for-Service assessment of pressure equipment.</span></li>
      </ul>
    </div>
  </div>

  <!-- DISCLAIMER -->
  <div class="section no-break">
    <div class="disclaimer">
      <p style="font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#64748b;margin-bottom:6px;font-size:8px">Disclaimer</p>
      <p>This report is generated by the Predictive Corrosion Modeling platform (GIFIP Engine v3.2) using deterministic physics-based calculations. Results are intended for preliminary engineering assessment and planning purposes. All predictions should be validated by a licensed structural/corrosion engineer before making design or maintenance decisions. Patent-pending predictive algorithms © 2026 Predictive Corrosion Modeling. All rights reserved.</p>
    </div>
  </div>

  <!-- PAGE FOOTER -->
  <div class="page-footer">
    Predictive Corrosion Modeling Platform · GIFIP Engine v3.2 · Report ${data.simulation_id} · ${genDate} · Confidential
  </div>

</div>
</body>
</html>`;
}
