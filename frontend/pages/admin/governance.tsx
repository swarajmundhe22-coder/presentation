import { FormEvent, useState } from "react";

import { CorrosionButton } from "../../components/ui";
import { LayoutShell } from "../../components/LayoutShell";
import { TableShell } from "../../components/TableShell";
import { useApi } from "../../hooks/useApi";
import {
  ConsortiumDashboardResponse,
  ConsortiumMembershipResponse,
  DeckExportResponse,
  DossierGenerateResponse
} from "../../types/domain";

type GovernanceActionLog = {
  id: string;
  action: string;
  status: string;
  artifact_uri?: string;
  tier?: string;
  timestamp: string;
};

function nowIso(): string { return new Date().toISOString(); }

export default function AdminGovernancePage() {
  const { loading, error, apiError, generateDossier, exportDeck, manageConsortium, getConsortiumDashboard } = useApi();

  const [tenantId, setTenantId] = useState("");
  const [simulationId, setSimulationId] = useState("");
  const [dossierFormat, setDossierFormat] = useState<"pdf" | "json" | "xml">("pdf");
  const [industryModule, setIndustryModule] = useState("energy_grid");

  const [projectId, setProjectId] = useState("");
  const [deckExportType, setDeckExportType] = useState<"pptx" | "pdf" | "mp4">("pptx");

  const [consortiumAction, setConsortiumAction] = useState<"join" | "upgrade" | "downgrade">("join");

  const [dashboard, setDashboard] = useState<ConsortiumDashboardResponse | null>(null);
  const [actionLog, setActionLog] = useState<GovernanceActionLog[]>([]);

  function addLog(entry: GovernanceActionLog): void { setActionLog((current) => [entry, ...current].slice(0, 12)); }

  async function onGenerateDossier(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result: DossierGenerateResponse = await generateDossier({ tenant_id: tenantId, simulation_id: simulationId, format: dossierFormat, industry_module: industryModule });
    addLog({ id: result.dossier_id, action: `dossier:${result.format}`, status: result.status, artifact_uri: result.artifact_uri, timestamp: nowIso() });
  }

  async function onExportDeck(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result: DeckExportResponse = await exportDeck({ tenant_id: tenantId, project_id: projectId, export_type: deckExportType });
    addLog({ id: result.deck_id, action: `deck:${result.export_type}`, status: result.status, artifact_uri: result.artifact_uri, timestamp: nowIso() });
  }

  async function onManageConsortium(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result: ConsortiumMembershipResponse = await manageConsortium({ tenant_id: tenantId, action: consortiumAction });
    addLog({ id: result.id, action: `consortium:${consortiumAction}`, status: result.status, tier: result.tier, timestamp: result.updated_at });
  }

  async function onLoadDashboard(): Promise<void> { setDashboard(await getConsortiumDashboard(tenantId)); }

  const isForbidden = apiError?.status === 403;

  return (
    <LayoutShell title="Governance Command Surface"
      subtitle="Generate compliance dossiers, export investor decks, and control consortium membership with auditable enterprise actions.">
      {/* Badges */}
      <div className="glass-illuminated rounded-xl p-6 mb-6">
        <p className="type-label mb-2">Governance Authority</p>
        <div className="flex flex-wrap gap-2">            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">Planetary Utility Guild</span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">Elite Intelligence Order</span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">Planetary Club Consortium</span>
        </div>
      </div>

      {/* Action forms */}
      <div className="grid gap-4 lg:grid-cols-3 mb-6">
        <form className="glass-md rounded-xl border border-blue-500/20 p-5 space-y-3" onSubmit={(event) => void onGenerateDossier(event)}>
          <p className="type-label">Dossier Generation</p>
          <label className="grid gap-1 type-small"><span>Tenant ID</span>
            <input className="data-surface rounded-lg px-3 py-2 text-xs" value={tenantId} onChange={(event) => setTenantId(event.target.value)} /></label>
          <label className="grid gap-1 type-small"><span>Simulation ID</span>
            <input className="data-surface rounded-lg px-3 py-2 text-xs" value={simulationId} onChange={(event) => setSimulationId(event.target.value)} /></label>
          <label className="grid gap-1 type-small"><span>Format</span>
            <select className="glass-input rounded-lg px-3 py-2 text-xs" value={dossierFormat} onChange={(event) => setDossierFormat(event.target.value as "pdf" | "json" | "xml")}>
              <option value="pdf">pdf</option><option value="json">json</option><option value="xml">xml</option></select></label>
          <label className="grid gap-1 type-small"><span>Industry Module</span>
            <input className="data-surface rounded-lg px-3 py-2 text-xs" value={industryModule} onChange={(event) => setIndustryModule(event.target.value)} /></label>
          <CorrosionButton type="submit" className="w-full">Generate Dossier</CorrosionButton>
        </form>

        <form className="glass-md rounded-xl border border-purple-500/20 p-5 space-y-3" onSubmit={(event) => void onExportDeck(event)}>
          <p className="type-label">Investor Deck Export</p>
          <label className="grid gap-1 type-small"><span>Tenant ID</span>
            <input className="data-surface rounded-lg px-3 py-2 text-xs" value={tenantId} onChange={(event) => setTenantId(event.target.value)} /></label>
          <label className="grid gap-1 type-small"><span>Project ID</span>
            <input className="data-surface rounded-lg px-3 py-2 text-xs" value={projectId} onChange={(event) => setProjectId(event.target.value)} /></label>
          <label className="grid gap-1 type-small"><span>Export Type</span>
            <select className="glass-input rounded-lg px-3 py-2 text-xs" value={deckExportType} onChange={(event) => setDeckExportType(event.target.value as "pptx" | "pdf" | "mp4")}>
              <option value="pptx">pptx</option><option value="pdf">pdf</option><option value="mp4">mp4</option></select></label>
          <CorrosionButton type="submit" className="w-full">Export Deck</CorrosionButton>
        </form>

        <form className="glass-md rounded-xl border border-orange-500/20 p-5 space-y-3" onSubmit={(event) => void onManageConsortium(event)}>
          <p className="type-label">Consortium Membership</p>
          <label className="grid gap-1 type-small"><span>Tenant ID</span>
            <input className="data-surface rounded-lg px-3 py-2 text-xs" value={tenantId} onChange={(event) => setTenantId(event.target.value)} /></label>
          <label className="grid gap-1 type-small"><span>Action</span>
            <select className="data-surface rounded-lg px-3 py-2 text-xs" value={consortiumAction} onChange={(event) => setConsortiumAction(event.target.value as "join" | "upgrade" | "downgrade")}>
              <option value="join">join</option><option value="upgrade">upgrade</option><option value="downgrade">downgrade</option></select></label>
          <CorrosionButton type="submit" className="w-full">Apply Membership</CorrosionButton>
          <CorrosionButton type="button" variant="neutral" glow={false} className="w-full" onClick={() => void onLoadDashboard()}>Load Dashboard</CorrosionButton>
        </form>
      </div>

      {dashboard && (
        <div className="glass-md rounded-xl border border-white/[0.06] p-5 mb-6">
          <div className="grid gap-3 md:grid-cols-4">
            <div className="glass-sm rounded-lg p-3"><p className="type-small text-white/50">Tier</p><p className="type-body-sm font-semibold text-white">{dashboard.tier}</p></div>
            <div className="glass-sm rounded-lg p-3"><p className="type-small text-white/50">Compliance</p><p className="type-body-sm font-semibold text-white">{dashboard.compliance_status}</p></div>
            <div className="glass-sm rounded-lg p-3"><p className="type-small text-white/50">Foresight Index</p><p className="type-body-sm font-semibold text-white">{dashboard.foresight_index.toFixed(2)}</p></div>
            <div className="glass-sm rounded-lg p-3"><p className="type-small text-white/50">Recent Activity</p><p className="type-body-sm font-semibold text-white">Dossiers {dashboard.active_dossiers_30d} | Decks {dashboard.active_decks_30d}</p></div>
          </div>
        </div>
      )}

      <TableShell title="Governance Action Log" items={actionLog} total={actionLog.length} page={1}
        pageSize={actionLog.length || 10} loading={loading}
        error={isForbidden ? "Admin or engineer role required for governance manage actions." : error}
        emptyMessage="No governance actions executed in this session."
        onPageChange={() => undefined} onPageSizeChange={() => undefined}>
        {(items) => (
          <div className="overflow-x-auto rounded-xl border border-white/[0.06] bg-white/[0.02]">
            <table className="min-w-full divide-y divide-white/[0.06] text-sm text-white/90">
              <thead className="bg-black/20 text-left type-small uppercase tracking-wide text-white/70">
                <tr><th className="px-3 py-2">Action</th><th className="px-3 py-2">Status</th><th className="px-3 py-2">Tier</th><th className="px-3 py-2">Artifact</th><th className="px-3 py-2">Timestamp</th></tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-white/[0.02]">
                    <td className="px-3 py-2">{item.action}</td>
                    <td className="px-3 py-2">{item.status}</td>
                    <td className="px-3 py-2">{item.tier ?? "-"}</td>
                    <td className="px-3 py-2 type-small">{item.artifact_uri ?? "-"}</td>
                    <td className="px-3 py-2 type-small">{new Date(item.timestamp).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </TableShell>
    </LayoutShell>
  );
}
