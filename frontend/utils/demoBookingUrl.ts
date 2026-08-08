const CALENDLY_HOST = "calendly.com";
const LEGACY_SLUG = "request-demo";

/**
 * Normalize Calendly demo booking URLs.
 * Strips the deprecated "request-demo" path segment that was used in
 * earlier versions of the booking flow and redirects to the base slug.
 */
export function normalizeDemoBookingUrl(url: string): string {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.toLowerCase() !== CALENDLY_HOST) {
      return url;
    }

    const segments = parsed.pathname.split("/").filter(Boolean);
    if (segments.length >= 2 && segments[segments.length - 1].toLowerCase() === LEGACY_SLUG) {
      parsed.pathname = `/${segments.slice(0, -1).join("/")}`;
      parsed.search = "";
      parsed.hash = "";
      return parsed.toString();
    }

    return parsed.toString();
  } catch {
    return url;
  }
}