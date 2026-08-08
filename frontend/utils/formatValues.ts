/**
 * Shared formatting helpers for PDF and HTML report generators.
 * Eliminates DRY violations between clientPdfGenerator.ts and generateEngineeringReport.ts.
 */

/** Format a value for display in tables. Handles strings, numbers, and nested material objects. */
export function fv(value: string | number | Record<string, unknown>): string {
  if (typeof value === "object" && value !== null) {
    // Handle nested material objects — extract key properties
    const obj = value as Record<string, unknown>;
    const parts: string[] = [];
    if (obj.role) parts.push(String(obj.role));
    if (obj.susceptibility) parts.push(`Susceptibility: ${obj.susceptibility}`);
    if (obj.rate_mm_yr != null) parts.push(`Rate: ${Number(obj.rate_mm_yr).toFixed(4)} mm/yr`);
    if (obj.contribution_pct != null) parts.push(`Contrib: ${Number(obj.contribution_pct).toFixed(1)}%`);
    if (obj.remaining_life_years != null) parts.push(`RUL: ${Number(obj.remaining_life_years).toFixed(1)} yr`);
    return parts.length > 0 ? parts.join(" · ") : String(JSON.stringify(value));
  }
  const num = Number(value);
  if (isNaN(num)) return String(value || "—");
  if (num < 1) return num.toFixed(4);
  if (num < 100) return num.toFixed(2);
  return num.toLocaleString();
}

/** Format a key name: replace underscores with spaces, capitalize words. */
export function fk(key: string): string {
  return key
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}
