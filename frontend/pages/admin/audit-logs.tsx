import { useEffect, useState } from "react";

import { CorrosionButton } from "../../components/ui";
import { FilterBar } from "../../components/FilterBar";
import { LayoutShell } from "../../components/LayoutShell";
import { useApi } from "../../hooks/useApi";
import { useUrlQueryState } from "../../hooks/useUrlQueryState";
import { AuditLogRecord, PaginatedResponse } from "../../types/domain";
import { buildQueryString, toDateTimeEnd, toDateTimeStart } from "../../utils/query";

function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

export default function AdminAuditLogsPage() {
  const { run, loading, error, apiError } = useApi();
  const { state, setQuery, isReady } = useUrlQueryState({
    page: "1", page_size: "25", event_type: "", user_id: "", user_email: "", created_from: "", created_to: ""
  });

  const [pageData, setPageData] = useState<PaginatedResponse<AuditLogRecord>>({
    items: [], total: 0, page: 1, page_size: 25
  });

  const page = Number(state.page) || 1;
  const pageSize = Number(state.page_size) || 25;

  useEffect(() => {
    if (!isReady) return;
    const query = {
      page, page_size: pageSize,
      event_type: state.event_type || undefined,
      user_id: state.user_id || undefined,
      user_email: state.user_email || undefined,
      created_from: toDateTimeStart(state.created_from),
      created_to: toDateTimeEnd(state.created_to)
    };
    void run<PaginatedResponse<AuditLogRecord>>(`/audit-logs${buildQueryString(query)}`).then(setPageData);
  }, [isReady, state.page, state.page_size, state.event_type, state.user_id, state.user_email, state.created_from, state.created_to]);

  const isForbidden = apiError?.status === 403;

  return (
    <LayoutShell title="Admin Audit Logs"
      subtitle="Inspect authentication and security events with server-side filtering and paginated query controls.">
      <div className="glass-telemetry rounded-xl p-4 mb-6">
        <p className="type-label mb-3">Audit Event Stream</p>
        <FilterBar
          fields={[
            { key: "event_type", label: "Event Type", type: "text", placeholder: "auth_login_success" },
            { key: "user_email", label: "User Email", type: "text", placeholder: "engineer@company.com" },
            { key: "user_id", label: "User ID", type: "text", placeholder: "UUID" },
            { key: "created_from", label: "From", type: "date" },
            { key: "created_to", label: "To", type: "date" }
          ]}
          values={state}
          onChange={(key, value) => setQuery({ [key]: value })}
          onReset={() => setQuery({ event_type: undefined, user_email: undefined, user_id: undefined, created_from: undefined, created_to: undefined, page: "1" })}
        />
      </div>

      {/* Loading State */}
      {loading && (
        <div className="glass-telemetry rounded-xl p-8 text-center mb-6">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-accent/30 border-t-accent" />
          <p className="type-body-sm mt-3 text-white/40">Loading audit logs...</p>
        </div>
      )}

      {/* Error State */}
      {error && !loading && (
        <div className="glass-telemetry rounded-xl border border-red-500/20 p-6 text-center mb-6">
          <p className="type-body-sm text-red-300/80">{isForbidden ? "Admin role required to access audit logs." : error}</p>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && pageData.items.length === 0 && (
        <div className="glass-telemetry rounded-xl p-12 text-center mb-6">
          <p className="type-body text-white/50">No audit events found for these filters.</p>
        </div>
      )}

      {/* Audit Log Table */}
      {pageData.items.length > 0 && (
        <div className="glass-md rounded-xl border border-white/[0.06] overflow-hidden mb-4">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-white/[0.06] text-sm text-white/90">
              <thead className="bg-black/20 text-left type-small uppercase tracking-wide text-white/70">
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Event</th>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {pageData.items.map((item) => (
                  <tr key={item.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-4 py-3 text-white/80 whitespace-nowrap">{formatDateTime(item.created_at)}</td>
                    <td className="px-4 py-3 font-mono text-xs uppercase tracking-wide text-accent">{item.event_type}</td>
                    <td className="px-4 py-3 text-xs">
                      <div>{item.user_email ?? "-"}</div>
                      <div className="font-mono text-white/65">{item.user_id ?? "-"}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 type-label font-mono font-bold uppercase tracking-wider ${item.success ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" : "border-red-500/30 bg-red-500/10 text-red-300"}"}`}>
                        {item.success ? "Success" : "Failure"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-white/75">{item.detail ?? "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination */}
      {pageData.items.length > 0 && (
        <div className="flex items-center justify-between border-t border-white/[0.04] pt-4">
          <p className="type-small text-white/25">Page {page} of {Math.max(1, Math.ceil(pageData.total / pageSize))}</p>
          <div className="flex gap-2">
            <CorrosionButton variant="neutral" glow={false} size="sm" disabled={page <= 1} onClick={() => setQuery({ page: String(page - 1) }, { resetPage: false })}>Previous</CorrosionButton>
          <CorrosionButton variant="neutral" glow={false} size="sm" disabled={page >= Math.ceil(pageData.total / pageSize)} onClick={() => setQuery({ page: String(page + 1) }, { resetPage: false })}>Next</CorrosionButton>
          </div>
        </div>
      )}
    </LayoutShell>
  );
}
