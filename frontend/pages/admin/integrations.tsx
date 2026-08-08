import { FormEvent, useEffect, useState } from "react";

import { CorrosionButton } from "../../components/ui";
import { FilterBar } from "../../components/FilterBar";
import { LayoutShell } from "../../components/LayoutShell";

import { useApi } from "../../hooks/useApi";
import { EmptyState } from "../../components/ui-states";
import {
  ApiTokenCreateResponse, ApiTokenRecord, PaginatedResponse,
  WebhookDeliveryLogRecord, WebhookRecord
} from "../../types/domain";

function formatDateTime(value?: string | null): string {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

export default function AdminIntegrationsPage() {
  const { run } = useApi();
  const [tokenName, setTokenName] = useState("SCADA Connector");
  const [tokenScopes, setTokenScopes] = useState("predictions:read,reports:read");
  const [latestToken, setLatestToken] = useState<ApiTokenCreateResponse | null>(null);
  const [tokens, setTokens] = useState<ApiTokenRecord[]>([]);

  const [webhookUrl, setWebhookUrl] = useState("https://example.com/hooks/report");
  const [webhooks, setWebhooks] = useState<WebhookRecord[]>([]);

  const [deliveryLogs, setDeliveryLogs] = useState<PaginatedResponse<WebhookDeliveryLogRecord>>({
    items: [], total: 0, page: 1, page_size: 25
  });
  const [logPage, setLogPage] = useState(1);
  const [logPageSize, setLogPageSize] = useState(25);
  const [logFilter, setLogFilter] = useState({ webhook_id: "", success: "" });

  async function loadAll() {
    const [tokenList, webhookList, logs] = await Promise.all([
      run<ApiTokenRecord[]>("/integrations/api-tokens"),
      run<WebhookRecord[]>("/integrations/webhooks"),
      run<PaginatedResponse<WebhookDeliveryLogRecord>>(
        `/integrations/webhooks/deliveries?page=${logPage}&page_size=${logPageSize}${
          logFilter.webhook_id ? `&webhook_id=${encodeURIComponent(logFilter.webhook_id)}` : ""
        }${logFilter.success ? `&success=${encodeURIComponent(logFilter.success)}` : ""}`
      )
    ]);
    setTokens(tokenList);
    setWebhooks(webhookList);
    setDeliveryLogs(logs);
  }

  useEffect(() => { void loadAll(); }, [logFilter.webhook_id, logFilter.success, logPage, logPageSize]);

  async function createToken(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const payload = await run<ApiTokenCreateResponse>("/integrations/api-tokens", {
      method: "POST",
      body: JSON.stringify({ name: tokenName, scopes: tokenScopes.split(",").map((v) => v.trim()).filter(Boolean) })
    });
    setLatestToken(payload);
    await loadAll();
  }

  async function revokeToken(id: string) { await run(`/integrations/api-tokens/${id}`, { method: "DELETE" }); await loadAll(); }
  async function createWebhook(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await run<WebhookRecord>("/integrations/webhooks", { method: "POST", body: JSON.stringify({ event_type: "report.completed", target_url: webhookUrl }) });
    await loadAll();
  }
  async function deactivateWebhook(id: string) { await run(`/integrations/webhooks/${id}`, { method: "DELETE" }); await loadAll(); }

  return (
    <LayoutShell title="Enterprise Integrations"
      subtitle="Manage API tokens, report webhooks, and delivery retry telemetry from a single command surface.">
      {/* Create Forms */}
      <div className="grid gap-4 lg:grid-cols-2 mb-6">
        <form className="glass-md rounded-xl border border-blue-500/20 p-5 space-y-3" onSubmit={(event) => void createToken(event)}>
          <p className="type-label">API Tokens</p>
          <label className="grid gap-1 type-small"><span>Token Name</span>
            <input className="data-surface rounded-lg px-3 py-2 text-xs" value={tokenName} onChange={(event) => setTokenName(event.target.value)} /></label>
          <label className="grid gap-1 type-small"><span>Scopes</span>
            <input className="data-surface rounded-lg px-3 py-2 text-xs" value={tokenScopes}
              onChange={(event) => setTokenScopes(event.target.value)} placeholder="predictions:read,reports:read" /></label>
          <CorrosionButton type="submit" className="w-full">Create Token</CorrosionButton>
          {latestToken && (
            <div className="rounded-lg border border-orange-500/20 bg-orange-500/5 p-3 type-small text-white/80">
              Save token now: <span className="font-mono text-accent">{latestToken.token}</span>
            </div>
          )}
        </form>

        <form className="glass-md rounded-xl border border-purple-500/20 p-5 space-y-3" onSubmit={(event) => void createWebhook(event)}>
          <p className="type-label">Report Webhooks</p>
          <label className="grid gap-1 type-small"><span>Target URL</span>
            <input className="data-surface rounded-lg px-3 py-2 text-xs" value={webhookUrl} onChange={(event) => setWebhookUrl(event.target.value)} /></label>
          <CorrosionButton type="submit" className="w-full">Create Webhook</CorrosionButton>
        </form>
      </div>

      {/* Token Registry Table */}
      <div className="glass-md rounded-xl border border-white/[0.06] overflow-hidden mb-6">
        <div className="px-5 py-3 border-b border-white/[0.04]">
          <p className="type-label">API Token Registry</p>
        </div>
        {tokens.length === 0 ? (
          <EmptyState title="No API Tokens" description="Create your first API token to enable programmatic access." illustration="default" />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-white/[0.06] text-sm text-white/90">
              <thead className="bg-black/20 text-left type-small uppercase tracking-wide text-white/70">
                <tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Prefix</th><th className="px-4 py-3">Scopes</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Action</th></tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {tokens.map((item) => (
                  <tr key={item.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3">{item.name}</td>
                    <td className="px-4 py-3 font-mono text-xs">{item.token_prefix}</td>
                    <td className="px-4 py-3">{item.scopes.join(", ") || "-"}</td>
                    <td className="px-4 py-3"><span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 type-label font-mono font-bold uppercase tracking-wider ${item.is_active ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" : "border-white/10 bg-white/[0.04] text-white/40"}`}>{item.is_active ? "Active" : "Revoked"}</span></td>
                    <td className="px-4 py-3">
                      <CorrosionButton type="button" variant="neutral" glow={false} size="sm" onClick={() => void revokeToken(item.id)} disabled={!item.is_active}>Revoke</CorrosionButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Webhook Subscriptions */}
      <div className="glass-md rounded-xl border border-white/[0.06] overflow-hidden mb-6">
        <div className="px-5 py-3 border-b border-white/[0.04]">
          <p className="type-label">Webhook Subscriptions</p>
        </div>
        {webhooks.length === 0 ? (
          <EmptyState title="No Webhooks" description="Subscribe to webhooks to receive real-time event notifications." illustration="default" />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-white/[0.06] text-sm text-white/90">
              <thead className="bg-black/20 text-left type-small uppercase tracking-wide text-white/70">
                <tr><th className="px-4 py-3">Event</th><th className="px-4 py-3">Target URL</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Action</th></tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {webhooks.map((item) => (
                  <tr key={item.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3">{item.event_type}</td>
                    <td className="px-4 py-3 type-small">{item.target_url}</td>
                    <td className="px-4 py-3"><span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 type-label font-mono font-bold uppercase tracking-wider ${item.is_active ? "border-purple-500/30 bg-purple-500/10 text-purple-300" : "border-white/10 bg-white/[0.04] text-white/40"}`}>{item.is_active ? "Active" : "Disabled"}</span></td>
                    <td className="px-4 py-3">
                      <CorrosionButton type="button" variant="neutral" glow={false} size="sm" onClick={() => void deactivateWebhook(item.id)} disabled={!item.is_active}>Disable</CorrosionButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Delivery Logs */}
      <div className="glass-md rounded-xl border border-white/[0.06] overflow-hidden">
        <div className="px-5 py-3 border-b border-white/[0.04]">
          <p className="type-label mb-2">Webhook Delivery Logs</p>
          <FilterBar
            fields={[
              { key: "webhook_id", label: "Webhook", type: "select", options: webhooks.map((item) => ({ label: `${item.event_type} | ${item.id.slice(0, 8)}`, value: item.id })) },
              { key: "success", label: "Delivery", type: "select", options: [{ label: "Successful", value: "true" }, { label: "Failed", value: "false" }] }
            ]}
            values={logFilter}
            onChange={(key, value) => setLogFilter((current) => ({ ...current, [key]: value ?? "" }))}
            onReset={() => { setLogFilter({ webhook_id: "", success: "" }); setLogPage(1); }}
          />
        </div>
        {deliveryLogs.items.length === 0 ? (
          <EmptyState title="No Delivery Logs" description="Webhook delivery attempts will appear here once webhooks are configured." illustration="default" />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-white/[0.06] text-xs text-white/90">
              <thead className="bg-black/20 text-left type-small uppercase tracking-wide text-white/70">
                <tr><th className="px-3 py-2">Event</th><th className="px-3 py-2">Webhook</th><th className="px-3 py-2">Attempts</th><th className="px-3 py-2">Status</th><th className="px-3 py-2">Last Attempt</th><th className="px-3 py-2">Error</th></tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {deliveryLogs.items.map((item) => (
                  <tr key={item.id} className="hover:bg-white/[0.02]">
                    <td className="px-3 py-2">{item.event_type}</td>
                    <td className="px-3 py-2 font-mono">{item.webhook_subscription_id.slice(0, 8)}</td>
                    <td className="px-3 py-2">{item.attempt_count}/{item.max_attempts}</td>
                    <td className="px-3 py-2"><span className={`inline-flex items-center rounded-full border px-2 py-0.5 type-label font-mono font-bold uppercase tracking-wider ${item.success ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" : "border-orange-500/30 bg-orange-500/10 text-orange-300"}"}`}>{item.success ? "Delivered" : "Failed"}</span></td>
                    <td className="px-3 py-2">{formatDateTime(item.last_attempt_at)}</td>
                    <td className="px-3 py-2">{item.error_message ?? (item.http_status ? `HTTP ${item.http_status}` : "-")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {deliveryLogs.items.length > 0 && (
          <div className="px-5 py-3 border-t border-white/[0.04] flex items-center justify-between">
            <p className="type-small text-white/25">Page {deliveryLogs.page} of {Math.max(1, Math.ceil(deliveryLogs.total / deliveryLogs.page_size))}</p>
            <div className="flex gap-2">
              <CorrosionButton variant="neutral" glow={false} size="sm" disabled={deliveryLogs.page <= 1} onClick={() => setLogPage(deliveryLogs.page - 1)}>Previous</CorrosionButton>
              <CorrosionButton variant="neutral" glow={false} size="sm" disabled={deliveryLogs.page >= Math.ceil(deliveryLogs.total / deliveryLogs.page_size)} onClick={() => setLogPage(deliveryLogs.page + 1)}>Next</CorrosionButton>
            </div>
          </div>
        )}
      </div>
    </LayoutShell>
  );
}
