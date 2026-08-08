import { useState, useEffect, useRef, useCallback, useMemo, Component, ErrorInfo, ReactNode } from 'react'

/* ============================================================
   ERROR BOUNDARY
   ============================================================ */
interface ErrorBoundaryProps { children: ReactNode; fallback?: ReactNode }
interface ErrorBoundaryState { hasError: boolean; error: Error | null }

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false, error: null }
  }
  static getDerivedStateFromError(error: Error) { return { hasError: true, error } }
  componentDidCatch(error: Error, info: ErrorInfo) { console.error('[ErrorBoundary]', error, info.componentStack) }
  render() {
    if (this.state.hasError) {
      return this.props.fallback || (
        <div style={{ padding: 40, textAlign: 'center', maxWidth: 500, margin: '0 auto' }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>💥</div>
          <h3 style={{ color: 'var(--pcm-color-danger)', marginBottom: 8 }}>Something went wrong</h3>
          <p style={{ color: 'var(--pcm-text-muted)', fontSize: 13, marginBottom: 16 }}>{this.state.error?.message}</p>
          <button className="pcm-btn pcm-btn-primary" onClick={() => this.setState({ hasError: false, error: null })}>Try Again</button>
        </div>
      )
    }
    return this.props.children
  }
}

/* ============================================================
   TYPES
   ============================================================ */
type Report = {
  id: string; report_id: string; asset_name: string; location: string;
  classification: string; risk_score: number; health_index: number;
  remaining_life: string; confidence: number; iso_category: string;
  doc_hash: string; generated_at: string; status: string; input_json?: string;
}

type SensorReading = {
  id: string; sensor_id: string; sensor_type: string;
  value: number; unit: string; recorded_at: string;
}

type Toast = { id: number; type: 'success' | 'error' | 'info' | 'warning'; message: string; icon: string }

/* ============================================================
   CONSTANTS
   ============================================================ */
const API_KEY = 'dev-key-change-me'
const apiHeaders = { 'Content-Type': 'application/json', 'x-api-key': API_KEY }

type ApiError = { status: number; message: string }
let _onAuthError: (() => void) | null = null
export function setAuthErrorHandler(fn: () => void) { _onAuthError = fn }

async function api<T>(path: string, opts?: RequestInit): Promise<T> {
  const token = localStorage.getItem('pcm_token')
  const headers: Record<string, string> = { ...apiHeaders, ...((opts?.headers as Record<string, string>) || {}) }
  if (token) headers['Authorization'] = 'Bearer ' + token
  const res = await fetch(path, { headers, ...opts })
  if (res.status === 401) {
    localStorage.removeItem('pcm_token')
    localStorage.removeItem('pcm_user')
    if (_onAuthError) _onAuthError()
    throw new Error('Session expired - please sign in again')
  }
  if (!res.ok) throw new Error('API ' + res.status + ': ' + res.statusText)
  return res.json()
}

/* ============================================================
   HOOKS
   ============================================================ */
function useReconnectingWS(url: string, onMessage: (data: any) => void) {
  const wsRef = useRef<WebSocket | null>(null)
  const retries = useRef(0)
  const [connected, setConnected] = useState(false)
  const online = useOnlineStatus()
  useEffect(() => {
    let alive = true
    function connect() {
      if (!alive || !online) return
      try {
        const ws = new WebSocket(url)
        wsRef.current = ws
        ws.onopen = () => { retries.current = 0; setConnected(true) }
        ws.onmessage = (e) => { try { onMessage(JSON.parse(e.data)) } catch {} }
        ws.onclose = () => {
          setConnected(false)
          if (alive && online) {
            const delay = Math.min(1000 * Math.pow(2, retries.current), 30000)
            retries.current++
            setTimeout(connect, delay)
          }
        }
        ws.onerror = () => ws.close()
      } catch {}
    }
    connect()
    return () => { alive = false; wsRef.current?.close() }
  }, [url, online])
  return { wsRef, connected }
}

function useTheme() {
  const [theme, setThemeState] = useState<string>(() => (window as any).PCMTheme?.get?.() || 'dark')
  const toggle = useCallback(() => {
    ;(window as any).PCMTheme?.toggle?.()
    setThemeState((window as any).PCMTheme?.get?.() || 'dark')
  }, [])
  useEffect(() => {
    const handler = (e: CustomEvent) => setThemeState(e.detail.theme)
    window.addEventListener('pcm-themechange', handler as any)
    return () => window.removeEventListener('pcm-themechange', handler as any)
  }, [])
  return { theme, toggle }
}

function useOnlineStatus() {
  const [online, setOnline] = useState(navigator.onLine)
  useEffect(() => {
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off) }
  }, [])
  return online
}

let toastId = 0
function useToasts() {
  const [toasts, setToasts] = useState<Toast[]>([])
  const addToast = useCallback((type: Toast['type'], message: string, icon?: string) => {
    const icons = { success: '✓', error: '✕', info: 'ℹ', warning: '⚠' }
    const id = ++toastId
    setToasts(prev => [...prev, { id, type, message, icon: icon || icons[type] }])
    setTimeout(() => {
      setToasts(prev => prev.map(t => t.id === id ? { ...t, exiting: true } as any : t))
      setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 350)
    }, 4000)
  }, [])
  const removeToast = useCallback((id: number) => {
    setToasts(prev => prev.map(t => t.id === id ? { ...t, exiting: true } as any : t))
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 350)
  }, [])
  return { toasts, addToast, removeToast }
}

function useAnimatedNumber(target: number, duration = 800) {
  const [value, setValue] = useState(0)
  const frameRef = useRef<number>()
  useEffect(() => {
    const start = performance.now()
    const from = value
    function tick(now: number) {
      const elapsed = now - start
      const progress = Math.min(elapsed / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setValue(Math.round(from + (target - from) * eased))
      if (progress < 1) frameRef.current = requestAnimationFrame(tick)
    }
    frameRef.current = requestAnimationFrame(tick)
    return () => { if (frameRef.current) cancelAnimationFrame(frameRef.current) }
  }, [target, duration])
  return value
}

/* Swipe hook */
function useSwipe(onSwipeLeft: () => void, onSwipeRight: () => void, threshold = 50) {
  const touchStart = useRef<{ x: number; y: number } | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  const leftRef = useRef(onSwipeLeft)
  const rightRef = useRef(onSwipeRight)
  leftRef.current = onSwipeLeft
  rightRef.current = onSwipeRight

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const onStart = (e: TouchEvent) => {
      touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
    }
    const onEnd = (e: TouchEvent) => {
      if (!touchStart.current) return
      const dx = e.changedTouches[0].clientX - touchStart.current.x
      const dy = e.changedTouches[0].clientY - touchStart.current.y
      if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > threshold) {
        if (dx < 0) leftRef.current()
        else rightRef.current()
      }
      touchStart.current = null
    }
    el.addEventListener('touchstart', onStart, { passive: true })
    el.addEventListener('touchend', onEnd, { passive: true })
    return () => { el.removeEventListener('touchstart', onStart); el.removeEventListener('touchend', onEnd) }
  }, [threshold])

  return ref
}

/* ============================================================
   HELPERS
   ============================================================ */
function riskColor(r: string) {
  const k = r?.toLowerCase()
  if (k === 'critical') return 'var(--pcm-color-danger)'
  if (k === 'high') return 'var(--pcm-color-warning)'
  if (k === 'moderate') return 'var(--pcm-badge-moderate-text)'
  return 'var(--pcm-color-success)'
}
function badgeClass(c: string) {
  const k = c?.toLowerCase()
  if (k === 'critical') return 'pcm-badge pcm-badge-critical'
  if (k === 'high') return 'pcm-badge pcm-badge-high'
  if (k === 'moderate') return 'pcm-badge pcm-badge-moderate'
  return 'pcm-badge pcm-badge-low'
}

/* ============================================================
   TOAST CONTAINER
   ============================================================ */
function ToastContainer({ toasts, removeToast }: { toasts: Toast[]; removeToast: (id: number) => void }) {
  if (toasts.length === 0) return null
  return (
    <div className="pcm-toast-container" role="alert" aria-live="polite">
      {toasts.map(t => (
        <div key={t.id} className={`pcm-toast ${t.type} ${(t as any).exiting ? 'exit' : ''}`}>
          <span className="pcm-toast-icon">{t.icon}</span>
          <span className="pcm-toast-message">{t.message}</span>
          <button className="pcm-toast-close" onClick={() => removeToast(t.id)} aria-label="Dismiss">&times;</button>
        </div>
      ))}
    </div>
  )
}

/* ============================================================
   OFFLINE BANNER
   ============================================================ */
function OfflineBanner({ online }: { online: boolean }) {
  const [show, setShow] = useState(!online)
  useEffect(() => {
    if (!online) { setShow(true); return }
    const t = setTimeout(() => setShow(false), 3000)
    return () => clearTimeout(t)
  }, [online])
  if (!show) return null
  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, zIndex: 2000,
      background: online ? 'var(--pcm-color-success)' : 'var(--pcm-color-danger)',
      color: 'white', textAlign: 'center', padding: '8px 16px', fontSize: 13,
      fontWeight: 600, animation: 'pcm-slide-in-down 0.3s ease-out',
      transition: 'background 0.3s ease'
    }}>
      {online ? '✓ Back online' : '⚡ You are offline — some features may be unavailable'}
    </div>
  )
}

/* ============================================================
   ANIMATED METRIC
   ============================================================ */
function AnimatedMetric({ value, label, color }: { value: number | string; label: string; color: string }) {
  const num = typeof value === 'number' ? value : parseInt(String(value), 10)
  const animated = useAnimatedNumber(isNaN(num) ? 0 : num, 1000)
  return (
    <div className="pcm-metric pcm-tooltip" data-tooltip={`${label}: ${value}`}>
      <div className="pcm-metric-value" style={{ color }}>{isNaN(num) ? value : animated}</div>
      <div className="pcm-metric-label">{label}</div>
    </div>
  )
}

/* ============================================================
   LOADING SKELETON
   ============================================================ */
function SkeletonGrid() {
  return (
    <div style={{ padding: 'var(--pcm-space-xl)', maxWidth: 1200, margin: '0 auto' }}>
      <div className="pcm-skeleton pcm-skeleton-title" style={{ width: 200, marginBottom: 24 }} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 16, marginBottom: 24 }}>
        {[1, 2, 3, 4].map(i => <div key={i} className="pcm-skeleton pcm-skeleton-metric" />)}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
        <div className="pcm-skeleton pcm-skeleton-card" style={{ height: 280 }} />
        <div className="pcm-skeleton pcm-skeleton-card" style={{ height: 280 }} />
      </div>
    </div>
  )
}

/* ============================================================
   REPORT DETAIL MODAL (with PDF Preview)
   ============================================================ */
function ReportModal({ report, onClose, addToast }: { report: Report; onClose: () => void; addToast: (type: Toast['type'], msg: string) => void }) {
  let parsed: any = null
  try { parsed = report.input_json ? JSON.parse(report.input_json) : null } catch {}

  const [pdfLoading, setPdfLoading] = useState(false)
  const pdfUrlRef = useRef<string | null>(null)
  const [pdfUrl, setPdfUrl] = useState<string | null>(null)
  const [pdfError, setPdfError] = useState<string | null>(null)
  const [showPdf, setShowPdf] = useState(false)

  const loadPdf = async () => {
    if (pdfUrl) { setShowPdf(true); return }
    setPdfLoading(true); setPdfError(null)
    try {
      const res = await fetch('/api/generate', { method: 'POST', headers: apiHeaders, body: report.input_json })
      if (res.ok) {
        const blob = await res.blob()
        if (pdfUrlRef.current) URL.revokeObjectURL(pdfUrlRef.current)
        const url = URL.createObjectURL(blob)
        pdfUrlRef.current = url
        setPdfUrl(url)
        setShowPdf(true)
      } else {
        setPdfError('Failed to generate PDF preview')
        addToast('error', 'PDF preview failed')
      }
    } catch { setPdfError('Network error'); addToast('error', 'PDF preview failed') }
    setPdfLoading(false)
  }

  const downloadPdf = async () => {
    try {
      const res = await fetch('/api/generate', { method: 'POST', headers: apiHeaders, body: report.input_json })
      if (res.ok) {
        const blob = await res.blob()
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a'); a.href = url; a.download = `${report.report_id}.pdf`; a.click()
        URL.revokeObjectURL(url)
        addToast('success', 'PDF downloaded')
      }
    } catch { addToast('error', 'Download failed') }
  }

  useEffect(() => {
    return () => { if (pdfUrlRef.current) URL.revokeObjectURL(pdfUrlRef.current) }
  }, [])

  const fields = [
    ['Report ID', report.report_id], ['Asset', report.asset_name], ['Location', report.location],
    ['Classification', report.classification], ['Risk Score', report.risk_score],
    ['Health Index', report.health_index], ['Remaining Life', report.remaining_life],
    ['Confidence', report.confidence + '%'], ['ISO Category', report.iso_category],
    ['Generated', report.generated_at?.slice(0, 19)], ['Document Hash', report.doc_hash],
  ]

  return (
    <div className="pcm-modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="pcm-modal pcm-modal-wide" onClick={e => e.stopPropagation()}>
        <div className="pcm-modal-header">
          <h3>Report Details</h3>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="pcm-btn pcm-btn-outline pcm-btn-sm" onClick={loadPdf} disabled={pdfLoading}>
              {pdfLoading ? '⏳ Loading...' : '📄 Preview PDF'}
            </button>
            <button className="pcm-btn pcm-btn-primary pcm-btn-sm" onClick={downloadPdf}>📥 Download</button>
            <button className="pcm-modal-close" onClick={onClose} aria-label="Close">&times;</button>
          </div>
        </div>
        <div className="pcm-modal-body">
          {showPdf ? (
            <div className="pcm-pdf-preview">
              {pdfError ? (
                <div style={{ textAlign: 'center', padding: 40, color: 'var(--pcm-color-danger)' }}>
                  <div style={{ fontSize: 36, marginBottom: 12 }}>⚠️</div>
                  <p>{pdfError}</p>
                  <button className="pcm-btn pcm-btn-outline pcm-btn-sm" onClick={() => { setShowPdf(false); setPdfUrl(null) }} style={{ marginTop: 12 }}>Show Details Instead</button>
                </div>
              ) : (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 8 }}>
                    <button className="pcm-btn pcm-btn-outline pcm-btn-sm" onClick={() => setShowPdf(false)}>← Back to Details</button>
                  </div>
                  <iframe src={pdfUrl || undefined} title="PDF Preview" style={{ width: '100%', height: '70vh', border: '1px solid var(--pcm-border-default)', borderRadius: 'var(--pcm-radius-md)' }} />
                </div>
              )}
            </div>
          ) : (
            <div className="pcm-modal-details">
              <div className="pcm-modal-fields-grid">
                {fields.map(([label, value]) => (
                  <div key={label} className="pcm-modal-field">
                    <div className="pcm-label">{label}</div>
                    <div className="pcm-modal-field-value">{String(value)}</div>
                  </div>
                ))}
              </div>
              {parsed?.materials?.length > 0 && (
                <>
                  <div className="pcm-label" style={{ marginTop: 20 }}>Materials</div>
                  <div className="pcm-materials-grid">
                    {parsed.materials.map((m: any, i: number) => (
                      <div key={i} className="pcm-material-card">
                        <div style={{ fontWeight: 600, color: 'var(--pcm-text-primary)' }}>{m.name}</div>
                        <div style={{ fontSize: 12, color: 'var(--pcm-text-muted)', marginTop: 2 }}>{m.role}</div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
                          <span className={badgeClass(m.susceptibility)}>{m.susceptibility}</span>
                          <span style={{ fontSize: 12, color: 'var(--pcm-text-tertiary)' }}>{m.rate} mm/yr</span>
                        </div>
                        <div className="pcm-progress" style={{ marginTop: 8 }}>
                          <div className={`pcm-progress-bar ${m.susceptibility === 'HIGH' ? 'danger' : m.susceptibility === 'MODERATE' ? 'warning' : 'success'}`} style={{ width: `${m.contribution}%` }} />
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--pcm-text-muted)', marginTop: 4 }}>Contribution: {m.contribution}%</div>
                      </div>
                    ))}
                  </div>
                </>
              )}
              {parsed?.key_findings?.length > 0 && (
                <>
                  <div className="pcm-label" style={{ marginTop: 20 }}>Key Findings</div>
                  <div style={{ background: 'var(--pcm-bg-input)', borderRadius: 'var(--pcm-radius-md)', padding: 16 }}>
                    {parsed.key_findings.map((f: string, i: number) => (
                      <div key={i} style={{ padding: '6px 0', borderBottom: i < parsed.key_findings.length - 1 ? '1px solid var(--pcm-border-subtle)' : 'none', fontSize: 13, color: 'var(--pcm-text-tertiary)', display: 'flex', gap: 8 }}>
                        <span style={{ color: 'var(--pcm-brand-accent)', fontWeight: 600, minWidth: 20 }}>{i + 1}.</span>
                        <span>{f}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
              {parsed?.recommendations?.length > 0 && (
                <>
                  <div className="pcm-label" style={{ marginTop: 20 }}>Recommendations</div>
                  <div style={{ background: 'var(--pcm-bg-input)', borderRadius: 'var(--pcm-radius-md)', padding: 16 }}>
                    {parsed.recommendations.map((rec: any, i: number) => (
                      <div key={i} style={{ padding: '8px 0', borderBottom: i < parsed.recommendations.length - 1 ? '1px solid var(--pcm-border-subtle)' : 'none', fontSize: 13 }}>
                        <div style={{ color: 'var(--pcm-brand-accent)', fontWeight: 600, fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.5 }}>{rec.priority}</div>
                        <div style={{ color: 'var(--pcm-text-tertiary)', marginTop: 2 }}>{rec.text}</div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

/* ============================================================
   HEADER (with mobile hamburger)
   ============================================================ */
function Header({ tab, setTab, onToggleTheme, theme, user, onLogout }: { tab: string; setTab: (t: string) => void; onToggleTheme: () => void; theme: string; user?: any; onLogout?: () => void }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const handleNav = (t: string) => { setTab(t); setMobileOpen(false) }

  return (
    <>
      <header className="pcm-header" role="banner">
        <div className="pcm-header-brand">
          <div className="pcm-header-logo" aria-hidden="true">PCM</div>
          <span className="pcm-header-title">Predictive Corrosion Modeling</span>
        </div>
        <nav className="pcm-header-nav" role="navigation" aria-label="Main navigation">
          {['dashboard', 'generate', 'history', 'sensors', 'email', 'metrics'].map(t => (
            <button key={t} onClick={() => setTab(t)} className={tab === t ? 'active' : ''} aria-current={tab === t ? 'page' : undefined}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </nav>
        {user && <span style={{ fontSize: 12, color: 'var(--pcm-text-muted)', marginRight: 8 }}>{user.email}</span>}
        <span className="pcm-header-engine">GIFIP v3.2</span>
        <button className="pcm-theme-toggle" data-theme-toggle onClick={onToggleTheme} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}>
          <span className="theme-icon">{theme === 'dark' ? '☀️' : '🌙'}</span>
        </button>
        {onLogout && <button className="pcm-btn pcm-btn-outline pcm-btn-sm" onClick={onLogout} style={{ marginLeft: 8, fontSize: 11 }}>Sign Out</button>}
        <button className={`pcm-hamburger ${mobileOpen ? 'open' : ''}`} onClick={() => setMobileOpen(!mobileOpen)} aria-label="Toggle menu" aria-expanded={mobileOpen}>
          <span /><span /><span />
        </button>
      </header>
      {mobileOpen && (
        <div className="pcm-mobile-nav open" onClick={() => setMobileOpen(false)}>
          <div className="pcm-mobile-nav-panel" onClick={e => e.stopPropagation()}>
            {['dashboard', 'generate', 'history', 'sensors', 'email', 'metrics'].map(t => (
              <button key={t} onClick={() => handleNav(t)} className={tab === t ? 'active' : ''}>
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  )
}

/* ============================================================
   DASHBOARD TAB
   ============================================================ */
function DashboardTab({ addToast }: { addToast: (type: Toast['type'], msg: string) => void }) {
  const [stats, setStats] = useState<any>(null)
  const [reports, setReports] = useState<Report[]>([])
  const [wsData, setWsData] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const { connected: wsConnected } = useReconnectingWS('ws://' + location.host + '/ws?api_key=' + API_KEY, (data) => {
    setWsData(prev => [data, ...prev].slice(0, 50))
    if (data.type === 'report_generated') addToast('success', `Report generated: ${data.asset || data.report_id}`)
  })

  useEffect(() => {
    let alive = true
    Promise.allSettled([api<any>('/api/stats'), api<any>('/api/reports?page_size=10')])
      .then(([s, r]) => {
        if (!alive) return
        setStats(s.status === 'fulfilled' ? s.value : null)
        setReports(r.status === 'fulfilled' ? (r.value?.reports || []) : [])
        setLoading(false)
      })
      .catch((e) => { if (alive) { setError(e.message); setLoading(false) } })
    return () => { alive = false }
  }, [])

  if (loading) return <SkeletonGrid />
  if (error) return (
    <div style={{ padding: 40, textAlign: 'center', color: 'var(--pcm-color-danger)' }} className="pcm-animate-fade-in">
      <div style={{ fontSize: 48, marginBottom: 16 }}>⚠️</div>
      <div style={{ fontSize: 16, fontWeight: 600 }}>Failed to load dashboard</div>
      <div style={{ fontSize: 13, color: 'var(--pcm-text-muted)', marginTop: 8 }}>{error}</div>
      <button className="pcm-btn pcm-btn-outline" style={{ marginTop: 16 }} onClick={() => { setLoading(true); setError(null); window.location.reload() }}>Retry</button>
    </div>
  )

  return (
    <div style={{ padding: 'var(--pcm-space-xl)', maxWidth: 1200, margin: '0 auto' }} className="pcm-tab-content">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h2 style={{ color: 'var(--pcm-brand-accent)' }}>Mission Telemetry</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: wsConnected ? 'var(--pcm-color-success)' : 'var(--pcm-color-warning)' }}>
          <span className={`pcm-live-dot ${wsConnected ? '' : 'danger'}`}></span>
          {wsConnected ? 'Live' : 'Reconnecting...'}
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 16, marginBottom: 24 }} className="pcm-stagger">
        <AnimatedMetric value={stats?.total_reports || 0} label="Total Reports" color="var(--pcm-brand-accent)" />
        <AnimatedMetric value={stats?.avg_risk || 0} label="Avg Risk Score" color="var(--pcm-color-danger)" />
        <AnimatedMetric value={wsData.length} label="Live Events" color="var(--pcm-color-success)" />
        <AnimatedMetric value={Object.keys(stats?.by_class || {}).length} label="Classifications" color="var(--pcm-color-info)" />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
        <div className="pcm-card">
          <div className="pcm-card-header"><div className="pcm-card-title">Recent Reports</div></div>
          {reports.map((r) => (
            <div key={r.id} className="pcm-ws-item" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--pcm-border-subtle)' }}>
              <div>
                <span style={{ color: 'var(--pcm-text-primary)', fontWeight: 600 }}>{r.asset_name}</span><br />
                <span style={{ color: 'var(--pcm-text-muted)', fontSize: 12 }}>{r.location}</span>
              </div>
              <div style={{ textAlign: 'right' }}>
                <span className={badgeClass(r.classification)}>{r.classification}</span><br />
                <span style={{ color: 'var(--pcm-text-muted)', fontSize: 11 }}>{r.generated_at?.slice(0, 10)}</span>
              </div>
            </div>
          ))}
          {reports.length === 0 && <p style={{ color: 'var(--pcm-text-muted)', textAlign: 'center', padding: 24 }}>No reports yet</p>}
        </div>
        <div className="pcm-card">
          <div className="pcm-card-header">
            <div className="pcm-card-title">Live Feed <span className="pcm-live-dot" style={{ marginLeft: 8 }}></span></div>
          </div>
          <div style={{ maxHeight: 300, overflow: 'auto' }}>
            {wsData.map((d, i) => (
              <div key={i} className="pcm-ws-item" style={{ padding: '8px 4px', borderBottom: '1px solid var(--pcm-border-subtle)', fontSize: 12 }}>
                <span style={{ color: 'var(--pcm-brand-accent)', fontWeight: 600 }}>{d.type}</span>{' '}
                <span style={{ color: 'var(--pcm-text-tertiary)' }}>{d.report_id || d.sensor_id || ''}</span>{' '}
                <span style={{ color: 'var(--pcm-text-muted)' }}>{d.asset || d.value || ''}</span>
              </div>
            ))}
            {wsData.length === 0 && <p style={{ color: 'var(--pcm-text-muted)', textAlign: 'center', padding: 24 }}>Waiting for data...</p>}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ============================================================
   GENERATE TAB
   ============================================================ */
function GenerateTab({ addToast }: { addToast: (type: Toast['type'], msg: string) => void }) {
  const [form, setForm] = useState({
    asset: '', location: '', classification: 'MODERATE', risk_score: 50,
    health_index: 60, remaining_life: '10 years', confidence: 80,
    iso_category: 'C4', annual_rate: 0.05, dry_rate: 0.03, monsoon_rate: 0.07
  })
  const [materials] = useState([{ name: 'Carbon Steel', role: 'Structure', susceptibility: 'HIGH', rate: 0.05, contribution: 50, risk: 70 }])
  const [envParams] = useState([{ param: 'Temperature', value: '25 C', range: '15-35 C', impact: 'MODERATE' }])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const generate = async () => {
    setLoading(true); setError(null); setSuccess(false)
    try {
      const res = await fetch('/api/generate', { method: 'POST', headers: apiHeaders, body: JSON.stringify({ ...form, materials, environment: envParams, recent: [] }) })
      if (res.ok) {
        const blob = await res.blob()
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a'); a.href = url; a.download = (form.asset || 'report') + '.pdf'; a.click()
        URL.revokeObjectURL(url)
        setSuccess(true); addToast('success', `Report generated for ${form.asset}`)
        setTimeout(() => setSuccess(false), 3000)
      } else {
        const err = await res.json().catch(() => ({ detail: res.statusText }))
        setError(err.detail || 'Failed'); addToast('error', err.detail || 'Failed')
      }
    } catch (e: any) { setError(e.message); addToast('error', e.message) }
    setLoading(false)
  }

  const field = (label: string, name: string, opts?: { type?: string; step?: string; placeholder?: string }) => (
    <div><label className="pcm-label">{label}</label>
      <input type={opts?.type || 'text'} step={opts?.step} className="pcm-input" value={(form as any)[name]} placeholder={opts?.placeholder}
        onChange={e => setForm({ ...form, [name]: opts?.type === 'number' ? +e.target.value : e.target.value })} /></div>
  )

  return (
    <div style={{ padding: 'var(--pcm-space-xl)', maxWidth: 900, margin: '0 auto' }} className="pcm-tab-content">
      <h2 style={{ color: 'var(--pcm-brand-accent)', marginBottom: 16 }}>Generate Report</h2>
      <div className="pcm-card">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 16 }} className="pcm-stagger">
          {field('Asset Name', 'asset', { placeholder: 'High-Rise Tower' })}
          {field('Location', 'location', { placeholder: 'Mumbai, India' })}
          <div><label className="pcm-label">Classification</label>
            <select className="pcm-input" value={form.classification} onChange={e => setForm({ ...form, classification: e.target.value })}>
              <option>LOW</option><option>MODERATE</option><option>HIGH</option><option>CRITICAL</option></select></div>
          <div><label className="pcm-label">ISO Category</label>
            <select className="pcm-input" value={form.iso_category} onChange={e => setForm({ ...form, iso_category: e.target.value })}>
              <option>C1</option><option>C2</option><option>C3</option><option>C4</option><option>C5</option><option>CX</option></select></div>
          {field('Risk Score', 'risk_score', { type: 'number' })}
          {field('Health Index', 'health_index', { type: 'number' })}
          {field('Remaining Life', 'remaining_life', { placeholder: '10 years' })}
          {field('Confidence (%)', 'confidence', { type: 'number' })}
          {field('Annual Rate', 'annual_rate', { type: 'number', step: '0.001' })}
          {field('Dry Rate', 'dry_rate', { type: 'number', step: '0.001' })}
        </div>
        {error && <div className="pcm-badge pcm-badge-critical" style={{ display: 'block', padding: '10px 14px', marginBottom: 12 }}>{error}</div>}
        {success && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', marginBottom: 12, background: 'var(--pcm-badge-low-bg)', border: '1px solid rgba(40,167,69,0.25)', borderRadius: 'var(--pcm-radius-md)', animation: 'pcm-pop-in 0.4s ease-out' }}>
            <span className="pcm-success-check" style={{ width: 24, height: 24, fontSize: 14 }}>✓</span>
            <span style={{ color: 'var(--pcm-color-success)', fontWeight: 600, fontSize: 13 }}>Report generated and downloaded!</span>
          </div>
        )}
        <button className={`pcm-btn pcm-btn-primary pcm-btn-lg ${loading ? 'loading' : ''}`} onClick={generate} disabled={loading || !form.asset || !form.location}>
          {loading ? 'Generating...' : 'Generate PDF Report'}
        </button>
      </div>
    </div>
  )
}

/* ============================================================
   HISTORY TAB
   ============================================================ */
function HistoryTab({ addToast }: { addToast: (type: Toast['type'], msg: string) => void }) {
  const [reports, setReports] = useState<Report[]>([])
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [detailReport, setDetailReport] = useState<Report | null>(null)

  useEffect(() => {
    setLoading(true); setError(null)
    api<any>('/api/reports?page=' + page + '&page_size=15')
      .then(d => { setReports(d.reports || []); setTotal(d.total || 0); setLoading(false) })
      .catch(e => { setError(e.message); setLoading(false) })
  }, [page])

  const filtered = useMemo(() => {
    if (!search.trim()) return reports
    const q = search.toLowerCase()
    return reports.filter(r =>
      r.asset_name?.toLowerCase().includes(q) || r.location?.toLowerCase().includes(q) ||
      r.classification?.toLowerCase().includes(q) || r.report_id?.toLowerCase().includes(q)
    )
  }, [reports, search])

  const exportCSV = () => {
    const headers = ['Report ID', 'Asset', 'Location', 'Classification', 'Risk Score', 'Health Index', 'Confidence', 'ISO', 'Remaining Life', 'Generated']
    const rows = reports.map(r => [r.report_id, r.asset_name, r.location, r.classification, r.risk_score, r.health_index, r.confidence, r.iso_category, r.remaining_life, r.generated_at?.slice(0, 16)])
    const csv = [headers, ...rows].map(row => row.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a'); a.href = url; a.download = `reports_export_${Date.now()}.csv`; a.click()
    URL.revokeObjectURL(url)
    addToast('success', `Exported ${reports.length} reports to CSV`)
  }

  const del = async (rid: string) => {
    if (!confirm('Delete this report?')) return
    setDeleting(rid)
    try {
      await fetch('/api/reports/' + rid, { method: 'DELETE', headers: apiHeaders })
      setReports(reports.filter(r => r.report_id !== rid))
      setTotal(t => t - 1)
      addToast('success', 'Report deleted')
    } catch { addToast('error', 'Failed to delete') }
    setDeleting(null)
  }

  const totalPages = Math.ceil(total / 15) || 1
  const swipeRef = useSwipe(
    useCallback(() => { if (page < totalPages) setPage(p => p + 1) }, [page, totalPages]),
    useCallback(() => { if (page > 1) setPage(p => p - 1) }, [page])
  )

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement || e.target instanceof HTMLButtonElement) return
      if (e.key === 'ArrowLeft' && page > 1) setPage(p => p - 1)
      if (e.key === 'ArrowRight' && page < totalPages) setPage(p => p + 1)
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [page, totalPages])

  return (
    <div style={{ padding: 'var(--pcm-space-xl)', maxWidth: 1100, margin: '0 auto' }} className="pcm-tab-content">
      {detailReport && <ReportModal report={detailReport} onClose={() => setDetailReport(null)} addToast={addToast} />}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
        <h2 style={{ color: 'var(--pcm-brand-accent)' }}>Report History ({total})</h2>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <div className="pcm-search">
            <span className="pcm-search-icon">🔍</span>
            <input className="pcm-input" placeholder="Search reports..." value={search} onChange={e => setSearch(e.target.value)} style={{ width: 200 }} />
          </div>
          <button className="pcm-btn pcm-btn-outline pcm-btn-sm" onClick={exportCSV} disabled={reports.length === 0}>📥 Export CSV</button>
        </div>
      </div>
      {error && <div className="pcm-badge pcm-badge-critical" style={{ display: 'block', padding: '10px 14px', marginBottom: 12 }}>{error}</div>}
      <div className="pcm-card pcm-card-table" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table className="pcm-table">
            <thead><tr>{['Report ID', 'Asset', 'Location', 'Classification', 'Risk', 'Confidence', 'Date', 'Actions'].map(h => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>
              {loading && [1, 2, 3, 4, 5].map(i => (
                <tr key={`skel-${i}`}>{[1, 2, 3, 4, 5, 6, 7, 8].map(j => <td key={j}><div className="pcm-skeleton pcm-skeleton-text" style={{ width: '80%' }} /></td>)}</tr>
              ))}
              {!loading && filtered.map(r => (
                <tr key={r.id} style={{ cursor: 'pointer' }} onClick={() => setDetailReport(r)}>
                  <td style={{ fontFamily: 'var(--pcm-font-mono)', fontSize: 11 }}>{r.report_id}</td>
                  <td>{r.asset_name}</td><td>{r.location}</td>
                  <td><span className={badgeClass(r.classification)}>{r.classification}</span></td>
                  <td style={{ color: riskColor(r.classification), fontWeight: 600 }}>{r.risk_score}</td>
                  <td>{r.confidence}%</td><td>{r.generated_at?.slice(0, 10)}</td>
                  <td onClick={e => e.stopPropagation()}>
                    <button className={`pcm-btn pcm-btn-danger pcm-btn-sm ${deleting === r.report_id ? 'loading' : ''}`} onClick={() => del(r.report_id)} disabled={deleting === r.report_id}>
                      {deleting === r.report_id ? '...' : 'Delete'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!loading && filtered.length === 0 && <p style={{ color: 'var(--pcm-text-muted)', textAlign: 'center', padding: 40 }}>{search ? 'No matching reports' : 'No reports found'}</p>}
      </div>
      <div className="pcm-mobile-cards">
        {!loading && filtered.map(r => (
          <div key={r.id} className="pcm-mobile-report-card" onClick={() => setDetailReport(r)}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
              <div><div style={{ fontWeight: 600, color: 'var(--pcm-text-primary)', fontSize: 14 }}>{r.asset_name}</div><div style={{ fontSize: 12, color: 'var(--pcm-text-muted)' }}>{r.location}</div></div>
              <span className={badgeClass(r.classification)}>{r.classification}</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, fontSize: 12 }}>
              <div><span style={{ color: 'var(--pcm-text-muted)' }}>Risk:</span> <span style={{ color: riskColor(r.classification), fontWeight: 600 }}>{r.risk_score}</span></div>
              <div><span style={{ color: 'var(--pcm-text-muted)' }}>Conf:</span> <span style={{ color: 'var(--pcm-text-primary)' }}>{r.confidence}%</span></div>
              <div><span style={{ color: 'var(--pcm-text-muted)' }}>Date:</span> <span style={{ color: 'var(--pcm-text-primary)' }}>{r.generated_at?.slice(0, 10)}</span></div>
            </div>
            <div style={{ fontSize: 11, color: 'var(--pcm-text-muted)', marginTop: 8, fontFamily: 'var(--pcm-font-mono)' }}>{r.report_id}</div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }} onClick={e => e.stopPropagation()}>
              <button className={`pcm-btn pcm-btn-danger pcm-btn-sm ${deleting === r.report_id ? 'loading' : ''}`} onClick={() => del(r.report_id)} disabled={deleting === r.report_id}>
                {deleting === r.report_id ? '...' : 'Delete'}
              </button>
            </div>
          </div>
        ))}
      </div>
      <div ref={swipeRef} className="pcm-pagination">
        <button className="pcm-btn pcm-btn-outline pcm-btn-sm pcm-pagination-btn" onClick={() => setPage(Math.max(1, page - 1))} disabled={page <= 1}>← Prev</button>
        <div className="pcm-pagination-pages">
          {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
            let pageNum: number
            if (totalPages <= 7) pageNum = i + 1
            else if (page <= 4) pageNum = i + 1
            else if (page >= totalPages - 3) pageNum = totalPages - 6 + i
            else pageNum = page - 3 + i
            return (
              <button key={pageNum} className={`pcm-pagination-page ${page === pageNum ? 'active' : ''}`} onClick={() => setPage(pageNum)} aria-label={`Page ${pageNum}`} aria-current={page === pageNum ? 'page' : undefined}>
                {pageNum}
              </button>
            )
          })}
        </div>
        <button className="pcm-btn pcm-btn-outline pcm-btn-sm pcm-pagination-btn" onClick={() => setPage(page + 1)} disabled={page >= totalPages}>Next →</button>
      </div>
      <div className="pcm-swipe-hint" aria-hidden="true">← Swipe to paginate →</div>
    </div>
  )
}

/* ============================================================
   SENSOR CHART
   ============================================================ */
function SensorChart({ readings }: { readings: SensorReading[] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || readings.length === 0) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const dpr = window.devicePixelRatio || 1
    const rect = canvas.getBoundingClientRect()
    canvas.width = rect.width * dpr; canvas.height = rect.height * dpr
    ctx.scale(dpr, dpr)
    const w = rect.width, h = rect.height
    const pad = { top: 20, right: 16, bottom: 24, left: 40 }
    const cw = w - pad.left - pad.right, ch = h - pad.top - pad.bottom
    const data = readings.slice(0, 30).reverse()
    const vals = data.map(r => r.value)
    const min = Math.min(...vals) * 0.9, max = Math.max(...vals) * 1.1 || 100
    ctx.clearRect(0, 0, w, h)
    ctx.strokeStyle = 'rgba(128,128,128,0.15)'; ctx.lineWidth = 0.5
    for (let i = 0; i <= 4; i++) {
      const y = pad.top + (ch / 4) * i
      ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(w - pad.right, y); ctx.stroke()
      ctx.fillStyle = 'rgba(128,128,128,0.5)'; ctx.font = '10px sans-serif'; ctx.textAlign = 'right'
      ctx.fillText((max - (max - min) * (i / 4)).toFixed(1), pad.left - 6, y + 3)
    }
    if (data.length < 2) return
    ctx.beginPath()
    ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--pcm-brand-accent').trim() || '#c9a227'
    ctx.lineWidth = 2; ctx.lineJoin = 'round'
    data.forEach((r, i) => {
      const x = pad.left + (i / (data.length - 1)) * cw
      const y = pad.top + ch - ((r.value - min) / (max - min)) * ch
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y)
    })
    ctx.stroke()
    const gradient = ctx.createLinearGradient(0, pad.top, 0, h - pad.bottom)
    gradient.addColorStop(0, 'rgba(201,162,39,0.3)'); gradient.addColorStop(1, 'rgba(201,162,39,0.0)')
    ctx.lineTo(pad.left + cw, h - pad.bottom); ctx.lineTo(pad.left, h - pad.bottom); ctx.closePath()
    ctx.fillStyle = gradient; ctx.fill()
    data.forEach((r, i) => {
      const x = pad.left + (i / (data.length - 1)) * cw
      const y = pad.top + ch - ((r.value - min) / (max - min)) * ch
      ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fillStyle = '#c9a227'; ctx.fill()
    })
  }, [readings])
  return (<div className="pcm-chart-container"><canvas ref={canvasRef} style={{ width: '100%', height: '100%' }} /></div>)
}

/* ============================================================
   SENSORS TAB
   ============================================================ */
function SensorsTab({ addToast }: { addToast: (type: Toast['type'], msg: string) => void }) {
  const [readings, setReadings] = useState<SensorReading[]>([])
  const [form, setForm] = useState({ sensor_id: 'temp-001', sensor_type: 'temperature', value: 25, unit: 'C', location: 'Mumbai' })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)

  useReconnectingWS('ws://' + location.host + '/ws/sensors?api_key=' + API_KEY, (data) => {
    if (data.type === 'sensor_data') setReadings(prev => [data, ...prev].slice(0, 100))
  })

  useEffect(() => {
    (api('/api/sensors?limit=50') as Promise<SensorReading[]>).then(r => { setReadings(r || []); setLoading(false) }).catch(e => { setError(e.message); setLoading(false) })
  }, [])

  const ingest = async () => {
    setSending(true)
    try {
      await fetch('/api/sensor', { method: 'POST', headers: apiHeaders, body: JSON.stringify(form) })
      addToast('success', `Sent: ${form.sensor_type} = ${form.value} ${form.unit}`)
    } catch (e: any) { addToast('error', e.message) }
    setSending(false)
  }

  return (
    <div style={{ padding: 'var(--pcm-space-xl)', maxWidth: 1000, margin: '0 auto' }} className="pcm-tab-content">
      <h2 style={{ color: 'var(--pcm-brand-accent)', marginBottom: 16 }}>Sensor Data</h2>
      {error && <div className="pcm-badge pcm-badge-critical" style={{ display: 'block', padding: '10px 14px', marginBottom: 12 }}>{error}</div>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
        <div className="pcm-card">
          <div className="pcm-card-header"><div className="pcm-card-title">Ingest Reading</div></div>
          <div style={{ display: 'grid', gap: 10 }}>
            <div><label className="pcm-label">Sensor ID</label><input className="pcm-input" value={form.sensor_id} onChange={e => setForm({ ...form, sensor_id: e.target.value })} /></div>
            <div><label className="pcm-label">Type</label>
              <select className="pcm-input" value={form.sensor_type} onChange={e => setForm({ ...form, sensor_type: e.target.value })}>
                <option>temperature</option><option>humidity</option><option>chloride</option><option>ph</option><option>so2</option></select></div>
            <div><label className="pcm-label">Value</label><input type="number" step="0.1" className="pcm-input" value={form.value} onChange={e => setForm({ ...form, value: +e.target.value })} /></div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <div><label className="pcm-label">Unit</label><input className="pcm-input" value={form.unit} onChange={e => setForm({ ...form, unit: e.target.value })} /></div>
              <div><label className="pcm-label">Location</label><input className="pcm-input" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} /></div>
            </div>
            <button className={`pcm-btn pcm-btn-primary ${sending ? 'loading' : ''}`} onClick={ingest} disabled={sending}>{sending ? 'Sending...' : 'Send Reading'}</button>
          </div>
        </div>
        <div className="pcm-card">
          <div className="pcm-card-header">
            <div className="pcm-card-title">Live Chart <span className="pcm-badge pcm-badge-low" style={{ marginLeft: 8 }}>{readings.length}</span></div>
          </div>
          <SensorChart readings={readings} />
          <div style={{ maxHeight: 200, overflow: 'auto', marginTop: 12 }}>
            {readings.slice(0, 10).map((r, i) => (
              <div key={i} className="pcm-ws-item" style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 4px', borderBottom: '1px solid var(--pcm-border-subtle)', fontSize: 12 }}>
                <span style={{ color: 'var(--pcm-brand-accent)', fontWeight: 600, minWidth: 80 }}>{r.sensor_type}</span>
                <span style={{ color: 'var(--pcm-text-primary)', fontWeight: 600 }}>{r.value} {r.unit}</span>
                <span style={{ color: 'var(--pcm-text-muted)' }}>{r.recorded_at?.slice(11, 19)}</span>
              </div>
            ))}
            {!loading && readings.length === 0 && <p style={{ color: 'var(--pcm-text-muted)', textAlign: 'center', padding: 16 }}>No readings yet</p>}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ============================================================
   AUTH TAB
   ============================================================ */
function AuthTab({ addToast, onLogin }: { addToast: (type: Toast['type'], msg: string) => void; onLogin: (token: string, user: any) => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async () => {
    setLoading(true); setError(null)
    try {
      const url = mode === 'login' ? '/api/auth/login' : '/api/auth/register'
      const body = mode === 'login' ? { email, password } : { email, password, name }
      const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail || 'Failed')
      localStorage.setItem('pcm_token', data.token)
      localStorage.setItem('pcm_user', JSON.stringify(data.user))
      onLogin(data.token, data.user)
      addToast('success', `Welcome${data.user.name ? ', ' + data.user.name : ''}!`)
    } catch (e: any) { setError(e.message); addToast('error', e.message) }
    setLoading(false)
  }

  return (
    <div style={{ padding: 'var(--pcm-space-xl)', maxWidth: 480, margin: '0 auto' }} className="pcm-tab-content pcm-animate-fade-in">
      <div className="pcm-card" style={{ padding: 32 }}>
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div className="pcm-header-logo" style={{ width: 64, height: 64, margin: '0 auto 12px', fontSize: 24 }}>PCM</div>
          <h2 style={{ color: 'var(--pcm-brand-accent)', margin: 0 }}>{mode === 'login' ? 'Sign In' : 'Create Account'}</h2>
          <p style={{ color: 'var(--pcm-text-muted)', fontSize: 13, marginTop: 4 }}>{mode === 'login' ? 'Access your corrosion intelligence dashboard' : 'Join the predictive corrosion platform'}</p>
        </div>
        {error && <div className="pcm-badge pcm-badge-critical" style={{ display: 'block', padding: '10px 14px', marginBottom: 16 }}>{error}</div>}
        <div style={{ display: 'grid', gap: 14 }}>
          {mode === 'register' && <div><label className="pcm-label">Full Name</label><input className="pcm-input" placeholder="Dr. Engineer" value={name} onChange={e => setName(e.target.value)} /></div>}
          <div><label className="pcm-label">Email</label><input className="pcm-input" type="email" placeholder="engineer@company.com" value={email} onChange={e => setEmail(e.target.value)} /></div>
          <div><label className="pcm-label">Password</label><input className="pcm-input" type="password" placeholder="Min 6 characters" value={password} onChange={e => setPassword(e.target.value)} onKeyDown={e => e.key === 'Enter' && submit()} /></div>
          <button className={`pcm-btn pcm-btn-primary pcm-btn-lg ${loading ? 'loading' : ''}`} onClick={submit} disabled={loading || !email || !password}>
            {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </div>
        <div style={{ textAlign: 'center', marginTop: 20 }}>
          <button className="pcm-btn pcm-btn-outline" style={{ fontSize: 13 }} onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(null) }}>
            {mode === 'login' ? 'New here? Create account' : 'Already have an account? Sign in'}
          </button>
        </div>
      </div>
    </div>
  )
}

/* ============================================================
   EMAIL TAB
   ============================================================ */
function EmailTab({ addToast }: { addToast: (type: Toast['type'], msg: string) => void }) {
  const [toEmail, setToEmail] = useState('')
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [reportId, setReportId] = useState('')
  const [reports, setReports] = useState<Report[]>([])
  const [loading, setLoading] = useState(false)
  const [testResult, setTestResult] = useState<any>(null)

  useEffect(() => {
    api<any>('/api/reports?page_size=50').then(d => setReports(d.reports || [])).catch(() => {})
  }, [])

  const sendEmail = async () => {
    if (!toEmail) { addToast('error', 'Recipient email required'); return }
    setLoading(true)
    try {
      const token = localStorage.getItem('pcm_token')
      const res = await fetch('/api/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
        body: JSON.stringify({ to_email: toEmail, subject: subject || undefined, message: message || undefined, report_id: reportId || undefined })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail || 'Failed')
      addToast('success', `Email sent to ${toEmail}`)
      setToEmail(''); setSubject(''); setMessage(''); setReportId('')
    } catch (e: any) { addToast('error', e.message) }
    setLoading(false)
  }

  const testEmail = async () => {
    try {
      const token = localStorage.getItem('pcm_token')
      const res = await fetch('/api/email/test', { method: 'POST', headers: { 'Authorization': 'Bearer ' + token } })
      const data = await res.json()
      setTestResult(data)
      addToast(data.sent ? 'success' : 'warning', data.configured ? (data.sent ? 'Test email sent!' : 'SMTP connection failed') : 'SMTP not configured')
    } catch (e: any) { addToast('error', e.message) }
  }

  return (
    <div style={{ padding: 'var(--pcm-space-xl)', maxWidth: 700, margin: '0 auto' }} className="pcm-tab-content pcm-animate-fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h2 style={{ color: 'var(--pcm-brand-accent)' }}>Email Delivery</h2>
        <button className="pcm-btn pcm-btn-outline pcm-btn-sm" onClick={testEmail}>🧪 Test SMTP</button>
      </div>
      {testResult && (
        <div className="pcm-card" style={{ padding: 16, marginBottom: 16, borderLeft: `3px solid ${testResult.sent ? 'var(--pcm-color-success)' : 'var(--pcm-color-warning)'}` }}>
          <div style={{ fontSize: 13, fontWeight: 600 }}>{testResult.configured ? `SMTP: ${testResult.smtp_host}:${testResult.smtp_port}` : 'SMTP not configured'}</div>
          <div style={{ fontSize: 12, color: 'var(--pcm-text-muted)', marginTop: 4 }}>{testResult.sent ? 'Test email sent successfully' : 'Set SMTP_USERNAME and SMTP_PASSWORD in .env'}</div>
        </div>
      )}
      <div className="pcm-card" style={{ padding: 24 }}>
        <div style={{ display: 'grid', gap: 14 }}>
          <div><label className="pcm-label">Recipient Email *</label><input className="pcm-input" type="email" placeholder="recipient@company.com" value={toEmail} onChange={e => setToEmail(e.target.value)} /></div>
          <div><label className="pcm-label">Subject</label><input className="pcm-input" placeholder="Corrosion Report - Asset Name" value={subject} onChange={e => setSubject(e.target.value)} /></div>
          <div><label className="pcm-label">Attach Report</label>
            <select className="pcm-input" value={reportId} onChange={e => setReportId(e.target.value)}>
              <option value="">No attachment</option>
              {reports.map(r => <option key={r.report_id} value={r.report_id}>{r.asset_name} - {r.report_id}</option>)}
            </select>
          </div>
          <div><label className="pcm-label">Message</label><textarea className="pcm-input" rows={3} placeholder="Custom message for the email body..." value={message} onChange={e => setMessage(e.target.value)} style={{ resize: 'vertical' }} /></div>
          <button className={`pcm-btn pcm-btn-primary ${loading ? 'loading' : ''}`} onClick={sendEmail} disabled={loading || !toEmail}>{loading ? 'Sending...' : 'Send Email'}</button>
        </div>
      </div>
    </div>
  )
}

/* ============================================================
   METRICS TAB
   ============================================================ */
function MetricsTab({ addToast }: { addToast: (type: Toast['type'], msg: string) => void }) {
  const [metrics, setMetrics] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const load = () => {
      api<any>('/api/metrics').then(d => { setMetrics(d); setLoading(false) }).catch(e => { setError(e.message); setLoading(false) })
    }
    load()
    const interval = setInterval(load, 5000)
    return () => clearInterval(interval)
  }, [])

  if (loading && !metrics) return <SkeletonGrid />
  if (error) return <div style={{ padding: 40, textAlign: 'center', color: 'var(--pcm-color-danger)' }}>{error}</div>
  if (!metrics) return null

  const lat = metrics.latency || {}
  const barWidth = (val: number, max: number) => Math.min((val / max) * 100, 100)

  return (
    <div style={{ padding: 'var(--pcm-space-xl)', maxWidth: 1100, margin: '0 auto' }} className="pcm-tab-content pcm-animate-fade-in">
      <h2 style={{ color: 'var(--pcm-brand-accent)', marginBottom: 16 }}>Performance Metrics</h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 16, marginBottom: 24 }} className="pcm-stagger">
        <AnimatedMetric value={metrics.total_requests || 0} label="Total Requests" color="var(--pcm-brand-accent)" />
        <AnimatedMetric value={metrics.error_rate_pct || 0} label="Error Rate %" color="var(--pcm-color-danger)" />
        <AnimatedMetric value={metrics.requests_per_second || 0} label="Req/sec" color="var(--pcm-color-success)" />
        <AnimatedMetric value={`${Math.round(metrics.uptime_seconds || 0)}s`} label="Uptime" color="var(--pcm-color-info)" />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
        <div className="pcm-card">
          <div className="pcm-card-header"><div className="pcm-card-title">Latency Distribution</div></div>
          {[['P50', lat.p50_ms, 'var(--pcm-color-success)'], ['P95', lat.p95_ms, 'var(--pcm-color-warning)'], ['P99', lat.p99_ms, 'var(--pcm-color-danger)'], ['Max', lat.max_ms, 'var(--pcm-color-danger)']].map(([label, val, color]) => (
            <div key={String(label)} style={{ padding: '8px 0', borderBottom: '1px solid var(--pcm-border-subtle)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                <span style={{ color: 'var(--pcm-text-muted)' }}>{label}</span>
                <span style={{ color: String(color), fontWeight: 600 }}>{Number(val).toFixed(1)}ms</span>
              </div>
              <div className="pcm-progress"><div className="pcm-progress-bar" style={{ width: `${barWidth(Number(val), Math.max(lat.max_ms || 1, 1))}%`, background: String(color) }} /></div>
            </div>
          ))}
        </div>
        <div className="pcm-card">
          <div className="pcm-card-header"><div className="pcm-card-title">Top Endpoints</div></div>
          <div style={{ maxHeight: 300, overflow: 'auto' }}>
            {Object.entries(metrics.top_endpoints || {}).map(([ep, count]) => (
              <div key={ep} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 4px', borderBottom: '1px solid var(--pcm-border-subtle)', fontSize: 12 }}>
                <span style={{ color: 'var(--pcm-text-tertiary)', fontFamily: 'var(--pcm-font-mono)' }}>{ep}</span>
                <span style={{ color: 'var(--pcm-brand-accent)', fontWeight: 600 }}>{String(count)}</span>
              </div>
            ))}
            {Object.keys(metrics.top_endpoints || {}).length === 0 && <p style={{ color: 'var(--pcm-text-muted)', textAlign: 'center', padding: 24 }}>No requests yet</p>}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ============================================================
   APP ROOT
   ============================================================ */
export default function App() {
  const [tab, setTab] = useState('dashboard')
  const { theme, toggle } = useTheme()
  const { toasts, addToast, removeToast } = useToasts()
  const online = useOnlineStatus()
  const [user, setUser] = useState<any>(() => { try { return JSON.parse(localStorage.getItem('pcm_user') || 'null') } catch { return null } })
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('pcm_token'))
  const isLoggedIn = !!token && !!user

  const handleLogin = (t: string, u: any) => { setToken(t); setUser(u) }
  const handleLogout = async () => {
    const t = localStorage.getItem('pcm_token')
    if (t) { try { await fetch('/api/auth/logout', { method: 'POST', headers: { 'Authorization': 'Bearer ' + t } }) } catch {} }
    localStorage.removeItem('pcm_token'); localStorage.removeItem('pcm_user'); setToken(null); setUser(null); setTab('dashboard'); addToast('info', 'Signed out')
  }

  // Wire up auth error interceptor — on 401 from any API call, force logout
  useEffect(() => {
    setAuthErrorHandler(() => {
      setToken(null)
      setUser(null)
      setTab('dashboard')
      addToast('warning', 'Session expired — please sign in again')
    })
  }, [])

  if (!isLoggedIn) {
    return (
      <div className="pcm-app" data-theme={theme} style={{ minHeight: '100vh' }}>
        <OfflineBanner online={online} />
        <ToastContainer toasts={toasts} removeToast={removeToast} />
        <div style={{ position: 'absolute', top: 16, right: 16 }}>
          <button className="pcm-theme-toggle" data-theme-toggle onClick={toggle} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}>
            <span className="theme-icon">{theme === 'dark' ? '☀️' : '🌙'}</span>
          </button>
        </div>
        <AuthTab addToast={addToast} onLogin={handleLogin} />
      </div>
    )
  }

  return (
    <div className="pcm-app" data-theme={theme} style={{ minHeight: '100vh' }}>
      <a href="#main" className="pcm-skip-link">Skip to content</a>
      <OfflineBanner online={online} />
      <ToastContainer toasts={toasts} removeToast={removeToast} />
      <Header tab={tab} setTab={setTab} onToggleTheme={toggle} theme={theme} user={user} onLogout={handleLogout} />
      <main id="main" className="pcm-tab-content">
        <ErrorBoundary key={tab}>
          {tab === 'dashboard' && <DashboardTab addToast={addToast} />}
          {tab === 'generate' && <GenerateTab addToast={addToast} />}
          {tab === 'history' && <HistoryTab addToast={addToast} />}
          {tab === 'sensors' && <SensorsTab addToast={addToast} />}
          {tab === 'email' && <EmailTab addToast={addToast} />}
          {tab === 'metrics' && <MetricsTab addToast={addToast} />}
        </ErrorBoundary>
      </main>
    </div>
  )
}
