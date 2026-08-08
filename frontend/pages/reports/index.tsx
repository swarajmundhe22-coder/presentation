import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";

import { CorrosionButton } from "../../components/ui";
import { FilterBar } from "../../components/FilterBar";
import { LayoutShell } from "../../components/LayoutShell";
import { SkeletonCard, EmptyState } from "../../components/ui-states";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { useApi } from "../../hooks/useApi";
import { useUrlQueryState } from "../../hooks/useUrlQueryState";
import { PaginatedResponse, ReportListQueryParams, ReportRecord } from "../../types/domain";
import { buildQueryString, toDateTimeEnd, toDateTimeStart } from "../../utils/query";

const STATUS_ACCENTS: Record<string, string> = {
  draft: "border-yellow-500/30 bg-yellow-500/10 text-yellow-300",
  review: "border-blue-500/30 bg-blue-500/10 text-blue-300",
  approved: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  archived: "border-white/10 bg-white/[0.04] text-white/40",
};

export default function ReportsPage() {
  const { run, loading, error } = useApi();
  const { state, setQuery, isReady } = useUrlQueryState({
    page: "1",
    page_size: "10",
    simulation_id: "",
    created_from: "",
    created_to: ""
  });

  const [simulationFilterInput, setSimulationFilterInput] = useState(state.simulation_id);
  const debouncedSimulationId = useDebouncedValue(simulationFilterInput, 300);

  const [pageData, setPageData] = useState<PaginatedResponse<ReportRecord>>({
    items: [],
    total: 0,
    page: 1,
    page_size: 10
  });

  const page = Number(state.page) || 1;
  const pageSize = Number(state.page_size) || 10;

  useEffect(() => {
    setSimulationFilterInput(state.simulation_id);
  }, [state.simulation_id]);

  useEffect(() => {
    if (!isReady) return;
    setQuery({ simulation_id: debouncedSimulationId || undefined });
  }, [debouncedSimulationId]);

  useEffect(() => {
    if (!isReady) return;

    const query: ReportListQueryParams = {
      page,
      page_size: pageSize,
      simulation_id: state.simulation_id || undefined,
      created_from: toDateTimeStart(state.created_from),
      created_to: toDateTimeEnd(state.created_to)
    };

    void run<PaginatedResponse<ReportRecord>>(`/reports${buildQueryString(query)}`).then(setPageData);
  }, [isReady, state.page, state.page_size, state.simulation_id, state.created_from, state.created_to]);

  return (
    <LayoutShell title="Reports" subtitle="Track generated engineering reports and lifecycle versions.">
      {/* Hero Stats */}
      <motion.div initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }} className="mb-8 grid gap-4 md:grid-cols-3">
        <div className="glass-illuminated rounded-xl px-5 py-4 card-lift">
          <p className="type-label mb-1">Total Reports</p>
          <p className="mission-value">{pageData.total}</p>
          <p className="type-small mt-1 text-white/35">Across all simulations</p>
        </div>
        <div className="glass-illuminated rounded-xl px-5 py-4 card-lift">
          <p className="type-label mb-1">Page Size</p>
          <p className="mission-value">{pageSize}</p>
          <p className="type-small mt-1 text-white/35">Results per page</p>
        </div>
        <div className="glass-illuminated rounded-xl px-5 py-4 card-lift">
          <p className="type-label mb-1">Current Page</p>
          <p className="mission-value">{page}<span className="text-lg text-white/30"> / {Math.max(1, Math.ceil(pageData.total / pageSize))}</span></p>
          <p className="type-small mt-1 text-white/35">Report records</p>
        </div>
      </motion.div>

      {/* Filters */}
      <div className="glass-telemetry mb-6 rounded-xl px-5 py-4">
        <FilterBar
          fields={[
            { key: "simulation_id_input", label: "Simulation ID", type: "text", placeholder: "UUID", debounceMs: 300 },
            { key: "created_from", label: "Created From", type: "date" },
            { key: "created_to", label: "Created To", type: "date" }
          ]}
          values={{ ...state, simulation_id_input: simulationFilterInput }}
          onChange={(key, value) => {
            if (key === "simulation_id_input") {
              setSimulationFilterInput(value ?? "");
              return;
            }
            setQuery({ [key]: value });
          }}
          onReset={() => setQuery({ simulation_id: undefined, created_from: undefined, created_to: undefined })}
        />
      </div>

      {/* Loading State */}
      {loading && (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <SkeletonCard key={i} lines={2} />)}
        </div>
      )}

      {/* Error State */}
      {error && !loading && (
        <div className="glass-telemetry rounded-xl border border-red-500/20 p-6 text-center">
          <p className="type-body-sm text-red-300/80">{error}</p>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && pageData.items.length === 0 && (
        <EmptyState
              illustration="reports"
              title="No Reports Found"
              description="No reports match your current filters. Try adjusting your filters or creating a new simulation."
              primaryAction={{ label: "Run Simulation", onClick: () => window.location.href = '/simulations' }}
            />
      )}

      {/* Report List */}
      {!loading && pageData.items.length > 0 && (
        <div className="grid gap-3">
          {pageData.items.map((report) => (
            <Link
              key={report.id}
              href={`/reports/${report.id}`}
              className="glass-md group relative block rounded-xl border border-white/[0.06] px-5 py-4 card-lift hover:border-accent/30 hover:bg-white/[0.04]"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="mb-2 flex items-center gap-3">
                    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 type-label font-mono font-bold uppercase tracking-wider ${STATUS_ACCENTS[report.status] || STATUS_ACCENTS.draft}`}>
                      {report.status}
                    </span>
                    <span className="font-mono type-caption uppercase tracking-wider text-white/25">
                      v{report.version}
                    </span>
                  </div>
                  <p className="type-body-sm text-white/70 break-all font-mono text-xs">
                    {report.report_uri}
                  </p>
                </div>
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.06] bg-white/[0.02] transition-colors group-hover:border-accent/30 group-hover:bg-accent/5">
                  <svg className="h-4 w-4 text-white/30 group-hover:text-accent/60" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                  </svg>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Pagination */}
      {!loading && pageData.items.length > 0 && (
        <div className="mt-6 flex items-center justify-between border-t border-white/[0.04] pt-4">
          <p className="type-small text-white/25">
            Page {page} of {Math.max(1, Math.ceil(pageData.total / pageSize))}
          </p>
          <div className="flex gap-2">
            <CorrosionButton variant="neutral" glow={false} size="sm" disabled={page <= 1} onClick={() => setQuery({ page: String(page - 1) }, { resetPage: false })}>Previous</CorrosionButton>
            <CorrosionButton variant="neutral" glow={false} size="sm" disabled={page >= Math.ceil(pageData.total / pageSize)} onClick={() => setQuery({ page: String(page + 1) }, { resetPage: false })}>Next</CorrosionButton>
          </div>
        </div>
      )}
    </LayoutShell>
  );
}
