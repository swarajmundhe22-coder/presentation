import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/router";

import { CorrosionButton } from "../../components/ui";
import { LayoutShell } from "../../components/LayoutShell";
import { SkeletonCard } from "../../components/ui-states";
import { useApi } from "../../hooks/useApi";
import { ApiError, ReportRecord } from "../../types/domain";

type ReportFormState = {
  status: string;
  report_uri: string;
};

const STATUS_ACCENTS: Record<string, string> = {
  draft: "border-yellow-500/30 bg-yellow-500/10 text-yellow-300",
  review: "border-blue-500/30 bg-blue-500/10 text-blue-300",
  approved: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  archived: "border-white/10 bg-white/[0.04] text-white/40",
};

export default function ReportDetailPage() {
  const router = useRouter();
  const { id } = router.query;
  const { run } = useApi();

  const [report, setReport] = useState<ReportRecord | null>(null);
  const [form, setForm] = useState<ReportFormState | null>(null);
  const [latest, setLatest] = useState<ReportRecord | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [conflict, setConflict] = useState<string | null>(null);
  const [showDiff, setShowDiff] = useState(false);

  async function fetchReport() {
    if (!id || typeof id !== "string") return;
    const data = await run<ReportRecord>(`/reports/${id}`);
    setReport(data);
    setForm({ status: data.status, report_uri: data.report_uri });
  }

  useEffect(() => {
    void fetchReport();
  }, [id]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!report || !form || !id || typeof id !== "string") return;

    setMessage(null);
    setConflict(null);
    setShowDiff(false);

    try {
      const updated = await run<ReportRecord>(`/reports/${id}`, {
        method: "PUT",
        body: JSON.stringify({
          expected_version: report.version,
          status: form.status,
          report_uri: form.report_uri
        })
      });

      setReport(updated);
      setForm({ status: updated.status, report_uri: updated.report_uri });
      setLatest(null);
      setMessage("Report updated successfully.");
    } catch (err) {
      const apiError = err as ApiError;
      if (apiError.kind === "concurrency") {
        const fresh = await run<ReportRecord>(`/reports/${id}`);
        setLatest(fresh);
        setConflict("This report was modified by another process. Reload latest data or compare your edits.");
      }
    }
  }

  return (
    <LayoutShell title="Report Detail" subtitle="Edit report metadata with optimistic concurrency protection.">
      {/* Loading State */}
      {!report || !form ? (
        <div className="glass-telemetry rounded-xl p-8 text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-accent/30 border-t-accent" />
          <p className="type-body-sm mt-3 text-white/40">Loading report...</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:gap-6 lg:grid-cols-5">
          {/* Editor Panel — 3 cols */}
          <form className="glass-md rounded-xl border border-white/[0.06] p-6 lg:col-span-3" onSubmit={onSubmit}>
            <div className="mb-5">
              <p className="type-label mb-1">Report Editor</p>
              <h2 className="mission-header text-xl">Edit Report</h2>
            </div>

            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-accent/20 bg-accent/5 px-3 py-1">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              <span className="font-mono type-caption uppercase tracking-wider text-accent/80">Version {report.version}</span>
            </div>

            <div className="mb-5 space-y-4">
              <label className="grid gap-1.5">
                <span className="type-small font-semibold text-white/60">Status</span>
                <input
                  className="w-full rounded-lg border border-white/[0.08] bg-white/[0.03] px-4 py-2.5 font-mono text-sm text-white/85 placeholder:text-white/20 focus:border-accent/50 focus:outline-none focus:ring-1 focus:ring-accent/20"
                  value={form.status}
                  onChange={(event) => setForm((prev) => (prev ? { ...prev, status: event.target.value } : prev))}
                />
              </label>

              <label className="grid gap-1.5">
                <span className="type-small font-semibold text-white/60">Report URI</span>
                <input
                  className="w-full rounded-lg border border-white/[0.08] bg-white/[0.03] px-4 py-2.5 font-mono text-sm text-white/85 placeholder:text-white/20 focus:border-accent/50 focus:outline-none focus:ring-1 focus:ring-accent/20"
                  value={form.report_uri}
                  onChange={(event) => setForm((prev) => (prev ? { ...prev, report_uri: event.target.value } : prev))}
                />
              </label>
            </div>

            <CorrosionButton type="submit">
              Save Changes
            </CorrosionButton>

            {message && (
              <div className="mt-4 rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-4 py-3">
                <p className="type-small text-emerald-300">{message}</p>
              </div>
            )}
          </form>

          {/* Concurrency Panel — 2 cols */}
          <section className="glass-telemetry rounded-xl p-6 lg:col-span-2">
            <div className="mb-4">
              <p className="type-label mb-1">Concurrency</p>
              <h2 className="mission-header text-xl">Consistency Status</h2>
            </div>

            {!conflict ? (
              <div className="rounded-lg border border-emerald-500/10 bg-emerald-500/[0.04] p-4">
                <div className="flex items-center gap-2">
                  <span className="flex h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.4)]" />
                  <p className="type-body-sm text-emerald-300/80">No conflict detected</p>
                </div>
                <p className="type-small mt-2 text-white/30">This record has not been modified by another process.</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-lg border border-red-500/20 bg-red-500/[0.04] p-4">
                  <p className="type-body-sm text-red-300/80">{conflict}</p>
                </div>

                <div className="flex gap-2">
                  <CorrosionButton type="button" variant="neutral" glow={false} size="sm" onClick={() => void fetchReport()}>Reload Latest</CorrosionButton>
                  <CorrosionButton type="button" variant="neutral" glow={false} size="sm" onClick={() => setShowDiff((prev) => !prev)}>{showDiff ? "Hide Diff" : "View Diff"}</CorrosionButton>
                </div>

                {showDiff && latest && (
                  <div className="space-y-3">
                    <div className="glass-sm rounded-lg border border-white/[0.04] p-3">
                      <p className="type-small mb-1 font-semibold text-white/50">Status</p>
                      <div className="flex items-center gap-2">
                        <span className={`inline-flex items-center rounded-full border px-2 py-0.5 type-label font-mono font-bold uppercase tracking-wider ${STATUS_ACCENTS[form.status] || STATUS_ACCENTS.draft}`}>
                          Yours: {form.status}
                        </span>
                        <span className="text-white/20">→</span>
                        <span className={`inline-flex items-center rounded-full border px-2 py-0.5 type-label font-mono font-bold uppercase tracking-wider ${STATUS_ACCENTS[latest.status] || STATUS_ACCENTS.draft}`}>
                          Latest: {latest.status}
                        </span>
                      </div>
                    </div>
                    <div className="glass-sm rounded-lg border border-white/[0.04] p-3">
                      <p className="type-small mb-1 font-semibold text-white/50">Report URI</p>
                      <p className="font-mono type-caption text-white/40 break-all">You: {form.report_uri}</p>
                      <p className="font-mono type-caption text-white/40 break-all">Latest: {latest.report_uri}</p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Report Metadata Sidebar */}
            <div className="mt-6 border-t border-white/[0.04] pt-4">
              <p className="type-label mb-2">Report Info</p>
              <div className="space-y-1.5">
                <p className="font-mono type-caption text-white/30">
                  ID: <span className="text-white/50">{id}</span>
                </p>
                <p className="font-mono type-caption text-white/30">
                  Version: <span className="text-white/50">{report.version}</span>
                </p>
                {report.simulation_id && (
                  <p className="font-mono type-caption text-white/30">
                    Simulation: <span className="text-white/50">{report.simulation_id}</span>
                  </p>
                )}
              </div>
            </div>
          </section>
        </div>
      )}
    </LayoutShell>
  );
}
