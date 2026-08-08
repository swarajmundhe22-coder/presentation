import React from "react";

/* ─── Shimmer Glass Skeleton ─── */
export function SkeletonBlock({ className = "", width, height }: {
  className?: string;
  width?: string | number;
  height?: string | number;
}) {
  return (
    <div
      className={`animate-pulse rounded-xl bg-gradient-to-br from-white/[0.04] via-white/[0.02] to-transparent border border-white/[0.04] ${className}`}
      style={{ width: width ?? "100%", height: height ?? "3rem" }}
    />
  );
}

/* ─── Glass Card Skeleton ─── */
export function SkeletonCard() {
  return (
    <div className="glass-md rounded-xl border border-white/[0.06] p-5 space-y-3">
      <SkeletonBlock width="40%" height="0.75rem" />
      <SkeletonBlock width="75%" height="1.25rem" />
      <SkeletonBlock width="100%" height="0.75rem" />
      <div className="flex gap-2 pt-2">
        <SkeletonBlock width="4rem" height="1.5rem" className="rounded-full" />
        <SkeletonBlock width="5rem" height="1.5rem" className="rounded-full" />
      </div>
    </div>
  );
}

/* ─── Dashboard Stats Skeleton ─── */
export function SkeletonStatsGrid({ count = 3 }: { count?: number }) {
  return (
    <div className="grid gap-4 md:grid-cols-3 mb-6">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="glass-illuminated rounded-xl px-5 py-4 space-y-2">
          <SkeletonBlock width="50%" height="0.7rem" />
          <SkeletonBlock width="30%" height="2rem" />
          <SkeletonBlock width="60%" height="0.6rem" />
        </div>
      ))}
    </div>
  );
}

/* ─── Table Row Skeleton ─── */
export function SkeletonTableRow({ cols = 4 }: { cols?: number }) {
  return (
    <div className="flex gap-4 border-b border-white/[0.04] px-4 py-3">
      {Array.from({ length: cols }).map((_, i) => (
        <SkeletonBlock key={i} className="flex-1" height="0.8rem" />
      ))}
    </div>
  );
}

/* ─── Page Content Skeleton ─── */
export function SkeletonPage() {
  return (
    <div className="space-y-6">
      <SkeletonBlock height="2rem" width="60%" />
      <SkeletonBlock height="1rem" width="80%" />
      <SkeletonStatsGrid />
      <div className="grid gap-4 md:grid-cols-2">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>
    </div>
  );
}

/* ─── Full-Page Loading Overlay ─── */
export function LoadingOverlay({ label = "Loading..." }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-24">
      <div className="relative">
        <div className="h-12 w-12 animate-spin rounded-full border-2 border-accent/20 border-t-accent" />
        <div className="absolute inset-0 h-12 w-12 animate-pulse rounded-full bg-accent/5 blur-xl" />
      </div>
      <p className="mt-4 type-body-sm text-white/40">{label}</p>
    </div>
  );
}
