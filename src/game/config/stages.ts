import { PALETTE } from './constants';
import type { CampaignStageDefinition, StageId } from '../types';

export const CAMPAIGN_STAGES: CampaignStageDefinition[] = [
  {
    id: 1,
    code: 'STAGE 01',
    name: 'Perimeter Foundry',
    subtitle: 'Smelting Sector // Relay Bay A-4',
    environment: 'foundry',
    accentHex: '#D98A2B',
    accentNum: PALETTE.amberMain,
    waveStart: 1,
    waveEnd: 2,
    waveDurationMs: 18000,
    briefing:
      'Automated smelters along the outer foundry ring have been hijacked by autonomous hunter packs. Breach the outer bay, hold the conveyor deck, and purge the Relay Overseer.',
    objectiveTitle: 'Secure the Perimeter Relay',
    objectiveDescription: 'Survive Waves 1–2 and destroy the Elite Relay Stalker.',
    allowedEnemies: ['stalker', 'rusher'],
    spawnWeights: { stalker: 68, rusher: 32 },
    stageEndBoss: 'elite_stalker',
    healRestoreRatio: 0.35,
    completionBonus: 300,
    environmentFeatures: [
      'Industrial steel platforms & conveyor tracks',
      'Smelting crucibles & hydraulic forge presses',
      'Steam vents & perimeter warning lights',
    ],
  },
  {
    id: 2,
    code: 'STAGE 02',
    name: 'Cryo Cooling Tunnels',
    subtitle: 'Sub-Level Conduit // Valve Network B-7',
    environment: 'cooling',
    accentHex: '#4D9A9B',
    accentNum: PALETTE.cyanMain,
    waveStart: 3,
    waveEnd: 4,
    waveDurationMs: 20000,
    briefing:
      'Coolant flow has stalled across the subsurface manifold tunnels. High-velocity Rusher interceptors and armored Brutes guard the valves — neutralize the Siege Commander to restore flow.',
    objectiveTitle: 'Restore the Cooling Network',
    objectiveDescription: 'Survive Waves 3–4 and eliminate the Cryo Siege Brute.',
    allowedEnemies: ['stalker', 'rusher', 'brute'],
    spawnWeights: { stalker: 34, rusher: 46, brute: 20 },
    stageEndBoss: 'elite_brute',
    healRestoreRatio: 0.35,
    completionBonus: 450,
    environmentFeatures: [
      'Frosted teal coolant pipelines & bulkhead corridors',
      'Condensation fans & sub-zero mist vents',
      'Electrical manifold floor discharge hazards',
    ],
  },
  {
    id: 3,
    code: 'STAGE 03',
    name: 'Containment Core',
    subtitle: 'High-Voltage Ring // Capacitor Chamber C-2',
    environment: 'containment',
    accentHex: '#8B64C7',
    accentNum: PALETTE.violetMain,
    waveStart: 5,
    waveEnd: 6,
    waveDurationMs: 22000,
    briefing:
      'Violet energy conduits inside the Containment Core are destabilizing under sustained assault. Endure heavy armored waves and clear all Overclocked Elites before entering the Vault.',
    objectiveTitle: 'Stabilise the Containment System',
    objectiveDescription: 'Survive Waves 5–6 and eliminate the Containment Elite Guard.',
    allowedEnemies: ['stalker', 'rusher', 'brute'],
    spawnWeights: { stalker: 26, rusher: 42, brute: 32 },
    stageEndBoss: 'elite_pack',
    healRestoreRatio: 0.4,
    completionBonus: 600,
    environmentFeatures: [
      'Violet energy conduits & capacitor pylons',
      'Armored containment deflection barriers',
      'Rapid reactor core & electrical discharge hazards',
    ],
  },
  {
    id: 4,
    code: 'STAGE 04',
    name: 'Warden Vault',
    subtitle: 'Central Citadel // Chamber Zero',
    environment: 'vault',
    accentHex: '#C24B45',
    accentNum: PALETTE.redMain,
    waveStart: 7,
    waveEnd: 8,
    waveDurationMs: 18000,
    briefing:
      'The heavy blast doors of Chamber Zero have unsealed. Break through the Warden’s inner vanguard and destroy the autonomous Reactor Warden across both combat phases.',
    objectiveTitle: 'Eliminate the Reactor Warden',
    objectiveDescription: 'Clear Wave 7 Vanguard & destroy the Reactor Warden in Wave 8.',
    allowedEnemies: ['stalker', 'rusher', 'brute'],
    spawnWeights: { stalker: 24, rusher: 44, brute: 32 },
    stageEndBoss: 'warden',
    healRestoreRatio: 0,
    completionBonus: 1500,
    environmentFeatures: [
      'Massive armored blast doors & central boss dais',
      'Dual amber and violet power arteries',
      'Multi-phase Reactor Warden siege arena',
    ],
  },
];

export const STAGE_BY_ID: Record<StageId, CampaignStageDefinition> = CAMPAIGN_STAGES.reduce(
  (acc, stage) => {
    acc[stage.id] = stage;
    return acc;
  },
  {} as Record<StageId, CampaignStageDefinition>,
);
