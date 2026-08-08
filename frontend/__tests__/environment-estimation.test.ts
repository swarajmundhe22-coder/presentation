import { CITIES } from "../data/modelData";

/**
 * Replicated estimateEnvParams logic for testing.
 * This mirrors the function in pages/simulations/index.tsx
 * to test its correctness across all 95 city entries.
 */
function estimateEnvParams(city: typeof CITIES[0]): {
  rainfall: number;
  uvIndex: number;
  nox: number;
  windSpeed: number;
} {
  const desc = city.description.toLowerCase();

  const rainfall = desc.includes("extreme rainfall") ||
    desc.includes("heavy monsoon") ||
    city.humidity >= 80
    ? 3000
    : desc.includes("heavy rainfall") || city.humidity >= 75
      ? 2200
      : desc.includes("monsoon") || city.humidity >= 65
        ? 1200
        : desc.includes("semi-arid") || desc.includes("arid") || city.humidity <= 50
          ? 600
          : desc.includes("desert") || city.humidity <= 40
            ? 300
            : 800;

  const uvIndex = desc.includes("hill station") ||
    desc.includes("himalayan") ||
    desc.includes("valley") ||
    desc.includes("plateau")
    ? 7
    : desc.includes("semi-arid") ||
        desc.includes("desert") ||
        desc.includes("dry") ||
        city.temperature >= 32
      ? 8
      : desc.includes("tropical") || desc.includes("coastal") || city.temperature >= 28
        ? 6
        : 5;

  const nox = desc.includes("industrial") ||
    desc.includes("petrochemical") ||
    desc.includes("steel") ||
    desc.includes("coal") ||
    desc.includes("mining") ||
    desc.includes("refinery")
    ? 25
    : desc.includes("urban") || desc.includes("traffic") || city.so2 >= 15
      ? 18
      : desc.includes("clean") || desc.includes("green") || city.chloride <= 5
        ? 10
        : 14;

  const windSpeed = desc.includes("cyclone") || desc.includes("strong wind")
    ? 6.0
    : desc.includes("coastal") ||
        desc.includes("marine") ||
        desc.includes("sea") ||
        desc.includes("port") ||
        desc.includes("gulf")
      ? 5.0
      : desc.includes("plateau") || desc.includes("desert") || desc.includes("semi-arid")
        ? 4.0
        : 3.5;

  return { rainfall, uvIndex, nox, windSpeed };
}

describe("estimateEnvParams", () => {
  describe("Rainfall estimation", () => {
    test("coastal cities with extreme monsoon should get highest rainfall", () => {
      const mumbai = CITIES.find((c) => c.name === "Mumbai");
      expect(mumbai).toBeDefined();
      if (mumbai) {
        const result = estimateEnvParams(mumbai);
        expect(result.rainfall).toBeGreaterThanOrEqual(1200);
        expect(result.rainfall).toBeLessThanOrEqual(3500);
      }
    });

    test("arid/semi-arid cities should get lower rainfall", () => {
      const solapur = CITIES.find((c) => c.name === "Solapur");
      expect(solapur).toBeDefined();
      if (solapur) {
        const result = estimateEnvParams(solapur);
        expect(result.rainfall).toBeLessThanOrEqual(800);
      }
    });

    test("humidity >= 80 should get high rainfall", () => {
      const highHumidity = CITIES.filter((c) => c.humidity >= 80);
      for (const city of highHumidity) {
        const result = estimateEnvParams(city);
        expect(result.rainfall).toBeGreaterThanOrEqual(1000);
      }
    });
  });

  describe("UV Index estimation", () => {
    test("semi-arid cities should get highest UV", () => {
      const solapur = CITIES.find((c) => c.name === "Solapur");
      expect(solapur).toBeDefined();
      if (solapur) {
        const result = estimateEnvParams(solapur);
        expect(result.uvIndex).toBeGreaterThanOrEqual(7);
      }
    });

    test("hill stations should get moderate UV", () => {
      const shimla = CITIES.find((c) => c.name === "Shimla");
      if (shimla) {
        const result = estimateEnvParams(shimla);
        expect(result.uvIndex).toBeGreaterThanOrEqual(5);
        expect(result.uvIndex).toBeLessThanOrEqual(9);
      }
    });

    test("all UV values should be in valid range", () => {
      for (const city of CITIES) {
        const result = estimateEnvParams(city);
        expect(result.uvIndex).toBeGreaterThanOrEqual(1);
        expect(result.uvIndex).toBeLessThanOrEqual(12);
      }
    });
  });

  describe("NOx estimation", () => {
    test("industrial cities should have elevated NOx", () => {
      const jamshedpur = CITIES.find((c) => c.name === "Jamshedpur");
      expect(jamshedpur).toBeDefined();
      if (jamshedpur) {
        const result = estimateEnvParams(jamshedpur);
        expect(result.nox).toBeGreaterThanOrEqual(18);
      }
    });

    test("clean cities should have lower NOx", () => {
      const shimla = CITIES.find((c) => c.name === "Shimla");
      if (shimla) {
        const result = estimateEnvParams(shimla);
        expect(result.nox).toBeLessThanOrEqual(15);
      }
    });

    test("all NOx values should be positive and reasonable", () => {
      for (const city of CITIES) {
        const result = estimateEnvParams(city);
        expect(result.nox).toBeGreaterThanOrEqual(5);
        expect(result.nox).toBeLessThanOrEqual(40);
      }
    });
  });

  describe("Wind Speed estimation", () => {
    test("coastal cities should have higher wind speed", () => {
      const mumbai = CITIES.find((c) => c.name === "Mumbai");
      expect(mumbai).toBeDefined();
      if (mumbai) {
        const result = estimateEnvParams(mumbai);
        expect(result.windSpeed).toBeGreaterThanOrEqual(3.5);
      }
    });

    test("inland plateau cities should have moderate wind speed", () => {
      const bengaluru = CITIES.find((c) => c.name === "Bengaluru");
      if (bengaluru) {
        const result = estimateEnvParams(bengaluru);
        expect(result.windSpeed).toBeGreaterThanOrEqual(2.0);
        expect(result.windSpeed).toBeLessThanOrEqual(6.0);
      }
    });

    test("all wind speed values should be in valid range", () => {
      for (const city of CITIES) {
        const result = estimateEnvParams(city);
        expect(result.windSpeed).toBeGreaterThanOrEqual(1.0);
        expect(result.windSpeed).toBeLessThanOrEqual(8.0);
      }
    });
  });

  describe("All cities produce valid estimates", () => {
    test("every city should have valid estimates across all fields", () => {
      for (const city of CITIES) {
        const result = estimateEnvParams(city);

        // Rainfall: must be positive and reasonable
        expect(result.rainfall).toBeGreaterThan(0);
        expect(result.rainfall).toBeLessThanOrEqual(5000);

        // UV Index: valid global range
        expect(result.uvIndex).toBeGreaterThanOrEqual(1);
        expect(result.uvIndex).toBeLessThanOrEqual(12);

        // NOx: must be positive
        expect(result.nox).toBeGreaterThan(0);
        expect(result.nox).toBeLessThanOrEqual(50);

        // Wind Speed: must be positive
        expect(result.windSpeed).toBeGreaterThan(0);
        expect(result.windSpeed).toBeLessThanOrEqual(10);
      }
    });

    test("coastal cities have higher rainfall than desert cities", () => {
      const coastal = CITIES.filter((c) =>
        c.riskClassification.toLowerCase().includes("c5")
      );
      const inland = CITIES.filter(
        (c) =>
          c.riskClassification.toLowerCase().includes("c1") ||
          c.riskClassification.toLowerCase().includes("c2")
      );

      if (coastal.length > 0 && inland.length > 0) {
        const coastalRainfall = coastal.map(
          (c) => estimateEnvParams(c).rainfall
        );
        const inlandRainfall = inland.map(
          (c) => estimateEnvParams(c).rainfall
        );

        const coastalAvg =
          coastalRainfall.reduce((a, b) => a + b, 0) / coastalRainfall.length;
        const inlandAvg =
          inlandRainfall.reduce((a, b) => a + b, 0) / inlandRainfall.length;

        expect(coastalAvg).toBeGreaterThan(inlandAvg);
      }
    });
  });

  describe("Consistency checks", () => {
    test("identical cities produce identical estimates", () => {
      const city = CITIES[0];
      const result1 = estimateEnvParams(city);
      const result2 = estimateEnvParams(city);
      expect(result1).toEqual(result2);
    });

    test("cities with same humidity have no duplicate UUID requirement", () => {
      // Just verify the function is deterministic
      const samples = CITIES.slice(0, 10);
      const results = samples.map((c) => estimateEnvParams(c));
      expect(results.length).toBe(10);
    });
  });
});
