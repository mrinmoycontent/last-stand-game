import type { PlayerProfile } from '../types';

const PROFILE_STORAGE_KEY = 'last_stand_player_profile_v1';
export const DEFAULT_CALLSIGN = 'RECRUIT';

/**
 * Validates and normalizes an operator callsign (alphanumeric, space, hyphen, underscore),
 * falling back to RECRUIT when empty or invalid.
 */
export function sanitizeCallsign(raw: string): string {
  const cleaned = raw
    .toUpperCase()
    .replace(/[^A-Z0-9 _-]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 14);

  return cleaned.length > 0 ? cleaned : DEFAULT_CALLSIGN;
}

/** Loads the local player profile (callsign and tutorial flag). */
export function loadPlayerProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) {
      return {
        callsign: DEFAULT_CALLSIGN,
        callsignConfigured: false,
        tutorialDismissed: false,
      };
    }
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    return {
      callsign: typeof parsed.callsign === 'string' ? sanitizeCallsign(parsed.callsign) : DEFAULT_CALLSIGN,
      callsignConfigured: Boolean(parsed.callsignConfigured),
      tutorialDismissed: Boolean(parsed.tutorialDismissed),
    };
  } catch {
    return {
      callsign: DEFAULT_CALLSIGN,
      callsignConfigured: false,
      tutorialDismissed: false,
    };
  }
}

/** Persists a validated player callsign and marks callsign onboarding as configured. */
export function savePlayerCallsign(raw: string): PlayerProfile {
  const current = loadPlayerProfile();
  const next: PlayerProfile = {
    ...current,
    callsign: sanitizeCallsign(raw),
    callsignConfigured: true,
  };
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota or sandbox errors
  }
  return next;
}

/** Persists whether the first-time field tutorial has been completed or skipped. */
export function saveTutorialDismissed(dismissed: boolean): PlayerProfile {
  const current = loadPlayerProfile();
  const next: PlayerProfile = {
    ...current,
    tutorialDismissed: dismissed,
  };
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota or sandbox errors
  }
  return next;
}
