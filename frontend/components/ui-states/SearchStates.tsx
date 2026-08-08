"use client";
// ============================================================
// SearchStates — Dedicated search UI states component
// Handles: searching, no results, filtered out, suggestions, recent searches
// ============================================================

import React, { useState } from "react";

export function SearchLoading({ query }: { query: string }) {
  return (
    <div className="flex items-center gap-3 py-8 px-6 justify-center animate-fadeIn" role="status" aria-label={`Searching for ${query}`}>
      <svg className="w-5 h-5 animate-spin text-[var(--color-accent,#c9a227)]" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" opacity="0.2" />
        <path d="M12 2a10 10 0 0110 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <span className="text-sm text-white/50">Searching for &quot;{query}&quot;…</span>
    </div>
  );
}

export function SearchNoResults({ query, onClear }: { query: string; onClear: () => void }) {
  return (
    <div className="flex flex-col items-center py-12 px-6 text-center animate-fadeIn" role="status">
      <div className="w-16 h-16 mb-4 text-white/20">
        <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.5">
          <circle cx="28" cy="28" r="18" opacity="0.3" />
          <line x1="41" y1="41" x2="56" y2="56" strokeWidth="2.5" strokeLinecap="round" opacity="0.4" />
          <line x1="22" y1="28" x2="34" y2="28" strokeWidth="1.5" strokeLinecap="round" opacity="0.3" />
        </svg>
      </div>
      <h3 className="text-lg font-bold mb-1">No results found</h3>
      <p className="text-sm text-white/40 mb-4">No items match &quot;{query}&quot;</p>
      <button onClick={onClear} className="text-sm text-[var(--color-accent,#c9a227)] hover:underline">
        Clear search
      </button>
    </div>
  );
}

export function SearchSuggestions({
  suggestions,
  recentSearches,
  onSuggestionClick,
  onClearRecent,
}: {
  suggestions?: string[];
  recentSearches?: string[];
  onSuggestionClick?: (s: string) => void;
  onClearRecent?: () => void;
}) {
  return (
    <div className="space-y-4 py-4 animate-fadeIn" role="listbox" aria-label="Search suggestions">
      {recentSearches && recentSearches.length > 0 && (
        <div>
          <div className="flex items-center justify-between px-4 mb-2">
            <span className="text-xs font-semibold text-white/30 uppercase tracking-wider">Recent Searches</span>
            {onClearRecent && (
              <button onClick={onClearRecent} className="text-xs text-white/30 hover:text-white/50 transition-colors">
                Clear
              </button>
            )}
          </div>
          {recentSearches.map((s, i) => (
            <button
              key={i}
              onClick={() => onSuggestionClick?.(s)}
              className="w-full flex items-center gap-3 px-4 py-2 text-sm text-white/60 hover:bg-white/5 transition-colors text-left"
              role="option"
            >
              <svg className="w-3.5 h-3.5 text-white/20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
              </svg>
              {s}
            </button>
          ))}
        </div>
      )}
      {suggestions && suggestions.length > 0 && (
        <div>
          <span className="text-xs font-semibold text-white/30 uppercase tracking-wider px-4 block mb-2">Suggestions</span>
          {suggestions.map((s, i) => (
            <button
              key={i}
              onClick={() => onSuggestionClick?.(s)}
              className="w-full flex items-center gap-3 px-4 py-2 text-sm text-white/60 hover:bg-white/5 transition-colors text-left"
              role="option"
            >
              <svg className="w-3.5 h-3.5 text-white/20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function SearchFilteredOut({ totalResults, filteredCount, onClearFilters }: {
  totalResults: number;
  filteredCount: number;
  onClearFilters: () => void;
}) {
  if (filteredCount === totalResults) return null;
  return (
    <div className="flex items-center justify-between px-4 py-2 bg-white/[0.02] rounded-lg text-xs text-white/40 animate-fadeIn" role="status">
      <span>Showing {filteredCount} of {totalResults} results</span>
      <button onClick={onClearFilters} className="text-[var(--color-accent,#c9a227)] hover:underline">
        Clear filters
      </button>
    </div>
  );
}
