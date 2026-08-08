import type { AppProps } from "next/app";
import Head from "next/head";
import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import { ThemeProvider } from "next-themes";
import ErrorBoundary from "../components/ErrorBoundary";
import { migrateFromLegacy } from "../lib/storageKeys";


import "../styles/globals.css";
import "../styles/micro-interactions.css";
import "../styles/outsource.css";
import "../styles/local-simulated.css";
import "../components/ui-states/animations.css";
import { UIStateProvider } from "../components/ui-states";

const SITE_NAME = "Predictive Corrosion Modeling";
const SITE_DESC =
  "Deterministic corrosion intelligence platform. Physics-based predictions for infrastructure lifecycle management using ISO 9223 standards.";
const SITE_URL = "https://predicive-corrosion-modeling.vercel.app";

export default function App({ Component, pageProps }: AppProps) {
  const router = useRouter();
  const [reducedMotion, setReducedMotion] = useState(false);

  // Migrate legacy storage keys to pcm_ prefix on first load
  useEffect(() => {
    try {
      migrateFromLegacy();
    } catch {
      // Silent — migration is best-effort
    }
  }, []);

  // Detect prefers-reduced-motion at runtime
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  // Global mouse-tracking for glass panel glow effect (throttled via rAF, cached element)
  useEffect(() => {
    let raf: number;
    let cachedEl: HTMLElement | null = null;
    const onMouseMove = (e: MouseEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const target = e.target as HTMLElement;
        if (!cachedEl || !cachedEl.contains(target)) {
          cachedEl = target?.closest?.('.glass-illuminated') as HTMLElement | null;
          if (!cachedEl) return;
        }
        if (cachedEl) {
          const rect = cachedEl.getBoundingClientRect();
          const x = ((e.clientX - rect.left) / rect.width) * 100;
          const y = ((e.clientY - rect.top) / rect.height) * 100;
          cachedEl.style.setProperty('--mouse-x', `${x}%`);
          cachedEl.style.setProperty('--mouse-y', `${y}%`);
        }
      });
    };
    document.addEventListener('mousemove', onMouseMove, { passive: true });
    return () => {
      document.removeEventListener('mousemove', onMouseMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  // Register Service Worker for PWA support
  useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js')
    }
  }, []);
  return (
    <>
      <Head>
        {/* Primary Meta Tags */}
        <title>{SITE_NAME}</title>
        <meta name="description" content={SITE_DESC} />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#07080d" />

        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="PCM" />
        <link rel="apple-touch-icon" href="/icon-192.png" />
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png" />
        <link rel="manifest" href="/manifest.json" />
        {/* Open Graph */}
        <meta property="og:type" content="website" />
        <meta property="og:title" content={SITE_NAME} />
        <meta property="og:description" content={SITE_DESC} />
        <meta property="og:url" content={SITE_URL} />
        <meta property="og:site_name" content={SITE_NAME} />

        {/* Twitter */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={SITE_NAME} />
        <meta name="twitter:description" content={SITE_DESC} />

        {/* Structured Data */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "SoftwareApplication",
              name: SITE_NAME,
              description: SITE_DESC,
              applicationCategory: "EngineeringApplication",
              operatingSystem: "Web",
              offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
            }),
          }}
        />
      </Head>

      {/* Skip-to-content link for keyboard users */}
      <a href="#main-content" className="skip-to-content">
        Skip to main content
      </a>

      {/* Off-screen heading for screen readers */}
      <h1 className="sr-only" style={{
        position: "absolute",
        width: "1px", height: "1px", padding: 0, margin: "-1px",
        overflow: "hidden", clip: "rect(0,0,0,0)", whiteSpace: "nowrap", border: 0
      }}>
        {SITE_NAME}
      </h1>

      <ThemeProvider attribute="data-theme" defaultTheme="dark" enableSystem>
        <UIStateProvider>
        <ErrorBoundary>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={router.asPath}
            initial={reducedMotion ? {} : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? {} : { opacity: 0, y: -8 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            id="main-content"
          >
            <Component {...pageProps} />
          </motion.div>
          </AnimatePresence>
        </ErrorBoundary>
        </UIStateProvider>
      </ThemeProvider>
    </>
  );
}
