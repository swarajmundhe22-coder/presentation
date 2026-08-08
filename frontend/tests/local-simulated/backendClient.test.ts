import { resolveStructureProfile } from "../../components/outsource/local-simulated/backendClient";

describe("backendClient structure profiles", () => {
  it("assigns system-accurate exposed areas to supported structures", () => {
    expect(resolveStructureProfile("Storage Tank (AST)").exposedAreaM2).toBe(320);
    expect(resolveStructureProfile("Flyover / Elevated Roadway").exposedAreaM2).toBe(240);
    expect(resolveStructureProfile("Metro Viaduct / Station Canopy").exposedAreaM2).toBe(190);
    expect(resolveStructureProfile("Industrial Shed / Warehouse").exposedAreaM2).toBe(300);
    expect(resolveStructureProfile("RCC Water Tank / Utility Tank").exposedAreaM2).toBe(160);
    expect(resolveStructureProfile("Industrial Chimney (Flue Stack)").exposedAreaM2).toBe(220);
  });

  it("falls back to a generic profile for removed legacy structures", () => {
    expect(resolveStructureProfile("Pipeline").exposedAreaM2).toBe(140);
    expect(resolveStructureProfile("Bridge (Beam)").exposedAreaM2).toBe(140);
    expect(resolveStructureProfile("Buildings").exposedAreaM2).toBe(140);
    expect(resolveStructureProfile("Tunnels").exposedAreaM2).toBe(140);
  });
});
