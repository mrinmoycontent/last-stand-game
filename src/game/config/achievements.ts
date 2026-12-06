import type {
  AchievementDefinition,
  AchievementId,
  AchievementStore,
  OperatorId,
} from '../types';

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'first_deployment',
    title: 'First Deployment',
    description: 'Initiate and complete your first defence deployment in Facility-09.',
    target: 1,
    rewardLabel: 'Unlocks Ivory Sentinel Chassis',
  },
  {
    id: 'first_elite',
    title: 'First Elite Defeat',
    description: 'Destroy an Elite armoured machine during wave escalation.',
    target: 1,
    rewardLabel: 'Unlocks Amber Plasma Vent',
  },
  {
    id: 'century_slayer',
    title: '100 Enemies Defeated',
    description: 'Neutralize 100 hostile machines across combat deployments.',
    target: 100,
    rewardLabel: 'Unlocks Hazard Amber Chassis',
  },
  {
    id: 'wave_five',
    title: 'Reach Wave 5',
    description: 'Hold the reactor perimeter until Wave 05 begins.',
    target: 5,
    rewardLabel: 'Unlocks Deep Reactor Teal Chassis',
  },
  {
    id: 'core_overload',
    title: 'Reach Level 10',
    description: 'Evolve your unit reactor to Core Level 10 in a single run.',
    target: 10,
    rewardLabel: 'Unlocks Containment Violet Chassis',
  },
  {
    id: 'five_minutes',
    title: 'Survive for 5 Minutes',
    description: 'Endure continuous hostile waves for 05:00 in a single run.',
    target: 300,
    rewardLabel: 'Unlocks Violet Containment Surge',
  },
  {
    id: 'master_all_operators',
    title: 'Master All Three Operators',
    description: 'Deploy and complete a run with Vanguard, Striker, and Engineer.',
    target: 3,
    rewardLabel: 'Unlocks Ivory Arc Reactor',
  },
];

export const ACHIEVEMENT_BY_ID: Record<AchievementId, AchievementDefinition> = ACHIEVEMENTS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<AchievementId, AchievementDefinition>,
);

export function getAchievementProgress(id: AchievementId, store: AchievementStore): number {
  switch (id) {
    case 'first_deployment':
      return Math.min(1, store.totalRuns);
    case 'first_elite':
      return Math.min(1, store.totalElites);
    case 'century_slayer':
      return Math.min(100, store.totalKills);
    case 'wave_five':
      return Math.min(5, store.bestWave);
    case 'core_overload':
      return Math.min(10, store.bestLevel);
    case 'five_minutes':
      return Math.min(300, store.bestTimeSeconds);
    case 'master_all_operators': {
      const ops: OperatorId[] = ['vanguard', 'striker', 'engineer'];
      return ops.filter((op) => Boolean(store.operatorsMastered[op])).length;
    }
  }
}
