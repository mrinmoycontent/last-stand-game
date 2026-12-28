export type GameScreen =
  | 'MENU'
  | 'STAGE_SELECT'
  | 'BRIEFING'
  | 'PLAYING'
  | 'LEVEL_UP'
  | 'PAUSED'
  | 'STAGE_CLEAR'
  | 'CAMPAIGN_VICTORY'
  | 'GAME_OVER';

export type GameMode = 'campaign' | 'endless';

export type StageId = 1 | 2 | 3 | 4;

export type EnvironmentTheme = 'foundry' | 'cooling' | 'containment' | 'vault';

export type EnemyKind = 'stalker' | 'rusher' | 'brute';

export type BestiaryId = 'stalker' | 'rusher' | 'brute' | 'elite' | 'warden';

export type ThreatLevel = 'LOW' | 'MODERATE' | 'HIGH' | 'EXTREME' | 'APEX';

export type CombatMode = 'manual' | 'auto';

export type TouchControlsMode = 'auto' | 'always' | 'off';

export type OperatorId = 'vanguard' | 'striker' | 'engineer';

export type ChassisSkinId =
  | 'standard_issue'
  | 'ivory_guard'
  | 'amber_hazard'
  | 'obsidian_teal'
  | 'violet_core';

export type ReactorEffectId = 'standard_core' | 'amber_vent' | 'violet_surge' | 'ivory_arc';

export type RunRankGrade = 'S' | 'A' | 'B' | 'C' | 'D';

export type AchievementId =
  | 'first_deployment'
  | 'first_elite'
  | 'century_slayer'
  | 'wave_five'
  | 'core_overload'
  | 'five_minutes'
  | 'master_all_operators';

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

export interface OperatorDefinition {
  id: OperatorId;
  name: string;
  codename: string;
  role: string;
  summary: string;
  accentHex: string;
  accentNum: number;
  chassisTexture: string;
  turretTexture: string;
  abilityName: string;
  abilityDescription: string;
  abilityCooldownMs: number;
  abilityDurationMs: number;
  armorReduction: number;
  stats: PlayerStats;
  statRatings: {
    hull: number;
    mobility: number;
    firepower: number;
    defense: number;
  };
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

export interface BossHudState {
  name: string;
  title: string;
  hp: number;
  maxHp: number;
  phase: 1 | 2;
}

export interface StageObjectiveHud {
  stageId: StageId;
  stageCode: string;
  stageName: string;
  environment: EnvironmentTheme;
  objectiveTitle: string;
  objectiveDetail: string;
  progressRatio: number;
  stageWaveIndex: 1 | 2;
  phaseLabel: string;
}

export interface HudSnapshot {
  gameMode: GameMode;
  operatorId: OperatorId;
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
  abilityName: string;
  abilityCooldownMs: number;
  abilityMaxCooldownMs: number;
  abilityActiveMs: number;
  abilityMaxActiveMs: number;
  hasMoved: boolean;
  hasFired: boolean;
  hasCollectedXp: boolean;
  upgrades: Partial<Record<UpgradeId, number>>;
  boss: BossHudState | null;
  stageObjective: StageObjectiveHud | null;
}

export interface StoryTransmission {
  channel: string;
  sender: string;
  subject: string;
  message: string;
}

export interface CampaignStageDefinition {
  id: StageId;
  code: string;
  missionTitle: string;
  name: string;
  subtitle: string;
  environment: EnvironmentTheme;
  accentHex: string;
  accentNum: number;
  waveStart: number;
  waveEnd: number;
  waveDurationMs: number;
  storyContext: string;
  briefing: string;
  completionSummary: string;
  nextTransmission: StoryTransmission;
  objectiveTitle: string;
  objectiveDescription: string;
  allowedEnemies: EnemyKind[];
  spawnWeights: Partial<Record<EnemyKind, number>>;
  stageEndBoss: 'elite_stalker' | 'elite_brute' | 'elite_pack' | 'warden';
  healRestoreRatio: number;
  completionBonus: number;
  environmentFeatures: string[];
}

export interface StageClearSummary {
  completedStage: StageId;
  nextStage: StageId | null;
  stageName: string;
  environment: EnvironmentTheme;
  operatorId: OperatorId;
  callsign: string;
  hpBeforeRestore: number;
  hpAfterRestore: number;
  maxHp: number;
  hpRestored: number;
  stageBonusScore: number;
  totalScore: number;
  kills: number;
  elitesDefeated: number;
  level: number;
  wave: number;
  elapsedSeconds: number;
  unlockedNextStage: boolean;
  upgrades: Partial<Record<UpgradeId, number>>;
}

export interface CampaignProgressStore {
  highestUnlockedStage: StageId;
  completedStages: StageId[];
  campaignCompletions: number;
  bestStageScores: Partial<Record<StageId, number>>;
}

export interface RunRankBreakdown {
  grade: RunRankGrade;
  title: string;
  reasons: string[];
}

export interface RunSummary {
  gameMode: GameMode;
  stageReached: StageId;
  callsign: string;
  operatorId: OperatorId;
  elapsedSeconds: number;
  kills: number;
  elitesDefeated: number;
  level: number;
  wave: number;
  score: number;
  rank: RunRankBreakdown;
  newlyUnlockedAchievements: AchievementId[];
  upgrades: Partial<Record<UpgradeId, number>>;
  isNewBestTime: boolean;
  isNewBestKills: boolean;
  isNewBestScore: boolean;
  isNewBestWave: boolean;
  isNewOperatorBestScore: boolean;
}

export interface OperatorBestRecord {
  bestScore: number;
  bestTimeSeconds: number;
  bestKills: number;
  bestLevel: number;
  bestWave: number;
  runsCompleted: number;
}

export interface PersonalBest {
  bestTimeSeconds: number;
  bestKills: number;
  bestLevel: number;
  bestWave: number;
  bestScore: number;
  byOperator: Partial<Record<OperatorId, OperatorBestRecord>>;
}

export interface PlayerProfile {
  callsign: string;
  callsignConfigured: boolean;
  tutorialDismissed: boolean;
  selectedOperator: OperatorId;
  chassisSkin: ChassisSkinId;
  reactorEffect: ReactorEffectId;
}

export interface AchievementDefinition {
  id: AchievementId;
  title: string;
  description: string;
  target: number;
  rewardLabel?: string;
}

export interface AchievementStore {
  unlocked: Partial<Record<AchievementId, string>>;
  totalKills: number;
  totalElites: number;
  totalRuns: number;
  bestWave: number;
  bestLevel: number;
  bestTimeSeconds: number;
  operatorsMastered: Partial<Record<OperatorId, boolean>>;
}

export interface CosmeticItem<T extends string> {
  id: T;
  name: string;
  description: string;
  previewHex: string;
  tintNum: number | null;
  unlockAchievementId?: AchievementId;
  unlockRequirementText: string;
}

export type ScreenShakeMode = 'off' | 'subtle' | 'standard';

export interface VisualSettings {
  combatMode: CombatMode;
  musicEnabled: boolean;
  sfxVolume: number;
  ambienceVolume: number;
  musicVolume: number;
  screenShake: ScreenShakeMode;
  showDamageNumbers: boolean;
  showTargetReticle: boolean;
  showEnemyHealthBars: boolean;
  highContrastUnits: boolean;
  reducedMotion: boolean;
  touchControls: TouchControlsMode;
}

export interface BestiaryEntryDefinition {
  id: BestiaryId;
  code: string;
  name: string;
  classification: string;
  threatLevel: ThreatLevel;
  accentHex: string;
  silhouetteHint: string;
  behaviour: string;
  attackPatterns: string[];
  tacticalTips: string[];
  baseStats: {
    armor: string;
    speed: string;
    payload: string;
  };
}

export interface BestiaryRecord {
  discovered: boolean;
  firstEncounteredAt?: string;
  encounters: number;
  defeats: number;
}

export interface BestiaryStore {
  entries: Record<BestiaryId, BestiaryRecord>;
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
