import {
  AddProjectCollaboratorRequest,
  AnalyticsSummary,
  AtlasExportResponse,
  AtlasGenerateResponse,
  AtlasLatestResponse,
  AtlasRequest,
  ApiError,
  IoTIngestRequest,
  IoTIngestResponse,
  MaintenanceScheduleRequest,
  MaintenanceScheduleResponse,
  ConsortiumDashboardResponse,
  ConsortiumManageRequest,
  ConsortiumMembershipResponse,
  DeckExportRequest,
  DeckExportResponse,
  DossierGenerateRequest,
  DossierGenerateResponse,
  ProjectActivityEvent,
  ProjectCollaborator,
  RiskDistributionDatum,
  SatelliteIngestRequest,
  SatelliteIngestResponse,
  SimulationsOverTimeDatum,
  UpdateProjectCollaboratorRequest,
  UsageDatum
} from "../types/domain";

import { storageGet, storageRemove } from "@/lib/storageKeys";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";

function toApiError(status: number, detail: string): ApiError {
  const isConcurrency = status === 409 && /(conflict|version|stale)/i.test(detail);
  const error = new Error(detail) as ApiError;
  error.status = status;
  error.detail = detail;
  error.kind = isConcurrency ? "concurrency" : "http";
  return error;
}

function shouldRedirectToLogin(): boolean {
  if (typeof window === "undefined") return false;
  // Don't redirect if already on login/register pages
  const path = window.location.pathname;
  if (path.startsWith("/auth/")) return false;
  return true;
}

function handleAuthError(status: number, text: string, path: string): void {
  if (status === 401 && shouldRedirectToLogin()) {
    // Clear stale token
    storageRemove("token");
    storageRemove("refreshToken");
    // Use replace() instead of assign() to preserve the browser's SPA history stack
    // This prevents back-navigation loops where the user keeps hitting the login page
    const nextPath = window.location.pathname + window.location.search;
    window.location.replace(`/auth/login?next=${encodeURIComponent(nextPath)}`);
  }
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const authToken = typeof window !== "undefined" ? storageGet("token") : null;

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      headers: {
        "Content-Type": "application/json",
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        ...(init?.headers ?? {})
      },
      ...init
    });
  } catch (err) {
    const error = new Error(err instanceof Error ? err.message : "Network request failed") as ApiError;
    error.kind = "network";
    throw error;
  }

  if (!response.ok) {
    const text = await response.text();
    handleAuthError(response.status, text, path);
    throw toApiError(response.status, text || `Request failed: ${response.status}`);
  }

  return (await response.json()) as T;
}

export async function apiFetchBlob(path: string, init?: RequestInit): Promise<Blob> {
  const authToken = typeof window !== "undefined" ? storageGet("token") : null;

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      headers: {
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        ...(init?.headers ?? {})
      },
      ...init
    });
  } catch (err) {
    const error = new Error(err instanceof Error ? err.message : "Network request failed") as ApiError;
    error.kind = "network";
    throw error;
  }

  if (!response.ok) {
    const text = await response.text();
    handleAuthError(response.status, text, path);
    throw toApiError(response.status, text || `Request failed: ${response.status}`);
  }

  return await response.blob();
}

function buildQuery(params: Record<string, string | undefined>): string {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (!value) {
      return;
    }
    query.set(key, value);
  });
  const serialized = query.toString();
  return serialized ? `?${serialized}` : "";
}

export function getProjectCollaborators(projectId: string): Promise<ProjectCollaborator[]> {
  return apiFetch<ProjectCollaborator[]>(`/projects/${projectId}/collaborators`);
}

export function addProjectCollaborator(
  projectId: string,
  payload: AddProjectCollaboratorRequest
): Promise<ProjectCollaborator> {
  return apiFetch<ProjectCollaborator>(`/projects/${projectId}/collaborators`, {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function updateProjectCollaborator(
  projectId: string,
  userId: string,
  payload: UpdateProjectCollaboratorRequest
): Promise<ProjectCollaborator> {
  return apiFetch<ProjectCollaborator>(`/projects/${projectId}/collaborators/${userId}`, {
    method: "PATCH",
    body: JSON.stringify(payload)
  });
}

export function deleteProjectCollaborator(projectId: string, userId: string): Promise<void> {
  return apiFetch<void>(`/projects/${projectId}/collaborators/${userId}`, {
    method: "DELETE"
  });
}

export function downloadReportPdf(reportId: string): Promise<Blob> {
  return apiFetchBlob(`/reports/${reportId}/pdf`);
}

export function getAnalyticsSummary(): Promise<AnalyticsSummary> {
  return apiFetch<AnalyticsSummary>("/analytics/summary");
}

export function getMaterialUsage(): Promise<UsageDatum[]> {
  return apiFetch<UsageDatum[]>("/analytics/material-usage");
}

export function getEnvironmentUsage(): Promise<UsageDatum[]> {
  return apiFetch<UsageDatum[]>("/analytics/environment-usage");
}

export function getRiskDistribution(): Promise<RiskDistributionDatum[]> {
  return apiFetch<RiskDistributionDatum[]>("/analytics/risk-distribution");
}

export function getSimulationsOverTime(): Promise<SimulationsOverTimeDatum[]> {
  return apiFetch<SimulationsOverTimeDatum[]>("/analytics/simulations-over-time");
}

export function getProjectActivity(
  projectId: string,
  filters?: {
    user_id?: string;
    action?: string;
    created_from?: string;
    created_to?: string;
  }
): Promise<ProjectActivityEvent[] | { items: ProjectActivityEvent[] }> {
  const query = buildQuery({
    user_id: filters?.user_id,
    action: filters?.action,
    created_from: filters?.created_from,
    created_to: filters?.created_to
  });
  return apiFetch<ProjectActivityEvent[] | { items: ProjectActivityEvent[] }>(`/projects/${projectId}/activity${query}`);
}

export function ingestIoT(payload: IoTIngestRequest): Promise<IoTIngestResponse> {
  return apiFetch<IoTIngestResponse>("/intelligence/iot/ingest", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function ingestSatellite(payload: SatelliteIngestRequest): Promise<SatelliteIngestResponse> {
  return apiFetch<SatelliteIngestResponse>("/intelligence/satellite/ingest", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function generateAtlas(payload: AtlasRequest): Promise<AtlasGenerateResponse> {
  return apiFetch<AtlasGenerateResponse>("/intelligence/atlas/generate", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function exportAtlas(payload: AtlasRequest): Promise<AtlasExportResponse> {
  return apiFetch<AtlasExportResponse>("/intelligence/atlas/export", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function getLatestAtlas(tenantId: string, region: string): Promise<AtlasLatestResponse> {
  const query = buildQuery({ tenant_id: tenantId, region });
  return apiFetch<AtlasLatestResponse>(`/intelligence/atlas/latest${query}`);
}

export function scheduleMaintenance(payload: MaintenanceScheduleRequest): Promise<MaintenanceScheduleResponse> {
  return apiFetch<MaintenanceScheduleResponse>("/intelligence/maintenance/schedule", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function generateDossier(payload: DossierGenerateRequest): Promise<DossierGenerateResponse> {
  return apiFetch<DossierGenerateResponse>("/dossier/generate", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function exportDeck(payload: DeckExportRequest): Promise<DeckExportResponse> {
  return apiFetch<DeckExportResponse>("/deck/export", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function manageConsortium(payload: ConsortiumManageRequest): Promise<ConsortiumMembershipResponse> {
  return apiFetch<ConsortiumMembershipResponse>("/consortium/manage", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function getConsortiumDashboard(tenantId: string): Promise<ConsortiumDashboardResponse> {
  const query = buildQuery({ tenant_id: tenantId });
  return apiFetch<ConsortiumDashboardResponse>(`/consortium/dashboard${query}`);
}

/* ─── Public Predict API (no auth required) ─── */

export interface PublicPredictRequest {
  city_name: string;
  asset_name: string;
  material_names: string[];
  exposed_area_m2?: number;
  exposure_time_hours?: number;
  loading_stress_mpa?: number | null;
  fatigue_cycles_per_year?: number | null;
  coating_type?: string | null;
  coating_age_years?: number | null;
  coating_dft_um?: number | null;
  enable_galvanic_assessment?: boolean;
  co2_partial_pressure_bar?: number | null;
  h2s_partial_pressure_bar?: number | null;
  flow_velocity_ms?: number | null;
  pipe_id_mm?: number | null;
  dissolved_oxygen_ppb?: number | null;
  initial_wall_thickness_mm?: number | null;
}

export interface PerMaterialResult {
  material_name: string;
  corrosion_rate_mm_per_year: number;
  design_corrosion_rate_mm_per_year: number | null;
  estimated_lifespan_years: number;
  risk_score: number;
  risk_classification: string;
}

export interface CoatingAssessmentData {
  coating_type: string;
  coating_name: string;
  applied_dft_um: number;
  age_years: number;
  condition: string;
  remaining_life_years: number;
  degradation_pct: number;
  estimated_corrosion_beneath_mm: number;
  time_to_first_maintenance_years: number;
  failure_mode: string;
  severity: string;
  recommendations: string[];
}

export interface GalvanicPairData {
  anode_material: string;
  cathode_material: string;
  potential_difference_v: number;
  area_ratio_anode_to_cathode: number;
  acceleration_factor: number;
  severity: string;
  description: string;
}

export interface GalvanicAssessmentData {
  pairs: GalvanicPairData[];
  overall_severity: string;
  dominant_anode: string | null;
  dominant_cathode: string | null;
  max_acceleration_factor: number;
  recommendations: string[];
}

export interface CorrosionFatigueAssessmentData {
  material: string;
  corrosion_rate_mm_per_year: number;
  applied_stress_range_mpa: number;
  cycles_per_year: number;
  fatigue_life_no_corrosion_years: number;
  fatigue_life_with_corrosion_years: number;
  damage_ratio: number;
  governing_mode: string;
  recommended_inspection_days: number;
  remaining_crack_growth_life_cycles: number;
}

/* ─── Phase 9: Industry-Grade Assessment Interfaces ─── */

export interface SCCScreeningResultData {
  material: string;
  mechanism: string;
  severity: string;
  threshold_temperature_c: number | null;
  threshold_h2s_partial_pressure_mpa: number | null;
  threshold_chloride_ppm: number | null;
  description: string;
  mitigations: string[];
  requires_detailed_assessment: boolean;
  reference: string;
}

export interface SCCScreeningReportData {
  results: SCCScreeningResultData[];
  warnings: string[];
  recommendations: string[];
  has_critical_warnings: boolean;
  applicable_mechanisms: string[];
}

export interface SoilCorrosivityData {
  category: string;
  score: number;
  dominant_factor: string;
  estimated_corrosion_rate_mm_per_year: number;
  anode_recommendation: string;
  description: string;
  mitigation_measures: string[];
}

export interface ConcreteChlorideData {
  time_to_initiation_years: number;
  chloride_diffusivity_m2_per_s: number;
  surface_chloride_pct: number;
  chloride_at_depth_pct: number;
  cover_depth_mm: number;
  design_life_years: number;
  passes_design_life: boolean;
  description: string;
  recommendations: string[];
}

export interface CPDesignData {
  number_of_anodes: number;
  total_anode_mass_kg: number;
  anode_type: string;
  anode_life_years: number;
  current_output_per_anode_a: number;
  protection_current_a: number;
  structure_potential_v: number;
  description: string;
  recommendations: string[];
}

export interface ErosionCorrosionData {
  mechanical_rate_mm_per_year: number;
  electrochemical_rate_mm_per_year: number;
  combined_rate_mm_per_year: number;
  flow_regime: string;
  is_within_safe_velocity: boolean;
  critical_velocity_ms: number;
  description: string;
  recommendations: string[];
}

export interface ReliabilityData {
  reliability_index_beta: number;
  probability_of_failure: number;
  target_reliability_index: number;
  target_reliability_class: string;
  meets_target: boolean;
  remaining_life_years: number;
  margin_to_target: number;
  description: string;
  recommendations: string[];
}

export interface CO2H2SCorrosionData {
  co2_corrosion_rate_mm_per_year: number;
  h2s_corrosion_rate_mm_per_year: number;
  combined_rate_mm_per_year: number;
  regime: string;
  requires_sour_service_alloy: boolean;
  description: string;
  recommendations: string[];
}

export interface PittingAssessmentData {
  pitting_factor: number;
  max_pit_depth_mm: number;
  pit_density_per_m2: number;
  probability_exceedance_1mm: number;
  probability_exceedance_3mm: number;
  pitting_severity: string;
  description: string;
}

export interface CreviceSusceptibilityData {
  susceptibility_score: number;
  severity: string;
  dominant_factor: string;
  description: string;
  recommendations: string[];
}

export interface ClimateAdaptiveData {
  n_exponent: number;
  time_to_stabilization_years: number;
  steady_state_rate_ratio: number;
  confidence_factor: number;
  description: string;
}

export interface PublicPredictResponse {
  per_material: PerMaterialResult[];
  composite_corrosion_rate_mm_per_year: number;
  composite_estimated_lifespan_years: number;
  composite_risk_score: number;
  risk_classification: string;
  region_key: string;
  region_name: string;
  city_name: string;
  asset_name: string;
  model_version: string;
  generated_at: string;
  coating_assessment: CoatingAssessmentData | null;
  galvanic_assessment: GalvanicAssessmentData | null;
  corrosion_fatigue_assessment: CorrosionFatigueAssessmentData | null;
  /* Phase 9 — Industry-Grade Assessments */
  scc_hic_screening: SCCScreeningReportData | null;
  soil_corrosivity: SoilCorrosivityData | null;
  concrete_chloride: ConcreteChlorideData | null;
  cathodic_protection: CPDesignData | null;
  erosion_corrosion: ErosionCorrosionData | null;
  reliability_assessment: ReliabilityData | null;
  co2_h2s_corrosion: CO2H2SCorrosionData | null;
  /* Phase 8.1 — Advanced Physics */
  pitting_assessment: Record<string, unknown> | null;
  crevice_susceptibility: Record<string, unknown> | null;
  climate_adaptive_degradation: Record<string, unknown> | null;
  microclimate_zone: string | null;
}

/**
 * Public corrosion prediction endpoint — no auth required.
 * Sends city, asset, and materials to the backend physics engine.
 */
export async function publicPredict(payload: PublicPredictRequest): Promise<PublicPredictResponse> {
  return apiFetch<PublicPredictResponse>("/simulation/public-predict", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}
