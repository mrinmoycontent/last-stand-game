export type GameScreen = 'MENU' | 'PLAYING' | 'LEVEL_UP' | 'PAUSED' | 'GAME_OVER';

export type EnemyKind = 'stalker' | 'rusher' | 'brute';

export type UpgradeId =
  | 'rapid_fire'
  | 'high_caliber'
  | 'split_shot'
  | 'piercing_rounds'
  | 'thruster_boost'
  | 'magnetic_field'
  | 'hull_plating'
  | 'nano_repair'
  | 'kinetic_velocity';

export type UpgradeAccent = 'cyan' | 'violet' | 'red';

export interface UpgradeDefinition {
  id: UpgradeId;
  name: string;
  category: string;
  description: string;
  statSummary: string;
  maxLevel: number;
  accent: UpgradeAccent;
}

export interface UpgradeChoice extends UpgradeDefinition {
  currentLevel: number;
  nextLevel: number;
}

export interface PlayerStats {
  hp: number;
  maxHp: number;
  moveSpeed: number;
  fireRateMs: number;
  damage: number;
  projectileSpeed: number;
  projectileCount: number;
  pierce: number;
  targetRange: number;
  magnetRadius: number;
  hpRegenPerSec: number;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  xp: number;
  xpToNext: number;
  level: number;
  elapsedSeconds: number;
  kills: number;
  wave: number;
  upgrades: Partial<Record<UpgradeId, number>>;
}

export interface RunSummary {
  elapsedSeconds: number;
  kills: number;
  level: number;
  wave: number;
  upgrades: Partial<Record<UpgradeId, number>>;
  isNewBestTime: boolean;
  isNewBestKills: boolean;
}

export interface PersonalBest {
  bestTimeSeconds: number;
  bestKills: number;
  bestLevel: number;
}

export type ScreenShakeMode = 'off' | 'subtle' | 'standard';

export interface VisualSettings {
  screenShake: ScreenShakeMode;
  showDamageNumbers: boolean;
  showTargetReticle: boolean;
  showEnemyHealthBars: boolean;
  highContrastUnits: boolean;
  reducedMotion: boolean;
}

export interface EnemyArchetypeConfig {
  kind: EnemyKind;
  textureKey: string;
  radius: number;
  baseHp: number;
  baseSpeed: number;
  contactDamage: number;
  xpValue: number;
  largeOrb: boolean;
  tintColor: number;
  minElapsedSeconds: number;
  weight: number;
}
