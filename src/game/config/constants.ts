import type { EnemyArchetypeConfig, EnemyKind, PlayerStats } from '../types';

export const PALETTE = {
  // 60% Dark charcoal canvas & surfaces
  bgHex: 0x111317,
  bgCss: '#111317',
  surfaceCss: '#161920',
  gridLine: 0x1e222b,
  gridMajor: 0x262c38,
  arenaBorder: 0x22d3ee,

  // Glowing cyan player & projectiles
  cyanCore: 0xe0faff,
  cyanMain: 0x22d3ee,
  cyanGlow: 0x06b6d4,

  // Red enemies
  redCore: 0xffd7d7,
  redMain: 0xef4444,
  redBright: 0xf87171,
  redDeep: 0xdc2626,

  // Violet XP orbs & level effects
  violetCore: 0xf3e8ff,
  violetMain: 0xa855f7,
  violetGlow: 0x9333ea,
} as const;

export const ARENA = {
  width: 2600,
  height: 2600,
  gridSize: 64,
  borderPadding: 36,
} as const;

export const INITIAL_PLAYER_STATS: PlayerStats = {
  hp: 100,
  maxHp: 100,
  moveSpeed: 245,
  fireRateMs: 460,
  damage: 24,
  projectileSpeed: 640,
  projectileCount: 1,
  pierce: 0,
  targetRange: 440,
  magnetRadius: 125,
  hpRegenPerSec: 0,
};

export const PLAYER_PHYSICS = {
  radius: 16,
  invulnerabilityMs: 550,
  knockbackSpeed: 290,
} as const;

export const XP_CURVE = {
  baseRequirement: 25,
  linearStep: 18,
  quadraticFactor: 4,
} as const;

export function getXpRequiredForLevel(level: number): number {
  const n = Math.max(1, level);
  return Math.round(
    XP_CURVE.baseRequirement + (n - 1) * XP_CURVE.linearStep + (n - 1) * (n - 1) * XP_CURVE.quadraticFactor,
  );
}

export const ENEMY_ARCHETYPES: Record<EnemyKind, EnemyArchetypeConfig> = {
  stalker: {
    kind: 'stalker',
    textureKey: 'enemy-stalker',
    radius: 14,
    baseHp: 38,
    baseSpeed: 104,
    contactDamage: 12,
    xpValue: 8,
    largeOrb: false,
    tintColor: PALETTE.redMain,
    minElapsedSeconds: 0,
    weight: 60,
  },
  rusher: {
    kind: 'rusher',
    textureKey: 'enemy-rusher',
    radius: 12,
    baseHp: 24,
    baseSpeed: 158,
    contactDamage: 10,
    xpValue: 10,
    largeOrb: false,
    tintColor: PALETTE.redBright,
    minElapsedSeconds: 18,
    weight: 28,
  },
  brute: {
    kind: 'brute',
    textureKey: 'enemy-brute',
    radius: 21,
    baseHp: 130,
    baseSpeed: 74,
    contactDamage: 22,
    xpValue: 26,
    largeOrb: true,
    tintColor: PALETTE.redDeep,
    minElapsedSeconds: 42,
    weight: 16,
  },
};

export const BEST_RECORD_STORAGE_KEY = 'last_stand_personal_best_v1';
export const AUDIO_MUTE_STORAGE_KEY = 'last_stand_audio_muted_v1';
