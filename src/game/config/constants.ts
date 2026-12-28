import type { EnemyArchetypeConfig, EnemyKind, PlayerStats } from '../types';

export const PALETTE = {
  // Industrial Reactor Noir palette: Graphite black, industrial steel, warm ivory, muted amber, desaturated teal, controlled violet
  bgHex: 0x0d0f13,
  bgCss: '#0D0F13',
  surfaceCss: '#14171D',
  steelDark: 0x161a21,
  steelMid: 0x242a35,
  gridLine: 0x1b2029,
  gridMajor: 0x28303d,
  arenaBorder: 0xd98a2b,

  // Warm ivory & desaturated teal (Player unit, ordnance, structural accents)
  ivoryCore: 0xf4efe4,
  ivoryMuted: 0xc2bbb0,
  cyanCore: 0xede8dc,
  cyanMain: 0x4d9a9b,
  cyanGlow: 0x2c5e60,

  // Muted amber & industrial crimson (Hostile machines & reactor warning beacons)
  amberCore: 0xf0be74,
  amberMain: 0xd98a2b,
  amberDeep: 0x8f5716,
  redCore: 0xf3d4cc,
  redMain: 0xc24b45,
  redBright: 0xd96b52,
  redDeep: 0x8c312d,

  // Controlled violet (Energy fragments & evolution)
  violetCore: 0xe9ddf8,
  violetMain: 0x8b64c7,
  violetGlow: 0x583d82,
} as const;

export const ARENA = {
  width: 2600,
  height: 2600,
  gridSize: 64,
  borderPadding: 36,
} as const;

export const INITIAL_PLAYER_STATS: PlayerStats = {
  hp: 135,
  maxHp: 135,
  moveSpeed: 265,
  fireRateMs: 375,
  damage: 30,
  projectileSpeed: 680,
  projectileCount: 1,
  pierce: 0,
  targetRange: 490,
  magnetRadius: 175,
  hpRegenPerSec: 0,
};

export const PLAYER_PHYSICS = {
  radius: 16,
  invulnerabilityMs: 840,
  knockbackSpeed: 410,
} as const;

export const XP_CURVE = {
  baseRequirement: 20,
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
    baseHp: 26,
    baseSpeed: 88,
    contactDamage: 7,
    xpValue: 10,
    largeOrb: false,
    tintColor: PALETTE.redMain,
    minElapsedSeconds: 0,
    weight: 60,
  },
  rusher: {
    kind: 'rusher',
    textureKey: 'enemy-rusher',
    radius: 12,
    baseHp: 22,
    baseSpeed: 136,
    contactDamage: 7,
    xpValue: 12,
    largeOrb: false,
    tintColor: PALETTE.redBright,
    minElapsedSeconds: 45,
    weight: 28,
  },
  brute: {
    kind: 'brute',
    textureKey: 'enemy-brute',
    radius: 21,
    baseHp: 108,
    baseSpeed: 68,
    contactDamage: 12,
    xpValue: 32,
    largeOrb: true,
    tintColor: PALETTE.redDeep,
    minElapsedSeconds: 120,
    weight: 16,
  },
};

export const BEST_RECORD_STORAGE_KEY = 'last_stand_personal_best_v1';
export const AUDIO_MUTE_STORAGE_KEY = 'last_stand_audio_muted_v1';
