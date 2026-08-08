// ============================================================
// CORROSION Design System — CorrosionSidebar
// Collapsible sidebar navigation with user profile
// ============================================================

"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, LogOut } from "lucide-react";
import { cn } from "../../lib/utils";
import { sidebarVariants } from "./animations";
import type { CorrosionSidebarProps, NavItem } from "./types";

/* ─── Sidebar Nav Item ─── */

function SidebarNavItem({
  item,
  collapsed,
  isActive,
  onClick,
}: {
  item: NavItem;
  collapsed: boolean;
  isActive?: boolean;
  onClick?: (item: NavItem) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const hasChildren = item.children && item.children.length > 0;

  const linkContent = (
    <>
      {/* Active indicator */}
      {isActive && (
        <motion.div
          layoutId="sidebar-active"
          className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-full bg-accent"
          transition={{ type: "spring", stiffness: 300, damping: 25 }}
        />
      )}

      {/* Icon */}
      <div className={cn(
        "flex items-center justify-center w-7 h-7 rounded-lg shrink-0 transition-all",
        isActive ? "bg-accent/15" : "bg-white/[0.04] group-hover:bg-white/[0.06]"
      )}>
        <span className="w-4 h-4">{item.icon}</span>
      </div>

      {/* Label */}
      {!collapsed && (
        <span className="flex-1 text-left text-sm font-medium truncate">
          {item.label}
        </span>
      )}

      {/* Badge */}
      {!collapsed && item.badge != null && (
        <span className="px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold bg-accent/15 text-accent">
          {item.badge}
        </span>
      )}

      {/* Chevron for expandable */}
      {hasChildren && !collapsed && (
        <motion.div
          animate={{ rotate: expanded ? 180 : 0 }}
          transition={{ duration: 0.2 }}
        >
          <ChevronRight className="w-3 h-3 text-white/25" />
        </motion.div>
      )}
    </>
  );

  const baseClass = cn(
    "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group relative",
    isActive
      ? "bg-accent/10 text-accent border border-accent/20"
      : "text-white/40 hover:text-white/70 hover:bg-white/[0.04] border border-transparent"
  );

  return (
    <div>
      {item.href && !hasChildren ? (
        <Link
          href={item.href}
          className={`${baseClass} block`}
          title={collapsed ? item.label : undefined}
          aria-current={isActive ? "page" : undefined}
        >
          {linkContent}
        </Link>
      ) : (
        <button
          type="button"
          onClick={() => {
            if (hasChildren) setExpanded(!expanded);
            else onClick?.(item);
          }}
          className={baseClass}
          title={collapsed ? item.label : undefined}
        >
        {/* Active indicator */}
        {isActive && (
          <motion.div
            layoutId="sidebar-active"
            className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-full bg-accent"
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
          />
        )}

        {/* Icon */}
        <div className={cn(
          "flex items-center justify-center w-7 h-7 rounded-lg shrink-0 transition-all",
          isActive ? "bg-accent/15" : "bg-white/[0.04] group-hover:bg-white/[0.06]"
        )}>
          <span className="w-4 h-4">{item.icon}</span>
        </div>

        {/* Label */}
        {!collapsed && (
          <span className="flex-1 text-left text-sm font-medium truncate">
            {item.label}
          </span>
        )}

        {/* Badge */}
        {!collapsed && item.badge != null && (
          <span className="px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold bg-accent/15 text-accent">
            {item.badge}
          </span>
        )}

        {/* Chevron for expandable */}
        {hasChildren && !collapsed && (
          <motion.div
            animate={{ rotate: expanded ? 180 : 0 }}
            transition={{ duration: 0.2 }}
          >
            <ChevronRight className="w-3 h-3 text-white/25" />
          </motion.div>
        )}        </button>
      )}

      {/* Children */}
      <AnimatePresence>
        {hasChildren && expanded && !collapsed && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden ml-5 pl-3 border-l border-white/[0.06]"
          >
            {item.children!.map((child) => (
              <SidebarNavItem
                key={child.id}
                item={child}
                collapsed={false}
                isActive={false}
                onClick={onClick}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ─── Main Component ─── */

export const CorrosionSidebar: React.FC<CorrosionSidebarProps> = ({
  items,
  collapsed: controlledCollapsed,
  onToggle,
  activeId: controlledActiveId,
  onNavigate,
  onLogout,
  user,
  className,
  projectName,
}) => {
  const [internalCollapsed, setInternalCollapsed] = useState(false);
  const collapsed = controlledCollapsed ?? internalCollapsed;
  const [internalActiveId, setInternalActiveId] = useState<string | null>(null);
  const activeId = controlledActiveId ?? internalActiveId;

  const handleToggle = () => {
    if (onToggle) onToggle();
    else setInternalCollapsed(!internalCollapsed);
  };

  // Group items by section
  const sections = items.reduce<{ label: string; items: NavItem[] }[]>((acc, item) => {
    const section = item.section || "";
    const existing = acc.find(s => s.label === section);
    if (existing) existing.items.push(item);
    else acc.push({ label: section, items: [item] });
    return acc;
  }, []);

  return (
    <motion.aside
      variants={sidebarVariants}
      animate={collapsed ? "collapsed" : "expanded"}
      className={cn(
        "h-dvh flex flex-col",
        "bg-[var(--glass-bg-dark)] backdrop-blur-[var(--glass-blur-xl)]",
        "border-r border-[var(--glass-border-illuminated)]",
        "overflow-hidden shrink-0",
        className
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-4 border-b border-white/[0.04]">
        {!collapsed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex items-center gap-2.5 min-w-0"
          >
            <div className="w-8 h-8 rounded-xl bg-accent/15 border border-accent/30 flex items-center justify-center shrink-0">
              <span className="text-accent text-sm font-black">C</span>
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold font-display text-white/80 truncate">
                {projectName || "CORROSION"}
              </p>
              <p className="text-[9px] font-mono text-white/25">GIFIP v3.2</p>
            </div>
          </motion.div>
        )}

        <button
          type="button"
          onClick={handleToggle}
          className="flex items-center justify-center w-7 h-7 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-white/30 hover:text-white/60 transition-all shrink-0"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-1">
        {sections.map((section, sIdx) => (
          <div key={section.label || sIdx}>
            {!collapsed && section.label && (
              <p className="px-3 pt-3 pb-1.5 text-[10px] font-mono font-bold uppercase tracking-[0.15em] text-white/20">
                {section.label}
              </p>
            )}
            {section.items.map((item) => (
              <SidebarNavItem
                key={item.id}
                item={item}
                collapsed={collapsed}
                isActive={item.id === activeId}
                onClick={(clicked) => {
                  setInternalActiveId(clicked.id);
                  if (clicked.href) onNavigate?.(clicked);
                }}
              />
            ))}
          </div>
        ))}
      </nav>

      {/* User Profile */}
      {user && (
        <div className="border-t border-white/[0.04] px-3 py-3">
          <div className={cn(
            "flex items-center gap-2.5 rounded-xl p-2",
            collapsed ? "justify-center" : ""
          )}>
            {/* Avatar */}
            <div className="w-8 h-8 rounded-full bg-accent/15 border border-accent/20 flex items-center justify-center shrink-0">
              {user.avatar ? (
                <img src={user.avatar} alt={user.name} className="w-full h-full rounded-full object-cover" />
              ) : (
                <span className="text-xs font-bold text-accent">
                  {user.name.split(" ").map(n => n[0]).join("").slice(0, 2)}
                </span>
              )}
            </div>

            {!collapsed && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex-1 min-w-0"
              >
                <p className="text-xs font-semibold text-white/70 truncate">{user.name}</p>
                <p className="text-[10px] font-mono text-white/30 truncate">{user.role}</p>
              </motion.div>
            )}

            {!collapsed && (
              <button
                type="button"
                onClick={onLogout}
                className="p-1.5 rounded-lg text-white/20 hover:text-white/50 hover:bg-white/[0.04] transition-all"
                aria-label="Sign out"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}
    </motion.aside>
  );
};

export default CorrosionSidebar;
