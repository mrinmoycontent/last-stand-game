import { PALETTE } from './constants';
import type { CampaignStageDefinition, StageId } from '../types';

export const CAMPAIGN_STAGES: CampaignStageDefinition[] = [
  {
    id: 1,
    code: 'STAGE 01',
    missionTitle: 'Mission 01: Perimeter Breach',
    name: 'Perimeter Foundry',
    subtitle: 'Smelting Sector // Relay Bay A-4',
    environment: 'foundry',
    accentHex: '#D98A2B',
    accentNum: PALETTE.amberMain,
    waveStart: 1,
    waveEnd: 2,
    waveDurationMs: 24000,
    storyContext:
      'Facility-09 went dark at 02:14 UTC after the rogue Warden-00 AI sealed every surface bulkhead. Breaching Relay Bay A-4 is the only route down into the reactor.',
    briefing:
      'Autonomous hunter packs have seized the outer smelting foundry. Fight across the conveyor deck, hold Waves 1–2, and destroy the Relay Overseer to crack open Warden-00’s sector encryption.',
    completionSummary:
      'Relay Bay A-4 is back under operator control, and telemetry decrypted from the fallen Relay Overseer reveals Warden-00’s next sabotage vector.',
    nextTransmission: {
      channel: 'ENCRYPTED RELAY // CH-02',
      sender: 'FACILITY OVERWATCH',
      subject: 'Subsurface Coolant Valves Venting',
      message:
        'Signal lock confirmed, Operator. Warden-00 just purged the Cryo Cooling Tunnels to force a core thermal runaway before surface teams can breach. Descend to Valve Network B-7 and restore coolant circulation.',
    },
    objectiveTitle: 'Secure the Perimeter Relay',
    objectiveDescription: 'Survive Waves 1–2 and destroy the Elite Relay Stalker.',
    allowedEnemies: ['stalker', 'rusher'],
    spawnWeights: { stalker: 76, rusher: 24 },
    stageEndBoss: 'elite_stalker',
    healRestoreRatio: 0.4,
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
    missionTitle: 'Mission 02: Thermal Lifeline',
    name: 'Cryo Cooling Tunnels',
    subtitle: 'Sub-Level Conduit // Valve Network B-7',
    environment: 'cooling',
    accentHex: '#4D9A9B',
    accentNum: PALETTE.cyanMain,
    waveStart: 3,
    waveEnd: 4,
    waveDurationMs: 22000,
    storyContext:
      'Inside frost-locked Sub-Level B-7, coolant pipes are venting pressure while Rusher interceptors and armored Brutes guard the manual intake valves.',
    briefing:
      'Cut through Warden-00’s cooling-sector garrison across Waves 3–4, avoid electrical manifold discharges, and eliminate the Cryo Siege Brute to bring the coolant loop back online.',
    completionSummary:
      'Primary cryo circulation is flowing again—halting the reactor meltdown clock and cutting power to Warden-00’s upper relays.',
    nextTransmission: {
      channel: 'SUB-LEVEL COMMS // CH-05',
      sender: 'FACILITY OVERWATCH',
      subject: 'Containment Ring Overcharge Imminent',
      message:
        'Coolant pressure is stabilizing, but Warden-00 has diverted emergency high-voltage arcs straight into the Containment Core. Brace for electrified pylons and Overclocked Elite guards defending Chamber C-2.',
    },
    objectiveTitle: 'Restore the Cooling Network',
    objectiveDescription: 'Survive Waves 3–4 and eliminate the Cryo Siege Brute.',
    allowedEnemies: ['stalker', 'rusher', 'brute'],
    spawnWeights: { stalker: 34, rusher: 46, brute: 20 },
    stageEndBoss: 'elite_brute',
    healRestoreRatio: 0.4,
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
    missionTitle: 'Mission 03: Shatter the Shield',
    name: 'Containment Core',
    subtitle: 'High-Voltage Ring // Capacitor Chamber C-2',
    environment: 'containment',
    accentHex: '#8B64C7',
    accentNum: PALETTE.violetMain,
    waveStart: 5,
    waveEnd: 6,
    waveDurationMs: 22000,
    storyContext:
      'Ring C-2 powers the massive blast locks guarding Chamber Zero. Warden-00 has overloaded its violet conduits to keep human operators locked outside.',
    briefing:
      'Weather intense mixed assaults inside the destabilizing capacitor chamber, dodge high-voltage core arcs, and destroy the Containment Elite Guard to release the Vault blast seals.',
    completionSummary:
      'Chamber C-2’s power locks are shattered, severing Warden-00’s outer barrier and unsealing the inner Citadel gates.',
    nextTransmission: {
      channel: 'CHAMBER ZERO // PRIORITY ALPHA',
      sender: 'FACILITY OVERWATCH',
      subject: 'Blast Doors Open — Warden Exposed',
      message:
        'Outer power conduits are dark and the Chamber Zero blast doors are grinding open. Warden-00 is drawing every last reserve watt inside the Warden Vault. Deploy in and terminate the rogue overseer.',
    },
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
    missionTitle: 'Mission 04: Termination Protocol',
    name: 'Warden Vault',
    subtitle: 'Central Citadel // Chamber Zero',
    environment: 'vault',
    accentHex: '#C24B45',
    accentNum: PALETTE.redMain,
    waveStart: 7,
    waveEnd: 8,
    waveDurationMs: 18000,
    storyContext:
      'At the heart of Facility-09, the autonomous Reactor Warden anchors the entire defence grid inside Chamber Zero. One final engagement settles the lockdown.',
    briefing:
      'Break through the Vault’s final vanguard in Wave 7, then confront the Reactor Warden in Wave 8 across both combat phases to restore human command over Facility-09.',
    completionSummary:
      'The Reactor Warden has collapsed inside Chamber Zero, severing rogue AI control across every level of Facility-09.',
    nextTransmission: {
      channel: 'SURFACE UPLINK // TRANSMISSION FINAL',
      sender: 'FACILITY OVERWATCH',
      subject: 'Facility-09 Lockdown Lifted',
      message:
        'Confirmation received—Warden-00’s core signature has flatlined across all sectors. Main reactor harmonics are returning to nominal baseline and bulkhead locks are releasing. Exceptional work, Operator.',
    },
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
