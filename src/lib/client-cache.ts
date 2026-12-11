import { SEED_VERSION } from "@/data/seed_outcomes";

const SEED_VERSION_KEY = "internvantage_seed_version";

/**
 * Ensures client-side localStorage caches align with seed_outcomes.json v2.0.
 * When upgrading from an older version (or missing version), clears stale cached
 * charter/skill defaults derived from old seeds while preserving user-authored
 * entries or auth preferences.
 */
export function ensureClientSeedVersion(): void {
  if (typeof window === "undefined") return;
  try {
    const current = window.localStorage.getItem(SEED_VERSION_KEY);
    if (current !== SEED_VERSION) {
      const keysToRemove: string[] = [];
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i);
        if (!key) continue;
        // Remove stale v1 cached [S] benchmark/default snapshots
        if (key.startsWith("iv_seed_") || key === "internvantage_outcomes") {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((k) => window.localStorage.removeItem(k));
      window.localStorage.setItem(SEED_VERSION_KEY, SEED_VERSION);
    }
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}
