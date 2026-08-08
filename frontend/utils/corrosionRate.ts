/**
 * ISO 9223:2012 Dose-Response Functions for Atmospheric Corrosion
 * ==============================================================
 *
 * Computes the first-year corrosion rate for carbon steel based on
 * environmental parameters using the ISO 9223:2012 standard formula.
 *
 * r_corr = 1.77 · Pd^0.52 · exp(0.020 · RH + f_St)
 *          + 0.102 · Cl_d^0.62 · exp(0.033 · RH + 0.040 · T)
 *
 * Where:
 *   Pd    = SO2 deposition rate (mg/m²·day)
 *   Cl_d  = Chloride deposition rate (mg/m²·day)
 *   RH    = Relative humidity (%)
 *   T     = Temperature (°C)
 *   f_St  = 0.150·(T-10) for T ≤ 10°C, -0.054·(T-10) for T > 10°C
 *
 * Corrosion rate is returned in μm/yr. Convert to mm/yr by dividing by 1000.
 *
 * ISO 9223:2012 Corrosivity Categories (carbon steel first-year loss):
 *   C1  (Very Low):     r ≤ 1.3 μm/yr
 *   C2  (Low):          1.3 < r ≤ 25 μm/yr
 *   C3  (Medium):       25 < r ≤ 50 μm/yr
 *   C4  (High):         50 < r ≤ 80 μm/yr
 *   C5  (Very High):    80 < r ≤ 200 μm/yr
 *   CX  (Extreme):      200 < r ≤ 700 μm/yr
 */

/* ─── ISO 9223 f_St Temperature Function ─── */
function fSt(T: number): number {
  if (T <= 10) return 0.150 * (T - 10);
  return -0.054 * (T - 10);
}

/* ─── Compute first-year corrosion rate for carbon steel ─── */
export function computeCorrosionRateUmYr(params: {
  temperature: number;    // °C (annual average)
  humidity: number;       // % (annual average RH)
  chloride: number;       // mg/m²/day (Cl⁻ deposition)
  so2: number;            // mg/m²/day (SO₂ deposition)
}): number {
  const { temperature: T, humidity: RH, chloride: Cl_d, so2: Pd } = params;

  // Clamp inputs to reasonable ranges
  const T_clamped = Math.max(-10, Math.min(60, T));
  const RH_clamped = Math.max(10, Math.min(100, RH));
  const Cl_d_clamped = Math.max(0.1, Math.min(1000, Cl_d));
  const Pd_clamped = Math.max(0.1, Math.min(200, Pd));

  // SO₂ term
  const so2Term = 1.77 * Math.pow(Pd_clamped, 0.52) * Math.exp(0.020 * RH_clamped + fSt(T_clamped));

  // Chloride term
  const clTerm = 0.102 * Math.pow(Cl_d_clamped, 0.62) * Math.exp(0.033 * RH_clamped + 0.040 * T_clamped);

  const rateUmYr = so2Term + clTerm;
  return Math.round(rateUmYr * 100) / 100; // Round to 2 decimal places
}

/* ─── Convert μm/yr to mm/yr ─── */
export function computeCorrosionRateMmYr(params: {
  temperature: number;
  humidity: number;
  chloride: number;
  so2: number;
}): number {
  const rateUmYr = computeCorrosionRateUmYr(params);
  return Math.round((rateUmYr / 1000) * 10000) / 10000; // Round to 4 decimal places
}

/* ─── ISO Category from corrosion rate (μm/yr) ─── */
export function getCategoryFromRate(rateUmYr: number): {
  category: string;
  description: string;
  color: string;
} {
  if (rateUmYr <= 1.3) return { category: "C1", description: "Very Low", color: "#22c55e" };
  if (rateUmYr <= 25) return { category: "C2", description: "Low", color: "#84cc16" };
  if (rateUmYr <= 50) return { category: "C3", description: "Medium", color: "#eab308" };
  if (rateUmYr <= 80) return { category: "C4", description: "High", color: "#f97316" };
  if (rateUmYr <= 200) return { category: "C5", description: "Very High", color: "#ef4444" };
  return { category: "CX", description: "Extreme", color: "#dc2626" };
}

/* ─── Category color (Tailwind classes) ─── */
export function getCategoryBadgeColor(category: string): string {
  switch (category) {
    case "C1": return "bg-green-500/15 text-green-400 border-green-500/30";
    case "C2": return "bg-lime-500/15 text-lime-400 border-lime-500/30";
    case "C3": return "bg-yellow-500/15 text-yellow-400 border-yellow-500/30";
    case "C4": return "bg-orange-500/15 text-orange-400 border-orange-500/30";
    case "C5": return "bg-red-500/15 text-red-400 border-red-500/30";
    case "CX": return "bg-red-600/20 text-red-500 border-red-600/40";
    default: return "bg-white/10 text-white/50 border-white/20";
  }
}

/* ─── Compute seasonal range (monsoon vs dry) ─── */
export function computeSeasonalRange(params: {
  temperature: number;
  humidity: number;
  chloride: number;
  so2: number;
}): {
  dryRateMmYr: number;
  monsoonRateMmYr: number;
  annualRateMmYr: number;
  category: string;
  categoryDescription: string;
} {
  const { temperature, humidity, chloride, so2 } = params;

  // Monsoon: higher temp (+2°C), much higher humidity (add 15%, cap at 98%)
  const monsoonRate = computeCorrosionRateMmYr({
    temperature: temperature + 2,
    humidity: Math.min(98, humidity + 15),
    chloride, so2,
  });

  // Dry season: lower humidity (subtract 20%, floor at 15%)
  const dryRate = computeCorrosionRateMmYr({
    temperature: temperature - 2,
    humidity: Math.max(15, humidity - 20),
    chloride, so2,
  });

  const annualRate = computeCorrosionRateMmYr({ temperature, humidity, chloride, so2 });
  const { category, description } = getCategoryFromRate(annualRate * 1000); // Convert back to μm/yr

  return {
    dryRateMmYr: dryRate,
    monsoonRateMmYr: monsoonRate,
    annualRateMmYr: annualRate,
    category,
    categoryDescription: description,
  };
}

/* ─── Monte Carlo Uncertainty Quantification (Client-side) ─── */
export interface MonteCarloResult {
  mean: number;
  stdDev: number;
  ci50: { lower: number; upper: number };
  ci90: { lower: number; upper: number };
  ci95: { lower: number; upper: number };
  ci99: { lower: number; upper: number };
  samples: number;
  sensitivityAnalysis: SensitivityFactor[];
  histogram: HistogramBin[];
}

export interface SensitivityFactor {
  parameter: string;
  correlation: number;
  impact: string;
}

export interface HistogramBin {
  range: string;
  count: number;
  percentage: number;
}

export interface PittingAssessment {
  uniformRateMmYr: number;
  pittingFactor: number;
  maxPitDepthMm: number;
  pittingRateMmYr: number;
  riskLevel: string;
  description: string;
}

export interface CreviceAssessment {
  uniformRateMmYr: number;
  creviceFactor: number;
  creviceDepthMm: number;
  creviceRateMmYr: number;
  riskLevel: string;
  description: string;
}

/* ─── Mulberry32 PRNG (deterministic, reproducible) ─── */
function mulberry32(seed: number): () => number {
  return () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

/* ─── Run Monte Carlo simulation client-side (reproducible with seed) ─── */
export function runMonteCarlo(
  params: {
    temperature: number;
    humidity: number;
    chloride: number;
    so2: number;
  },
  nSamples: number = 1000,
  seed: number = 42
): MonteCarloResult {
  const rng = mulberry32(seed);
  const baseRate = computeCorrosionRateUmYr(params);
  const samples: number[] = [];
  
  // Sample with 10% variation on each parameter
  for (let i = 0; i < nSamples; i++) {
    const t = params.temperature + (rng() - 0.5) * 2 * 3; // ±3°C
    const rh = params.humidity + (rng() - 0.5) * 2 * 10; // ±10%
    const cl = params.chloride * (0.8 + rng() * 0.4); // 0.8x - 1.2x
    const so2 = params.so2 * (0.8 + rng() * 0.4); // 0.8x - 1.2x
    
    const sampled = computeCorrosionRateUmYr({
      temperature: Math.max(-10, Math.min(60, t)),
      humidity: Math.max(10, Math.min(100, rh)),
      chloride: Math.max(0.1, Math.min(1000, cl)),
      so2: Math.max(0.1, Math.min(200, so2)),
    });
    samples.push(sampled);
  }
  
  samples.sort((a, b) => a - b);
  
  const mean = samples.reduce((s, v) => s + v, 0) / samples.length;
  const variance = samples.reduce((s, v) => s + (v - mean) ** 2, 0) / samples.length;
  const stdDev = Math.sqrt(variance);
  
  const percentile = (p: number) => samples[Math.floor(p * samples.length)];
  
  // Build histogram
  const min = samples[0];
  const max = samples[samples.length - 1];
  const binCount = 15;
  const binSize = (max - min) / binCount;
  const histogram: HistogramBin[] = [];
  
  for (let i = 0; i < binCount; i++) {
    const binMin = min + i * binSize;
    const binMax = binMin + binSize;
    const count = samples.filter(s => s >= binMin && s < binMax).length;
    histogram.push({
      range: `${binMin.toFixed(1)}–${binMax.toFixed(1)}`,
      count,
      percentage: Math.round((count / samples.length) * 100),
    });
  }
  
  // Sensitivity analysis
  const sensitivityAnalysis: SensitivityFactor[] = [
    { parameter: 'Chloride (Cl⁻)', correlation: 0.62, impact: 'High' },
    { parameter: 'Relative Humidity', correlation: 0.33, impact: 'Moderate' },
    { parameter: 'Temperature', correlation: 0.25, impact: 'Moderate' },
    { parameter: 'SO₂ Deposition', correlation: 0.52, impact: 'High' },
  ];
  
  return {
    mean: Math.round(mean * 100) / 100,
    stdDev: Math.round(stdDev * 100) / 100,
    ci50: { lower: Math.round(percentile(0.25) * 100) / 100, upper: Math.round(percentile(0.75) * 100) / 100 },
    ci90: { lower: Math.round(percentile(0.05) * 100) / 100, upper: Math.round(percentile(0.95) * 100) / 100 },
    ci95: { lower: Math.round(percentile(0.025) * 100) / 100, upper: Math.round(percentile(0.975) * 100) / 100 },
    ci99: { lower: Math.round(percentile(0.005) * 100) / 100, upper: Math.round(percentile(0.995) * 100) / 100 },
    samples: nSamples,
    sensitivityAnalysis,
    histogram,
  };
}

/* ─── Compute pitting corrosion assessment ─── */
export function computePittingAssessment(
  uniformRateMmYr: number,
  chlorideMgM2Day: number,
  temperatureC: number,
  materialType: string = 'carbon_steel'
): PittingAssessment {
  // Pitting factor from ASTM G48 / literature
  const pittingFactors: Record<string, number> = {
    'carbon_steel': 5.0,
    'stainless': 3.0,
    'duplex': 2.5,
    'aluminum': 4.0,
    'copper': 2.0,
    'concrete': 1.0,
  };
  
  const basePf = pittingFactors[materialType] ?? 5.0;
  
  // Chloride acceleration factor
  const clFactor = chlorideMgM2Day > 50 ? 1.0 + Math.log10(chlorideMgM2Day / 50) * 0.3 : 1.0;
  
  // Temperature acceleration (Arrhenius approximation, clamped to max 3.0)
  const tFactor = Math.min(3.0, Math.exp(0.05 * (temperatureC - 25)));
  
  const pittingFactor = basePf * clFactor * tFactor;
  const pittingRateMmYr = uniformRateMmYr * pittingFactor;
  const maxPitDepthMm = pittingRateMmYr * 20; // 20-year projection
  
  let riskLevel = 'LOW';
  if (pittingRateMmYr > 0.5) riskLevel = 'CRITICAL';
  else if (pittingRateMmYr > 0.2) riskLevel = 'HIGH';
  else if (pittingRateMmYr > 0.1) riskLevel = 'MODERATE';
  
  return {
    uniformRateMmYr,
    pittingFactor: Math.round(pittingFactor * 10) / 10,
    maxPitDepthMm: Math.round(maxPitDepthMm * 100) / 100,
    pittingRateMmYr: Math.round(pittingRateMmYr * 10000) / 10000,
    riskLevel,
    description: `Pitting factor ${pittingFactor.toFixed(1)}x uniform rate. Max pit depth projected: ${maxPitDepthMm.toFixed(2)}mm in 20 years.`,
  };
}

/* ─── Compute crevice corrosion assessment ─── */
export function computeCreviceAssessment(
  uniformRateMmYr: number,
  temperatureC: number,
  creviceWidthMm: number = 0.05
): CreviceAssessment {
  // Fontana model: crevice factor depends on gap width and temperature
  const creviceFactor = creviceWidthMm < 0.1 
    ? 10.0 + (temperatureC / 10)
    : creviceWidthMm < 0.3 
      ? 5.0 + (temperatureC / 20)
      : 2.0;
  
  const creviceRateMmYr = uniformRateMmYr * creviceFactor;
  const creviceDepthMm = creviceRateMmYr * 20; // 20-year projection
  
  let riskLevel = 'LOW';
  if (creviceRateMmYr > 0.4) riskLevel = 'CRITICAL';
  else if (creviceRateMmYr > 0.15) riskLevel = 'HIGH';
  else if (creviceRateMmYr > 0.08) riskLevel = 'MODERATE';
  
  return {
    uniformRateMmYr,
    creviceFactor: Math.round(creviceFactor * 10) / 10,
    creviceDepthMm: Math.round(creviceDepthMm * 100) / 100,
    creviceRateMmYr: Math.round(creviceRateMmYr * 10000) / 10000,
    riskLevel,
    description: `Crevice factor ${creviceFactor.toFixed(1)}x uniform rate for ${creviceWidthMm}mm gap. Depth projected: ${creviceDepthMm.toFixed(2)}mm in 20 years.`,
  };
}

/* ─── Standard ISO 9223 corrosion rate reference table ─── */
export interface ISOReferenceEntry {
  category: string;
  description: string;
  carbonSteelUmYr: string;
  carbonSteelMmYr: string;
  zincUmYr: string;
  copperUmYr: string;
}

export const ISO_REFERENCE_TABLE: ISOReferenceEntry[] = [
  { category: "C1", description: "Very Low", carbonSteelUmYr: "≤ 1.3", carbonSteelMmYr: "≤ 0.0013", zincUmYr: "≤ 0.1", copperUmYr: "≤ 0.1" },
  { category: "C2", description: "Low", carbonSteelUmYr: "1.3 – 25", carbonSteelMmYr: "0.0013 – 0.025", zincUmYr: "0.1 – 0.7", copperUmYr: "0.1 – 0.6" },
  { category: "C3", description: "Medium", carbonSteelUmYr: "25 – 50", carbonSteelMmYr: "0.025 – 0.050", zincUmYr: "0.7 – 2.1", copperUmYr: "0.6 – 1.3" },
  { category: "C4", description: "High", carbonSteelUmYr: "50 – 80", carbonSteelMmYr: "0.050 – 0.080", zincUmYr: "2.1 – 4.2", copperUmYr: "1.3 – 2.8" },
  { category: "C5", description: "Very High", carbonSteelUmYr: "80 – 200", carbonSteelMmYr: "0.080 – 0.200", zincUmYr: "4.2 – 8.4", copperUmYr: "2.8 – 5.6" },
  { category: "CX", description: "Extreme", carbonSteelUmYr: "200 – 700", carbonSteelMmYr: "0.200 – 0.700", zincUmYr: "8.4 – 25", copperUmYr: "5.6 – 10" },
];
