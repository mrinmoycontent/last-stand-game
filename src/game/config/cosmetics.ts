import type { ChassisSkinId, CosmeticItem, ReactorEffectId } from '../types';
import { PALETTE } from './constants';

export const CHASSIS_SKINS: CosmeticItem<ChassisSkinId>[] = [
  {
    id: 'standard_issue',
    name: 'Facility Standard',
    description: 'Matte dark industrial steel finish.',
    previewHex: '#6B7687',
    tintNum: null,
    unlockRequirementText: 'Unlocked by default',
  },
  {
    id: 'ivory_guard',
    name: 'Ivory Sentinel',
    description: 'Warm ceramic ivory armour plating.',
    previewHex: '#EDE8DC',
    tintNum: 0xf4efe4,
    unlockAchievementId: 'first_deployment',
    unlockRequirementText: 'Unlock: First Deployment',
  },
  {
    id: 'amber_hazard',
    name: 'Hazard Amber',
    description: 'High-visibility reactor caution trim.',
    previewHex: '#D98A2B',
    tintNum: 0xf0be74,
    unlockAchievementId: 'century_slayer',
    unlockRequirementText: 'Unlock: 100 Enemies Defeated',
  },
  {
    id: 'obsidian_teal',
    name: 'Deep Reactor Teal',
    description: 'Coolant-anodized desaturated teal alloy.',
    previewHex: '#4D9A9B',
    tintNum: 0x72b9b8,
    unlockAchievementId: 'wave_five',
    unlockRequirementText: 'Unlock: Reach Wave 5',
  },
  {
    id: 'violet_core',
    name: 'Containment Violet',
    description: 'Shielded shard-infused titanium finish.',
    previewHex: '#8B64C7',
    tintNum: 0xc5a8f0,
    unlockAchievementId: 'core_overload',
    unlockRequirementText: 'Unlock: Reach Level 10',
  },
];

export const REACTOR_EFFECTS: CosmeticItem<ReactorEffectId>[] = [
  {
    id: 'standard_core',
    name: 'Standard Turbine',
    description: 'Balanced desaturated-teal exhaust signature.',
    previewHex: '#4D9A9B',
    tintNum: null,
    unlockRequirementText: 'Unlocked by default',
  },
  {
    id: 'amber_vent',
    name: 'Amber Plasma Vent',
    description: 'Warm muted-amber core discharge & vent wake.',
    previewHex: '#D98A2B',
    tintNum: PALETTE.amberMain,
    unlockAchievementId: 'first_elite',
    unlockRequirementText: 'Unlock: First Elite Defeat',
  },
  {
    id: 'violet_surge',
    name: 'Violet Containment Surge',
    description: 'Controlled violet reactor aura & trail particles.',
    previewHex: '#8B64C7',
    tintNum: PALETTE.violetMain,
    unlockAchievementId: 'five_minutes',
    unlockRequirementText: 'Unlock: Survive for 5 Minutes',
  },
  {
    id: 'ivory_arc',
    name: 'Ivory Arc Discharge',
    description: 'High-clarity warm ivory core radiance.',
    previewHex: '#EDE8DC',
    tintNum: PALETTE.ivoryCore,
    unlockAchievementId: 'master_all_operators',
    unlockRequirementText: 'Unlock: Master All Three Operators',
  },
];

export function getChassisSkinById(id: ChassisSkinId): CosmeticItem<ChassisSkinId> {
  return CHASSIS_SKINS.find((item) => item.id === id) ?? CHASSIS_SKINS[0];
}

export function getReactorEffectById(id: ReactorEffectId): CosmeticItem<ReactorEffectId> {
  return REACTOR_EFFECTS.find((item) => item.id === id) ?? REACTOR_EFFECTS[0];
}
