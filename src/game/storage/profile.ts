import type { ChassisSkinId, OperatorId, PlayerProfile, ReactorEffectId } from '../types';

const PROFILE_STORAGE_KEY = 'last_stand_player_profile_v1';
export const DEFAULT_CALLSIGN = 'RECRUIT';

function isValidOperatorId(value: unknown): value is OperatorId {
  return value === 'vanguard' || value === 'striker' || value === 'engineer';
}

function isValidChassisSkin(value: unknown): value is ChassisSkinId {
  return (
    value === 'standard_issue' ||
    value === 'ivory_guard' ||
    value === 'amber_hazard' ||
    value === 'obsidian_teal' ||
    value === 'violet_core'
  );
}

function isValidReactorEffect(value: unknown): value is ReactorEffectId {
  return (
    value === 'standard_core' ||
    value === 'amber_vent' ||
    value === 'violet_surge' ||
    value === 'ivory_arc'
  );
}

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

/** Loads the local player profile (callsign, tutorial flag, operator, and cosmetics). */
export function loadPlayerProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) {
      return {
        callsign: DEFAULT_CALLSIGN,
        callsignConfigured: false,
        tutorialDismissed: false,
        selectedOperator: 'vanguard',
        chassisSkin: 'standard_issue',
        reactorEffect: 'standard_core',
      };
    }
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    return {
      callsign: typeof parsed.callsign === 'string' ? sanitizeCallsign(parsed.callsign) : DEFAULT_CALLSIGN,
      callsignConfigured: Boolean(parsed.callsignConfigured),
      tutorialDismissed: Boolean(parsed.tutorialDismissed),
      selectedOperator: isValidOperatorId(parsed.selectedOperator) ? parsed.selectedOperator : 'vanguard',
      chassisSkin: isValidChassisSkin(parsed.chassisSkin) ? parsed.chassisSkin : 'standard_issue',
      reactorEffect: isValidReactorEffect(parsed.reactorEffect) ? parsed.reactorEffect : 'standard_core',
    };
  } catch {
    return {
      callsign: DEFAULT_CALLSIGN,
      callsignConfigured: false,
      tutorialDismissed: false,
      selectedOperator: 'vanguard',
      chassisSkin: 'standard_issue',
      reactorEffect: 'standard_core',
    };
  }
}

function persistProfile(next: PlayerProfile): PlayerProfile {
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota or sandbox errors
  }
  return next;
}

/** Persists a validated player callsign and marks callsign onboarding as configured. */
export function savePlayerCallsign(raw: string): PlayerProfile {
  const current = loadPlayerProfile();
  return persistProfile({
    ...current,
    callsign: sanitizeCallsign(raw),
    callsignConfigured: true,
  });
}

/** Persists whether the first-time field tutorial has been completed or skipped. */
export function saveTutorialDismissed(dismissed: boolean): PlayerProfile {
  const current = loadPlayerProfile();
  return persistProfile({
    ...current,
    tutorialDismissed: dismissed,
  });
}

/** Persists the selected operator unit. */
export function saveSelectedOperator(operatorId: OperatorId): PlayerProfile {
  const current = loadPlayerProfile();
  return persistProfile({
    ...current,
    selectedOperator: operatorId,
  });
}

/** Persists equipped unlockable cosmetics. */
export function saveEquippedCosmetics(
  chassisSkin: ChassisSkinId,
  reactorEffect: ReactorEffectId,
): PlayerProfile {
  const current = loadPlayerProfile();
  return persistProfile({
    ...current,
    chassisSkin,
    reactorEffect,
  });
}
