"use client";

import React, { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { cn } from "@/lib/utils";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const INJECTED_STYLES = `
  .gsap-reveal { visibility: hidden; }

  /* ═══ MULTICOLOR GRADIENT TEXT EFFECTS ═══ */
  .text-gradient-accent {
      background: linear-gradient(135deg, #6b9eff 0%, #8b5cf6 50%, #a78bfa 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
  }
  .text-gradient-premium {
      background: linear-gradient(135deg, #8b5cf6 0%, #d946ef 50%, #f472b6 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
  }
  .text-gradient-rainbow {
      background: linear-gradient(90deg, #6b9eff, #8b5cf6, #d946ef, #f472b6, #fbbf24, #6b9eff);
      background-size: 200% 100%;
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
      animation: gradient-shift 6s ease-in-out infinite;
  }
  .text-highlight-glow {
      text-shadow: 0 0 40px rgba(139,92,246,0.3), 0 0 80px rgba(139,92,246,0.15);
  }
  .text-dominant {
      font-size: clamp(1.5rem, 4vw, 2.8rem);
      font-weight: 900;
      letter-spacing: -0.03em;
      line-height: 1.15;
  }
  .text-dominant-small {
      font-size: clamp(0.85rem, 1.8vw, 1.15rem);
      font-weight: 400;
      letter-spacing: 0.04em;
      opacity: 0.7;
  }

  @keyframes gradient-shift {
      0%, 100% { background-position: 0% 50%; }
      50% { background-position: 100% 50%; }
  }

  /* Physical Tactile Buttons */
  .btn-modern-light, .btn-modern-dark {
      transition: all 0.4s cubic-bezier(0.25, 1, 0.5, 1);
  }
  .btn-modern-light {
      background: linear-gradient(180deg, #FFFFFF 0%, #F1F5F9 100%);
      color: #0F172A;
      box-shadow: 0 0 0 1px rgba(0,0,0,0.05), 0 2px 4px rgba(0,0,0,0.1), 0 12px 24px -4px rgba(0,0,0,0.3), inset 0 1px 1px rgba(255,255,255,1), inset 0 -3px 6px rgba(0,0,0,0.06);
  }
  .btn-modern-light:hover {
      transform: translateY(-3px);
      box-shadow: 0 0 0 1px rgba(0,0,0,0.05), 0 6px 12px -2px rgba(0,0,0,0.15), 0 20px 32px -6px rgba(0,0,0,0.4), inset 0 1px 1px rgba(255,255,255,1), inset 0 -3px 6px rgba(0,0,0,0.06);
  }
  .btn-modern-light:active {
      transform: translateY(1px);
      background: linear-gradient(180deg, #F1F5F9 0%, #E2E8F0 100%);
      box-shadow: 0 0 0 1px rgba(0,0,0,0.1), 0 1px 2px rgba(0,0,0,0.1), inset 0 3px 6px rgba(0,0,0,0.1), inset 0 0 0 1px rgba(0,0,0,0.02);
  }
  .btn-modern-dark {
      background: linear-gradient(180deg, #27272A 0%, #18181B 100%);
      color: #FFFFFF;
      box-shadow: 0 0 0 1px rgba(255,255,255,0.1), 0 2px 4px rgba(0,0,0,0.6), 0 12px 24px -4px rgba(0,0,0,0.9), inset 0 1px 1px rgba(255,255,255,0.15), inset 0 -3px 6px rgba(0,0,0,0.8);
  }
  .btn-modern-dark:hover {
      transform: translateY(-3px);
      background: linear-gradient(180deg, #3F3F46 0%, #27272A 100%);
      box-shadow: 0 0 0 1px rgba(255,255,255,0.15), 0 6px 12px -2px rgba(0,0,0,0.7), 0 20px 32px -6px rgba(0,0,0,1), inset 0 1px 1px rgba(255,255,255,0.2), inset 0 -3px 6px rgba(0,0,0,0.8);
  }
  .btn-modern-dark:active {
      transform: translateY(1px);
      background: #18181B;
      box-shadow: 0 0 0 1px rgba(255,255,255,0.05), inset 0 3px 8px rgba(0,0,0,0.9), inset 0 0 0 1px rgba(0,0,0,0.5);
  }
`;

export interface CinematicHeroProps extends React.HTMLAttributes<HTMLDivElement> {
  tagline1?: string;
  tagline2?: string;
  className?: string;
}

export function CinematicHero({ 
  tagline1 = "Predict corrosion,",
  tagline2 = "protect the future.",
  className, 
  ...props 
}: CinematicHeroProps) {
  
  const containerRef = useRef<HTMLDivElement>(null);
  const parallaxBg1 = useRef<HTMLDivElement>(null);
  const parallaxBg2 = useRef<HTMLDivElement>(null);
  const parallaxBg3 = useRef<HTMLDivElement>(null);
  const parallaxBg4 = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      // ── PARALLAX BACKGROUND — orbs drift at different scroll speeds ──
      if (parallaxBg1.current) {
        gsap.to(parallaxBg1.current, {
          scrollTrigger: { trigger: containerRef.current, start: "top bottom", end: "bottom top", scrub: 1.2 },
          x: -80, y: 40, rotation: 20, ease: "none",
        });
      }
      if (parallaxBg2.current) {
        gsap.to(parallaxBg2.current, {
          scrollTrigger: { trigger: containerRef.current, start: "top bottom", end: "bottom top", scrub: 0.8 },
          x: 60, y: -50, rotation: -15, ease: "none",
        });
      }
      if (parallaxBg3.current) {
        gsap.to(parallaxBg3.current, {
          scrollTrigger: { trigger: containerRef.current, start: "top bottom", end: "bottom top", scrub: 1.6 },
          x: 40, y: 60, scale: 1.4, ease: "none",
        });
      }
      if (parallaxBg4.current) {
        gsap.to(parallaxBg4.current, {
          scrollTrigger: { trigger: containerRef.current, start: "top bottom", end: "bottom top", scrub: 1.0 },
          x: -40, y: -30, scale: 1.2, ease: "none",
        });
      }

      // ── INITIAL STATES ──
      gsap.set(".text-track", { autoAlpha: 0, y: 60, scale: 0.85, rotationX: -20 });
      gsap.set(".text-days", { autoAlpha: 1, clipPath: "inset(0 100% 0 0)" });
      gsap.set(".gsap-dominant", { autoAlpha: 0, y: 30 });

      // ── INTRO — text animates in on load ──
      const introTl = gsap.timeline({ delay: 0.3 });
      introTl
        .to(".text-track", { duration: 1.8, autoAlpha: 1, y: 0, scale: 1, rotationX: 0, ease: "expo.out" })
        .to(".text-days", { duration: 1.4, clipPath: "inset(0 0% 0 0)", ease: "power4.inOut" }, "-=1.0")
        .to(".gsap-dominant", { duration: 1.2, autoAlpha: 1, y: 0, ease: "power3.out" }, "-=0.5");

      // ── SCROLL — hero text gently fades as it scrolls past viewport ──
      gsap.to(".hero-text-wrapper", {
        scrollTrigger: {
          trigger: containerRef.current,
          start: "top top",
          end: "bottom top",
          scrub: 1.2,
        },
        opacity: 0,
        scale: 0.92,
        y: -60,
        ease: "power2.inOut",
      });

    }, containerRef);

    requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });

    return () => ctx.revert();
  },[]);

  return (
    <div
      ref={containerRef}
      className={cn("relative w-screen h-dvh flex items-center justify-center bg-background text-foreground font-sans antialiased overflow-hidden", className)}
      style={{ perspective: "1500px" }}
      {...props}
    >
      <style dangerouslySetInnerHTML={{ __html: INJECTED_STYLES }} />

      {/* Parallax background orbs */}
      <div ref={parallaxBg1} className="absolute -left-32 top-[15%] h-64 w-64 rounded-full opacity-[0.08] blur-3xl pointer-events-none" style={{ background: "radial-gradient(circle, #8b5cf6, transparent)" }} />
      <div ref={parallaxBg2} className="absolute -right-24 top-[5%] h-80 w-80 rounded-full opacity-[0.06] blur-3xl pointer-events-none" style={{ background: "radial-gradient(circle, #6b9eff, transparent)" }} />
      <div ref={parallaxBg3} className="absolute left-1/4 bottom-[10%] h-56 w-56 rounded-full opacity-[0.05] blur-3xl pointer-events-none" style={{ background: "radial-gradient(circle, #d946ef, transparent)" }} />
      <div ref={parallaxBg4} className="absolute right-1/3 bottom-[25%] h-48 w-48 rounded-full opacity-[0.06] blur-3xl pointer-events-none" style={{ background: "radial-gradient(circle, #f472b6, transparent)" }} />

      {/* HERO TEXT */}
      <div className="hero-text-wrapper absolute inset-0 z-10 flex flex-col items-center justify-start pt-[20vh] text-center w-screen px-4 will-change-transform">
        <h1 className="text-track gsap-reveal text-5xl md:text-7xl lg:text-[6rem] font-bold tracking-tight mb-2">
          <span className="text-gradient-accent text-highlight-glow">{tagline1}</span>
        </h1>
        <h1 className="text-days gsap-reveal text-5xl md:text-7xl lg:text-[6rem] font-extrabold tracking-tighter mb-8">
          <span className="text-gradient-premium text-highlight-glow">{tagline2}</span>
        </h1>
        <div className="gsap-dominant gsap-reveal flex flex-col items-center gap-3">
          <p className="text-dominant">
            <span className="text-gradient-rainbow">Decades of data.</span>
            <br />
            <span className="text-gradient-premium">Minutes to decide.</span>
          </p>
          <p className="text-dominant-small text-white/50 max-w-lg mx-auto">
            Predictive modeling that sees failure before it happens.
          </p>
        </div>
      </div>


    </div>
  );
}
