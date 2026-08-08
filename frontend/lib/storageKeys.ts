/**
 * Centralized storage key definitions for the PCM platform.
 *
 * All localStorage/sessionStorage keys are defined here to ensure consistency
 * and make future branding changes trivial. The `migrateFromLegacy()` function
 * handles migrating existing sessions from old "onlooker_" prefixed keys.
 */

// ── Storage Key Constants ──────────────────────────────────────────

export const STORAGE_KEYS = {
  /** Primary JWT access token */
  token: "pcm_token",
  /** Refresh token for silent re-auth */
  refreshToken: "pcm_refresh_token",
  /** Stored user email for display / pre-fill */
  email: "pcm_email",
  /** Auth provider identifier (email, google, phone, etc.) */
  authProvider: "pcm_auth_provider",
  /** Cinematic quality preference (low, medium, high) */
  cinematicQuality: "pcm_cinematic_quality",
  /** Last simulation prediction result for instant replay */
  lastPrediction: "pcm_last_prediction",
  /** Pending social auth flow data */
  socialPending: "pcm_social_pending_v1",
  /** Local simulated scenarios cache */
  scenariosCache: "pcm_local_simulated_scenarios_v1",
} as const;

// ── Legacy Key Mapping (old "onlooker_" → new "pcm_") ──────────────

const LEGACY_KEY_MAP: Record<string, string> = {
  onlooker_token: STORAGE_KEYS.token,
  onlooker_refresh_token: STORAGE_KEYS.refreshToken,
  onlooker_email: STORAGE_KEYS.email,
  onlooker_auth_provider: STORAGE_KEYS.authProvider,
  onlooker_cinematic_quality: STORAGE_KEYS.cinematicQuality,
  onlooker_last_prediction: STORAGE_KEYS.lastPrediction,
  onlooker_local_social_pending_v1: STORAGE_KEYS.socialPending,
  onlooker_local_simulated_scenarios_v1: STORAGE_KEYS.scenariosCache,
};

// ── Safe Accessors (always use these) ──────────────────────────────

/**
 * Get a value from localStorage, migrating from legacy keys if needed.
 * Returns null if not found.
 */
export function storageGet(key: keyof typeof STORAGE_KEYS): string | null {
  if (typeof window === "undefined") return null;
  const realKey = STORAGE_KEYS[key];

  // Try new key first
  let value = window.localStorage.getItem(realKey);

  // Fall back to legacy key if new key is empty
  if (value === null) {
    const legacyKey = Object.keys(LEGACY_KEY_MAP).find(
      (k) => LEGACY_KEY_MAP[k] === realKey
    );
    if (legacyKey) {
      value = window.localStorage.getItem(legacyKey);
      // Migrate: write to new key and remove legacy
      if (value !== null) {
        window.localStorage.setItem(realKey, value);
        window.localStorage.removeItem(legacyKey);
      }
    }
  }

  return value;
}

/**
 * Set a value in localStorage using the new key.
 */
export function storageSet(key: keyof typeof STORAGE_KEYS, value: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEYS[key], value);
}

/**
 * Remove a value from localStorage (both new and legacy key).
 */
export function storageRemove(key: keyof typeof STORAGE_KEYS): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(STORAGE_KEYS[key]);

  // Also remove legacy key if it exists
  const legacyKey = Object.keys(LEGACY_KEY_MAP).find(
    (k) => LEGACY_KEY_MAP[k] === STORAGE_KEYS[key]
  );
  if (legacyKey) {
    window.localStorage.removeItem(legacyKey);
  }
}

// ── SessionStorage Helpers ─────────────────────────────────────────

export function sessionStorageGet(key: keyof typeof STORAGE_KEYS): string | null {
  if (typeof window === "undefined") return null;
  const realKey = STORAGE_KEYS[key];
  let value = window.sessionStorage.getItem(realKey);

  if (value === null) {
    const legacyKey = Object.keys(LEGACY_KEY_MAP).find(
      (k) => LEGACY_KEY_MAP[k] === realKey
    );
    if (legacyKey) {
      value = window.sessionStorage.getItem(legacyKey);
      if (value !== null) {
        window.sessionStorage.setItem(realKey, value);
        window.sessionStorage.removeItem(legacyKey);
      }
    }
  }

  return value;
}

export function sessionStorageSet(key: keyof typeof STORAGE_KEYS, value: string): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(STORAGE_KEYS[key], value);
}

export function sessionStorageRemove(key: keyof typeof STORAGE_KEYS): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem(STORAGE_KEYS[key]);

  const legacyKey = Object.keys(LEGACY_KEY_MAP).find(
    (k) => LEGACY_KEY_MAP[k] === STORAGE_KEYS[key]
  );
  if (legacyKey) {
    window.sessionStorage.removeItem(legacyKey);
  }
}

/**
 * Run full migration of all legacy keys to new keys.
 * Call once on app startup.
 */
export function migrateFromLegacy(): void {
  if (typeof window === "undefined") return;

  for (const [oldKey, newKey] of Object.entries(LEGACY_KEY_MAP)) {
    const value = window.localStorage.getItem(oldKey);
    if (value !== null) {
      window.localStorage.setItem(newKey, value);
      window.localStorage.removeItem(oldKey);
    }
  }
}
