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
