import type { BestiaryEntryDefinition, BestiaryId } from '../types';

export const BESTIARY_ORDER: BestiaryId[] = ['stalker', 'rusher', 'brute', 'elite', 'warden'];

export const BESTIARY_ENTRIES: Record<BestiaryId, BestiaryEntryDefinition> = {
  stalker: {
    id: 'stalker',
    code: 'UNIT-01 // HUNTER',
    name: 'Stalker',
    classification: 'Compact Mechanical Pursuit Unit',
    threatLevel: 'LOW',
    accentHex: '#D98A2B',
    silhouetteHint: 'Encountered in initial defense perimeter waves.',
    behaviour:
      'Relentlessly triangulates operator coordinates using optical slit sensors. Individually fragile, engineered to overwhelm unguarded flanks through synchronized pack pressure.',
    attackPatterns: [
      'Steady direct vector pursuit with minor lateral drift.',
      'Close-range hull contact disruption on impact.',
    ],
    tacticalTips: [
      'Maintain lateral strafing loops rather than backing into reactor corners.',
      'Piercing Rounds and Split Shot thin Stalker packs before they surround you.',
    ],
    baseStats: {
      armor: 'Light Alloy',
      speed: '98 u/s',
      payload: '8 DMG',
    },
  },
  rusher: {
    id: 'rusher',
    code: 'UNIT-02 // INTERCEPTOR',
    name: 'Rusher',
    classification: 'Lightweight Fast Attack Drone',
    threatLevel: 'MODERATE',
    accentHex: '#E5AA56',
    silhouetteHint: 'Deployed once threat telemetry escalates past early waves.',
    behaviour:
      'Twin-thruster interceptor built for high-velocity gap closing. Locks onto an operator vector and charges an amber turbine telegraph before executing a forward surge.',
    attackPatterns: [
      'Direct pursuit followed by an optical lock-line charge telegraph (0.7s wind-up).',
      'High-speed linear dash along the locked vector — avoidable with perpendicular movement.',
    ],
    tacticalTips: [
      'Watch for the thin amber sightline and audible chirp; step sideways right as it locks.',
      'Lure Rushers across Electrical Floor Discharges to strip their speed mid-surge.',
    ],
    baseStats: {
      armor: 'Ultra-Light',
      speed: '162 u/s (+Lunge)',
      payload: '6 DMG',
    },
  },
  brute: {
    id: 'brute',
    code: 'UNIT-03 // SIEGE',
    name: 'Brute',
    classification: 'Heavily Armoured Assault Chassis',
    threatLevel: 'HIGH',
    accentHex: '#C24B45',
    silhouetteHint: 'Heavy unit deployed to anchor advancing waves.',
    behaviour:
      'Thick reinforced reactor plating absorbs sustained small-arms fire. When closing inside striking range, plants its hydraulic treads to charge a radial seismic shockwave.',
    attackPatterns: [
      'Heavy-mass approach resistant to light knockback.',
      'Telegraphed Seismic Slam: expanding crimson danger ring (0.95s wind-up) before kinetic pulse.',
    ],
    tacticalTips: [
      'Exit the expanding crimson hazard circle before the outer timer ring closes.',
      'Use High Caliber, Striker Dash, or Reactor Overcharge pulses to crack its heavy hull.',
    ],
    baseStats: {
      armor: 'Heavy Plate',
      speed: '64 u/s',
      payload: '14 DMG + Slam',
    },
  },
  elite: {
    id: 'elite',
    code: 'ELITE-04 // OVERCLOCKED',
    name: 'Overclocked Elite',
    classification: 'Reinforced Command Variant',
    threatLevel: 'EXTREME',
    accentHex: '#8B64C7',
    silhouetteHint: 'Periodically manifests at wave milestones with a violet beacon.',
    behaviour:
      'Modified chassis fitted with an unstable violet containment ring. Accelerates nearby wave tempo, endures triple standard hull damage, and drops high-yield energy cores.',
    attackPatterns: [
      'Enhanced speed and armored chassis with violet orbital indicator ring.',
      'Amplified Brute/Rusher telegraphs when spawned from heavy or interceptor hulls.',
    ],
    tacticalTips: [
      'Prioritize Elite targets quickly or kite them through Reactor Core pulses.',
      'Defeating an Elite unlocks commendations and high-density violet XP cores.',
    ],
    baseStats: {
      armor: 'Reinforced 3.3x',
      speed: '+14% Overclock',
      payload: 'Enhanced',
    },
  },
  warden: {
    id: 'warden',
    code: 'BOSS-00 // WARDEN',
    name: 'Reactor Warden',
    classification: 'Autonomous Containment Siege Construct',
    threatLevel: 'APEX',
    accentHex: '#C24B45',
    silhouetteHint: 'Awakens when facility containment reaches critical Wave 3 escalation.',
    behaviour:
      'The facility’s primary automated defense overseer. Combines articulated emitter pylons, spread reactor plasma volleys, and containment shockwaves across two escalating combat phases.',
    attackPatterns: [
      'Phase 1 (>50% HP): Measured pursuit + telegraphed 7-bolt reactor fan volleys.',
      'Phase 2 (<=50% HP): Core Overclock — faster radial 10-bolt barrages, seismic shockwave ring, and Rusher escorts.',
    ],
    tacticalTips: [
      'Read the amber-crimson turret charge lines before each volley fires and weave between bolts.',
      'Save Vanguard Aegis Shield, Striker Dash, or Engineer Drone bursts for Phase 2 transitions.',
    ],
    baseStats: {
      armor: 'Containment Bastion',
      speed: 'Phase-Adaptive',
      payload: 'Volleys + Pulse',
    },
  },
};
