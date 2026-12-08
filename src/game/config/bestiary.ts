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
      'Relentlessly triangulates operator coordinates using optical slit sensors. Individually fragile (38 base HP), engineered to overwhelm unguarded flanks through synchronized pack pressure.',
    attackPatterns: [
      'Steady direct vector pursuit with mechanical stride sway.',
      'Close-range hull contact disruption on impact.',
    ],
    tacticalTips: [
      'Maintain lateral strafing loops rather than backing into reactor corners.',
      'Piercing Rounds and Split Shot thin Stalker packs before they surround you.',
    ],
    baseStats: {
      armor: 'Light Alloy (38 HP)',
      speed: '104 u/s',
      payload: '12 DMG',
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
      'Twin-thruster interceptor built for high-velocity gap closing despite fragile plating (24 base HP). Locks onto an operator vector and charges an amber sightline telegraph before executing a forward surge.',
    attackPatterns: [
      'Direct pursuit followed by an optical lock-line charge telegraph (0.68s wind-up).',
      'High-speed linear dash along the locked vector — avoidable with perpendicular movement.',
    ],
    tacticalTips: [
      'Watch for the thin amber sightline and audible chirp; step sideways right as it locks.',
      'Lure Rushers across Electrical Floor Discharges to strip their speed mid-surge.',
    ],
    baseStats: {
      armor: 'Ultra-Light (24 HP)',
      speed: '158 u/s (+Lunge)',
      payload: '10 DMG',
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
      'Thick reinforced reactor plating (130 base HP) absorbs sustained small-arms fire. When closing inside striking range, plants its hydraulic treads to charge a radial seismic shockwave.',
    attackPatterns: [
      'Heavy-mass approach resistant to light knockback.',
      'Telegraphed Seismic Slam: expanding crimson danger ring (0.92s wind-up) before kinetic pulse.',
    ],
    tacticalTips: [
      'Exit the expanding crimson hazard circle before the outer timer ring closes.',
      'Use High Caliber, Striker Dash, or Reactor Overcharge pulses to crack its heavy hull.',
    ],
    baseStats: {
      armor: 'Heavy Plate (130 HP)',
      speed: '74 u/s',
      payload: '22 DMG / 14 Slam',
    },
  },
  elite: {
    id: 'elite',
    code: 'ELITE-04 // OVERCLOCKED',
    name: 'Overclocked Elite',
    classification: 'Reinforced Command Variant',
    threatLevel: 'EXTREME',
    accentHex: '#8B64C7',
    silhouetteHint: 'Periodically manifests at wave milestones and stage finales with a violet beacon.',
    behaviour:
      'Modified chassis fitted with an unstable violet containment ring. Moves faster (+12% overclock), endures 1.95x–2.5x standard hull damage, and drops 3x high-yield energy cores.',
    attackPatterns: [
      'Enhanced speed and armored chassis with amber-violet orbital indicator rings.',
      'Amplified Rusher lunges or wider 132 px Brute seismic slams depending on base hull.',
    ],
    tacticalTips: [
      'Prioritize Elite targets quickly or kite them through Reactor Core pulses.',
      'Defeating an Elite awards +150 bonus score and high-density violet XP shards.',
    ],
    baseStats: {
      armor: '1.95x–2.5x Hull',
      speed: '+12% Overclock',
      payload: '1.35x DMG',
    },
  },
  warden: {
    id: 'warden',
    code: 'BOSS-00 // WARDEN',
    name: 'Reactor Warden',
    classification: 'Autonomous Containment Siege Construct',
    threatLevel: 'APEX',
    accentHex: '#C24B45',
    silhouetteHint: 'Awakens in Campaign Stage 04 (Wave 8) and on every 3rd Endless Survival wave.',
    behaviour:
      'The facility’s primary automated defense overseer. Combines articulated emitter pylons, spread reactor plasma volleys, and containment shockwaves across two escalating combat phases.',
    attackPatterns: [
      'Phase 1 (>50% HP): Measured pursuit + telegraphed 7-bolt reactor fan volleys (11 DMG per bolt).',
      'Phase 2 (<=50% HP): Core Overclock — faster 9-bolt barrages (14 DMG), 185 px seismic shockwave ring, and 2 Rusher escorts.',
    ],
    tacticalTips: [
      'Read the amber-crimson turret charge lines before each volley fires and weave between bolts.',
      'Save Vanguard Energy Shield, Striker Kinetic Dash, or Engineer Attack Drone bursts for Phase 2.',
    ],
    baseStats: {
      armor: 'Containment Bastion',
      speed: 'Phase-Adaptive',
      payload: 'Volleys + Pulse',
    },
  },
};
