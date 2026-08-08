"use client";
// ============================================================
// useDeviceType — Auto-detects device type from viewport width
// Mobile: < 640px | Tablet: 640-1024px | Desktop: > 1024px
// ============================================================

import { useState, useEffect } from "react";

type DeviceType = "mobile" | "tablet" | "desktop";

const BREAKPOINTS = {
  mobile: 640,
  tablet: 1024,
} as const;

export function useDeviceType(): {
  device: DeviceType;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  width: number;
} {
  const [width, setWidth] = useState<number | null>(
    typeof window !== "undefined" ? window.innerWidth : null
  );

  useEffect(() => {
    let rafId: number;
    const handleResize = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        setWidth(window.innerWidth);
      });
    };

    window.addEventListener("resize", handleResize, { passive: true });
    setWidth(window.innerWidth);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  const device: DeviceType =
    (width ?? 1024) < BREAKPOINTS.mobile
      ? "mobile"
      : (width ?? 1024) < BREAKPOINTS.tablet
        ? "tablet"
        : "desktop";

  return {
    device,
    isMobile: device === "mobile",
    isTablet: device === "tablet",
    isDesktop: device === "desktop",
    width: width ?? 1024,
  };
}
