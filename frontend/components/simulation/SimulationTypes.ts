import { DataSourceLevel } from "../../data/modelData";

export type WorkflowStep = "select-asset" | "verify-materials" | "verify-environment" | "final-review" | "results";

export interface SimulationResult {
  id: string;
  timestamp: string;
  assetName: string;
  cityName: string;
  dataSource: DataSourceLevel;
  materials: Array<{ name: string; role: string; susceptibility: string; rateMmYr: number; contributionPct: number; remainingLife: number }>;
  environmentalParams: { temperature: number; humidity: number; chloride: number; so2: number; rainfall: number; uvIndex: number; nox: number; windSpeed: number };
  corrosionRateMmYr: number;
  category: string;
  categoryDescription: string;
  estimatedLifespanYears: number;
  riskScore: number;
  riskClassification: string;
  confidenceScore: number;
  structuralHealthIndex: number;
  materialDegradationIndex: number;
  environmentalSeverity: number;
  recommendationSummary: string;
  recommendations: string[];
  degradationMechanisms: string[];
  primaryFactors: string[];
  mostVulnerableMaterials: string[];
  methodologyNotes: string[];
  limitations: string[];
  dryRateMmYr: number;
  monsoonRateMmYr: number;
  coatingAssessment?: any | null;
  galvanicAssessment?: any | null;
  corrosionFatigueAssessment?: any | null;
}

export interface AssetSelection {
  asset: any | null;
  city: any | null;
}
