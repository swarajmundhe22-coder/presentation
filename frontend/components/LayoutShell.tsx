import { ReactNode, useEffect, useRef, useState, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/router";
import { motion, AnimatePresence } from "framer-motion";
import {
  Menu, X, Building2, Database, Activity,
  Compass, Cpu, ArrowRight, Zap, Shield,
  ChevronRight, Home, LayoutDashboard, FileText,
  FolderKanban, Globe2, Layers, Search, FlaskConical,
  BarChart3, MapPin, Gauge, Settings, HardHat, Thermometer,
  Radar, Radio
} from "lucide-react";
import ThemeToggle from "./ThemeToggle";
import SearchPalette from "./SearchPalette";
import { CorrosionSidebar, CorrosionHeader } from "./ui";
import type { NavItem } from "./ui";
import { useRouteCinematicTimeline } from "../hooks/useRouteCinematicTimeline";
import { useCinematicScrollChoreography } from "../hooks/useCinematicScrollChoreography";
import { getRouteTone, getRoutePage } from "../utils/cinematicRoute";
import { storageGet, storageSet, storageRemove } from "@/lib/storageKeys";
import OfflineBanner from "./ui-states/OfflineBanner";
import SessionExpiredModal from "./ui-states/SessionExpiredModal";
import SlowNetworkScreen from "./ui-states/SlowNetworkScreen";
import { useUIState } from "./ui-states/UIStateProvider";
import MobileBottomNav from "./MobileBottomNav";

type LayoutShellProps = {
  title: string;
  subtitle?: string;
  children: ReactNode;
  variant?: "home" | "app";
};

const navLinks = [
  { href: "/", label: "Home", icon: Compass },
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/simulations", label: "Simulations", icon: Activity },
  { href: "/materials", label: "Materials", icon: Database },
  { href: "/infrastructure", label: "Assets", icon: Building2 },
  { href: "/environments", label: "Profiles", icon: Globe2 },
  { href: "/reports", label: "Reports", icon: FileText },
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/simulations/compare", label: "Compare", icon: Layers },
  { href: "/design-system", label: "UI Kit", icon: FlaskConical },
  { href: "/ui-states", label: "UI States", icon: Settings },
];

function HomeNavbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const router = useRouter();
  const [hasToken, setHasToken] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setHasToken(Boolean(storageGet("token")));
    }
  }, []);

  function logout() {
    if (typeof window !== "undefined") {
      storageRemove("token");
    }
    setHasToken(false);
    void router.push("/auth/login");
  }

  return (
    <>
      <motion.header
        initial={{ y: -80 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
          scrolled
            ? "bg-[rgba(7,8,13,0.88)] backdrop-blur-2xl border-b border-white/[0.06] shadow-glass btn-press"
            : "mx-4 md:mx-8 mt-3 max-w-7xl rounded-2xl border border-white/[0.08] bg-[rgba(7,8,13,0.65)] backdrop-blur-xl"
        }`}
        style={scrolled ? {} : { marginLeft: "auto", marginRight: "auto" } as React.CSSProperties}
      >
        <div className="px-4 md:px-6">
          <div className="flex items-center justify-between h-14 md:h-16">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-3 group">
              <div className="relative w-8 h-8 flex items-center justify-center">
                <Image
                src="/brand/pcm-mark.svg"
                alt="Predictive Corrosion Modeling"
                width={32}
                height={32}
                className="w-8 h-8"
                unoptimized
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  target.style.display = 'none';
                  const fallback = target.parentElement?.querySelector('.logo-fallback') as HTMLElement;
                  if (fallback) fallback.style.display = 'flex';
                }}
              />
              <div className="logo-fallback hidden w-8 h-8 items-center justify-center rounded-lg bg-accent/15 border border-accent/30">
                <img src="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA0MDAgMTIwIiBmaWxsPSJub25lIj4NCiAgPGRlZnM+DQogICAgPGxpbmVhckdyYWRpZW50IGlkPSJwY20tcHJpbWFyeSIgeDE9IjAlIiB5MT0iMCUiIHgyPSIxMDAlIiB5Mj0iMTAwJSI+DQogICAgICA8c3RvcCBvZmZzZXQ9IjAlIiBzdG9wLWNvbG9yPSIjNmI5ZWZmIi8+DQogICAgICA8c3RvcCBvZmZzZXQ9IjUwJSIgc3RvcC1jb2xvcj0iIzhiNWNmNiIvPg0KICAgICAgPHN0b3Agb2Zmc2V0PSIxMDAlIiBzdG9wLWNvbG9yPSIjZDk0NmVmIi8+DQogICAgPC9saW5lYXJHcmFkaWVudD4NCiAgICA8bGluZWFyR3JhZGllbnQgaWQ9InBjbS1hY2NlbnQiIHgxPSIwJSIgeTE9IjAlIiB4Mj0iMTAwJSIgeTI9IjAlIj4NCiAgICAgIDxzdG9wIG9mZnNldD0iMCUiIHN0b3AtY29sb3I9IiM0M2U2ZmYiLz4NCiAgICAgIDxzdG9wIG9mZnNldD0iMTAwJSIgc3RvcC1jb2xvcj0iIzZiOWVmZiIvPg0KICAgIDwvbGluZWFyR3JhZGllbnQ+DQogICAgPGxpbmVhckdyYWRpZW50IGlkPSJwY20tZ2xvdyIgeDE9IjAlIiB5MT0iNTAlIiB4Mj0iMTAwJSIgeTI9IjUwJSI+DQogICAgICA8c3RvcCBvZmZzZXQ9IjAlIiBzdG9wLWNvbG9yPSIjNDNlNmZmIiBzdG9wLW9wYWNpdHk9IjAiLz4NCiAgICAgIDxzdG9wIG9mZnNldD0iNDAlIiBzdG9wLWNvbG9yPSIjNDNlNmZmIiBzdG9wLW9wYWNpdHk9IjAuNCIvPg0KICAgICAgPHN0b3Agb2Zmc2V0PSI2MCUiIHN0b3AtY29sb3I9IiM4YjVjZjYiIHN0b3Atb3BhY2l0eT0iMC40Ii8+DQogICAgICA8c3RvcCBvZmZzZXQ9IjEwMCUiIHN0b3AtY29sb3I9IiM4YjVjZjYiIHN0b3Atb3BhY2l0eT0iMCIvPg0KICAgIDwvbGluZWFyR3JhZGllbnQ+DQogICAgPGxpbmVhckdyYWRpZW50IGlkPSJwY20tdmVydGljYWwiIHgxPSI1MCUiIHkxPSIwJSIgeDI9IjUwJSIgeTI9IjEwMCUiPg0KICAgICAgPHN0b3Agb2Zmc2V0PSIwJSIgc3RvcC1jb2xvcj0iIzQzZTZmZiIgc3RvcC1vcGFjaXR5PSIwLjYiLz4NCiAgICAgIDxzdG9wIG9mZnNldD0iNTAlIiBzdG9wLWNvbG9yPSIjOGI1Y2Y2IiBzdG9wLW9wYWNpdHk9IjAuMyIvPg0KICAgICAgPHN0b3Agb2Zmc2V0PSIxMDAlIiBzdG9wLWNvbG9yPSIjZDk0NmVmIiBzdG9wLW9wYWNpdHk9IjAuNiIvPg0KICAgIDwvbGluZWFyR3JhZGllbnQ+DQogICAgPGZpbHRlciBpZD0iZ2xvdy1zb2Z0Ij4NCiAgICAgIDxmZUdhdXNzaWFuQmx1ciBzdGREZXZpYXRpb249IjIiIHJlc3VsdD0iYmx1ciIvPg0KICAgICAgPGZlTWVyZ2U+DQogICAgICAgIDxmZU1lcmdlTm9kZSBpbj0iYmx1ciIvPg0KICAgICAgICA8ZmVNZXJnZU5vZGUgaW49IlNvdXJjZUdyYXBoaWMiLz4NCiAgICAgIDwvZmVNZXJnZT4NCiAgICA8L2ZpbHRlcj4NCiAgICA8ZmlsdGVyIGlkPSJnbG93LXN0cm9uZyI+DQogICAgICA8ZmVHYXVzc2lhbkJsdXIgc3RkRGV2aWF0aW9uPSIzIiByZXN1bHQ9ImJsdXIiLz4NCiAgICAgIDxmZU1lcmdlPg0KICAgICAgICA8ZmVNZXJnZU5vZGUgaW49ImJsdXIiLz4NCiAgICAgICAgPGZlTWVyZ2VOb2RlIGluPSJTb3VyY2VHcmFwaGljIi8+DQogICAgICA8L2ZlTWVyZ2U+DQogICAgPC9maWx0ZXI+DQogIDwvZGVmcz4NCg0KICA8ZyBvcGFjaXR5PSIwLjA0Ij4NCiAgICA8cGF0aCBkPSJNNTUgMTUgTDc1IDggTDk1IDE1IEw5NSA1NSBROTUgNzUgNzUgODUgUTU1IDc1IDU1IDU1IFoiIGZpbGw9IndoaXRlIi8+DQogIDwvZz4NCg0KICA8ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSgxOCwgMjApIiBmaWx0ZXI9InVybCgjZ2xvdy1zb2Z0KSI+DQogICAgPHBvbHlnb24gcG9pbnRzPSIzMiwwIDYwLDE2IDYwLDQ4IDMyLDY0IDQsNDggNCwxNiINCiAgICAgICAgICAgICBmaWxsPSJub25lIiBzdHJva2U9InVybCgjcGNtLXByaW1hcnkpIiBzdHJva2Utd2lkdGg9IjIuNSIvPg0KICAgIDxwb2x5Z29uIHBvaW50cz0iMzIsMTAgNTIsMjEgNTIsNDMgMzIsNTQgMTIsNDMgMTIsMjEiDQogICAgICAgICAgICAgZmlsbD0idXJsKCNwY20tcHJpbWFyeSkiIG9wYWNpdHk9IjAuMTUiLz4NCiAgICA8cG9seWdvbiBwb2ludHM9IjMyLDE3IDQyLDMyIDMyLDQ3IDIyLDMyIg0KICAgICAgICAgICAgIGZpbGw9InVybCgjcGNtLXByaW1hcnkpIiBvcGFjaXR5PSIwLjg1IiBmaWx0ZXI9InVybCgjZ2xvdy1zdHJvbmcpIi8+DQogICAgPGVsbGlwc2UgY3g9IjMyIiBjeT0iMzIiIHJ4PSIxOCIgcnk9IjciIGZpbGw9Im5vbmUiIHN0cm9rZT0idXJsKCNwY20tYWNjZW50KSIgc3Ryb2tlLXdpZHRoPSIxIiBvcGFjaXR5PSIwLjUiIHRyYW5zZm9ybT0icm90YXRlKC0zMCAzMiAzMikiLz4NCiAgICA8ZWxsaXBzZSBjeD0iMzIiIGN5PSIzMiIgcng9IjciIHJ5PSIxOCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSJ1cmwoI3BjbS1hY2NlbnQpIiBzdHJva2Utd2lkdGg9IjEiIG9wYWNpdHk9IjAuNSIgdHJhbnNmb3JtPSJyb3RhdGUoMzAgMzIgMzIpIi8+DQogICAgPGNpcmNsZSBjeD0iMzIiIGN5PSIzIiByPSIxLjgiIGZpbGw9IiM0M2U2ZmYiIGZpbHRlcj0idXJsKCNnbG93LXNvZnQpIi8+DQogICAgPGNpcmNsZSBjeD0iNTgiIGN5PSIyMiIgcj0iMS41IiBmaWxsPSIjNmI5ZWZmIi8+DQogICAgPGNpcmNsZSBjeD0iNTgiIGN5PSI0MiIgcj0iMS41IiBmaWxsPSIjOGI1Y2Y2Ii8+DQogICAgPGNpcmNsZSBjeD0iMzIiIGN5PSI2MSIgcj0iMS44IiBmaWxsPSIjZDk0NmVmIiBmaWx0ZXI9InVybCgjZ2xvdy1zb2Z0KSIvPg0KICAgIDxjaXJjbGUgY3g9IjYiIGN5PSI0MiIgcj0iMS41IiBmaWxsPSIjOGI1Y2Y2Ii8+DQogICAgPGNpcmNsZSBjeD0iNiIgY3k9IjIyIiByPSIxLjUiIGZpbGw9IiM2YjllZmYiLz4NCiAgPC9nPg0KDQogIDxyZWN0IHg9IjkwIiB5PSI0OCIgd2lkdGg9IjI5MCIgaGVpZ2h0PSIxIiBmaWxsPSJ1cmwoI3BjbS1nbG93KSIgb3BhY2l0eT0iMC41Ii8+DQoNCiAgPHRleHQgeD0iOTIiIHk9IjQ0IiBmb250LWZhbWlseT0iJ1NGIFBybyBEaXNwbGF5JywgJ0hlbHZldGljYSBOZXVlJywgQXJpYWwsIHNhbnMtc2VyaWYiDQogICAgICAgIGZvbnQtd2VpZ2h0PSI4MDAiIGZvbnQtc2l6ZT0iMjAiIGZpbGw9IndoaXRlIiBsZXR0ZXItc3BhY2luZz0iMC4wNGVtIg0KICAgICAgICBmaWx0ZXI9InVybCgjZ2xvdy1zb2Z0KSI+DQogICAgUHJlZGljdGl2ZSBDb3Jyb3Npb24NCiAgPC90ZXh0Pg0KICA8dGV4dCB4PSI5MiIgeT0iNzAiIGZvbnQtZmFtaWx5PSInU0YgUHJvIERpc3BsYXknLCAnSGVsdmV0aWNhIE5ldWUnLCBBcmlhbCwgc2Fucy1zZXJpZiINCiAgICAgICAgZm9udC13ZWlnaHQ9IjIwMCIgZm9udC1zaXplPSIxMyIgZmlsbD0idXJsKCNwY20tYWNjZW50KSIgbGV0dGVyLXNwYWNpbmc9IjAuMTVlbSI+DQogICAgTU9ERUxJTkcNCiAgPC90ZXh0Pg0KDQogIDx0ZXh0IHg9IjkyIiB5PSI4NiIgZm9udC1mYW1pbHk9IidTRiBNb25vJywgJ0NvdXJpZXIgTmV3JywgbW9ub3NwYWNlIg0KICAgICAgICBmb250LXdlaWdodD0iNDAwIiBmb250LXNpemU9IjciIGZpbGw9InJnYmEoMjU1LDI1NSwyNTUsMC4yKSIgbGV0dGVyLXNwYWNpbmc9IjAuMDhlbSI+DQogICAgRU5HSU5FRVJFRCBDT1JST1NJT04gSU5URUxMSUdFTkNFDQogIDwvdGV4dD4NCg0KICA8bGluZSB4MT0iOTIiIHkxPSI5MyIgeDI9IjM5MCIgeTI9IjkzIiBzdHJva2U9InVybCgjcGNtLWdsb3cpIiBzdHJva2Utd2lkdGg9IjAuNSIgb3BhY2l0eT0iMC4zIi8+DQoNCiAgPHJlY3QgeD0iOTIiIHk9Ijk3IiB3aWR0aD0iNTgiIGhlaWdodD0iMTQiIHJ4PSI3IiBmaWxsPSJyZ2JhKDEwNywxNTgsMjU1LDAuMDgpIiBzdHJva2U9InJnYmEoMTA3LDE1OCwyNTUsMC4xNSkiIHN0cm9rZS13aWR0aD0iMC41Ii8+DQogIDx0ZXh0IHg9IjEyMSIgeT0iMTA3IiBmb250LWZhbWlseT0iJ1NGIE1vbm8nLCAnQ291cmllciBOZXcnLCBtb25vc3BhY2UiDQogICAgICAgIGZvbnQtd2VpZ2h0PSI1MDAiIGZvbnQtc2l6ZT0iNi41IiBmaWxsPSJyZ2JhKDEwNywxNTgsMjU1LDAuNSkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGxldHRlci1zcGFjaW5nPSIwLjA2ZW0iPg0KICAgIElTTyA5MjIzICZtaWRkb3Q7IHYzLjINCiAgPC90ZXh0Pg0KPC9zdmc+" alt="PCM" className="w-8 h-8" />
              </div>
              </div>
              <span className="type-label font-bold text-white/85">
                Predictive Corrosion Modeling
              </span>
            </Link>

            {/* Desktop nav */}
            <nav className="hidden md:flex items-center gap-1">
              {navLinks.map((link) => {
                const isActive = router.pathname === link.href || router.pathname.startsWith(`${link.href}/`);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`flex items-center gap-1.5 px-3 py-1.5 type-label transition-all rounded-full btn-press ${
                      isActive
                        ? "text-accent bg-accent/10 border border-accent/20"
                        : "text-white/40 hover:text-accent hover:bg-white/[0.04] border border-transparent"
                    }`}
                  >
                    <link.icon className="w-3 h-3" />
                    {link.label}
                  </Link>
                );
              })}
              <SearchPalette />
              <ThemeToggle />
              {hasToken ? (
                <button
                  type="button"
                  onClick={logout}
                  className="ml-2 px-4 py-1.5 bg-accent/20 text-accent type-label font-bold rounded-full hover:brightness-110 transition-all border border-accent/20"
                >
                  Logout
                </button>
              ) : (
                <Link
                  href="/auth/login"
                  className="ml-2 px-4 py-1.5 bg-accent text-white type-label font-bold rounded-full hover:brightness-110 transition-all shadow-glow-accent"
                >
                  Sign In
                </Link>
              )}
            </nav>

            {/* Mobile hamburger */}
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="md:hidden p-2 text-white/50 hover:text-white transition-colors"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </motion.header>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60]"
          >
            {/* Backdrop */}
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
            {/* Drawer panel */}
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="absolute right-0 top-0 bottom-0 w-72 max-w-[85vw] glass-illuminated rounded-l-2xl border-l border-white/[0.06] flex flex-col"
            >
              <div className="flex items-center justify-between p-5 border-b border-white/[0.04]">
                <span className="type-label font-bold text-white/60">Navigation</span>
                <button
                  onClick={() => setMobileOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-white/[0.05] transition-colors"
                >
                  <X className="w-5 h-5 text-white/40" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-2">
                {navLinks.map((link, i) => {
                  const isActive = router.pathname === link.href;
                  return (
                    <motion.a
                      key={link.href}
                      href={link.href}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.06 }}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-3 p-3.5 rounded-xl transition-all ${
                        isActive
                          ? "bg-accent/10 border border-accent/20 text-accent"
                          : "text-white/60 hover:bg-white/[0.03] hover:text-white border border-transparent"
                      }`}
                    >
                      <link.icon className="w-4 h-4" />
                      <span className="type-body-sm font-semibold">{link.label}</span>
                      <ArrowRight className={`w-3.5 h-3.5 ml-auto transition-opacity ${isActive ? "opacity-100" : "opacity-0"}`} />
                    </motion.a>
                  );
                })}
              </div>
              <div className="p-4 border-t border-white/[0.04]">
                {hasToken ? (
                  <button
                    onClick={logout}
                    className="w-full py-2.5 rounded-xl border border-white/[0.06] text-white/50 type-small hover:text-accent hover:border-accent/30 transition-all"
                  >
                    Sign Out
                  </button>
                ) : (
                  <Link
                    href="/auth/login"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-accent text-white type-label font-bold hover:brightness-110 transition-all"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    Sign In
                  </Link>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function Breadcrumbs({ pathname }: { pathname: string }) {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length <= 1) return null;
  
  const labelMap: Record<string, string> = {
    "": "Home",
    "dashboard": "Dashboard",
    "simulations": "Simulations",
    "materials": "Materials",
    "infrastructure": "Infrastructure Assets",
    "environments": "Profiles",
    "reports": "Reports",
    "projects": "Projects",
    "cities": "Cities",
    "visualization": "Visualization",
    "mission-control": "Mission Control",
    "global-risk-atlas": "Global Risk Atlas",
    "auth": "Auth",
    "login": "Sign In",
    "register": "Register",
    "admin": "Admin",
    "compare": "Compare",
    "billing": "Billing",
    "ops": "Operations",
    "copilot": "Intelligence Hub",
    "intelligence": "Intelligence",
    "dossier": "Dossier",
    "consortium": "Consortium",
    "corrosion-atlas": "Corrosion Atlas",
    "expertise": "Expertise",
    "credibility": "Credibility",
    "about": "About",
    "[id]": "Detail",
    "design-system": "Design System",
    "ui-states": "UI States",
    "terms-of-service": "Terms of Service",
    "ip-policy": "IP Policy",
    "cookie-policy": "Cookie Policy",
    "acceptable-use": "Acceptable Use",
    "accessibility": "Accessibility",
    "refund-policy": "Refund Policy",
    "security": "Security Policy",
    "patents": "Patents",
    "simulated-local": "Simulated Local",
  };
  
  const builtPath: string[] = [];
  
  return (
    <nav aria-label="Breadcrumb" className="mb-6">
      <ol className="flex items-center gap-1.5 text-xs font-mono">
        <li>
          <Link href="/" className="text-white/30 hover:text-accent transition-colors">
            <Home className="w-3 h-3" />
          </Link>
        </li>
        {segments.map((seg, i) => {
          builtPath.push(seg);
          const href = "/" + builtPath.join("/");
          const isLast = i === segments.length - 1;
          const label = labelMap[seg] || seg.charAt(0).toUpperCase() + seg.slice(1).replace(/-/g, " ");
          return (
            <li key={seg} className="flex items-center gap-1.5">
              <ChevronRight className="w-2.5 h-2.5 text-white/15" />
              {isLast ? (
                <span className="text-accent/80 font-semibold">{label}</span>
              ) : (
                <Link href={href} className="text-white/30 hover:text-accent transition-colors">
                  {label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/* ─── Sidebar Nav Items ─── */

const sidebarNavItems: NavItem[] = [
  { id: "home", label: "Home", icon: <Home className="w-4 h-4" />, href: "/", section: "Overview" },
  { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard className="w-4 h-4" />, href: "/dashboard", section: "Overview" },
  { id: "simulations", label: "Simulations", icon: <Activity className="w-4 h-4" />, href: "/simulations", section: "Engineering" },
  { id: "compare", label: "Scenario Compare", icon: <Layers className="w-4 h-4" />, href: "/simulations/compare", section: "Engineering" },
  { id: "materials", label: "Materials Registry", icon: <Database className="w-4 h-4" />, href: "/materials", section: "Engineering" },
  { id: "infrastructure", label: "Infrastructure Assets", icon: <Building2 className="w-4 h-4" />, href: "/infrastructure", section: "Engineering" },
  { id: "environments", label: "Environment Profiles", icon: <Globe2 className="w-4 h-4" />, href: "/environments", section: "Engineering" },
  { id: "reports", label: "Reports", icon: <FileText className="w-4 h-4" />, href: "/reports", section: "Documents" },
  { id: "projects", label: "Projects", icon: <FolderKanban className="w-4 h-4" />, href: "/projects", section: "Documents" },
  { id: "copilot", label: "Intelligence Hub", icon: <Zap className="w-4 h-4" />, href: "/copilot", section: "Intelligence" },
  { id: "intelligence", label: "Intelligence Hub", icon: <Cpu className="w-4 h-4" />, href: "/intelligence", section: "Intelligence" },
  { id: "design-system", label: "UI Kit", icon: <FlaskConical className="w-4 h-4" />, href: "/design-system", section: "Platform" },
  { id: "ui-states", label: "UI States", icon: <Settings className="w-4 h-4" />, href: "/ui-states", section: "Platform" },
];

/* ─── App Sidebar Layout ─── */

function AppLayout({ title, subtitle, children }: LayoutShellProps) {
  const router = useRouter();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [hasToken, setHasToken] = useState(false);
  const { sessionExpired, setSessionExpired, isSlowNetwork, networkLatency } = useUIState();
  const [showSlowNet, setShowSlowNet] = useState(false);
  const [slowElapsed, setSlowElapsed] = useState(0);
  const slowStartRef = useRef<number | null>(null);
  const slowTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const slowTickRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Auto-show slow network screen after sustained slow latency
  useEffect(() => {
    if (isSlowNetwork && networkLatency > 3000) {
      if (!slowStartRef.current) slowStartRef.current = Date.now();
      slowTimerRef.current = setTimeout(() => {
        setShowSlowNet(true);
        // Start ticking elapsed time
        slowTickRef.current = setInterval(() => {
          setSlowElapsed(Date.now() - (slowStartRef.current || Date.now()));
        }, 1000);
      }, 2000);
    } else {
      if (slowTimerRef.current) clearTimeout(slowTimerRef.current);
      if (slowTickRef.current) clearInterval(slowTickRef.current);
      slowStartRef.current = null;
      setShowSlowNet(false);
      setSlowElapsed(0);
    }
    return () => {
      if (slowTimerRef.current) clearTimeout(slowTimerRef.current);
      if (slowTickRef.current) clearInterval(slowTickRef.current);
    };
  }, [isSlowNetwork, networkLatency]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setHasToken(Boolean(storageGet("token")));
    }
  }, []);

  const handleLogout = useCallback(() => {
    if (typeof window !== "undefined") {
      storageRemove("token");
    }
    setHasToken(false);
    void router.push("/auth/login");
  }, [router]);

  const handleNavClick = useCallback((item: NavItem) => {
    setMobileOpen(false);
    if (item.href) void router.push(item.href);
  }, [router]);

  const sidebarItems = sidebarNavItems;
  const activeId = sidebarNavItems.find(item => router.pathname === item.href || router.pathname.startsWith(item.href + "/"))?.id ?? null;

  const handleSessionSignIn = useCallback(() => {

    if (typeof window !== "undefined") {

      storageRemove("token");

    }

    setHasToken(false);

    void router.push("/auth/login");

  }, [router]);

  const handleSessionRefresh = useCallback(async () => {

    try {
      const refreshToken = storageGet("refreshToken");
      if (!refreshToken) {
        handleSessionSignIn();
        return;
      }
      const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: refreshToken }),
      });
      if (!res.ok) throw new Error("Refresh failed");
      const data = await res.json();
      if (data.access_token) storageSet("token", data.access_token);
      if (data.refresh_token) storageSet("refreshToken", data.refresh_token);
      setSessionExpired(false);
    } catch {
      storageRemove("token");
      storageRemove("refreshToken");
      setHasToken(false);
      void router.push("/auth/login");
    }
  }, [router, setSessionExpired, handleSessionSignIn]);


  return (
    <div className="flex h-dvh overflow-hidden bg-[#07080d]">
      {/* Global OfflineBanner — appears on all app pages */}
      <OfflineBanner />
      <MobileBottomNav />
      {/* Global SessionExpiredModal — appears on all app pages */}
      <SessionExpiredModal open={sessionExpired} onRefresh={handleSessionRefresh} onSignIn={handleSessionSignIn} preserveFormData />
      {/* Global SlowNetworkScreen — appears on all app pages when latency is sustained */}
      {showSlowNet && (
        <div className="fixed inset-0 z-[9997] bg-[#07080d]/90 backdrop-blur-sm flex items-center justify-center">
          <SlowNetworkScreen
            elapsed={slowElapsed}
            onRetry={() => { setShowSlowNet(false); window.location.reload(); }}
            onContinue={() => { setShowSlowNet(false); slowStartRef.current = null; }}
          />
        </div>
      )}
      {/* Desktop sidebar */}
      <div className="hidden md:block">
        <CorrosionSidebar
          items={sidebarItems}
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
          activeId={activeId}
          onNavigate={handleNavClick}
          onLogout={handleLogout}
          projectName="Predictive Corrosion Modeling"
          user={hasToken ? { name: "Engineer", email: "", role: "Platform User" } : undefined}
        />
      </div>

      {/* Mobile sidebar overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] md:hidden"
          >
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="absolute left-0 top-0 bottom-0 w-64"
            >
              <CorrosionSidebar
                items={sidebarItems}
                collapsed={false}
                activeId={activeId}
                onNavigate={handleNavClick}
                onLogout={handleLogout}
                projectName="Predictive Corrosion Modeling"
                user={hasToken ? { name: "Engineer", email: "", role: "Platform User" } : undefined}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main area */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        {/* Compact header */}
        <header className="shrink-0 border-b border-white/[0.04] bg-[rgba(7,8,13,0.88)] backdrop-blur-2xl">
          <div className="flex items-center">
            {/* Mobile hamburger */}
            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="md:hidden flex items-center justify-center w-9 h-9 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-white/40 hover:text-white/70 transition-all mr-3"
              aria-label="Open navigation menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex-1 min-w-0">
              <CorrosionHeader
                title={title}
                subtitle={subtitle}
                actions={
                  <div className="flex items-center gap-2">
                    <SearchPalette />
                    <ThemeToggle />
                    {hasToken ? (
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="px-3 py-1.5 bg-accent/20 text-accent type-label font-bold rounded-full hover:brightness-110 transition-all border border-accent/20 text-xs"
                      >
                        Logout
                      </button>
                    ) : (
                      <Link
                        href="/auth/login"
                        className="px-3 py-1.5 bg-accent text-white type-label font-bold rounded-full hover:brightness-110 transition-all shadow-glow-accent text-xs"
                      >
                        Sign In
                      </Link>
                    )}
                  </div>
                }
              />
            </div>
          </div>
        </header>

        {/* Content area */}
        <main className="flex-1 overflow-y-auto">
          <div className="relative z-10">
            {/* Ambient background layers */}
            <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
              <div
                className="absolute inset-0 opacity-[0.03]"
                style={{
                  backgroundImage: 'linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)',
                  backgroundSize: '60px 60px',
                  maskImage: 'radial-gradient(circle at 50% 30%, black 30%, transparent 80%)',
                }}
              />
              <div className="absolute top-[10%] left-[5%] w-[40vw] h-[30vw] rounded-full bg-accent/3 blur-[120px] opacity-60" />
              <div className="absolute bottom-[20%] right-[8%] w-[35vw] h-[25vw] rounded-full bg-blue/3 blur-[100px] opacity-50" />
            </div>

            <div className="relative z-10 p-3 sm:p-4 md:p-6 max-w-[1400px] mx-auto">
              <Breadcrumbs pathname={router.pathname} />
              {children}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

/* ─── Home Layout (original top navbar) ─── */

function HomeLayout({ title, subtitle, children }: LayoutShellProps) {
  const router = useRouter();
  const progressRef = useRef<HTMLDivElement>(null);
  const { sessionExpired, setSessionExpired, isSlowNetwork, networkLatency } = useUIState();
  const [showSlowNet, setShowSlowNet] = useState(false);
  const [slowElapsed, setSlowElapsed] = useState(0);
  const slowStartRef = useRef<number | null>(null);
  const slowTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const slowTickRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Auto-show slow network screen after sustained slow latency
  useEffect(() => {
    if (isSlowNetwork && networkLatency > 3000) {
      if (!slowStartRef.current) slowStartRef.current = Date.now();
      slowTimerRef.current = setTimeout(() => {
        setShowSlowNet(true);
        slowTickRef.current = setInterval(() => {
          setSlowElapsed(Date.now() - (slowStartRef.current || Date.now()));
        }, 1000);
      }, 2000);
    } else {
      if (slowTimerRef.current) clearTimeout(slowTimerRef.current);
      if (slowTickRef.current) clearInterval(slowTickRef.current);
      slowStartRef.current = null;
      setShowSlowNet(false);
      setSlowElapsed(0);
    }
    return () => {
      if (slowTimerRef.current) clearTimeout(slowTimerRef.current);
      if (slowTickRef.current) clearInterval(slowTickRef.current);
    };
  }, [isSlowNetwork, networkLatency]);

    const handleSessionSignIn = useCallback(() => {
    if (typeof window !== "undefined") {
      storageRemove("token");
    }
    void router.push("/auth/login");
  }, [router]);

  const handleSessionRefresh = useCallback(async () => {
    try {
      const refreshToken = storageGet("refreshToken");
      if (!refreshToken) {
        handleSessionSignIn();
        return;
      }
      const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: refreshToken }),
      });
      if (!res.ok) throw new Error("Refresh failed");
      const data = await res.json();
      if (data.access_token) {
        storageSet("token", data.access_token);
      }
      if (data.refresh_token) {
        storageSet("refreshToken", data.refresh_token);
      }
      setSessionExpired(false);
    } catch {
      storageRemove("token");
      storageRemove("refreshToken");
      void router.push("/auth/login");
    }
  }, [router, setSessionExpired, handleSessionSignIn]);

  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const progress = docHeight > 0 ? Math.min(scrollTop / docHeight, 1) : 0;
      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${progress})`;
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className="text-white min-h-dvh bg-[#07080d]">
      {/* Global OfflineBanner — appears on all home pages */}
      <OfflineBanner />
      {/* Global SessionExpiredModal — appears on all home pages */}
      <SessionExpiredModal open={sessionExpired} onRefresh={handleSessionRefresh} onSignIn={handleSessionSignIn} preserveFormData />
      {/* Global SlowNetworkScreen — appears on all home pages when latency is sustained */}
      {showSlowNet && (
        <div className="fixed inset-0 z-[9997] bg-[#07080d]/90 backdrop-blur-sm flex items-center justify-center">
          <SlowNetworkScreen
            elapsed={slowElapsed}
            onRetry={() => { setShowSlowNet(false); window.location.reload(); }}
            onContinue={() => { setShowSlowNet(false); slowStartRef.current = null; }}
          />
        </div>
      )}
      {/* Ambient background layers */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: 'linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)',
            backgroundSize: '60px 60px',
            maskImage: 'radial-gradient(circle at 50% 30%, black 30%, transparent 80%)',
          }}
        />
        <div className="absolute top-[10%] left-[5%] w-[40vw] h-[30vw] rounded-full bg-accent/3 blur-[120px] opacity-60" />
        <div className="absolute bottom-[20%] right-[8%] w-[35vw] h-[25vw] rounded-full bg-blue/3 blur-[100px] opacity-50" />
      </div>

      {/* Premium scroll progress bar */}
      <div className="fixed top-0 left-0 w-full h-[3px] z-[70] bg-[rgba(9,14,22,0.72)]">
        <div
          ref={progressRef}
          className="w-full h-full origin-left"
          style={{
            background: "linear-gradient(90deg, #6b9eff, #8b5cf6, #d946ef, #f472b6)",
            boxShadow: "0 0 14px rgba(139,92,246,0.5)",
            transform: "scaleX(0)",
            transition: "transform 80ms linear",
          }}
        />
      </div>

      <HomeNavbar />

      {/* Main content */}
      <div className="relative z-10 pt-24 md:pt-28">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          {router.pathname !== "/" && <Breadcrumbs pathname={router.pathname} />}
          
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="mb-8"
          >
            <div className="flex items-start gap-4">
              <div className="flex-1">
                <h1 className="type-h1 text-white">
                  {title}
                </h1>
                {subtitle && (
                  <p className="text-tertiary max-w-2xl mt-3 leading-relaxed type-body font-light">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>
          </motion.div>

          {children}
        </div>
      </div>

      {/* Premium footer */}
      <footer className="border-t border-white/[0.04] mt-20">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-10">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-accent/10 border border-accent/20 flex items-center justify-center">
                <Cpu className="w-4 h-4 text-accent/80" />
              </div>
              <div>
                <span className="type-label font-bold text-white/70">Predictive Corrosion Modeling</span>
                <p className="type-meta text-white/30 mt-0.5">GIFIP Engine v3.2 · Deterministic corrosion intelligence</p>
              </div>
            </div>
            <div className="flex items-center gap-3 text-white/40 type-small font-mono flex-wrap justify-center">
              <Link href="/privacy-policy" className="hover:text-white/80 hover:underline transition-all">Privacy Policy</Link>
              <span className="w-1 h-1 rounded-full bg-white/20" />
              <Link href="/terms-of-service" className="hover:text-white/80 hover:underline transition-all">Terms of Service</Link>
              <span className="w-1 h-1 rounded-full bg-white/20" />
              <Link href="/ip-policy" className="hover:text-white/80 hover:underline transition-all">IP Policy</Link>
              <span className="w-1 h-1 rounded-full bg-white/20" />
              <Link href="/cookie-policy" className="hover:text-white/80 hover:underline transition-all">Cookies</Link>
              <span className="w-1 h-1 rounded-full bg-white/20" />
              <Link href="/acceptable-use" className="hover:text-white/80 hover:underline transition-all">AUP</Link>
              <span className="w-1 h-1 rounded-full bg-white/20" />
              <Link href="/security" className="hover:text-white/80 hover:underline transition-all">Security</Link>
              <span className="w-1 h-1 rounded-full bg-white/20" />
              <Link href="/accessibility" className="hover:text-white/80 hover:underline transition-all">Accessibility</Link>
              <span className="w-1 h-1 rounded-full bg-white/20" />
              <Link href="/refund-policy" className="hover:text-white/80 hover:underline transition-all">Refunds</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export function LayoutShell({ title, subtitle, children, variant = "app" }: LayoutShellProps) {
  const router = useRouter();
  const routeTone = getRouteTone(router.pathname);
  const routePage = getRoutePage(router.pathname);
  useRouteCinematicTimeline(routeTone, routePage, router.asPath);
  useCinematicScrollChoreography(router.asPath);

  if (variant === "app") {
    return <AppLayout title={title} subtitle={subtitle}>{children}</AppLayout>;
  }

  return <HomeLayout title={title} subtitle={subtitle}>{children}</HomeLayout>;
}
