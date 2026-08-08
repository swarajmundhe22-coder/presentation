import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/router";
import {
  Search, ArrowRight, LayoutDashboard, Activity, Database,
  Building2, FileText, FolderKanban, Globe2, Layers,
  Compass, Cpu, Zap, Shield, BarChart3,
  MapPin, Hexagon, Scale, Lock, Eye, Cookie, AlertTriangle, RefreshCw
} from "lucide-react";

interface SearchAction {
  id: string;
  label: string;
  description?: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  keywords: string[];
  category: string;
}

const SEARCH_ACTIONS: SearchAction[] = [
  { id: "home", label: "Home", href: "/", icon: Compass, keywords: ["home", "landing", "start"], category: "Navigation" },
  { id: "dashboard", label: "Dashboard", href: "/dashboard", icon: LayoutDashboard, keywords: ["dashboard", "analytics", "overview", "kpi"], category: "Navigation" },
  { id: "simulations", label: "Simulations", href: "/simulations", icon: Activity, keywords: ["simulation", "run", "predict", "model"], category: "Engineering" },
  { id: "simulations-compare", label: "Compare Simulations", href: "/simulations/compare", icon: Layers, keywords: ["compare", "delta", "scenario", "diff"], category: "Engineering" },
  { id: "materials", label: "Materials Registry", href: "/materials", icon: Database, keywords: ["material", "alloy", "metal", "registry"], category: "Engineering" },
  { id: "infrastructure", label: "Infrastructure Assets", href: "/infrastructure", icon: Building2, keywords: ["asset", "infrastructure", "bridge", "structure"], category: "Engineering" },
  { id: "environments", label: "Environment Profiles", href: "/environments", icon: Globe2, keywords: ["environment", "profile", "chemistry", "corrosive"], category: "Engineering" },
  { id: "reports", label: "Reports", href: "/reports", icon: FileText, keywords: ["report", "pdf", "document", "export"], category: "Documents" },
  { id: "projects", label: "Projects", href: "/projects", icon: FolderKanban, keywords: ["project", "folder", "workspace"], category: "Documents" },
  { id: "intelligence", label: "Asset Intelligence Hub", href: "/intelligence", icon: Cpu, keywords: ["intelligence", "iot", "satellite", "atlas"], category: "Engineering" },
  { id: "copilot", label: "Intelligence Hub", href: "/copilot", icon: Zap, keywords: ["copilot", "intelligence", "ai", "chat", "assistant", "hub"], category: "Tools" },
  { id: "corrosion-atlas", label: "Corrosion Atlas", href: "/corrosion-atlas", icon: MapPin, keywords: ["corrosion", "atlas", "city", "severity", "iso"], category: "Engineering" },
  { id: "dossier", label: "Dossier Generation", href: "/dossier", icon: FileText, keywords: ["dossier", "generate", "document", "compliance"], category: "Documents" },
  { id: "consortium", label: "Consortium Operations", href: "/consortium", icon: Shield, keywords: ["consortium", "network", "governance"], category: "Tools" },
  { id: "billing", label: "Billing & Subscription", href: "/billing", icon: BarChart3, keywords: ["billing", "subscription", "plan", "payment"], category: "Settings" },
  { id: "admin-governance", label: "Admin — Governance", href: "/admin/governance", icon: Shield, keywords: ["admin", "governance", "rbac", "policy"], category: "Admin" },
  { id: "admin-integrations", label: "Admin — Integrations", href: "/admin/integrations", icon: Zap, keywords: ["admin", "integration", "api", "webhook"], category: "Admin" },
  { id: "expertise", label: "Expertise & Methodologies", href: "/expertise", icon: Hexagon, keywords: ["expertise", "methodology", "gifip"], category: "About" },
  { id: "credibility", label: "Credibility & Standards", href: "/credibility", icon: Shield, keywords: ["credibility", "iso", "standard", "compliance"], category: "About" },
  { id: "visualization-mission-control", label: "Mission Control (Visualization)", href: "/visualization/mission-control", icon: BarChart3, keywords: ["visualization", "mission", "control"], category: "Engineering" },
  { id: "visualization-risk-atlas", label: "Global Risk Atlas", href: "/visualization/global-risk-atlas", icon: MapPin, keywords: ["risk", "atlas", "global", "map"], category: "Engineering" },
  // Legal pages
  { id: "terms-of-service", label: "Terms of Service", href: "/terms-of-service", icon: Scale, keywords: ["terms", "service", "legal", "agreement", "tos"], category: "Legal" },
  { id: "privacy-policy", label: "Privacy Policy", href: "/privacy-policy", icon: Lock, keywords: ["privacy", "policy", "gdpr", "data", "protection"], category: "Legal" },
  { id: "ip-policy", label: "IP Policy", href: "/ip-policy", icon: Shield, keywords: ["ip", "intellectual", "property", "patent", "copyright", "trademark"], category: "Legal" },
  { id: "cookie-policy", label: "Cookie Policy", href: "/cookie-policy", icon: Cookie, keywords: ["cookie", "tracking", "consent", "analytics", "browser"], category: "Legal" },
  { id: "acceptable-use", label: "Acceptable Use Policy", href: "/acceptable-use", icon: AlertTriangle, keywords: ["acceptable", "use", "policy", "prohibited", "restrictions"], category: "Legal" },
  { id: "accessibility", label: "Accessibility Statement", href: "/accessibility", icon: Eye, keywords: ["accessibility", "wcag", "a11y", "screen reader", "disability"], category: "Legal" },
  { id: "refund-policy", label: "Refund & Cancellation", href: "/refund-policy", icon: RefreshCw, keywords: ["refund", "cancel", "subscription", "billing", "money back"], category: "Legal" },
  { id: "security-policy", label: "Security Policy", href: "/security", icon: Lock, keywords: ["security", "encryption", "soc2", "iso27001", "protection"], category: "Legal" },
];

function groupBy<T>(items: T[], keyFn: (item: T) => string): Record<string, T[]> {
  const groups: Record<string, T[]> = {};
  for (const item of items) {
    const key = keyFn(item);
    if (!groups[key]) groups[key] = [];
    groups[key].push(item);
  }
  return groups;
}

export default function SearchPalette() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const filteredActions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SEARCH_ACTIONS;
    return SEARCH_ACTIONS.filter(
      (action) =>
        action.label.toLowerCase().includes(q) ||
        action.keywords.some((kw) => kw.includes(q)) ||
        action.category.toLowerCase().includes(q)
    );
  }, [query]);

  const groupedActions = useMemo(() => groupBy(filteredActions, (a) => a.category), [filteredActions]);

  const navigate = useCallback(
    (href: string) => {
      setIsOpen(false);
      setQuery("");
      setSelectedIndex(0);
      void router.push(href);
    },
    [router]
  );

  // Flatten for keyboard navigation
  const flatActions = useMemo(
    () => Object.values(groupedActions).flat(),
    [groupedActions]
  );

  // Keyboard handler
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  // Scroll selected item into view
  useEffect(() => {
    if (!listRef.current || !isOpen) return;
    const selected = listRef.current.querySelector(`[data-index="${selectedIndex}"]`);
    if (selected) {
      selected.scrollIntoView({ block: "nearest" });
    }
  }, [selectedIndex, isOpen]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => Math.min(prev + 1, flatActions.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => Math.max(prev - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const action = flatActions[selectedIndex];
      if (action) navigate(action.href);
    }
  };

  // Render a trigger button that sits in the nav
  const trigger = (
    <button
      type="button"
      onClick={() => setIsOpen(true)}
      className="flex items-center gap-2 px-3 py-1.5 type-label rounded-full border border-white/[0.06] text-white/30 hover:text-white/70 hover:border-white/20 transition-all group btn-press"
      aria-label="Open search (Cmd+K)"
      title="Search (Cmd+K)"
    >
      <Search className="w-3.5 h-3.5" />
      <span className="hidden sm:inline">Search</span>
      <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded type-small font-mono bg-white/[0.06] text-white/20">
        ⌘K
      </kbd>
    </button>
  );

  return (
    <>
      {trigger}

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh]"
            onClick={() => setIsOpen(false)}
          >
            {/* Backdrop */}
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

            {/* Palette */}
            <motion.div
              initial={{ opacity: 0, y: -12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.96 }}
              transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-full max-w-lg mx-4"
              onClick={(e) => e.stopPropagation()}
              onKeyDown={handleKeyDown}
            >
              <div className="glass-illuminated rounded-2xl overflow-hidden shadow-2xl border-white/[0.12]">
                {/* Search input */}
                <div className="flex items-center gap-3 px-5 py-4 border-b border-white/[0.06]">
                  <Search className="w-4 h-4 text-white/30 shrink-0" />
                  <input
                    ref={inputRef}
                    type="text"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setSelectedIndex(0);
                    }}
                    placeholder="Search pages, tools, and modules..."
                    className="flex-1 bg-transparent text-sm text-white/85 placeholder:text-white/25 outline-none border-none font-body"
                    aria-label="Search"
                  />
                  <kbd className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded type-small font-mono bg-white/[0.06] text-white/25">
                    ESC
                  </kbd>
                </div>

                {/* Results */}
                <div ref={listRef} className="max-h-[40vh] overflow-y-auto py-2">
                  {filteredActions.length === 0 ? (
                    <div className="px-5 py-8 text-center">
                      <p className="type-body-sm text-white/30">No results found for &quot;{query}&quot;</p>
                      <p className="type-small text-white/20 mt-1">Try a different search term</p>
                    </div>
                  ) : (
                    Object.entries(groupedActions).map(([category, actions]) => (
                      <div key={category}>
                        <div className="px-5 py-1.5 type-meta text-white/20">{category}</div>
                        {actions.map((action) => {
                          const flatIdx = flatActions.indexOf(action);
                          const isSelected = flatIdx === selectedIndex;
                          return (
                            <button
                              key={action.id}
                              type="button"
                              data-index={flatIdx}
                              onClick={() => navigate(action.href)}
                              onMouseEnter={() => setSelectedIndex(flatIdx)}
                              className={`w-full flex items-center gap-3 px-5 py-2.5 text-left transition-all ${
                                isSelected
                                  ? "bg-accent/10 text-accent"
                                  : "text-white/60 hover:bg-white/[0.03] hover:text-white/85"
                              }`}
                            >
                              <div className={`flex items-center justify-center w-7 h-7 rounded-lg ${
                                isSelected ? "bg-accent/15 border-accent/30" : "bg-white/[0.03] border border-white/[0.06]"
                              }`}>
                                <action.icon className="w-3.5 h-3.5" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="type-body-sm font-semibold truncate">{action.label}</p>
                                {action.description && (
                                  <p className="type-small text-white/30 truncate">{action.description}</p>
                                )}
                              </div>
                              <ArrowRight className={`w-3 h-3 shrink-0 transition-opacity ${
                                isSelected ? "opacity-100" : "opacity-0"
                              }`} />
                            </button>
                          );
                        })}
                      </div>
                    ))
                  )}
                </div>

                {/* Footer hint */}
                <div className="flex items-center gap-4 px-5 py-2.5 border-t border-white/[0.04]">
                  <span className="flex items-center gap-1.5 type-small text-white/20">
                    <kbd className="px-1.5 py-0.5 rounded type-small font-mono bg-white/[0.06]">↑↓</kbd>
                    Navigate
                  </span>
                  <span className="flex items-center gap-1.5 type-small text-white/20">
                    <kbd className="px-1.5 py-0.5 rounded type-small font-mono bg-white/[0.06]">↵</kbd>
                    Open
                  </span>
                  <span className="flex items-center gap-1.5 type-small text-white/20">
                    <kbd className="px-1.5 py-0.5 rounded type-small font-mono bg-white/[0.06]">Esc</kbd>
                    Close
                  </span>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
