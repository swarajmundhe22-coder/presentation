"use client";
// ============================================================
// MobileBottomNav — Fixed bottom navigation bar for mobile
// Shows 5 primary items with active state indicators
// Only visible on screens < 640px (mobile breakpoint)
// ============================================================

import React from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import {
  Home,
  LayoutDashboard,
  Activity,
  Database,
  FileText,
  MoreHorizontal,
} from "lucide-react";

type NavItem = {
  id: string;
  label: string;
  icon: React.ElementType;
  href: string;
};

const PRIMARY_NAV: NavItem[] = [
  { id: "home", label: "Home", icon: Home, href: "/" },
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, href: "/dashboard" },
  { id: "simulations", label: "Simulate", icon: Activity, href: "/simulations" },
  { id: "materials", label: "Materials", icon: Database, href: "/materials" },
  { id: "more", label: "Reports", icon: FileText, href: "/reports" },
];

export default function MobileBottomNav() {
  const router = useRouter();

  const isActive = (href: string) => {
    if (href === "/") return router.pathname === "/";
    return router.pathname === href || router.pathname.startsWith(href + "/");
  };

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 md:hidden"
      aria-label="Mobile navigation"
      role="navigation"
    >
      {/* Safe area padding for iPhone notch */}
      <div className="bg-[rgba(8,10,18,0.95)] backdrop-blur-xl border-t border-white/[0.06] pb-[env(safe-area-inset-bottom)]">
        <div className="flex items-center justify-around h-14 px-1">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.id}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-0.5 min-w-[48px] min-h-[44px] py-1 px-2 rounded-lg transition-all duration-200 ${
                  active
                    ? "text-accent"
                    : "text-white/40 hover:text-white/70 active:scale-95"
                }`}
                aria-current={active ? "page" : undefined}
              >
                <div className="relative">
                  <Icon className="w-5 h-5" strokeWidth={active ? 2.5 : 1.8} />
                  {active && (
                    <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-4 h-0.5 rounded-full bg-accent" />
                  )}
                </div>
                <span className="text-[10px] font-medium leading-tight">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
