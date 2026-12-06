import { Check, Lock, Play, Shield, X } from 'lucide-react';
import { motion } from 'motion/react';
import { soundEngine } from '../game/audio/SoundEngine';
import { CHASSIS_SKINS, REACTOR_EFFECTS } from '../game/config/cosmetics';
import { OPERATORS } from '../game/config/operators';
import { getOperatorBestRecord } from '../game/storage/bestRecord';
import type {
  AchievementStore,
  ChassisSkinId,
  OperatorId,
  PersonalBest,
  ReactorEffectId,
} from '../game/types';
import { formatDuration } from '../game/utils/format';
import { OperatorPreviewSvg } from './OperatorPreviewSvg';

interface OperatorSelectModalProps {
  selectedOperator: OperatorId;
  chassisSkin: ChassisSkinId;
  reactorEffect: ReactorEffectId;
  best: PersonalBest;
  achievements: AchievementStore;
  onSelectOperator: (id: OperatorId) => void;
  onEquipCosmetics: (chassis: ChassisSkinId, reactor: ReactorEffectId) => void;
  onDeploy: () => void;
  onClose: () => void;
}

function StatBar({ label, value, colorHex }: { label: string; value: number; colorHex: string }) {
  return (
    <div className="flex items-center justify-between gap-2 text-[11px]">
      <span className="font-mono text-[10px] tracking-wider text-[#A6A094] uppercase">{label}</span>
      <div className="flex items-center gap-1">
        {Array.from({ length: 5 }).map((_, idx) => (
          <span
            key={idx}
            className="h-1.5 w-3.5 rounded-xs"
            style={{
              backgroundColor: idx < value ? colorHex : 'rgba(255,255,255,0.1)',
            }}
          />
        ))}
      </div>
    </div>
  );
}

export function OperatorSelectModal({
  selectedOperator,
  chassisSkin,
  reactorEffect,
  best,
  achievements,
  onSelectOperator,
  onEquipCosmetics,
  onDeploy,
  onClose,
}: OperatorSelectModalProps) {
  const activeChassis = CHASSIS_SKINS.find((c) => c.id === chassisSkin);
  const activeReactor = REACTOR_EFFECTS.find((r) => r.id === reactorEffect);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06070A]/88 p-4 backdrop-blur-sm"
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="operator-select-title"
        initial={{ opacity: 0, scale: 0.97, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 10 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        onClick={(e) => e.stopPropagation()}
        className="irn-plate relative max-h-[94vh] w-full max-w-5xl overflow-y-auto rounded-lg border border-[#2B323F] p-4 sm:p-5"
      >
        <div className="irn-hazard-stripe absolute inset-x-0 top-0 h-1.5 border-b border-[#2B323F]" />

        <div className="mt-1 flex items-start justify-between gap-4">
          <div>
            <div className="font-mono text-[10px] font-semibold tracking-[0.2em] text-[#D98A2B] uppercase">
              Reactor Hangar // Unit Selection
            </div>
            <h2
              id="operator-select-title"
              className="mt-0.5 font-display text-2xl font-bold tracking-wide text-[#EDE8DC] uppercase sm:text-3xl"
            >
              Select Defence Operator
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close operator selection"
            className="flex h-9 w-9 items-center justify-center rounded border border-[#2B323F] bg-[#0D0F13] text-[#A6A094] transition-colors hover:border-[#EDE8DC]/40 hover:text-[#EDE8DC]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 3 Operator Cards */}
        <div className="mt-3.5 grid grid-cols-1 gap-3 lg:grid-cols-3">
          {OPERATORS.map((op, index) => {
            const isSelected = selectedOperator === op.id;
            const opBest = getOperatorBestRecord(best, op.id);

            return (
              <motion.button
                key={op.id}
                type="button"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: index * 0.05 }}
                onClick={() => {
                  soundEngine.playUiClick();
                  onSelectOperator(op.id);
                }}
                className={`relative flex flex-col justify-between rounded-lg border p-3.5 text-left transition-all sm:p-4 ${
                  isSelected
                    ? 'border-[#EDE8DC]/60 bg-[#1A202B] shadow-[0_12px_32px_-12px_rgba(0,0,0,0.9)]'
                    : 'border-[#2B323F] bg-[#101319]/90 hover:border-[#EDE8DC]/30 hover:bg-[#151922]'
                }`}
              >
                <div
                  className="absolute inset-x-0 top-0 h-1 rounded-t-lg"
                  style={{ backgroundColor: op.accentHex, opacity: isSelected ? 1 : 0.45 }}
                />

                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded border border-[#2B323F] bg-[#0B0D11]">
                        <OperatorPreviewSvg
                          operatorId={op.id}
                          accentHex={activeReactor?.previewHex ?? op.accentHex}
                          chassisTintHex={activeChassis?.tintNum ? activeChassis.previewHex : undefined}
                          className="h-12 w-12"
                        />
                      </div>
                      <div>
                        <div
                          className="font-mono text-[10px] font-semibold tracking-widest uppercase"
                          style={{ color: op.accentHex }}
                        >
                          {op.codename}
                        </div>
                        <h3 className="font-display text-2xl font-bold tracking-wide text-[#EDE8DC] uppercase">
                          {op.name}
                        </h3>
                        <div className="text-[11px] text-[#A6A094]">{op.role}</div>
                      </div>
                    </div>

                    {isSelected && (
                      <span className="inline-flex items-center gap-1 rounded border border-[#EDE8DC]/35 bg-[#EDE8DC]/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#EDE8DC]">
                        <Check className="h-3 w-3" />
                        <span>ACTIVE</span>
                      </span>
                    )}
                  </div>

                  <p className="mt-2 text-xs leading-snug text-[#A6A094]">{op.summary}</p>

                  {/* Stat Comparison Bars */}
                  <div className="mt-2.5 space-y-1 rounded border border-[#2B323F]/80 bg-[#0B0D11]/85 p-2.5">
                    <StatBar label="Hull" value={op.statRatings.hull} colorHex={op.accentHex} />
                    <StatBar label="Speed" value={op.statRatings.mobility} colorHex={op.accentHex} />
                    <StatBar label="Firepower" value={op.statRatings.firepower} colorHex={op.accentHex} />
                    <StatBar label="Defense" value={op.statRatings.defense} colorHex={op.accentHex} />
                  </div>

                  {/* Special Ability Callout */}
                  <div className="mt-2.5 rounded border border-[#2B323F] bg-[#131720] p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[#EDE8DC] uppercase">
                        <Shield className="h-3.5 w-3.5" style={{ color: op.accentHex }} />
                        <span>{op.abilityName}</span>
                      </span>
                      <span className="font-mono text-[10px] text-[#A6A094] tabular-nums">
                        CD {(op.abilityCooldownMs / 1000).toFixed(0)}s
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-[#A6A094]">
                      {op.abilityDescription}
                    </p>
                  </div>
                </div>

                {/* Operator Personal Best Footer */}
                <div className="mt-3 flex items-center justify-between border-t border-[#2B323F] pt-2.5 font-mono text-[10px] text-[#A6A094] tabular-nums">
                  <span>
                    BEST SCORE:{' '}
                    <strong className="text-[#EDE8DC]">
                      {opBest.bestScore > 0 ? opBest.bestScore.toLocaleString() : '—'}
                    </strong>
                  </span>
                  <span>
                    HOLD:{' '}
                    <strong className="text-[#EDE8DC]">
                      {opBest.bestTimeSeconds > 0 ? formatDuration(opBest.bestTimeSeconds) : '—'}
                    </strong>
                  </span>
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* Unlockable Cosmetic Loadout Bar */}
        <div className="mt-3.5 grid grid-cols-1 gap-3 rounded border border-[#2B323F] bg-[#0D0F13]/90 p-3 sm:grid-cols-2">
          <div>
            <div className="mb-2 font-mono text-[10px] font-semibold tracking-[0.16em] text-[#A6A094] uppercase">
              Chassis Finish
            </div>
            <div className="flex flex-wrap gap-2">
              {CHASSIS_SKINS.map((skin) => {
                const unlocked =
                  !skin.unlockAchievementId || Boolean(achievements.unlocked[skin.unlockAchievementId]);
                const equipped = chassisSkin === skin.id;
                return (
                  <button
                    key={skin.id}
                    type="button"
                    disabled={!unlocked}
                    title={unlocked ? skin.name : skin.unlockRequirementText}
                    onClick={() => {
                      soundEngine.playUiClick();
                      onEquipCosmetics(skin.id, reactorEffect);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 font-mono text-[10px] font-semibold transition-colors ${
                      equipped
                        ? 'border-[#EDE8DC] bg-[#1E2532] text-[#EDE8DC]'
                        : unlocked
                          ? 'border-[#2B323F] bg-[#14171D] text-[#A6A094] hover:text-[#EDE8DC]'
                          : 'cursor-not-allowed border-[#2B323F]/50 bg-[#0B0D11] text-[#A6A094]/45'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full border border-white/25"
                      style={{ backgroundColor: skin.previewHex }}
                    />
                    <span>{skin.name}</span>
                    {!unlocked && <Lock className="h-2.5 w-2.5" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="mb-2 font-mono text-[10px] font-semibold tracking-[0.16em] text-[#A6A094] uppercase">
              Reactor Effect
            </div>
            <div className="flex flex-wrap gap-2">
              {REACTOR_EFFECTS.map((fx) => {
                const unlocked =
                  !fx.unlockAchievementId || Boolean(achievements.unlocked[fx.unlockAchievementId]);
                const equipped = reactorEffect === fx.id;
                return (
                  <button
                    key={fx.id}
                    type="button"
                    disabled={!unlocked}
                    title={unlocked ? fx.name : fx.unlockRequirementText}
                    onClick={() => {
                      soundEngine.playUiClick();
                      onEquipCosmetics(chassisSkin, fx.id);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 font-mono text-[10px] font-semibold transition-colors ${
                      equipped
                        ? 'border-[#EDE8DC] bg-[#1E2532] text-[#EDE8DC]'
                        : unlocked
                          ? 'border-[#2B323F] bg-[#14171D] text-[#A6A094] hover:text-[#EDE8DC]'
                          : 'cursor-not-allowed border-[#2B323F]/50 bg-[#0B0D11] text-[#A6A094]/45'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full border border-white/25"
                      style={{ backgroundColor: fx.previewHex }}
                    />
                    <span>{fx.name}</span>
                    {!unlocked && <Lock className="h-2.5 w-2.5" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="mt-3.5 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={onDeploy}
            className="inline-flex h-11 min-h-11 shrink-0 items-center justify-center gap-2.5 rounded border border-[#E5AA56]/60 bg-linear-to-r from-[#D98A2B] to-[#B86E1D] px-6 font-display text-lg font-bold tracking-wider text-[#0D0F13] uppercase transition-all hover:from-[#E5AA56] hover:to-[#D98A2B] sm:flex-1"
          >
            <Play className="h-4.5 w-4.5 fill-current" />
            <span>Deploy {OPERATORS.find((o) => o.id === selectedOperator)?.name ?? 'Unit'}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-11 shrink-0 items-center justify-center rounded border border-[#2B323F] bg-[#0D0F13] px-6 font-mono text-xs font-semibold tracking-wider text-[#EDE8DC] uppercase transition-colors hover:border-[#EDE8DC]/40"
          >
            Back to Terminal
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
