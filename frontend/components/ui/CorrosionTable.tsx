// ============================================================
// CORROSION Design System — CorrosionTable
// Data table with sorting, pagination, and row state visualization
// ============================================================

"use client";

import React, { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { ChevronUp, ChevronDown, ChevronsUpDown } from "lucide-react";
import { cn } from "../../lib/utils";
import { tableRowVariants, staggerContainer } from "./animations";
import type { CorrosionTableProps, CorrosionState } from "./types";

const stateColors: Record<CorrosionState, string> = {
  passive: "bg-teal/20 border-l-teal",
  active: "bg-danger/20 border-l-danger",
  transient: "bg-warning/20 border-l-warning",
  pitting: "bg-accent/20 border-l-accent",
  crevice: "bg-success/20 border-l-success",
};

function SortIcon({ direction }: { direction: "asc" | "desc" | null }) {
  if (direction === "asc") return <ChevronUp className="w-3 h-3" />;
  if (direction === "desc") return <ChevronDown className="w-3 h-3" />;
  return <ChevronsUpDown className="w-3 h-3 opacity-40" />;
}

export function CorrosionTable<T>({
  data,
  columns,
  loading = false,
  sortable = true,
  pagination = false,
  pageSize = 10,
  onRowClick,
  emptyState,
  className,
  keyExtractor,
  rowState,
}: CorrosionTableProps<T>) {
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [currentPage, setCurrentPage] = useState(1);

  const handleSort = (key: string) => {
    if (!sortable) return;
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const sortedData = useMemo(() => {
    if (!sortKey) return data;
    return [...data].sort((a, b) => {
      const aVal = (a as Record<string, unknown>)[sortKey];
      const bVal = (b as Record<string, unknown>)[sortKey];
      if (aVal == null) return 1;
      if (bVal == null) return -1;
      const cmp = String(aVal).localeCompare(String(bVal), undefined, { numeric: true });
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [data, sortKey, sortDir]);

  const paginatedData = useMemo(() => {
    if (!pagination) return sortedData;
    const start = (currentPage - 1) * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [sortedData, pagination, currentPage, pageSize]);

  const totalPages = pagination ? Math.ceil(data.length / pageSize) : 1;

  if (loading) {
    return (
      <div className={cn("rounded-xl border border-white/[0.06] bg-white/[0.02] p-8 text-center", className)}>
        <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="mt-3 text-sm text-white/30">Loading data...</p>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className={cn("rounded-xl border border-white/[0.06] bg-white/[0.02] p-8 text-center", className)}>
        {emptyState || <p className="text-sm text-white/30">No data available</p>}
      </div>
    );
  }

  return (
    <div className={cn("rounded-xl border border-white/[0.06] overflow-hidden", className)}>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-white/[0.06] bg-white/[0.02]">
              {columns.map((col) => (
                <th
                  key={col.key}
                  onClick={() => col.sortable !== false && handleSort(col.key)}
                  className={cn(
                    "px-4 py-3 text-left text-xs font-mono font-bold uppercase tracking-wider text-white/40",
                    col.sortable !== false && sortable && "cursor-pointer hover:text-white/60 transition-colors",
                    col.align === "center" && "text-center",
                    col.align === "right" && "text-right"
                  )}
                  style={col.width ? { width: col.width } : undefined}
                >
                  <span className="inline-flex items-center gap-1.5">
                    {col.header}
                    {sortable && col.sortable !== false && (
                      <SortIcon direction={sortKey === col.key ? sortDir : null} />
                    )}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <motion.tbody variants={staggerContainer} initial="hidden" animate="visible">
            {paginatedData.map((row, idx) => {
              const key = keyExtractor ? keyExtractor(row) : String(idx);
              const state = rowState ? rowState(row) : null;
              return (
                <motion.tr
                  key={key}
                  variants={tableRowVariants}
                  custom={idx}
                  onClick={() => onRowClick?.(row)}
                  className={cn(
                    "border-b border-white/[0.03] transition-colors",
                    state && stateColors[state],
                    onRowClick && "cursor-pointer hover:bg-white/[0.03]",
                    !state && "hover:bg-white/[0.02]"
                  )}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={cn(
                        "px-4 py-3 text-sm text-white/70",
                        col.align === "center" && "text-center",
                        col.align === "right" && "text-right"
                      )}
                    >
                      {col.render
                        ? col.render(row)
                        : String((row as Record<string, unknown>)[col.key] ?? "")}
                    </td>
                  ))}
                </motion.tr>
              );
            })}
          </motion.tbody>
        </table>
      </div>

      {pagination && totalPages > 1 && (
        <div className="flex items-center justify-between px-4 py-3 border-t border-white/[0.06] bg-white/[0.01]">
          <span className="text-xs font-mono text-white/30">
            Page {currentPage} of {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage <= 1}
              className="px-3 py-1 text-xs font-mono text-white/50 bg-white/[0.04] border border-white/[0.06] rounded-lg hover:bg-white/[0.08] disabled:opacity-30 transition-all"
            >
              Previous
            </button>
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages}
              className="px-3 py-1 text-xs font-mono text-white/50 bg-white/[0.04] border border-white/[0.06] rounded-lg hover:bg-white/[0.08] disabled:opacity-30 transition-all"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default CorrosionTable;
