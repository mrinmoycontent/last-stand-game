import type { OperatorDefinition, OperatorId } from '../types';
import { INITIAL_PLAYER_STATS, PALETTE } from './constants';

export const OPERATORS: OperatorDefinition[] = [
  {
    id: 'vanguard',
    name: 'Vanguard',
    codename: 'MK-IV BULWARK',
    role: 'Balanced Perimeter Unit',
    summary:
      'All-purpose armoured defence chassis equipped with twin rail autocannons and an emergency reactive barrier.',
    accentHex: '#4D9A9B',
    accentNum: PALETTE.cyanMain,
    chassisTexture: 'player-core-vanguard',
    turretTexture: 'player-turret-vanguard',
    abilityName: 'Energy Shield',
    abilityDescription:
      'Projects a 3.5s reactive barrier that absorbs contact hits, repels hostiles, and restores +16 Hull.',
    abilityCooldownMs: 10000,
    abilityDurationMs: 3500,
    armorReduction: 0,
    stats: { ...INITIAL_PLAYER_STATS },
    statRatings: {
      hull: 3,
      mobility: 3,
      firepower: 3,
      defense: 3,
    },
  },
  {
    id: 'striker',
    name: 'Striker',
    codename: 'VX-07 INTERCEPTOR',
    role: 'High-Mobility Assault Frame',
    summary:
      'Lightweight swept-wing chassis with rapid cycling barrels and lower hull plating, built for aggressive kiting.',
    accentHex: '#D98A2B',
    accentNum: PALETTE.amberMain,
    chassisTexture: 'player-core-striker',
    turretTexture: 'player-turret-striker',
    abilityName: 'Kinetic Dash',
    abilityDescription:
      'Surges forward briefly with invulnerability, slicing through hostiles to deal heavy impact damage.',
    abilityCooldownMs: 6000,
    abilityDurationMs: 260,
    armorReduction: 0,
    stats: {
      ...INITIAL_PLAYER_STATS,
      hp: 105,
      maxHp: 105,
      moveSpeed: 310,
      fireRateMs: 335,
      damage: 27,
      projectileSpeed: 740,
    },
    statRatings: {
      hull: 2,
      mobility: 5,
      firepower: 4,
      defense: 2,
    },
  },
  {
    id: 'engineer',
    name: 'Engineer',
    codename: 'RIG-12 SENTINEL',
    role: 'Heavy Support Chassis',
    summary:
      'Reinforced industrial rig with 20% contact damage reduction, wider shard pickup, and an orbital attack drone.',
    accentHex: '#8B64C7',
    accentNum: PALETTE.violetMain,
    chassisTexture: 'player-core-engineer',
    turretTexture: 'player-turret-engineer',
    abilityName: 'Attack Drone',
    abilityDescription:
      'Deploys an autonomous orbital defence drone for 8.5s that locks onto nearby threats and fires rapid bolts.',
    abilityCooldownMs: 14000,
    abilityDurationMs: 8500,
    armorReduction: 0.2,
    stats: {
      ...INITIAL_PLAYER_STATS,
      hp: 165,
      maxHp: 165,
      moveSpeed: 235,
      fireRateMs: 400,
      damage: 32,
      magnetRadius: 200,
    },
    statRatings: {
      hull: 5,
      mobility: 2,
      firepower: 3,
      defense: 5,
    },
  },
];

export const OPERATOR_BY_ID: Record<OperatorId, OperatorDefinition> = OPERATORS.reduce(
  (acc, op) => {
    acc[op.id] = op;
    return acc;
  },
  {} as Record<OperatorId, OperatorDefinition>,
);
