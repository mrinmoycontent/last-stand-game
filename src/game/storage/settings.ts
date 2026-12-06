import type { ScreenShakeMode, VisualSettings } from '../types';

const VISUAL_SETTINGS_STORAGE_KEY = 'last_stand_visual_settings_v1';

export const DEFAULT_VISUAL_SETTINGS: VisualSettings = {
  screenShake: 'standard',
  showDamageNumbers: true,
  showTargetReticle: true,
  showEnemyHealthBars: true,
  highContrastUnits: false,
  reducedMotion: false,
};

function isValidShakeMode(value: unknown): value is ScreenShakeMode {
  return value === 'off' || value === 'subtle' || value === 'standard';
}

/** Loads persisted visual and accessibility preferences with safe defaults. */
export function loadVisualSettings(): VisualSettings {
  try {
    const raw = localStorage.getItem(VISUAL_SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_VISUAL_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<VisualSettings>;
    return {
      screenShake: isValidShakeMode(parsed.screenShake)
        ? parsed.screenShake
        : DEFAULT_VISUAL_SETTINGS.screenShake,
      showDamageNumbers:
        typeof parsed.showDamageNumbers === 'boolean'
          ? parsed.showDamageNumbers
          : DEFAULT_VISUAL_SETTINGS.showDamageNumbers,
      showTargetReticle:
        typeof parsed.showTargetReticle === 'boolean'
          ? parsed.showTargetReticle
          : DEFAULT_VISUAL_SETTINGS.showTargetReticle,
      showEnemyHealthBars:
        typeof parsed.showEnemyHealthBars === 'boolean'
          ? parsed.showEnemyHealthBars
          : DEFAULT_VISUAL_SETTINGS.showEnemyHealthBars,
      highContrastUnits:
        typeof parsed.highContrastUnits === 'boolean'
          ? parsed.highContrastUnits
          : DEFAULT_VISUAL_SETTINGS.highContrastUnits,
      reducedMotion:
        typeof parsed.reducedMotion === 'boolean'
          ? parsed.reducedMotion
          : DEFAULT_VISUAL_SETTINGS.reducedMotion,
    };
  } catch {
    return { ...DEFAULT_VISUAL_SETTINGS };
  }
}

/** Persists visual and accessibility preferences to localStorage. */
export function saveVisualSettings(settings: VisualSettings): void {
  try {
    localStorage.setItem(VISUAL_SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota or sandbox errors
  }
}
