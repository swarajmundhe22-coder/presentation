import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}
import { 
  Menu, X, Globe, MapPin, Building2, 
  Database, Thermometer, Droplets, Wind, ArrowRight, 
  Layers, HardHat, Cpu, BarChart3, Shield,
  Activity, ChevronDown, Search, Plus, Clock, TrendingUp, 
  CheckCircle2, FileText, Info, Compass, Hexagon,
  BrickWall, Cog, Diamond, Beaker, TreePine, TestTube, Sun
} from "lucide-react";
import { CITIES, ASSET_PROFILES, MATERIAL_CATEGORIES } from "../data/modelData";
import { computeCorrosionRateMmYr } from "../utils/corrosionRate";
import { CinematicHero } from "./ui/cinematic-hero";

/* ─── Prediction Result Shape ─── */

interface EnvParams {
  temperature: number;
  humidity: number;
  chloride: number;
  so2: number;
}

interface MaterialRate {
  material: string;
  rate: string;
  isCustom: boolean;
}

interface PredictionResult {
  perMaterialRates: MaterialRate[];
  corrosionRate: string;
  lifespan: string;
  riskScore: number;
  riskLevel: string;
  materials: string[];
  asset: string;
  city: string;
  severity: number;
  assetBaseMaterials: string[];
  envParams: EnvParams;
  modelVersion: string;
  regionName?: string;
  generatedAt?: string;
}

/* ─── Custom Select Field ─── */

function SelectField({ label, icon: Icon, value, onChange, options, placeholder, disabled }: {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  placeholder: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const selected = options.find(o => o.value === value);

  return (
    <div ref={ref} className="relative">
      <label className="flex items-center gap-2 mb-2 text-xs font-display uppercase tracking-[0.18em] text-white/40">
        <Icon className="w-3.5 h-3.5 text-accent" />
        {label}
      </label>
      <button
        onClick={() => !disabled && setOpen(!open)}
        disabled={disabled}
        className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm transition-all duration-200 border ${
          open ? "border-accent/40 bg-white/5" : "border-white/[0.07] bg-white/[0.02] hover:border-white/[0.15]"
        } ${disabled ? "opacity-40 cursor-not-allowed" : "cursor-pointer"}`}
      >
        <span className={value ? "text-white/85 font-medium" : "text-white/25"}>
          {selected?.label || placeholder}
        </span>
        <motion.div
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.2 }}
        >
          <ChevronDown className="w-3.5 h-3.5 text-white/25" />
        </motion.div>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scaleY: 0.95 }}
            animate={{ opacity: 1, y: 4, scaleY: 1 }}
            exit={{ opacity: 0, y: -6, scaleY: 0.95 }}
            transition={{ duration: 0.15, ease: [0.22, 1, 0.36, 1] }}
            className="absolute z-20 left-0 right-0 mt-1 rounded-xl border border-white/[0.08] bg-[#0c0d14] shadow-2xl overflow-hidden backdrop-blur-xl"
            style={{ transformOrigin: "top center" }}
          >
            <div className="max-h-56 overflow-y-auto py-1">
              {options.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => { onChange(opt.value); setOpen(false); }}
                  className={`w-full text-left px-4 py-2.5 text-sm transition-colors ${
                    opt.value === value
                      ? "bg-accent/10 text-accent font-medium"
                      : "text-white/50 hover:bg-white/[0.04] hover:text-white/85"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ─── Navigation ─── */

const navLinks = [
  { href: "#cities", label: "Cities", icon: Compass },
  { href: "#assets", label: "Assets", icon: Building2 },
  { href: "#materials", label: "Materials", icon: Database },
  { href: "#predict", label: "Predict", icon: Activity },
  { href: "/dashboard", label: "Dashboard", icon: BarChart3 },
];

function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <>
      <motion.header
        initial={{ y: -80 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
          scrolled 
            ? "bg-[rgba(7,8,13,0.85)] backdrop-blur-2xl border-b border-white/[0.05] mx-0 mt-0 rounded-none" 
            : "mx-4 md:mx-8 mt-3 max-w-7xl rounded-2xl border border-white/[0.08] bg-[rgba(7,8,13,0.6)] backdrop-blur-xl"
        }`}
        style={scrolled ? {} : { marginLeft: "auto", marginRight: "auto" } as React.CSSProperties}
      >
        <div className="px-4 md:px-6">
          <div className="flex items-center justify-between h-14 md:h-16">
            <Link href="/" className="flex items-center gap-3 group">
              <div className="relative w-8 h-8">
                <div className="absolute inset-0 rounded-lg bg-accent/15 border border-accent/30 group-hover:bg-accent/25 transition-all" />
                <Hexagon className="absolute inset-1 w-6 h-6 text-accent/80 group-hover:text-accent transition-all" />
              </div>
              <span className="text-xs font-display font-bold tracking-[0.12em] uppercase text-white/85">
                Predictive Corrosion Modeling
              </span>
            </Link>

            <nav className="hidden md:flex items-center gap-1">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="px-3 py-1.5 type-label text-white/40 hover:text-accent transition-colors rounded-full hover:bg-white/[0.04]"
                >
                  {link.label}
                </Link>
              ))}
              <Link
                href="/auth/login"
                className="ml-3 px-4 py-1.5 bg-accent text-white type-label font-bold rounded-full hover:brightness-110 transition-all"
              >
                Sign In
              </Link>
            </nav>

            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="md:hidden p-2 text-white/50 hover:text-white"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </motion.header>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, x: "100%" }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: "100%" }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-[60] bg-[rgba(7,8,13,0.97)] backdrop-blur-2xl flex flex-col justify-center items-center gap-8"
          >
            {navLinks.map((link, i) => (
              <motion.a
                key={link.href}
                href={link.href}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-4 text-xl font-display font-bold text-white/70 hover:text-accent transition-colors"
              >
                <link.icon className="w-5 h-5 text-accent" />
                {link.label}
              </motion.a>
            ))}
            <motion.a
              href="/auth/login"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              onClick={() => setMobileOpen(false)}
              className="mt-6 px-8 py-3 bg-accent text-white font-display font-bold uppercase tracking-widest text-xs rounded-full"
            >
              Sign In
            </motion.a>
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute top-6 right-6 p-2 text-white/30 hover:text-white"
            >
              <X className="w-7 h-7" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}



/* ─── Parallax Transition — scroll effect between Hero and CTA ─── */

function ParallaxTransition() {
  const sectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const section = sectionRef.current;
      if (!section) return;

      const orbs = section.querySelectorAll<HTMLElement>(".parallax-orb");

      orbs.forEach((orb, i) => {
        const speed = [0.3, 0.5, 0.7, 0.4, 0.6, 0.8][i % 6];
        gsap.to(orb, {
          scrollTrigger: {
            trigger: section,
            start: "top bottom",
            end: "bottom top",
            scrub: speed * 2,
          },
          y: i % 2 === 0 ? -120 : 120,
          x: i % 3 === 0 ? -80 : 60,
          rotation: 15,
          ease: "none",
        });
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={sectionRef} className="relative h-48 md:h-64 overflow-hidden">
      <div className="absolute inset-0 flex items-center justify-center">
        {/* Depth layers — each orb moves at a different scroll speed */}
        <div className="parallax-orb absolute w-16 h-16 rounded-full bg-accent/5 blur-2xl top-[15%] left-[10%]" />
        <div className="parallax-orb absolute w-24 h-24 rounded-full bg-blue/5 blur-3xl top-[30%] right-[15%]" />
        <div className="parallax-orb absolute w-12 h-12 rounded-full bg-magenta/5 blur-2xl bottom-[25%] left-[30%]" />
        <div className="parallax-orb absolute w-20 h-20 rounded-full bg-accent/5 blur-3xl bottom-[10%] right-[25%]" />
        <div className="parallax-orb absolute w-10 h-10 rounded-full bg-blue/5 blur-2xl top-[50%] left-[60%]" />
        <div className="parallax-orb absolute w-28 h-28 rounded-full bg-magenta/5 blur-3xl top-[5%] left-[45%]" />

        {/* Center hint line */}
        <div className="absolute left-1/2 top-0 bottom-0 w-px bg-gradient-to-b from-transparent via-white/[0.03] to-transparent" />
        <div className="absolute top-1/2 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/[0.03] to-transparent" />

        {/* Scroll indicator */}
        <div className="relative z-10 flex flex-col items-center gap-2 opacity-40">
          <div className="w-6 h-10 rounded-full border border-white/[0.15] flex items-start justify-center pt-2">
            <motion.div
              animate={{ y: [0, 8, 0] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
              className="w-1 h-2 rounded-full bg-white/40"
            />
          </div>
          <span className="type-small uppercase tracking-[0.24em] text-white/20">
            Scroll deeper
          </span>
        </div>
      </div>
    </section>
  );
}

/* ─── CTA Call-to-Action Section ─── */

function CtaSection() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const descRef = useRef<HTMLParagraphElement>(null);
  const buttonsRef = useRef<HTMLDivElement>(null);
  const bg1Ref = useRef<HTMLDivElement>(null);
  const bg2Ref = useRef<HTMLDivElement>(null);
  const bg3Ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const section = sectionRef.current;
      if (!section) return;

      // ── INITIAL STATES (matching hero's style) ──
      gsap.set(headingRef.current, { autoAlpha: 0, clipPath: "inset(0 100% 0 0)" });
      gsap.set(descRef.current, { autoAlpha: 0, y: 40, filter: "blur(4px)" });
      const btns = buttonsRef.current?.children;
      if (btns) {
        gsap.set(btns, { autoAlpha: 0, y: 30, scale: 0.9 });
      }

      // ── REVEAL TIMELINE (matching hero's introTl style) ──
      const revealTl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: "top 75%",
          end: "top 25%",
          toggleActions: "play none none none",
        },
      });

      revealTl
        .to(headingRef.current, {
          duration: 1.4,
          autoAlpha: 1,
          clipPath: "inset(0 0% 0 0)",
          ease: "power4.inOut",
        })
        .to(descRef.current, {
          duration: 1.2,
          autoAlpha: 1,
          y: 0,
          filter: "blur(0px)",
          ease: "power3.out",
        }, "-=0.5")
        .to(btns!, {
          duration: 0.8,
          autoAlpha: 1,
          y: 0,
          scale: 1,
          ease: "power3.out",
          stagger: 0.15,
        }, "-=0.3");

      // ── PARALLAX SCROLL EFFECT — background orbs drift at different speeds ──
      if (bg1Ref.current) {
        gsap.to(bg1Ref.current, {
          scrollTrigger: {
            trigger: section,
            start: "top bottom",
            end: "bottom top",
            scrub: 1.5,
          },
          x: -60,
          y: 40,
          ease: "none",
        });
      }
      if (bg2Ref.current) {
        gsap.to(bg2Ref.current, {
          scrollTrigger: {
            trigger: section,
            start: "top bottom",
            end: "bottom top",
            scrub: 1.2,
          },
          x: 50,
          y: -30,
          ease: "none",
        });
      }
      if (bg3Ref.current) {
        gsap.to(bg3Ref.current, {
          scrollTrigger: {
            trigger: section,
            start: "top bottom",
            end: "bottom top",
            scrub: 2.0,
          },
          y: 60,
          scale: 1.3,
          ease: "none",
        });
      }
    }, sectionRef);

    requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });

    return () => ctx.revert();
  }, []);

  return (
    <section ref={sectionRef} className="relative py-16 md:py-20 text-center overflow-hidden">
      {/* Parallax background elements — drift on scroll */}
      <div className="absolute inset-0 pointer-events-none">
        <div
          ref={bg1Ref}
          className="absolute -left-24 top-[10%] h-72 w-72 rounded-full opacity-20 blur-3xl"
          style={{ background: "radial-gradient(circle, var(--accent, #8b5cf6), transparent)" }}
        />
        <div
          ref={bg2Ref}
          className="absolute -right-20 top-[30%] h-80 w-80 rounded-full opacity-15 blur-3xl"
          style={{ background: "radial-gradient(circle, var(--blue, #6b9eff), transparent)" }}
        />
        <div
          ref={bg3Ref}
          className="absolute left-1/3 -bottom-20 h-56 w-56 rounded-full opacity-10 blur-3xl"
          style={{ background: "radial-gradient(circle, var(--magenta, #d946ef), transparent)" }}
        />
      </div>

      <div className="max-w-4xl mx-auto px-4 md:px-8 relative z-10">
        <h2
          ref={headingRef}
          className="text-4xl md:text-6xl lg:text-7xl font-bold mb-6 tracking-tight"
        >
          <span className="text-gradient-premium">Ready to predict?</span>
        </h2>

        <p
          ref={descRef}
          className="text-white/40 text-lg md:text-xl mb-10 max-w-xl mx-auto font-light leading-relaxed"
        >
          <span className="text-gradient-rainbow">
            Run physics-based corrosion simulations on any asset in our library. No AI black boxes — just deterministic engineering.
          </span>
        </p>

        <div ref={buttonsRef} className="flex flex-col sm:flex-row justify-center gap-6">
          <a
            href="#predict"
            aria-label="Run a Prediction"
            className="btn-modern-light inline-flex items-center justify-center gap-3 px-8 py-4 rounded-[1.25rem] group focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2"
          >
            <svg className="w-7 h-7 transition-transform group-hover:scale-105" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M8 5v14l11-7z" />
            </svg>
            <div className="text-left">
              <div className="type-small font-bold uppercase">Run a</div>
              <div className="text-xl font-bold leading-none tracking-tight">Prediction</div>
            </div>
          </a>
          <a
            href="/dashboard"
            aria-label="View Dashboard"
            className="btn-modern-dark inline-flex items-center justify-center gap-3 px-8 py-4 rounded-[1.25rem] group focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2 focus:ring-offset-background"
          >
            <svg className="w-7 h-7 transition-transform group-hover:scale-105" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 9.2h3V19H5V9.2zM10.6 5h2.8v14h-2.8V5zm5.6 8H19v6h-2.8v-6z" />
            </svg>
            <div className="text-left">
              <div className="type-small font-bold uppercase">View</div>
              <div className="text-xl font-bold leading-none tracking-tight">Dashboard</div>
            </div>
          </a>
        </div>
      </div>
    </section>
  );
}

/* ─── Cities Section ─── */

function CitiesSection() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const descRef = useRef<HTMLParagraphElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const section = sectionRef.current;
      if (!section) return;

      gsap.set(headingRef.current, { autoAlpha: 0, clipPath: "inset(0 100% 0 0)" });
      gsap.set(descRef.current, { autoAlpha: 0, y: 30 });

      gsap.to(headingRef.current, {
        scrollTrigger: { trigger: section, start: "top 80%", toggleActions: "play none none none" },
        duration: 1.4,
        autoAlpha: 1,
        clipPath: "inset(0 0% 0 0)",
        ease: "power4.inOut",
      });

      gsap.to(descRef.current, {
        scrollTrigger: { trigger: section, start: "top 78%", toggleActions: "play none none none" },
        duration: 1.0,
        autoAlpha: 1,
        y: 0,
        ease: "power3.out",
        delay: 0.2,
      });

      if (bgRef.current) {
        gsap.to(bgRef.current, {
          scrollTrigger: { trigger: section, start: "top bottom", end: "bottom top", scrub: 1.5 },
          y: -50,
          scale: 1.2,
          ease: "none",
        });
      }
    }, sectionRef);
    requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => ctx.revert();
  }, []);

  return (      <section ref={sectionRef} id="cities" className="relative py-28 md:py-36 scroll-mt-24">
      {/* Parallax bg orb */}
      <div ref={bgRef} className="absolute -left-32 top-[20%] h-96 w-96 rounded-full opacity-[0.07] blur-3xl pointer-events-none" style={{ background: "radial-gradient(circle, var(--accent, #8b5cf6), transparent)" }} />
      <div className="max-w-7xl mx-auto px-4 md:px-8">
        <div className="mb-14">
          <motion.span
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="text-accent font-display text-xs uppercase tracking-[0.22em]"
          >
            01 · Coverage
          </motion.span>
          <h2 ref={headingRef} className="text-4xl md:text-6xl lg:text-7xl font-display font-black uppercase tracking-tight text-white mt-4 leading-[0.95]">
            {totalCities} Calibrated Cities
          </h2>
          <p ref={descRef} className="text-white/45 max-w-2xl mt-5 leading-relaxed text-base md:text-lg font-light">
            Regional corrosion severity models calibrated across India and global strategic locations — from coastal Mumbai to semi-arid Solapur and beyond.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3">
          {/* Show 5 featured cities as preview — full list on dedicated page */}
          {CITIES.filter(c => ['Mumbai','Delhi','Chennai','Pune','Singapore'].includes(c.name)).map((city, i) => {
            const severityColor = 
              city.severityFactor >= 1.30 ? "var(--magenta, #d946ef)" :
              city.severityFactor >= 1.05 ? "var(--accent, #8b5cf6)" :
              city.severityFactor >= 1.00 ? "var(--blue, #6b9eff)" :
              city.severityFactor >= 0.95 ? "#60a5fa" : "#34d399";

            return (
              <motion.div
                key={city.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ delay: i * 0.05, duration: 0.5 }}
                className="group rounded-2xl border border-white/[0.06] bg-gradient-to-br from-white/[0.03] to-transparent p-5 hover:border-accent/20 hover:bg-white/[0.04] transition-all duration-300 backdrop-blur-sm"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-5 h-5" style={{ color: severityColor }} />
                    <h3 className="text-white font-display font-bold text-sm uppercase tracking-wide">{city.name}</h3>
                  </div>
                  <div className="text-xl font-display font-black" style={{ color: severityColor }}>
                    {city.severityFactor.toFixed(2)}x
                  </div>
                </div>

                <div className="relative h-2 rounded-full bg-white/[0.05] mb-3 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    whileInView={{ width: `${((city.severityFactor - 0.85) / 0.5) * 100}%` }}
                    viewport={{ once: true }}
                    transition={{ duration: 1, delay: 0.3 + i * 0.05 }}
                    className="h-full rounded-full"
                    style={{ background: `linear-gradient(90deg, ${severityColor}66, ${severityColor})` }}
                  />
                </div>

                <div className="flex flex-wrap gap-2 mb-3">
                  <span className="type-label px-3 py-0.5 rounded-full border font-display uppercase tracking-wider"
                    style={{ borderColor: `${severityColor}30`, color: severityColor, background: `${severityColor}10` }}>
                    {city.riskClassification}
                  </span>
                </div>

                <div className="flex items-center gap-4 text-xs text-white/25 font-mono">
                  <span className="flex items-center gap-1"><Thermometer className="w-3 h-3" />{city.temperature}°C</span>
                  <span className="flex items-center gap-1"><Droplets className="w-3 h-3" />{city.humidity}%</span>
                  <span className="flex items-center gap-1"><Wind className="w-3 h-3" />{city.chloride}g/L</span>
                </div>

                <div className="mt-3 pt-3 border-t border-white/[0.04]">
                  <p className="type-label text-white/15 uppercase tracking-wider font-display">{city.assets.length} asset profiles</p>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* View All Cities */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="mt-8 text-center"
        >
          <Link
            href="/cities"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-white/[0.1] text-white/60 font-display type-label uppercase tracking-[0.22em] hover:border-accent/40 hover:text-accent transition-all"
          >
            View All {totalCities} Cities <ArrowRight className="w-3 h-3" />
          </Link>
        </motion.div>
      </div>
    </section>
  );
}

/* ─── Features Section ─── */

function FeaturesSection() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const descRef = useRef<HTMLParagraphElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const section = sectionRef.current;
      if (!section) return;

      gsap.set(headingRef.current, { autoAlpha: 0, clipPath: "inset(0 100% 0 0)" });
      gsap.set(descRef.current, { autoAlpha: 0, y: 30 });

      gsap.to(headingRef.current, {
        scrollTrigger: { trigger: section, start: "top 80%", toggleActions: "play none none none" },
        duration: 1.4,
        autoAlpha: 1,
        clipPath: "inset(0 0% 0 0)",
        ease: "power4.inOut",
      });

      gsap.to(descRef.current, {
        scrollTrigger: { trigger: section, start: "top 78%", toggleActions: "play none none none" },
        duration: 1.0,
        autoAlpha: 1,
        y: 0,
        ease: "power3.out",
        delay: 0.2,
      });

      if (bgRef.current) {
        gsap.to(bgRef.current, {
          scrollTrigger: { trigger: section, start: "top bottom", end: "bottom top", scrub: 1.2 },
          x: 40,
          y: -60,
          ease: "none",
        });
      }
    }, sectionRef);
    requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => ctx.revert();
  }, []);

  const features = [
    { icon: Globe, label: "Regional Calibration", desc: `${totalCities} cities with unique severity factors based on climate, humidity, chloride levels, and soil chemistry.` },
    { icon: Building2, label: `${totalAssets} Asset Profiles`, desc: "Global + city-specific infrastructure assets — bridges, towers, pipelines, marine structures, and more." },
    { icon: Database, label: `${totalMaterials} Materials Library`, desc: "8 categories of construction materials with full electrochemical and degradation properties." },
    { icon: Cpu, label: "Deterministic Engine", desc: "Physics-based predictions using Nernst equation, Faraday's law, and ISO 9223 corrosivity classifications." },
    { icon: BarChart3, label: "Lifecycle Assessment", desc: "Cover calculations, service life estimation, risk scoring, and structural ranking for every asset." },
    { icon: Shield, label: "Explainable Outputs", desc: "No AI black boxes. Every prediction includes engineering rationale, prevention steps, and mitigation guidance." },
  ];

  return (
    <section ref={sectionRef} className="relative py-24 md:py-32 border-t border-white/[0.04]">
      {/* Parallax bg orb */}
      <div ref={bgRef} className="absolute -right-32 top-[10%] h-80 w-80 rounded-full opacity-[0.06] blur-3xl pointer-events-none" style={{ background: "radial-gradient(circle, var(--blue, #6b9eff), transparent)" }} />
      <div className="max-w-7xl mx-auto px-4 md:px-8">
        <div className="mb-12 text-center">
          <motion.span
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="text-accent font-display text-xs uppercase tracking-[0.22em]"
          >
            04 · Capabilities
          </motion.span>
          <h2 ref={headingRef} className="text-4xl md:text-6xl lg:text-7xl font-display font-black uppercase tracking-tight text-white mt-4 leading-[0.95]">
            The Complete Platform
          </h2>
          <p ref={descRef} className="text-white/45 max-w-2xl mx-auto mt-5 leading-relaxed text-base md:text-lg font-light">
            Everything you need to model, predict, and prevent infrastructure corrosion.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {features.map((feat, i) => (
            <motion.div
              key={feat.label}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ delay: i * 0.08, duration: 0.5 }}
              className="group rounded-2xl border border-white/[0.06] bg-gradient-to-br from-white/[0.03] to-transparent p-5 hover:border-accent/20 hover:bg-white/[0.04] transition-all duration-300 backdrop-blur-sm"
            >
              <div className="w-10 h-10 rounded-xl bg-accent/10 border border-accent/20 flex items-center justify-center mb-3 group-hover:bg-accent/15 group-hover:border-accent/30 transition-all">
                <feat.icon className="w-5 h-5 text-accent" />
              </div>
              <h3 className="text-base font-display font-bold text-white/85 mb-2">{feat.label}</h3>
              <p className="text-sm text-white/40 leading-relaxed">{feat.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─── Prediction Section ─── */

function PredictSection() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const descRef = useRef<HTMLParagraphElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const section = sectionRef.current;
      if (!section) return;

      gsap.set(headingRef.current, { autoAlpha: 0, clipPath: "inset(0 100% 0 0)" });
      gsap.set(descRef.current, { autoAlpha: 0, y: 30 });

      gsap.to(headingRef.current, {
        scrollTrigger: { trigger: section, start: "top 80%", toggleActions: "play none none none" },
        duration: 1.4,
        autoAlpha: 1,
        clipPath: "inset(0 0% 0 0)",
        ease: "power4.inOut",
      });

      gsap.to(descRef.current, {
        scrollTrigger: { trigger: section, start: "top 78%", toggleActions: "play none none none" },
        duration: 1.0,
        autoAlpha: 1,
        y: 0,
        ease: "power3.out",
        delay: 0.2,
      });

      if (bgRef.current) {
        gsap.to(bgRef.current, {
          scrollTrigger: { trigger: section, start: "top bottom", end: "bottom top", scrub: 1.8 },
          y: -40,
          scale: 1.3,
          ease: "none",
        });
      }
    }, sectionRef);
    requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => ctx.revert();
  }, []);

  const [step, setStep] = useState<"select" | "predict" | "result">("select");
  const [selectedCity, setSelectedCity] = useState("");
  const [selectedAsset, setSelectedAsset] = useState("");
  const [selectedMaterials, setSelectedMaterials] = useState<string[]>([]);
  const [assetBaseMaterials, setAssetBaseMaterials] = useState<string[]>([]);
  const [result, setResult] = useState<Record<string, unknown> | null>(null);
  const [showMaterialPicker, setShowMaterialPicker] = useState(false);
  const [materialSearch, setMaterialSearch] = useState("");

  const cityAssets = selectedCity 
    ? ASSET_PROFILES.filter(a => a.city === selectedCity || a.category === "Global")
    : [];

  const assetMaterials = selectedAsset
    ? ASSET_PROFILES.find(a => a.name === selectedAsset)?.materials || []
    : [];

  useEffect(() => {
    if (assetMaterials.length > 0) {
      setSelectedMaterials([...assetMaterials]);
      setAssetBaseMaterials([...assetMaterials]);
    } else {
      setSelectedMaterials([]);
      setAssetBaseMaterials([]);
    }
    setMaterialSearch("");
  }, [selectedAsset]);

  const allMaterials = MATERIAL_CATEGORIES.flatMap(cat => 
    cat.materials.map(m => ({ name: m.name, category: cat.category }))
  );

  const filteredPickerMaterials = allMaterials.filter(m =>
    !selectedMaterials.includes(m.name) &&
    (materialSearch === "" || m.name.toLowerCase().includes(materialSearch.toLowerCase()))
  ).slice(0, 30);

  const toggleMaterial = (mat: string) => {
    setSelectedMaterials(prev =>
      prev.includes(mat)
        ? prev.filter(m => m !== mat)
        : [...prev, mat]
    );
  };

  const addCustomMaterial = (matName: string) => {
    if (!selectedMaterials.includes(matName)) {
      setSelectedMaterials(prev => [...prev, matName]);
    }
    setMaterialSearch("");
    setShowMaterialPicker(false);
  };

  const getSeverity = (cityName: string) => {
    const city = CITIES.find(c => c.name === cityName);
    return city ? city.severityFactor : 1.0;
  };

  const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";

  const handlePredict = async () => {
    if (!selectedCity || !selectedAsset || selectedMaterials.length === 0) return;
    setStep("predict");

    try {
      const response = await fetch(`${API_BASE}/simulation/public-predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          city_name: selectedCity,
          asset_name: selectedAsset,
          material_names: selectedMaterials,
          exposed_area_m2: 1.0,
          exposure_time_hours: 87600,
          loading_stress_mpa: null,
          fatigue_cycles_per_year: null,
          coating_type: null,
          coating_age_years: null,
          coating_dft_um: null,
          enable_galvanic_assessment: false,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Backend error ${response.status}: ${errorText}`);
      }

      const data = await response.json();
      const severity = getSeverity(selectedCity);
      const apiCity = CITIES.find(c => c.name === selectedCity);
      const envParams = apiCity ? {
        temperature: apiCity.temperature,
        humidity: apiCity.humidity,
        chloride: apiCity.chloride,
        so2: apiCity.so2,
      } : { temperature: 25, humidity: 65, chloride: 20, so2: 15 };

      setResult({
        perMaterialRates: data.per_material.map((m: { material_name: string; corrosion_rate_mm_per_year: number }) => ({
          material: m.material_name,
          rate: m.corrosion_rate_mm_per_year.toFixed(6),
          isCustom: !assetBaseMaterials.includes(m.material_name),
        })),
        corrosionRate: data.composite_corrosion_rate_mm_per_year.toFixed(6),
        lifespan: data.composite_estimated_lifespan_years.toFixed(1),
        riskScore: data.composite_risk_score,
        riskLevel: data.risk_classification,
        materials: data.per_material.map((m: { material_name: string }) => m.material_name),
        asset: data.asset_name,
        city: data.city_name,
        severity,
        assetBaseMaterials,
        envParams,
        modelVersion: data.model_version,
        regionName: data.region_name,
        generatedAt: data.generated_at,
      });
      setStep("result");
    } catch (err) {
      if (process.env.NODE_ENV === "development") console.error("Prediction API error:", err);
      // Deterministic offline fallback using ISO 9223 engine
      const city = CITIES.find(c => c.name === selectedCity);
      const severity = city ? city.severityFactor : 1.0;
      const envParams = city ? {
        temperature: city.temperature,
        humidity: city.humidity,
        chloride: city.chloride,
        so2: city.so2,
      } : { temperature: 25, humidity: 65, chloride: 20, so2: 15 };
      const rate = computeCorrosionRateMmYr(envParams);
      const perMaterialRates = selectedMaterials.map((matName) => {
        const lower = matName.toLowerCase();
        let factor = 0.5;
        if (lower.includes("stainless") || lower.includes("epoxy") || lower.includes("coating") || lower.includes("lining")) factor = 0.05;
        else if (lower.includes("galvanized")) factor = 0.15;
        else if (lower.includes("copper") || lower.includes("brass") || lower.includes("bronze") || lower.includes("aluminum")) factor = 0.2;
        else if (lower.includes("concrete") || lower.includes("mortar") || lower.includes("plaster") || lower.includes("brick") || lower.includes("block") || lower.includes("stone") || lower.includes("glass")) factor = 0.4;
        else if (lower.includes("steel") || lower.includes("iron") || lower.includes("fe4") || lower.includes("fe5")) factor = 1.0;
        return Math.round(rate * factor * 10000) / 10000;
      });
      const avgRate = perMaterialRates.reduce((a, b) => a + b, 0) / perMaterialRates.length;
      const worstRate = Math.max(...perMaterialRates);
      const lifespan = Math.max(1, Math.round((1.5 / Math.max(worstRate, 0.001)) * 10) / 10);
      const riskScore = Math.min(100, Math.round((rate / 0.2) * 100));
      setResult({
        perMaterialRates: perMaterialRates.map((r, i) => ({
          material: selectedMaterials[i],
          rate: r.toFixed(4),
          isCustom: !assetBaseMaterials.includes(selectedMaterials[i]),
        })),
        corrosionRate: avgRate.toFixed(4),
        lifespan: lifespan.toFixed(1),
        riskScore,
        riskLevel: riskScore > 70 ? "High" : riskScore > 45 ? "Moderate" : "Low",
        materials: selectedMaterials,
        asset: selectedAsset,
        city: selectedCity,
        severity,
        assetBaseMaterials,
        envParams,
        modelVersion: "demo-fallback",
      });
      setStep("result");
    }
  };

  const reset = () => {
    setStep("select");
    setSelectedCity("");
    setSelectedAsset("");
    setSelectedMaterials([]);
    setAssetBaseMaterials([]);
    setResult(null);
    setShowMaterialPicker(false);
    setMaterialSearch("");
  };

  const allSelected = selectedCity && selectedAsset && selectedMaterials.length > 0;
  const addedCount = selectedMaterials.filter(m => !assetBaseMaterials.includes(m)).length;

  return (
    <section ref={sectionRef} id="predict" className="relative py-24 md:py-32 scroll-mt-24">
      {/* Parallax bg orb */}
      <div ref={bgRef} className="absolute left-1/4 top-[5%] h-72 w-72 rounded-full opacity-[0.06] blur-3xl pointer-events-none" style={{ background: "radial-gradient(circle, var(--magenta, #d946ef), transparent)" }} />
      <div className="max-w-4xl mx-auto px-4 md:px-8">
        <div className="mb-10 text-center">
          <motion.span
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="text-accent font-display text-xs uppercase tracking-[0.22em]"
          >
            05 · Try It Now
          </motion.span>
          <h2 ref={headingRef} className="text-4xl md:text-6xl lg:text-7xl font-display font-black uppercase tracking-tight text-white mt-4 leading-[0.95]">
            Predict Your Asset
          </h2>
          <p ref={descRef} className="text-white/45 max-w-xl mx-auto mt-5 leading-relaxed text-base md:text-lg font-light">
            Select a city and asset, then customize the material composition. Add extra materials beyond the standard set.
          </p>
        </div>

        <AnimatePresence mode="wait">
          {step === "select" && (
            <motion.div
              key="select"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="rounded-2xl border border-white/[0.06] bg-gradient-to-br from-white/[0.03] to-transparent p-6 md:p-8 backdrop-blur-sm"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                <SelectField
                  label="1. Select City"
                  icon={MapPin}
                  value={selectedCity}
                  onChange={(v) => { setSelectedCity(v); setSelectedAsset(""); }}
                  options={CITIES.map(c => ({ value: c.name, label: `${c.name} — ${c.riskClassification}` }))}
                  placeholder="Choose city..."
                />
                <SelectField
                  label="2. Select Asset"
                  icon={Building2}
                  value={selectedAsset}
                  onChange={(v) => setSelectedAsset(v)}
                  options={cityAssets.map(a => ({ value: a.name, label: a.name }))}
                  placeholder="Choose asset..."
                  disabled={!selectedCity}
                />
              </div>

              {selectedAsset && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  className="mb-6"
                >
                  <div className="flex items-center justify-between mb-3">
                    <label className="flex items-center gap-2 text-xs font-display uppercase tracking-[0.18em] text-white/40">
                      <Database className="w-3.5 h-3.5 text-accent" /> 3. Choose Materials 
                      <span className="text-white/20">({selectedMaterials.length})</span>
                      {addedCount > 0 && (
                        <span className="text-accent/60">(+{addedCount} added)</span>
                      )}
                    </label>
                    <button
                      onClick={() => {
                        if (selectedMaterials.length === assetMaterials.length) {
                          setSelectedMaterials([]);
                        } else {
                          setSelectedMaterials([...assetBaseMaterials]);
                        }
                      }}
                      className="type-caption font-display uppercase tracking-wider text-white/30 hover:text-accent transition-colors"
                    >
                      {selectedMaterials.length === assetBaseMaterials.length && addedCount === 0 ? "Clear" : "Reset to Default"}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {selectedMaterials.map((mat) => {
                      const isBase = assetBaseMaterials.includes(mat);
                      return (
                        <div
                          key={mat}
                          className={`flex items-center gap-3 p-3 rounded-xl border transition-all duration-200 ${
                            isBase
                              ? 'bg-accent/[0.06] border-accent/20'
                              : 'bg-blue/[0.06] border-blue/30'
                          }`}
                        >
                          <button
                            onClick={() => toggleMaterial(mat)}
                            className="w-4 h-4 rounded border border-accent/50 flex items-center justify-center shrink-0 bg-accent/20"
                          >
                            <motion.svg
                              initial={{ scale: 0 }}
                              animate={{ scale: 1 }}
                              className="w-3 h-3 text-white"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="3"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <polyline points="20 6 9 17 4 12" />
                            </motion.svg>
                          </button>
                          <span className="text-xs font-mono font-medium text-white/70 flex-1">{mat}</span>
                          {!isBase && (
                            <span className="type-label px-2 py-0.5 rounded-full border border-blue/30 bg-blue/[0.1] text-blue font-display uppercase tracking-wider shrink-0">
                              Added
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-4">
                    {showMaterialPicker ? (
                      <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="rounded-xl border border-accent/20 bg-white/[0.02] p-4"
                      >
                        <div className="flex items-center gap-3 mb-3">
                          <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-white/25" />
                            <input
                              type="text"
                              value={materialSearch}
                              onChange={(e) => setMaterialSearch(e.target.value)}
                              placeholder={`Search ${totalMaterials} materials...`}
                              autoFocus
                              className="w-full pl-9 pr-3 py-2 rounded-lg bg-white/[0.05] border border-white/[0.08] text-white/80 text-xs font-mono placeholder:text-white/20 focus:outline-none focus:border-accent/40 focus:bg-white/[0.07] transition-all"
                            />
                          </div>
                          <button
                            onClick={() => { setShowMaterialPicker(false); setMaterialSearch(""); }}
                            className="type-label text-white/30 hover:text-white transition-colors"
                          >
                            Cancel
                          </button>
                        </div>

                        <div className="max-h-48 overflow-y-auto space-y-1">
                          {filteredPickerMaterials.length === 0 ? (
                            <p className="text-xs text-white/25 py-3 text-center">
                              {materialSearch ? "No materials match your search" : "All materials already selected"}
                            </p>
                          ) : (
                            filteredPickerMaterials.map((m) => (
                              <button
                                key={m.name}
                                onClick={() => addCustomMaterial(m.name)}
                                className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-white/[0.04] text-left transition-colors group"
                              >
                                <div className="w-6 h-6 rounded border border-dashed border-white/15 flex items-center justify-center group-hover:border-accent/40 transition-colors">
                                  <Plus className="w-3 h-3 text-white/25 group-hover:text-accent" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <span className="text-xs font-mono text-white/60 group-hover:text-white/85 transition-colors">{m.name}</span>
                                  <span className="type-label text-white/20 ml-2">{m.category}</span>
                                </div>
                              </button>
                            ))
                          )}
                        </div>
                      </motion.div>
                    ) : (
                      <button
                        onClick={() => setShowMaterialPicker(true)}
                        className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-white/10 text-white/40 hover:border-accent/40 hover:text-accent transition-all text-xs w-full justify-center"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add Extra Material from Database
                      </button>
                    )}
                  </div>

                  {selectedMaterials.length === 0 && (
                    <p className="text-xs text-orange-300/50 mt-3">
                      Select at least one material to run the prediction.
                    </p>
                  )}
                </motion.div>
              )}

              <motion.button
                whileHover={allSelected ? { scale: 1.01 } : {}}
                whileTap={allSelected ? { scale: 0.99 } : {}}
                onClick={handlePredict}
                disabled={!allSelected}
                className="w-full py-3.5 rounded-xl font-display font-bold text-xs uppercase tracking-[0.22em] transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                style={{
                  background: allSelected ? "var(--accent, #8b5cf6)" : "rgba(255,255,255,0.05)",
                  color: allSelected ? "#fff" : "rgba(255,255,255,0.3)",
                  border: allSelected ? "1px solid rgba(139,92,246,0.5)" : "1px solid rgba(255,255,255,0.08)",
                }}
              >
                {!selectedCity ? "Select a city first" : !selectedAsset ? "Select an asset first" : selectedMaterials.length === 0 ? "Select materials" : `Run Prediction (${selectedMaterials.length} materials)`}
              </motion.button>
            </motion.div>
          )}

          {step === "predict" && (
            <motion.div
              key="predicting"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="rounded-2xl border border-white/[0.06] bg-gradient-to-br from-white/[0.03] to-transparent p-12 md:p-16 text-center backdrop-blur-sm"
            >
              <div className="w-14 h-14 mx-auto mb-6 border-[3px] border-accent border-t-transparent rounded-full animate-spin" />
              <p className="text-xl font-display font-bold text-white">Running Deterministic Engine</p>
              <p className="text-sm text-white/35 mt-2">Analyzing {selectedMaterials.length} materials across {selectedAsset}...</p>
              <div className="mt-6 max-w-md mx-auto">
                <div className="relative h-2 rounded-full bg-white/[0.05] overflow-hidden">
                  <motion.span
                    animate={{ width: ["0%", "100%"] }}
                    transition={{ duration: 2, ease: "easeInOut" }}
                    className="block h-full rounded-full"
                    style={{ background: "linear-gradient(90deg, var(--accent, #8b5cf6), var(--blue, #6b9eff), var(--magenta, #d946ef))" }}
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 mt-4 text-xs text-white/25 font-display uppercase tracking-wider">
                <span className="px-2 py-0.5 rounded-full border border-white/[0.08] text-white/60">{selectedCity}</span>
                <span className="text-white/15">→</span>
                <span className="px-2 py-0.5 rounded-full border border-white/[0.08] text-white/60">{selectedAsset}</span>
                <span className="text-white/15">→</span>
                <span className="px-2 py-0.5 rounded-full border border-white/[0.08] text-white/60">{selectedMaterials.length} materials</span>
              </div>
            </motion.div>
          )}

          {step === "result" && result && (() => {
            const r = result as any as PredictionResult;
            return (
              <motion.div
                key="result"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-4"
              >
              <div className="rounded-2xl border border-white/[0.06] bg-gradient-to-br from-white/[0.03] to-transparent p-6 md:p-8 backdrop-blur-sm">
                {/* ─── Report Header ─── */}
                <div className="flex items-start justify-between gap-4 mb-6 pb-5 border-b border-white/[0.04]">
                  <div className="min-w-0">
                    <motion.div
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="flex items-center gap-2 text-accent font-display type-label uppercase tracking-[0.22em] mb-1"
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      Engineering Assessment · ISO 9223
                    </motion.div>
                    <h3 className="text-xl md:text-2xl font-display font-black text-white tracking-tight">
                      {r.asset}
                    </h3>
                    <p className="type-caption text-white/30 mt-0.5 font-mono">
                      {r.city} · {r.materials.length} materials · rim: {r.modelVersion}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <p className={`text-xs font-bold font-mono tabular-nums ${
                        r.riskScore > 70 ? "text-magenta" : r.riskScore > 45 ? "text-accent" : "text-emerald-400"
                      }`}>
                        {r.riskScore}<span className="type-small text-white/30 font-mono">/100</span>
                      </p>
                      <p className="type-small text-white/20 font-display uppercase tracking-wider">Risk</p>
                    </div>
                    <motion.div 
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: "spring", stiffness: 200, damping: 15, delay: 0.3 }}
                      className={`px-3 py-1.5 rounded-full border font-display type-small uppercase tracking-[0.16em] ${
                        r.riskLevel === "High" || r.riskLevel === "Critical" ? "border-magenta/30 bg-magenta/10 text-magenta" :
                        r.riskLevel === "Moderate" ? "border-accent/30 bg-accent/10 text-accent" :
                        "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                      }`}
                    >
                      {r.riskLevel}
                    </motion.div>
                  </div>
                </div>

                {/* ─── KPI Row: 4 clear metrics ─── */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
                  {[
                    { label: "Corrosion Rate", value: r.corrosionRate, unit: "mm/yr", icon: TrendingUp, desc: "ISO 9223 first-year steel rate", color: "text-accent" },
                    { label: "Service Life", value: r.lifespan, unit: "years", icon: Clock, desc: "Critical section loss (1.5mm)", color: r.riskScore > 70 ? "text-magenta" : r.riskScore > 45 ? "text-accent" : "text-emerald-400" },
                    { label: "Risk Score", value: r.riskScore, unit: "/100", icon: Shield, desc: `Classification: ${r.riskLevel}`, color: r.riskScore > 70 ? "text-magenta" : r.riskScore > 45 ? "text-accent" : "text-emerald-400" },                    { label: "Materials", value: r.materials.length, unit: "total", icon: Layers, desc: `${r.perMaterialRates.filter((p) => p.isCustom).length} custom added`, color: "text-blue" },
                    ].map((item, idx) => (
                    <motion.div
                      key={item.label}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.15 + idx * 0.08 }}
                      className="rounded-xl border border-white/[0.05] bg-white/[0.02] p-3.5"
                    >
                      <div className="flex items-center gap-1.5 mb-1.5">
                        <item.icon className={`w-3 h-3 ${item.color}`} />
                        <span className="type-label text-white/30 font-display uppercase tracking-[0.16em]">{item.label}</span>
                      </div>
                      <p className="text-lg md:text-xl font-display font-black tabular-nums text-white tracking-tight">
                        {item.value}<span className="type-label text-white/25 font-mono font-medium ml-1">{item.unit}</span>
                      </p>
                      <p className="type-small text-white/20 mt-0.5">{item.desc}</p>
                    </motion.div>
                  ))}
                </div>

                {/* ─── Two-Column Layout: Material Table + Env Summary ─── */}
                <div className="grid md:grid-cols-2 gap-4 mb-4">
                  {/* Material Corrosion Table */}
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="rounded-xl border border-white/[0.05] bg-white/[0.02] p-4"
                  >
                    <div className="flex items-center gap-2 mb-3">
                      <Layers className="w-3.5 h-3.5 text-accent" />
                      <span className="type-label text-white/30 font-display uppercase tracking-[0.16em]">Material Corrosion Breakdown</span>
                    </div>
                    <div className="space-y-2">
                      {r.perMaterialRates.map((item, i: number) => {
                        const maxRate = Math.max(...r.perMaterialRates.map((pmr) => parseFloat(pmr.rate)));
                        const pct = (parseFloat(item.rate) / Math.max(maxRate, 0.001)) * 100;
                        const isCustom = r.assetBaseMaterials && !r.assetBaseMaterials.includes(item.material);
                        return (
                          <div key={item.material} className="flex items-center gap-2.5">
                            <div className="w-1 h-1 rounded-full shrink-0 bg-accent/60" />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2">
                                <span className="type-caption text-white/65 truncate font-medium">{item.material}</span>
                                <span className="type-label font-mono tabular-nums text-white/40 shrink-0">{parseFloat(item.rate).toFixed(4)} mm/yr</span>
                              </div>
                              <div className="relative h-1 rounded-full bg-white/[0.04] mt-1 overflow-hidden">
                                <motion.div
                                  initial={{ width: 0 }}
                                  animate={{ width: `${Math.max(pct, 3)}%` }}
                                  transition={{ duration: 0.8, delay: 0.5 + i * 0.08 }}
                                  className="h-full rounded-full"
                                  style={{ background: "linear-gradient(90deg, var(--blue, #6b9eff), var(--accent, #8b5cf6))" }}
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </motion.div>

                  {/* Environmental Context + Confidence */}
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.35 }}
                    className="space-y-3"
                  >
                    {/* Environmental Parameters */}
                    <div className="rounded-xl border border-white/[0.05] bg-white/[0.02] p-4">
                      <div className="flex items-center gap-2 mb-2.5">
                        <Thermometer className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="type-label text-white/30 font-display uppercase tracking-[0.16em]">Environmental Inputs — {r.city}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 type-caption">
                        {r.envParams ? (
                          <>
                            <div className="flex justify-between"><span className="text-white/30">Temp</span><span className="text-white/70 font-mono tabular-nums">{r.envParams.temperature}°C</span></div>
                            <div className="flex justify-between"><span className="text-white/30">Humidity</span><span className="text-white/70 font-mono tabular-nums">{r.envParams.humidity}%</span></div>
                            <div className="flex justify-between"><span className="text-white/30">Chloride</span><span className="text-white/70 font-mono tabular-nums">{r.envParams.chloride} mg/m²/d</span></div>
                            <div className="flex justify-between"><span className="text-white/30">SO₂</span><span className="text-white/70 font-mono tabular-nums">{r.envParams.so2} mg/m²/d</span></div>
                          </>
                        ) : (
                          <span className="text-white/30 col-span-2">City environmental dataset applied</span>
                        )}
                      </div>
                    </div>

                    {/* Confidence + Severity Indicator */}
                    <div className="rounded-xl border border-white/[0.05] bg-white/[0.02] p-4">
                      <div className="flex items-center gap-2 mb-2.5">
                        <Info className="w-3.5 h-3.5 text-amber-400" />
                        <span className="type-label text-white/30 font-display uppercase tracking-[0.16em]">Assessment Confidence</span>
                      </div>
                      <div className="flex items-center gap-3 mb-2">
                        <span className="type-caption text-white/30">Model confidence:</span>
                        <span className="text-xs font-bold font-mono text-white/70">~72%</span>
                        <span className="type-small text-white/20">ISO standard</span>
                      </div>
                      <div className="flex items-center justify-between type-label text-white/20">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-2.5 h-2.5" />
                          Severity: <span className="text-white/50 font-mono">{r.severity.toFixed(2)}x</span>
                        </span>
                        <span className="type-small">ISO 9223:2012 · rim: {r.modelVersion}</span>
                      </div>
                    </div>
                  </motion.div>
                </div>

                {/* ─── Lifecycle Bar ─── */}
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                  className="rounded-xl border border-white/[0.05] bg-white/[0.02] p-4 mb-4"
                >
                  <div className="flex items-center gap-2 mb-3">
                    <Clock className="w-3.5 h-3.5 text-accent" />
                    <span className="type-label text-white/30 font-display uppercase tracking-[0.16em]">Projected Lifecycle — {r.lifespan} years</span>
                  </div>
                  <div className="relative h-3 rounded-full bg-white/[0.04] overflow-hidden flex">
                    <div className="h-full bg-emerald-500/50" style={{ width: "25%" }} />
                    <div className="h-full bg-blue/50" style={{ width: "30%" }} />
                    <div className="h-full bg-accent/50" style={{ width: "25%" }} />
                    <div className="h-full bg-magenta/50" style={{ width: "20%" }} />
                  </div>
                  <div className="flex justify-between type-small text-white/20 mt-1">
                    <span>Year {parseFloat(r.lifespan) <= 1 ? "0" : "0"}</span>
                    <span>~{Math.round(parseFloat(r.lifespan) * 0.25)} yr — Initiation</span>
                    <span>~{Math.round(parseFloat(r.lifespan) * 0.55)} yr — Active</span>
                    <span>~{Math.round(parseFloat(r.lifespan))} yr — End</span>
                  </div>
                  <div className="flex items-center gap-4 mt-2 pt-2 border-t border-white/[0.03] type-small text-white/15">
                    <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Serviceable</span>
                    <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-blue" /> Initiation</span>
                    <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-accent" /> Active</span>
                    <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-magenta" /> End</span>
                  </div>
                </motion.div>

                {/* ─── Engineering Summary Text ─── */}
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.45 }}
                  className="rounded-xl border border-white/[0.05] bg-white/[0.02] p-4"
                >
                  <div className="flex items-center gap-2 mb-2.5">
                    <FileText className="w-3.5 h-3.5 text-blue" />
                    <span className="type-label text-white/30 font-display uppercase tracking-[0.16em]">Engineering Summary</span>
                  </div>
                  <p className="type-caption text-white/50 leading-relaxed">
                    {r.asset} in {r.city}: estimated corrosion rate of {parseFloat(r.corrosionRate).toFixed(4)} mm/yr per ISO 9223:2012.
                    With {r.materials.length} construction materials, the worst-case material reaches critical section loss (1.5mm) in approximately {r.lifespan} years.
                    Overall risk classification: <strong className="text-white/70">{r.riskLevel}</strong>.
                  </p>
                  <div className="flex flex-wrap gap-1.5 mt-2.5 pt-2.5 border-t border-white/[0.03]">
                    <span className="px-2 py-[2px] rounded-full border border-white/[0.06] type-small text-white/25">{r.city}</span>
                    <span className="px-2 py-[2px] rounded-full border border-white/[0.06] type-small text-white/25">{r.asset}</span>                        {r.materials.slice(0, 5).map((m: string) => (
                      <span key={m} className="px-2 py-[2px] rounded-full border border-white/[0.06] type-small text-white/20">{m}</span>
                    ))}
                    {r.materials.length > 5 && (
                      <span className="px-2 py-[2px] rounded-full border border-white/[0.06] type-small text-white/15">+{r.materials.length - 5}</span>
                    )}
                  </div>
                </motion.div>
              </div>

              {/* ─── Action Buttons ─── */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.55 }}
                className="flex flex-col sm:flex-row gap-3"
              >
                <button
                  onClick={reset}
                  className="flex-1 py-3 rounded-xl bg-accent text-white font-display font-bold type-label uppercase tracking-[0.2em] hover:brightness-110 transition-all flex items-center justify-center gap-2"
                >
                  <ArrowRight className="w-3 h-3" />
                  New Prediction
                </button>
                <button
                  onClick={() => {
                    if (typeof window !== 'undefined') {
                      try {
                        sessionStorage.setItem('pcm_last_prediction', JSON.stringify(result));
                      } catch {}
                      window.location.href = '/simulations';
                    }
                  }}
                  className="flex-1 py-3 rounded-xl border border-white/[0.1] text-white/60 font-display font-bold type-label uppercase tracking-[0.2em] hover:border-accent/30 hover:text-accent transition-all text-center flex items-center justify-center gap-2 cursor-pointer"
                >
                  <BarChart3 className="w-3 h-3" />
                  Full Engineering Report →
                </button>
              </motion.div>
            </motion.div>
            );
          })()}
        </AnimatePresence>
      </div>
    </section>
  );
}

/* ─── Materials Preview Section ─── */

function MaterialsPreviewSection() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const descRef = useRef<HTMLParagraphElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const section = sectionRef.current;
      if (!section) return;

      gsap.set(headingRef.current, { autoAlpha: 0, clipPath: "inset(0 100% 0 0)" });
      gsap.set(descRef.current, { autoAlpha: 0, y: 30 });

      gsap.to(headingRef.current, {
        scrollTrigger: { trigger: section, start: "top 80%", toggleActions: "play none none none" },
        duration: 1.4,
        autoAlpha: 1,
        clipPath: "inset(0 0% 0 0)",
        ease: "power4.inOut",
      });

      gsap.to(descRef.current, {
        scrollTrigger: { trigger: section, start: "top 78%", toggleActions: "play none none none" },
        duration: 1.0,
        autoAlpha: 1,
        y: 0,
        ease: "power3.out",
        delay: 0.2,
      });

      if (bgRef.current) {
        gsap.to(bgRef.current, {
          scrollTrigger: { trigger: section, start: "top bottom", end: "bottom top", scrub: 1.6 },
          y: -50,
          scale: 1.4,
          ease: "none",
        });
      }
    }, sectionRef);
    requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => ctx.revert();
  }, []);

  return (
    <section ref={sectionRef} id="materials" className="relative py-24 md:py-32 border-t border-white/[0.04] scroll-mt-24">
      {/* Parallax bg orb */}
      <div ref={bgRef} className="absolute -left-24 bottom-[10%] h-72 w-72 rounded-full opacity-[0.06] blur-3xl pointer-events-none" style={{ background: "radial-gradient(circle, var(--magenta, #d946ef), transparent)" }} />
      <div className="max-w-7xl mx-auto px-4 md:px-8">
        <div className="mb-12">
          <motion.span
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="text-accent font-display text-xs uppercase tracking-[0.22em]"
          >
            03 · Materials
          </motion.span>
          <h2 ref={headingRef} className="text-4xl md:text-6xl lg:text-7xl font-display font-black uppercase tracking-tight text-white mt-4 leading-[0.95]">
            {totalMaterials} Construction Materials
          </h2>
          <p ref={descRef} className="text-white/45 max-w-2xl mt-5 leading-relaxed text-base md:text-lg font-light">
            {MATERIAL_CATEGORIES.length} categories covering every major construction material type with full electrochemical properties and engineering specifications.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {MATERIAL_CATEGORIES.map((cat, i) => (
            <motion.div
              key={cat.category}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ delay: i * 0.08 }}
              className="group rounded-2xl border border-white/[0.06] bg-gradient-to-br from-white/[0.03] to-transparent p-4 hover:border-accent/20 hover:bg-white/[0.04] transition-all duration-300 backdrop-blur-sm"
            >
              <div className="w-10 h-10 rounded-xl bg-accent/10 border border-accent/20 flex items-center justify-center mb-3">
                {[BrickWall, Cog, Diamond, Beaker, TreePine, BrickWall, TestTube, Sun][i] && (() => {
                  const Icon = [BrickWall, Cog, Diamond, Beaker, TreePine, BrickWall, TestTube, Sun][i];
                  return <Icon className="w-5 h-5 text-accent" />;
                })()}
              </div>
              <h3 className="text-base font-display font-bold text-white/85 mb-1">{cat.category}</h3>
              <p className="text-xs text-white/25 font-mono">{cat.count} materials</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {cat.materials.slice(0, 3).map(m => (
                  <span key={m.name} className="px-2 py-[3px] rounded-full border border-white/[0.06] type-label text-white/25 truncate max-w-[100px]">
                    {m.name}
                  </span>
                ))}
                {cat.materials.length > 3 && (
                  <span className="type-caption text-white/20">+{cat.materials.length - 3}</span>
                )}
              </div>
            </motion.div>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="mt-8 text-center"
        >
          <Link
            href="/materials"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-white/[0.1] text-white/60 font-display type-label uppercase tracking-[0.22em] hover:border-accent/40 hover:text-accent transition-all"
          >
            View Full Material Database <ArrowRight className="w-3 h-3" />
          </Link>
        </motion.div>
      </div>
    </section>
  );
}

/* ─── Assets Section ─── */

function AssetsPreviewSection() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const descRef = useRef<HTMLParagraphElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const section = sectionRef.current;
      if (!section) return;

      gsap.set(headingRef.current, { autoAlpha: 0, clipPath: "inset(0 100% 0 0)" });
      gsap.set(descRef.current, { autoAlpha: 0, y: 30 });

      gsap.to(headingRef.current, {
        scrollTrigger: { trigger: section, start: "top 80%", toggleActions: "play none none none" },
        duration: 1.4,
        autoAlpha: 1,
        clipPath: "inset(0 0% 0 0)",
        ease: "power4.inOut",
      });

      gsap.to(descRef.current, {
        scrollTrigger: { trigger: section, start: "top 78%", toggleActions: "play none none none" },
        duration: 1.0,
        autoAlpha: 1,
        y: 0,
        ease: "power3.out",
        delay: 0.2,
      });

      if (bgRef.current) {
        gsap.to(bgRef.current, {
          scrollTrigger: { trigger: section, start: "top bottom", end: "bottom top", scrub: 1.4 },
          x: -50,
          y: 30,
          ease: "none",
        });
      }
    }, sectionRef);
    requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => ctx.revert();
  }, []);

  const globalAssets = ASSET_PROFILES.filter(a => a.category === "Global").slice(0, 8);
  
  return (
    <section ref={sectionRef} id="assets" className="relative py-24 md:py-32 scroll-mt-24">
      {/* Parallax bg orb */}
      <div ref={bgRef} className="absolute -right-28 top-[15%] h-80 w-80 rounded-full opacity-[0.06] blur-3xl pointer-events-none" style={{ background: "radial-gradient(circle, var(--blue, #6b9eff), transparent)" }} />
      <div className="max-w-7xl mx-auto px-4 md:px-8">
        <div className="mb-12">
          <motion.span
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="text-accent font-display text-xs uppercase tracking-[0.22em]"
          >
            02 · Assets
          </motion.span>
          <h2 ref={headingRef} className="text-4xl md:text-6xl lg:text-7xl font-display font-black uppercase tracking-tight text-white mt-4 leading-[0.95]">
            {totalAssets} Infrastructure Profiles
          </h2>
          <p ref={descRef} className="text-white/45 max-w-2xl mt-5 leading-relaxed text-base md:text-lg font-light">
            Global and city-specific asset profiles with full material composition mappings across {CITIES.length} calibrated cities.
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {globalAssets.map((asset, i) => (
            <motion.div
              key={asset.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ delay: i * 0.05 }}
              className="group rounded-2xl border border-white/[0.06] bg-gradient-to-br from-white/[0.03] to-transparent p-4 hover:border-accent/20 hover:bg-white/[0.04] transition-all duration-300 backdrop-blur-sm"
            >
              <div className="flex items-center gap-2 mb-2">
                <HardHat className="w-4 h-4 text-accent" />
                <h3 className="text-sm font-display font-bold text-white/85 truncate">{asset.name}</h3>
              </div>
              <div className="flex flex-wrap gap-1">
                {asset.materials.slice(0, 3).map(m => (
                  <span key={m} className="px-2 py-[3px] rounded-full border border-white/[0.06] type-label text-white/25 truncate max-w-[90px]">{m}</span>
                ))}
              </div>
            </motion.div>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="mt-8 text-center"
        >
          <Link
            href="/infrastructure"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-white/[0.1] text-white/60 font-display type-label uppercase tracking-[0.22em] hover:border-accent/40 hover:text-accent transition-all"
          >
            View All {totalAssets} Assets <ArrowRight className="w-3 h-3" />
          </Link>
        </motion.div>
      </div>
    </section>
  );
}

/* ─── Footer ─── */

function Footer() {
  return (
    <footer className="border-t border-white/[0.04] py-12">
      <div className="max-w-7xl mx-auto px-4 md:px-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-12">
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 rounded-lg bg-accent/15 border border-accent/30 flex items-center justify-center">
                <Hexagon className="w-4 h-4 text-accent/80" />
              </div>
              <span className="text-sm font-display font-bold tracking-[0.08em] uppercase text-white/70">Predictive Corrosion Modeling</span>
            </div>
            <p className="text-xs text-white/25 leading-relaxed max-w-xs">
              Deterministic corrosion intelligence platform. Physics-based predictions for infrastructure lifecycle management.
            </p>
          </div>

          <div>
            <h4 className="text-xs text-white/35 font-display uppercase tracking-[0.18em] mb-4">Platform</h4>
            <div className="space-y-2">
              {["/dashboard", "/simulations", "/materials", "/environments"].map(href => (
                <Link key={href} href={href} className="block text-sm text-white/25 hover:text-accent transition-colors">
                  {href.slice(1).charAt(0).toUpperCase() + href.slice(2)}
                </Link>
              ))}
            </div>
          </div>

          <div>
            <h4 className="text-xs text-white/35 font-display uppercase tracking-[0.18em] mb-4">Data</h4>
            <div className="space-y-2">
              <span className="block text-sm text-white/25">{totalCities} Cities</span>
              <span className="block text-sm text-white/25">{totalAssets} Assets</span>
              <span className="block text-sm text-white/25">{totalMaterials} Materials</span>
            </div>
          </div>

          <div>
            <h4 className="text-xs text-white/35 font-display uppercase tracking-[0.18em] mb-4">Account</h4>
            <div className="space-y-2">
              <Link href="/auth/login" className="block text-sm text-white/25 hover:text-accent transition-colors">Sign In</Link>
              <Link href="/auth/register" className="block text-sm text-white/25 hover:text-accent transition-colors">Register</Link>
              <Link href="/demo" className="block text-sm text-white/25 hover:text-accent transition-colors">Book Demo</Link>
            </div>
          </div>
        </div>

        <div className="pt-8 border-t border-white/[0.04] flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-xs text-white/15">
            © {new Date().getFullYear()} Predictive Corrosion Modeling. Deterministic corrosion intelligence.
          </p>
          <div className="flex items-center gap-4 text-xs text-white/15">
            <span>v2.4.1</span>
            <span>Engine: Deterministic</span>
            <span>Status: Operational</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

/* ─── Main Export ─── */

const totalCities = CITIES.length;
const totalAssets = ASSET_PROFILES.length;
const totalMaterials = MATERIAL_CATEGORIES.reduce((acc, cat) => acc + cat.count, 0);

export default function HomePageNew() {
  return (
    <div className="text-white min-h-dvh bg-[#07080d]">
      {/* Film grain overlay */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        <div 
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='0.5'/%3E%3C/svg%3E")`,
            backgroundRepeat: 'repeat',
            backgroundSize: '256px 256px',
          }}
        />
        {/* Grid overlay */}
        <div 
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: 'linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)',
            backgroundSize: '60px 60px',
            maskImage: 'radial-gradient(circle at 50% 30%, black 30%, transparent 80%)',
          }}
        />
      </div>
      <CinematicHero />
      <ParallaxTransition />
      <CtaSection />
      <div className="relative z-10">
        <Navbar />
        <CitiesSection />
        <AssetsPreviewSection />
        <MaterialsPreviewSection />
        <FeaturesSection />
        <PredictSection />
        <Footer />
      </div>
    </div>
  );
}
