export type GameScreen = 'MENU' | 'PLAYING' | 'LEVEL_UP' | 'PAUSED' | 'GAME_OVER';

export type EnemyKind = 'stalker' | 'rusher' | 'brute';

export type CombatMode = 'manual' | 'auto';

export type TouchControlsMode = 'auto' | 'always' | 'off';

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

export interface HudAnnouncement {
  id: number;
  title: string;
  subtitle: string;
  tone: 'amber' | 'teal' | 'violet' | 'crimson';
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  xp: number;
  xpToNext: number;
  level: number;
  elapsedSeconds: number;
  kills: number;
  elitesDefeated: number;
  wave: number;
  combatMode: CombatMode;
  fireCooldownRatio: number;
  hasMoved: boolean;
  hasFired: boolean;
  hasCollectedXp: boolean;
  upgrades: Partial<Record<UpgradeId, number>>;
}

export interface RunSummary {
  callsign: string;
  elapsedSeconds: number;
  kills: number;
  elitesDefeated: number;
  level: number;
  wave: number;
  score: number;
  upgrades: Partial<Record<UpgradeId, number>>;
  isNewBestTime: boolean;
  isNewBestKills: boolean;
  isNewBestScore: boolean;
  isNewBestWave: boolean;
}

export interface PersonalBest {
  bestTimeSeconds: number;
  bestKills: number;
  bestLevel: number;
  bestWave: number;
  bestScore: number;
}

export interface PlayerProfile {
  callsign: string;
  callsignConfigured: boolean;
  tutorialDismissed: boolean;
}

export type ScreenShakeMode = 'off' | 'subtle' | 'standard';

export interface VisualSettings {
  combatMode: CombatMode;
  musicEnabled: boolean;
  screenShake: ScreenShakeMode;
  showDamageNumbers: boolean;
  showTargetReticle: boolean;
  showEnemyHealthBars: boolean;
  highContrastUnits: boolean;
  reducedMotion: boolean;
  touchControls: TouchControlsMode;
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
