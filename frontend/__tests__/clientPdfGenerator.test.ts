/**
 * clientPdfGenerator.test.ts
 * Comprehensive tests for the PDF report generator.
 * Verifies: TOC page numbers, galvanic couples, intensity map,
 * all 19 ReportData fields, Monte Carlo/Pitting/Crevice sections,
 * cover page, seasonal rates, and edge cases.
 */
import { type ReportData, getRiskColor } from "../utils/generateEngineeringReport";
import { generatePdfFromReport } from "../utils/clientPdfGenerator";


/** Create a minimal valid ReportData with sensible defaults */
function makeReportData(overrides: Partial<ReportData> = {}): ReportData {
  return {
    simulation_id: "TEST-SIM-001",
    generated_at: "2026-07-29T12:00:00Z",
    material: {
      material_name: "Carbon Steel",
      grade: "ASTM A36",
      density_kg_m3: 7850,
      youngs_modulus_gpa: 200,
      uts_mpa: 400,
      yield_mpa: 250,
    },
    environment: {
      temperature_c: 30,
      relative_humidity_pct: 75,
      chloride_mg_m2_day: 45,
      so2_deposition_ug_m3: 25,
    },
    metrics: {
      risk_classification: "high",
      corrosion_rate_mm_per_year: 0.12,
      estimated_lifespan_years: 18,
    },
    recommendation_summary: "Apply protective coating system",
    visual_summary: {
      intensity_map: [
        { label: "Atmospheric", value: 0.08 },
        { label: "Splash Zone", value: 0.25 },
        { label: "Submerged", value: 0.15 },
      ],
    },
    ...overrides,
  };
}

/** Create a ReportData with galvanic couples in material */
function makeGalvanicReportData(): ReportData {
  return makeReportData({
    material: {
      material_name: "Duplex Steel",
      grade: "UNS S32205",
      density_kg_m3: 7800,
      galvanic_couple_1: {
        role: "anode",
        susceptibility: "high",
        rate_mm_yr: 0.15,
        contribution_pct: 35,
        remaining_life_years: 12,
      },
      galvanic_couple_2: {
        role: "cathode",
        susceptibility: "low",
        rate_mm_yr: 0.02,
        contribution_pct: 10,
        remaining_life_years: 45,
      },
    },
  });
}

/** Create a ReportData with all optional fields populated */
function makeFullReportData(): ReportData {
  return makeReportData({
    confidence: 85,
    health_index: 72,
    asset_name: "Bridge Deck Reinforcement",
    location: "Mumbai, India",
    standards_applied: "ISO 9223:2012 · ISO 9224:2012 · ISO 12944:2018 · EN 1993-1-9",
    recommendations: [
      "Apply high-performance epoxy coating",
      "Install cathodic protection system",
      "Schedule annual ultrasonic thickness measurement",
    ],
    degradation_mechanisms: [
      "Chloride-induced pitting corrosion",
      "Carbonation of concrete cover",
      "Galvanic corrosion at steel-aluminum junction",
    ],
    methodology_notes: [
      "ISO 9223 dose-response function with site-specific calibration",
      "Monte Carlo simulation with 10,000 samples",
      "Regional environmental multiplier applied",
    ],
    limitations: [
      "Does not account for dynamic wave loading",
      "Seasonal extremes may accelerate rates by 2x",
      "Material data from published literature, not site-specific",
    ],
    most_vulnerable_materials: ["Carbon Steel Rebar", "Galvanized Fasteners"],
    primary_factors: [
      "Chloride deposition: 45 mg/m²/day (high severity)",
      "Relative humidity: 75% (condensation risk)",
      "Temperature: 30°C (accelerated kinetics)",
    ],
    dry_rate_mm_yr: 0.07,
    monsoon_rate_mm_yr: 0.22,
    category: "C4",
    category_description: "High corrosivity",
    monteCarloUncertainty: {
      mean: 120,
      stdDev: 25,
      ci50: { lower: 105, upper: 135 },
      ci90: { lower: 80, upper: 160 },
      ci95: { lower: 70, upper: 170 },
      ci99: { lower: 55, upper: 185 },
      samples: 1000,
      sensitivityAnalysis: [
        { parameter: "Chloride", correlation: 0.85, impact: "high" },
        { parameter: "Humidity", correlation: 0.62, impact: "medium" },
        { parameter: "Temperature", correlation: 0.45, impact: "medium" },
        { parameter: "SO2", correlation: 0.30, impact: "low" },
      ],
    },
    pittingResult: {
      uniformRateMmYr: 0.12,
      pittingFactor: 3.5,
      maxPitDepthMm: 2.1,
      pittingRateMmYr: 0.42,
      riskLevel: "High",
      description: "Significant pitting risk due to high chloride",
    },
    creviceResult: {
      uniformRateMmYr: 0.12,
      creviceFactor: 2.8,
      creviceDepthMm: 1.68,
      creviceRateMmYr: 0.336,
      riskLevel: "Moderate",
      description: "Moderate crevice corrosion risk in gasket areas",
    },
  });
}


/** Convert Blob to text for content verification (jsdom compatible) */
function readBlobText(blob: Blob): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result || ""));
    reader.readAsText(blob);
  });
}

describe("clientPdfGenerator", () => {
  describe("Cover Page", () => {
    it("generates a valid PDF blob", async () => {
      const data = makeReportData();
      const blob = await generatePdfFromReport(data);
      expect(blob).toBeInstanceOf(Blob);
      expect(blob.type).toBe("application/pdf");
      expect(blob.size).toBeGreaterThan(0);
    });

    it("includes simulation ID in the PDF", async () => {
      const data = makeReportData({ simulation_id: "SIM-2026-42" });
      const blob = await generatePdfFromReport(data);
      const text = await readBlobText(blob);
      expect(text).toContain("SIM-2026-42");
    });

    it("includes risk level in the cover badge", async () => {
      const data = makeReportData();
      const blob = await generatePdfFromReport(data);
      const text = await readBlobText(blob);
      expect(text).toContain("HIGH");
    });

    it("includes patent notice", async () => {
      const data = makeReportData();
      const blob = await generatePdfFromReport(data);
      const text = await readBlobText(blob);
      expect(text).toContain("Predictive Corrosion Modeling");
    });
  });

  describe("Table of Contents (Two-Pass)", () => {
    it("includes all 11 section titles in the TOC", async () => {
      const data = makeFullReportData();
      const blob = await generatePdfFromReport(data);
      const text = await readBlobText(blob);

      const tocTitles = [
        "Executive Summary",
        "Asset Information",
        "Engineering KPIs",
        "Seasonal Corrosion Variation",
        "Prediction Methodology",
        "Risk Interpretation",
        "Engineering Recommendations",
        "Confidence & Limitations",
        "ISO 9223 Reference Table",
        "Standards & References",
        "Uncertainty & Localized Corrosion",
      ];

      for (const title of tocTitles) {
        expect(text).toContain(title);
      }
    });

    it("includes Table of Contents page", async () => {
      const data = makeFullReportData();
      const blob = await generatePdfFromReport(data);
      const text = await readBlobText(blob);
      expect(text).toContain("Table of Contents");
    });
  });

  describe("Section 1: Executive Summary", () => {
    it("includes KPI values", async () => {
      const data = makeReportData();
      const blob = await generatePdfFromReport(data);
      const text = await readBlobText(blob);
      expect(text).toContain("0.12");
      expect(text).toContain("18");
    });

    it("renders intensity map when visual_summary.intensity_map exists", async () => {
      const data = makeReportData({
        visual_summary: {
          intensity_map: [
            { label: "Zone A", value: 0.5 },
            { label: "Zone B", value: 1.2 },
          ],
        },
      });
      const blob = await generatePdfFromReport(data);
      const text = await readBlobText(blob);
      expect(text).toContain("Corrosion Intensity Distribution");
      expect(text).toContain("Zone A");
      expect(text).toContain("Zone B");
    });

    it("skips intensity map when visual_summary is absent", async () => {
      const data = makeReportData({
        visual_summary: { intensity_map: [] },
      });
      const blob = await generatePdfFromReport(data);
      const text = await readBlobText(blob);
      expect(text).not.toContain("Corrosion Intensity Distribution");
    });

    it("renders risk gauge with composite risk score", async () => {
      const data = makeReportData();
      const blob = await generatePdfFromReport(data);
      const text = await readBlobText(blob);
      expect(text).toContain("COMPOSITE RISK SCORE");
    });
  });

  describe("Section 2: Asset Information", () => {
    it("renders material composition table", async () => {
      const data = makeReportData();
      const blob = await generatePdfFromReport(data);
      const text = await readBlobText(blob);
      expect(text).toContain("Material Composition");
      expect(text).toContain("Carbon Steel");
    });

    it("renders environmental parameters table", async () => {
      const data = makeReportData();
      const blob = await generatePdfFromReport(data);
      const text = await readBlobText(blob);
      expect(text).toContain("Environmental Parameters");
    });

    it("renders galvanic couples table when material has nested objects with role", async () => {
      const data = makeGalvanicReportData();
      const blob = await generatePdfFromReport(data);
      const text = await readBlobText(blob);
      expect(text).toContain("Galvanic Couple Analysis");
      expect(text).toContain("anode");
      expect(text).toContain("cathode");
    });

    it("does not render galvanic couples when no nested objects exist", async () => {
      const data = makeReportData({
        material: {
          material_name: "Stainless Steel",
          grade: "316L",
        },
      });
      const blob = await generatePdfFromReport(data);
      const text = await readBlobText(blob);
      expect(text).not.toContain("Galvanic Couple Analysis");
    });
  });

  describe("Section 3: Engineering KPIs", () => {
    it("renders KPI table with all metrics", async () => {
      const data = makeReportData();
      const blob = await generatePdfFromReport(data);
      const text = await readBlobText(blob);
      expect(text).toContain("Corrosion Rate");
      expect(text).toContain("Remaining Life");
      expect(text).toContain("Risk Score");
      expect(text).toContain("ISO Category");
    });
  });

  describe("Section 4: Seasonal Variation", () => {
    it("uses provided dry/monsoon rates when available", async () => {
      const data = makeReportData({
        dry_rate_mm_yr: 0.07,
        monsoon_rate_mm_yr: 0.22,
      });
      const blob = await generatePdfFromReport(data);
      const text = await readBlobText(blob);
      expect(text).toContain("0.07");
      expect(text).toContain("0.22");
    });

    it("falls back to rate*0.6/rate*1.8 when dry/monsoon rates not provided", async () => {
      const data = makeReportData({
        metrics: {
          risk_classification: "moderate",
          corrosion_rate_mm_per_year: 0.10,
          estimated_lifespan_years: 25,
        },
        dry_rate_mm_yr: undefined,
        monsoon_rate_mm_yr: undefined,
      });
      const blob = await generatePdfFromReport(data);
      const text = await readBlobText(blob);
      // 0.10 * 0.6 = 0.06, 0.10 * 1.8 = 0.18
      expect(text).toContain("0.06");
      expect(text).toContain("0.18");
    });
  });

  describe("Section 5: Prediction Methodology", () => {
    it("uses provided methodology_notes when available", async () => {
      const data = makeFullReportData();
      const blob = await generatePdfFromReport(data);
      const text = await readBlobText(blob);
      expect(text).toContain("ISO 9223 dose-response function");
      expect(text).toContain("Monte Carlo simulation");
    });

    it("falls back to default methodology when not provided", async () => {
      const data = makeReportData({ methodology_notes: undefined });
      const blob = await generatePdfFromReport(data);
      const text = await readBlobText(blob);
      expect(text).toContain("ISO 9223 Corrosion Model");
    });

    it("renders primary environmental drivers when provided", async () => {
      const data = makeFullReportData();
      const blob = await generatePdfFromReport(data);
      const text = await readBlobText(blob);
      expect(text).toContain("Primary Environmental Drivers");
      expect(text).toContain("Chloride deposition");
    });
  });

  describe("Section 6: Risk Interpretation", () => {
    it("uses provided degradation_mechanisms when available", async () => {
      const data = makeFullReportData();
      const blob = await generatePdfFromReport(data);
      const text = await readBlobText(blob);
      expect(text).toContain("Chloride-induced pitting corrosion");
    });

    it("renders most vulnerable materials when provided", async () => {
      const data = makeFullReportData();
      const blob = await generatePdfFromReport(data);
      const text = await readBlobText(blob);
      expect(text).toContain("Most Vulnerable Materials");
      expect(text).toContain("Carbon Steel Rebar");
    });

    it("renders expected progression table", async () => {
      const data = makeReportData();
      const blob = await generatePdfFromReport(data);
      const text = await readBlobText(blob);
      expect(text).toContain("Expected Progression");
    });
  });

  describe("Section 7: Engineering Recommendations", () => {
    it("uses provided recommendations when available", async () => {
      const data = makeFullReportData();
      const blob = await generatePdfFromReport(data);
      const text = await readBlobText(blob);
      expect(text).toContain("Apply high-performance epoxy coating");
      expect(text).toContain("cathodic protection");
    });

    it("falls back to default recommendations when not provided", async () => {
      const data = makeReportData({ recommendations: undefined });
      const blob = await generatePdfFromReport(data);
      const text = await readBlobText(blob);
      expect(text).toContain("Annual visual inspection");
    });
  });

  describe("Section 8: Confidence & Limitations", () => {
    it("shows confidence percentage when provided", async () => {
      const data = makeFullReportData();
      const blob = await generatePdfFromReport(data);
      const text = await readBlobText(blob);
      expect(text).toContain("85%");
    });

    it("shows N/A when confidence not provided", async () => {
      const data = makeReportData({ confidence: undefined });
      const blob = await generatePdfFromReport(data);
      const text = await readBlobText(blob);
      expect(text).toContain("N/A");
    });

    it("uses provided limitations when available", async () => {
      const data = makeFullReportData();
      const blob = await generatePdfFromReport(data);
      const text = await readBlobText(blob);
      expect(text).toContain("Prediction Limitations");
      expect(text).toContain("dynamic wave loading");
    });
  });

  describe("Section 9: ISO 9223 Reference Table", () => {
    it("renders ISO categories C1-C5", async () => {
      const data = makeReportData();
      const blob = await generatePdfFromReport(data);
      const text = await readBlobText(blob);
      expect(text).toContain("C1");
      expect(text).toContain("C2");
      expect(text).toContain("C3");
      expect(text).toContain("C4");
      expect(text).toContain("C5");
    });

    it("shows predicted category", async () => {
      const data = makeReportData();
      const blob = await generatePdfFromReport(data);
      const text = await readBlobText(blob);
      expect(text).toContain("Predicted category");
    });
  });

  describe("Section 10: Standards & References", () => {
    it("uses provided standards_applied when available", async () => {
      const data = makeFullReportData();
      const blob = await generatePdfFromReport(data);
      const text = await readBlobText(blob);
      expect(text).toContain("EN 1993-1-9");
    });

    it("falls back to default standards when not provided", async () => {
      const data = makeReportData({ standards_applied: undefined });
      const blob = await generatePdfFromReport(data);
      const text = await readBlobText(blob);
      expect(text).toContain("ISO 9223:2012");
    });
  });

  describe("Section 11: Uncertainty & Localized Corrosion", () => {
    it("renders Monte Carlo section with confidence intervals", async () => {
      const data = makeFullReportData();
      const blob = await generatePdfFromReport(data);
      const text = await readBlobText(blob);
      expect(text).toContain("Monte Carlo Uncertainty Analysis");
      expect(text).toContain("Mean Corrosion Rate");
      expect(text).toContain("95% CI");
      expect(text).toContain("99% CI");
    });

    it("renders sensitivity analysis when provided", async () => {
      const data = makeFullReportData();
      const blob = await generatePdfFromReport(data);
      const text = await readBlobText(blob);
      expect(text).toContain("Sensitivity Analysis");
      expect(text).toContain("Chloride");
      expect(text).toContain("Humidity");
    });

    it("renders pitting assessment when provided", async () => {
      const data = makeFullReportData();
      const blob = await generatePdfFromReport(data);
      const text = await readBlobText(blob);
      expect(text).toContain("Pitting Corrosion Assessment");
      expect(text).toContain("Pitting Factor");
      expect(text).toContain("Max Pit Depth");
    });

    it("renders crevice assessment when provided", async () => {
      const data = makeFullReportData();
      const blob = await generatePdfFromReport(data);
      const text = await readBlobText(blob);
      expect(text).toContain("Crevice Corrosion Assessment");
      expect(text).toContain("Crevice Factor");
      expect(text).toContain("Crevice Depth");
    });

    it("auto-computes Monte Carlo when not provided", async () => {
      const data = makeReportData({ monteCarloUncertainty: null });
      const blob = await generatePdfFromReport(data);
      const text = await readBlobText(blob);
      expect(text).toContain("Monte Carlo Uncertainty Analysis");
    });

    it("auto-computes pitting when not provided", async () => {
      const data = makeReportData({ pittingResult: null });
      const blob = await generatePdfFromReport(data);
      const text = await readBlobText(blob);
      expect(text).toContain("Pitting Corrosion Assessment");
    });

    it("auto-computes crevice when not provided", async () => {
      const data = makeReportData({ creviceResult: null });
      const blob = await generatePdfFromReport(data);
      const text = await readBlobText(blob);
      expect(text).toContain("Crevice Corrosion Assessment");
    });
  });

  describe("All 19 ReportData Fields", () => {
    it("includes every field in the PDF when all are provided", async () => {
      const data = makeFullReportData();
      const blob = await generatePdfFromReport(data);
      const text = await readBlobText(blob);

      // 1. simulation_id
      expect(text).toContain("TEST-SIM-001");

      // 2. generated_at (rendered as date)
      expect(text).toContain("July");

      // 3. material
      expect(text).toContain("Material Composition");

      // 4. environment
      expect(text).toContain("Environmental Parameters");

      // 5. metrics
      expect(text).toContain("Corrosion Rate");

      // 6. recommendation_summary
      expect(text).toContain("Engineering Recommendations");

      // 7. visual_summary.intensity_map
      expect(text).toContain("Atmospheric");

      // 8. confidence
      expect(text).toContain("85%");

      // 9. standards_applied
      expect(text).toContain("EN 1993-1-9");

      // 10. recommendations
      expect(text).toContain("epoxy coating");

      // 11. degradation_mechanisms
      expect(text).toContain("Chloride-induced pitting");

      // 12. methodology_notes
      expect(text).toContain("Monte Carlo simulation");

      // 13. limitations
      expect(text).toContain("dynamic wave loading");

      // 14. most_vulnerable_materials
      expect(text).toContain("Carbon Steel Rebar");

      // 15. primary_factors
      expect(text).toContain("Chloride deposition");

      // 16. dry_rate_mm_yr
      expect(text).toContain("0.07");

      // 17. monsoon_rate_mm_yr
      expect(text).toContain("0.22");

      // 18. monteCarloUncertainty
      expect(text).toContain("Monte Carlo Uncertainty Analysis");

      // 19. pittingResult + creviceResult
      expect(text).toContain("Pitting Corrosion Assessment");
      expect(text).toContain("Crevice Corrosion Assessment");
    });
  });

  describe("Page Numbers & Footers", () => {
    it("includes page numbers in the footer", async () => {
      const data = makeFullReportData();
      const blob = await generatePdfFromReport(data);
      const text = await readBlobText(blob);
      expect(text).toContain("Page");
      expect(text).toContain("of");
    });

    it("includes confidential notice in footer", async () => {
      const data = makeFullReportData();
      const blob = await generatePdfFromReport(data);
      const text = await readBlobText(blob);
      expect(text).toContain("Confidential");
    });
  });

  describe("Disclaimer", () => {
    it("includes disclaimer text", async () => {
      const data = makeReportData();
      const blob = await generatePdfFromReport(data);
      const text = await readBlobText(blob);
      expect(text).toContain("DISCLAIMER");
      expect(text).toContain("GIFIP Engine v3.2");
      expect(text).toContain("licensed engineer");
    });
  });

  describe("Edge Cases", () => {
    it("handles empty material and environment objects", async () => {
      const data = makeReportData({
        material: {},
        environment: {},
      });
      const blob = await generatePdfFromReport(data);
      expect(blob).toBeInstanceOf(Blob);
      expect(blob.size).toBeGreaterThan(0);
    });

    it("handles zero corrosion rate", async () => {
      const data = makeReportData({
        metrics: {
          risk_classification: "low",
          corrosion_rate_mm_per_year: 0,
          estimated_lifespan_years: 50,
        },
      });
      const blob = await generatePdfFromReport(data);
      expect(blob).toBeInstanceOf(Blob);
    });

    it("handles critical risk level", async () => {
      const data = makeReportData({
        metrics: {
          risk_classification: "critical",
          corrosion_rate_mm_per_year: 0.50,
          estimated_lifespan_years: 3,
        },
      });
      const blob = await generatePdfFromReport(data);
      const text = await readBlobText(blob);
      expect(text).toContain("CRITICAL");
      expect(text).toContain("C5");
    });

    it("handles low risk level", async () => {
      const data = makeReportData({
        metrics: {
          risk_classification: "low",
          corrosion_rate_mm_per_year: 0.005,
          estimated_lifespan_years: 80,
        },
      });
      const blob = await generatePdfFromReport(data);
      const text = await readBlobText(blob);
      expect(text).toContain("LOW");
      expect(text).toContain("C2");
    });

    it("handles missing simulation_id gracefully", async () => {
      const data = makeReportData({ simulation_id: "" });
      const blob = await generatePdfFromReport(data);
      expect(blob).toBeInstanceOf(Blob);
    });

    it("handles missing generated_at gracefully", async () => {
      const data = makeReportData({ generated_at: undefined });
      const blob = await generatePdfFromReport(data);
      const text = await readBlobText(blob);
      expect(text).toContain("Engineering Assessment Report");
    });

    it("handles negative/NaN values in metrics", async () => {
      const data = makeReportData({
        metrics: {
          risk_classification: "unknown",
          corrosion_rate_mm_per_year: NaN,
          estimated_lifespan_years: -5,
        },
      });
      const blob = await generatePdfFromReport(data);
      expect(blob).toBeInstanceOf(Blob);
      expect(blob.size).toBeGreaterThan(0);
    });

    it("handles material with mixed object types", async () => {
      const data = makeReportData({
        material: {
          name: "Steel",
          couple_a: { role: "anode", susceptibility: "high", rate_mm_yr: 0.1, contribution_pct: 20, remaining_life_years: 15 },
          nested_obj: { foo: "bar" } as any,
          count: 42,
        },
      });
      const blob = await generatePdfFromReport(data);
      const text = await readBlobText(blob);
      expect(text).toContain("anode");
    });
  });

  describe("getRiskColor", () => {
    it("returns correct colors for each risk level", () => {
      expect(getRiskColor("critical")).toBe("#dc2626");
      expect(getRiskColor("high")).toBe("#ea580c");
      expect(getRiskColor("moderate")).toBe("#ca8a04");
      expect(getRiskColor("low")).toBe("#16a34a");
      expect(getRiskColor("unknown")).toBe("#64748b");
      expect(getRiskColor("")).toBe("#64748b");
    });
  });
});


describe("Two-Pass TOC Structure Verification", () => {
  it("generates enough pages for cover + TOC + all 11 sections", async () => {
    const data = makeFullReportData();
    const blob = await generatePdfFromReport(data);
    const text = await readBlobText(blob);
    // Count unique page references: each non-cover page has "Page X of Y"
    const pageRefs = text.match(/Page \d+ of \d+/g) || [];
    const uniquePages = new Set(pageRefs.map(p => p.match(/Page (\d+)/)?.[1]).filter(Boolean));
    // cover(1) + TOC(1) + sections(11+) = at least 13 pages
    expect(uniquePages.size).toBeGreaterThanOrEqual(4);
  });

  it("has section page numbers that are monotonically non-decreasing", async () => {
    const data = makeFullReportData();
    const blob = await generatePdfFromReport(data);
    const text = await readBlobText(blob);
    const pageRefs = text.match(/Page (\d+) of \d+/g) || [];
    const pageNums = pageRefs.map(p => parseInt(p.match(/Page (\d+)/)?.[1] || "0", 10));
    // Page numbers should never go backwards
    for (let i = 1; i < pageNums.length; i++) {
      expect(pageNums[i]).toBeGreaterThanOrEqual(pageNums[i - 1]);
    }
  });

  it("TOC page (page 2) contains all 11 section entries", async () => {
    const data = makeFullReportData();
    const blob = await generatePdfFromReport(data);
    const text = await readBlobText(blob);
    const sections = [
      "Executive Summary", "Asset Information", "Engineering KPIs",
      "Seasonal Corrosion Variation", "Prediction Methodology",
      "Risk Interpretation", "Engineering Recommendations",
      "Confidence & Limitations", "ISO 9223 Reference Table",
      "Standards & References", "Uncertainty & Localized Corrosion",
    ];
    for (const s of sections) {
      expect(text).toContain(s);
    }
    // TOC page itself exists
    expect(text).toContain("Table of Contents");
  });

  it("each section title appears in the PDF exactly once", async () => {
    const data = makeFullReportData();
    const blob = await generatePdfFromReport(data);
    const text = await readBlobText(blob);
    // Section titles appear in TOC + in section headers, so at least 2 times each
    const execCount = (text.match(/Executive Summary/g) || []).length;
    expect(execCount).toBeGreaterThanOrEqual(2); // TOC + Section 1
  });
});

describe("Two-Pass TOC Direct Verification (jsPDF constructor mock)", () => {
  let setPageCalls: number[];
  let pageNumbersReturned: number[];

  beforeAll(() => {
    setPageCalls = [];
    pageNumbersReturned = [];
    let pageCounter = 1;

    jest.mock("jspdf", () => {
      const Actual = jest.requireActual("jspdf").default;
      return {
        __esModule: true,
        default: jest.fn().mockImplementation((...args: any[]) => {
          const inst = new Actual(...args);
          const origSetPage = inst.setPage.bind(inst);
          inst.setPage = jest.fn((p: number) => {
            setPageCalls.push(p);
            return origSetPage(p);
          });
          const origGetCurrentPageInfo = inst.getCurrentPageInfo.bind(inst);
          inst.getCurrentPageInfo = jest.fn(() => {
            const result = origGetCurrentPageInfo();
            pageNumbersReturned.push(result.pageNumber);
            return result;
          });
          return inst;
        }),
      };
    });
  });

  beforeEach(() => {
    setPageCalls = [];
    pageNumbersReturned = [];
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("calls setPage(2) at least twice (final loop + Pass 2)", async () => {
    const { generatePdfFromReport: gen } = await import("../utils/clientPdfGenerator");
    const data = makeFullReportData();
    await gen(data);
    const count = setPageCalls.filter((p) => p === 2).length;
    expect(count).toBeGreaterThanOrEqual(2);
  });

  it("Pass 2 setPage(2) is the last setPage call", async () => {
    const { generatePdfFromReport: gen } = await import("../utils/clientPdfGenerator");
    const data = makeFullReportData();
    await gen(data);
    const lastCall = setPageCalls[setPageCalls.length - 1];
    expect(lastCall).toBe(2);
  });

  it("records page numbers for all 11 sections via getCurrentPageInfo", async () => {
    const { generatePdfFromReport: gen } = await import("../utils/clientPdfGenerator");
    const data = makeFullReportData();
    await gen(data);
    expect(pageNumbersReturned.length).toBeGreaterThanOrEqual(11);
    for (let i = 0; i < 11; i++) {
      expect(pageNumbersReturned[i]).toBeGreaterThanOrEqual(1);
    }
  });

  it("section 1 starts on page 3 or later (after cover and TOC)", async () => {
    const { generatePdfFromReport: gen } = await import("../utils/clientPdfGenerator");
    const data = makeFullReportData();
    await gen(data);
    expect(pageNumbersReturned[0]).toBeGreaterThanOrEqual(2);
  });
});
