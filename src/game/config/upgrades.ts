import type { PlayerStats, UpgradeChoice, UpgradeDefinition, UpgradeId } from '../types';

export const UPGRADE_POOL: UpgradeDefinition[] = [
  {
    id: 'rapid_fire',
    name: 'Rapid Fire',
    category: 'Weapon',
    description: 'Shortens weapon cycle interval for denser auto-fire volleys.',
    statSummary: '+18% Fire Rate',
    maxLevel: 6,
    accent: 'cyan',
  },
  {
    id: 'high_caliber',
    name: 'High Caliber',
    category: 'Weapon',
    description: 'Amplifies bolt impact energy to shatter armored shapes faster.',
    statSummary: '+25% Bolt Damage',
    maxLevel: 6,
    accent: 'cyan',
  },
  {
    id: 'split_shot',
    name: 'Split Shot',
    category: 'Weapon',
    description: 'Fires an additional parallel-spread bolt with every shot.',
    statSummary: '+1 Projectile',
    maxLevel: 4,
    accent: 'cyan',
  },
  {
    id: 'piercing_rounds',
    name: 'Piercing Rounds',
    category: 'Weapon',
    description: 'Bolts pass through additional targets along their trajectory.',
    statSummary: '+1 Enemy Pierce',
    maxLevel: 4,
    accent: 'cyan',
  },
  {
    id: 'kinetic_velocity',
    name: 'Kinetic Lock',
    category: 'Targeting',
    description: 'Boosts bolt travel speed and extends automatic lock-on range.',
    statSummary: '+20% Velocity · +15% Range',
    maxLevel: 4,
    accent: 'cyan',
  },
  {
    id: 'thruster_boost',
    name: 'Thruster Drive',
    category: 'Mobility',
    description: 'Increases directional maneuverability for kiting tight swarms.',
    statSummary: '+14% Move Speed',
    maxLevel: 5,
    accent: 'violet',
  },
  {
    id: 'magnetic_field',
    name: 'Magnetic Field',
    category: 'Utility',
    description: 'Widens the violet pull radius to gather XP orbs from farther away.',
    statSummary: '+35% Pickup Radius',
    maxLevel: 5,
    accent: 'violet',
  },
  {
    id: 'hull_plating',
    name: 'Hull Plating',
    category: 'Defense',
    description: 'Reinforces maximum hull integrity and immediately restores substantial health.',
    statSummary: '+30 Max HP · Heal 40 HP',
    maxLevel: 5,
    accent: 'red',
  },
  {
    id: 'nano_repair',
    name: 'Nano Repair',
    category: 'Defense',
    description: 'Repairs active hull damage and installs continuous passive recovery.',
    statSummary: 'Heal 45 HP · +1.8 HP/s',
    maxLevel: 4,
    accent: 'red',
  },
];

export const UPGRADE_BY_ID: Record<UpgradeId, UpgradeDefinition> = UPGRADE_POOL.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<UpgradeId, UpgradeDefinition>,
);

export function rollUpgradeChoices(
  acquired: Partial<Record<UpgradeId, number>>,
  count = 3,
  hpRatio = 1,
  level = 2,
): UpgradeChoice[] {
  const available = UPGRADE_POOL.filter((upgrade) => {
    const current = acquired[upgrade.id] ?? 0;
    return current < upgrade.maxLevel;
  });

  // Fallback if all upgrades are maxed out: offer uncapped defense/damage boosts
  const sourcePool = available.length >= count ? [...available] : [...UPGRADE_POOL];

  // Fisher-Yates shuffle
  for (let i = sourcePool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [sourcePool[i], sourcePool[j]] = [sourcePool[j], sourcePool[i]];
  }

  const picked = sourcePool.slice(0, count);

  // Guarantee at least one Defense sustain choice on key early levels or when hull drops below 80%
  const wantsDefenseOption = hpRatio < 0.8 || level === 2 || level === 4;
  if (wantsDefenseOption && !picked.some((u) => u.category === 'Defense')) {
    const defenseCandidate = sourcePool.slice(count).find((u) => u.category === 'Defense');
    if (defenseCandidate) {
      picked[picked.length - 1] = defenseCandidate;
    }
  }

  return picked.map((upgrade) => {
    const currentLevel = acquired[upgrade.id] ?? 0;
    return {
      ...upgrade,
      currentLevel,
      nextLevel: currentLevel + 1,
    };
  });
}

export function applyUpgradeToStats(stats: PlayerStats, upgradeId: UpgradeId): PlayerStats {
  const next = { ...stats };

  switch (upgradeId) {
    case 'rapid_fire':
      next.fireRateMs = Math.max(95, Math.round(next.fireRateMs * 0.84));
      break;
    case 'high_caliber':
      next.damage = Math.round(next.damage * 1.25);
      break;
    case 'split_shot':
      next.projectileCount = Math.min(6, next.projectileCount + 1);
      break;
    case 'piercing_rounds':
      next.pierce += 1;
      break;
    case 'kinetic_velocity':
      next.projectileSpeed = Math.round(next.projectileSpeed * 1.2);
      next.targetRange = Math.round(next.targetRange * 1.15);
      break;
    case 'thruster_boost':
      next.moveSpeed = Math.round(next.moveSpeed * 1.14);
      break;
    case 'magnetic_field':
      next.magnetRadius = Math.round(next.magnetRadius * 1.35);
      break;
    case 'hull_plating':
      next.maxHp += 30;
      next.hp = Math.min(next.maxHp, next.hp + 40);
      break;
    case 'nano_repair':
      next.hpRegenPerSec = Number((next.hpRegenPerSec + 1.8).toFixed(1));
      next.hp = Math.min(next.maxHp, next.hp + 45);
      break;
  }

  return next;
}
