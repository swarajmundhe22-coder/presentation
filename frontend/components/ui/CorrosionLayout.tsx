// ============================================================
// CORROSION Design System — CorrosionLayout
// Layout wrapper with sidebar + header + content
// ============================================================

"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { cn } from "../../lib/utils";
import { fadeUpVariants } from "./animations";
import CorrosionSidebar from "./CorrosionSidebar";
import type { CorrosionLayoutProps } from "./types";

export const CorrosionLayout: React.FC<CorrosionLayoutProps> = ({
  sidebar,
  header,
  children,
  className,
}) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div className={cn("flex h-dvh overflow-hidden bg-[var(--bg-primary)]", className)}>
      {/* Sidebar */}
      {sidebar && (
        <div className="shrink-0">
          {sidebar}
        </div>
      )}

      {/* Main Area */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        {/* Header */}
        {header && (
          <header className="shrink-0 border-b border-white/[0.04] bg-[var(--glass-bg-dark)] backdrop-blur-[var(--glass-blur-xl)]">
            {header}
          </header>
        )}

        {/* Content */}
        <motion.main
          initial="hidden"
          animate="visible"
          variants={fadeUpVariants}
          className="flex-1 overflow-y-auto"
        >
          <div className="p-6 md:p-8 max-w-7xl mx-auto">
            {children}
          </div>
        </motion.main>
      </div>
    </div>
  );
};

/* ─── Pre-built header for use with CorrosionLayout ─── */

export function CorrosionHeader({
  title,
  subtitle,
  actions,
  className,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn(
      "flex items-center justify-between px-6 py-4",
      className
    )}>
      <div>
        <h1 className="text-lg font-bold font-display text-white/90">{title}</h1>
        {subtitle && (
          <p className="text-xs font-mono text-white/35 mt-0.5">{subtitle}</p>
        )}
      </div>
      {actions && (
        <div className="flex items-center gap-2">
          {actions}
        </div>
      )}
    </div>
  );
}

export default CorrosionLayout;
