import {
  MOCK_SUMMARY,
  MOCK_SIMULATIONS_OVER_TIME,
  MOCK_RISK_DISTRIBUTION,
  MOCK_MATERIAL_USAGE,
  MOCK_ENVIRONMENT_USAGE,
  MOCK_RECENT_PROJECTS,
  MOCK_ENVIRONMENTS,
} from "../data/mockData";

describe("Mock Dashboard Data", () => {
  test("MOCK_SUMMARY has correct shape", () => {
    expect(MOCK_SUMMARY).toHaveProperty("total_simulations");
    expect(MOCK_SUMMARY).toHaveProperty("total_reports");
    expect(MOCK_SUMMARY).toHaveProperty("high_risk_count");
    expect(typeof MOCK_SUMMARY.total_simulations).toBe("number");
    expect(typeof MOCK_SUMMARY.total_reports).toBe("number");
    expect(typeof MOCK_SUMMARY.high_risk_count).toBe("number");
  });

  test("MOCK_SUMMARY has positive values", () => {
    expect(MOCK_SUMMARY.total_simulations).toBeGreaterThan(0);
    expect(MOCK_SUMMARY.total_reports).toBeGreaterThan(0);
    expect(MOCK_SUMMARY.high_risk_count).toBeGreaterThan(0);
  });

  test("MOCK_SIMULATIONS_OVER_TIME has correct structure", () => {
    expect(Array.isArray(MOCK_SIMULATIONS_OVER_TIME)).toBe(true);
    expect(MOCK_SIMULATIONS_OVER_TIME.length).toBeGreaterThan(0);

    MOCK_SIMULATIONS_OVER_TIME.forEach((item) => {
      expect(item).toHaveProperty("bucket");
      expect(item).toHaveProperty("count");
      expect(typeof item.bucket).toBe("string");
      expect(typeof item.count).toBe("number");
    });

    // Verify chronological order
    const months = MOCK_SIMULATIONS_OVER_TIME.map((item) => item.bucket);
    expect(months[0]).toBe("Jan");
    expect(months[months.length - 1]).toBe("Oct");
  });

  test("MOCK_RISK_DISTRIBUTION has all 5 risk levels", () => {
    expect(Array.isArray(MOCK_RISK_DISTRIBUTION)).toBe(true);
    expect(MOCK_RISK_DISTRIBUTION.length).toBe(5);

    const levels = MOCK_RISK_DISTRIBUTION.map((item) => item.risk_level);
    expect(levels).toContain("Critical");
    expect(levels).toContain("High");
    expect(levels).toContain("Moderate");
    expect(levels).toContain("Low");
    expect(levels).toContain("Negligible");

    // Total counts sum should make sense
    const total = MOCK_RISK_DISTRIBUTION.reduce((sum, item) => sum + item.count, 0);
    expect(total).toBeGreaterThan(0);
  });

  test("MOCK_MATERIAL_USAGE is sorted by count descending", () => {
    expect(Array.isArray(MOCK_MATERIAL_USAGE)).toBe(true);
    expect(MOCK_MATERIAL_USAGE.length).toBeGreaterThan(0);

    for (let i = 1; i < MOCK_MATERIAL_USAGE.length; i++) {
      expect(MOCK_MATERIAL_USAGE[i].count).toBeLessThanOrEqual(
        MOCK_MATERIAL_USAGE[i - 1].count
      );
    }

    MOCK_MATERIAL_USAGE.forEach((item) => {
      expect(item).toHaveProperty("name");
      expect(item).toHaveProperty("count");
      expect(typeof item.name).toBe("string");
      expect(typeof item.count).toBe("number");
    });
  });

  test("MOCK_ENVIRONMENT_USAGE has valid structure", () => {
    expect(Array.isArray(MOCK_ENVIRONMENT_USAGE)).toBe(true);
    expect(MOCK_ENVIRONMENT_USAGE.length).toBeGreaterThan(0);

    MOCK_ENVIRONMENT_USAGE.forEach((item) => {
      expect(item).toHaveProperty("name");
      expect(item).toHaveProperty("count");
      expect(typeof item.name).toBe("string");
      expect(typeof item.count).toBe("number");
      expect(item.count).toBeGreaterThan(0);
    });
  });

  test("MOCK_RECENT_PROJECTS has required fields", () => {
    expect(Array.isArray(MOCK_RECENT_PROJECTS)).toBe(true);
    expect(MOCK_RECENT_PROJECTS.length).toBe(4);

    MOCK_RECENT_PROJECTS.forEach((project) => {
      expect(project).toHaveProperty("id");
      expect(project).toHaveProperty("user_id");
      expect(project).toHaveProperty("name");
      expect(project).toHaveProperty("created_at");
      expect(project).toHaveProperty("updated_at");
      expect(typeof project.id).toBe("string");
      expect(typeof project.name).toBe("string");
    });
  });

  test("MOCK_RECENT_PROJECTS has descriptive names", () => {
    const names = MOCK_RECENT_PROJECTS.map((p) => p.name);
    expect(names.some((n) => n.includes("Mumbai"))).toBe(true);
    expect(names.some((n) => n.includes("Pune"))).toBe(true);
    expect(names.some((n) => n.includes("Chennai"))).toBe(true);
  });
});

describe("Mock Environment Data", () => {
  test("MOCK_ENVIRONMENTS has 12 profiles", () => {
    expect(Array.isArray(MOCK_ENVIRONMENTS)).toBe(true);
    expect(MOCK_ENVIRONMENTS.length).toBe(12);
  });

  test("Each environment has required fields", () => {
    MOCK_ENVIRONMENTS.forEach((env) => {
      expect(env).toHaveProperty("id");
      expect(env).toHaveProperty("profile_name");
      expect(env).toHaveProperty("temperature_c");
      expect(env).toHaveProperty("relative_humidity_pct");
      expect(env).toHaveProperty("chloride_ppm");
      expect(env).toHaveProperty("ph");
      expect(env).toHaveProperty("dissolved_oxygen_mg_l");
      expect(env).toHaveProperty("created_at");
      expect(env).toHaveProperty("updated_at");

      expect(typeof env.temperature_c).toBe("number");
      expect(typeof env.relative_humidity_pct).toBe("number");
      expect(typeof env.chloride_ppm).toBe("number");
      expect(typeof env.ph).toBe("number");

      // Sanity ranges
      expect(env.temperature_c).toBeGreaterThan(-10);
      expect(env.temperature_c).toBeLessThan(60);
      expect(env.relative_humidity_pct).toBeGreaterThanOrEqual(0);
      expect(env.relative_humidity_pct).toBeLessThanOrEqual(100);
      expect(env.chloride_ppm).toBeGreaterThanOrEqual(0);
      expect(env.ph).toBeGreaterThanOrEqual(0);
      expect(env.ph).toBeLessThanOrEqual(14);
    });
  });

  test("Environment names are descriptive", () => {
    const names = MOCK_ENVIRONMENTS.map((e) => e.profile_name);
    expect(names.some((n) => n.includes("Mumbai"))).toBe(true);
    expect(names.some((n) => n.includes("Coastal"))).toBe(true);
    expect(names.some((n) => n.includes("Marine"))).toBe(true);
    expect(names.some((n) => n.includes("Industrial"))).toBe(true);
  });
});

describe("Mock Data Integrity", () => {
  test("All mock datasets have unique IDs where applicable", () => {
    const projectIds = MOCK_RECENT_PROJECTS.map((p) => p.id);
    expect(new Set(projectIds).size).toBe(projectIds.length);

    const envIds = MOCK_ENVIRONMENTS.map((e) => e.id);
    expect(new Set(envIds).size).toBe(envIds.length);
  });
});
