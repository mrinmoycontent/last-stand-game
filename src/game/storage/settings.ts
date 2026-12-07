import type { CombatMode, ScreenShakeMode, TouchControlsMode, VisualSettings } from '../types';

const VISUAL_SETTINGS_STORAGE_KEY = 'last_stand_visual_settings_v1';

export const DEFAULT_VISUAL_SETTINGS: VisualSettings = {
  combatMode: 'manual',
  musicEnabled: true,
  sfxVolume: 0.85,
  ambienceVolume: 0.7,
  musicVolume: 0.75,
  screenShake: 'standard',
  showDamageNumbers: true,
  showTargetReticle: true,
  showEnemyHealthBars: true,
  highContrastUnits: false,
  reducedMotion: false,
  touchControls: 'auto',
};

function sanitizeVolume(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || Number.isNaN(value)) return fallback;
  return Math.max(0, Math.min(1, value));
}

function isValidShakeMode(value: unknown): value is ScreenShakeMode {
  return value === 'off' || value === 'subtle' || value === 'standard';
}

function isValidCombatMode(value: unknown): value is CombatMode {
  return value === 'manual' || value === 'auto';
}

function isValidTouchMode(value: unknown): value is TouchControlsMode {
  return value === 'auto' || value === 'always' || value === 'off';
}

/** Loads persisted combat, audio, visual, and accessibility preferences with safe defaults. */
export function loadVisualSettings(): VisualSettings {
  try {
    const raw = localStorage.getItem(VISUAL_SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_VISUAL_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<VisualSettings>;
    return {
      combatMode: isValidCombatMode(parsed.combatMode)
        ? parsed.combatMode
        : DEFAULT_VISUAL_SETTINGS.combatMode,
      musicEnabled:
        typeof parsed.musicEnabled === 'boolean'
          ? parsed.musicEnabled
          : DEFAULT_VISUAL_SETTINGS.musicEnabled,
      sfxVolume: sanitizeVolume(parsed.sfxVolume, DEFAULT_VISUAL_SETTINGS.sfxVolume),
      ambienceVolume: sanitizeVolume(parsed.ambienceVolume, DEFAULT_VISUAL_SETTINGS.ambienceVolume),
      musicVolume: sanitizeVolume(parsed.musicVolume, DEFAULT_VISUAL_SETTINGS.musicVolume),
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
      touchControls: isValidTouchMode(parsed.touchControls)
        ? parsed.touchControls
        : DEFAULT_VISUAL_SETTINGS.touchControls,
    };
  } catch {
    return { ...DEFAULT_VISUAL_SETTINGS };
  }
}

/** Persists combat, audio, visual, and accessibility preferences to localStorage. */
export function saveVisualSettings(settings: VisualSettings): void {
  try {
    localStorage.setItem(VISUAL_SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota or sandbox errors
  }
}
