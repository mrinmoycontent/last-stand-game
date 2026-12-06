import { Award, Check, Lock, Palette, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { soundEngine } from '../game/audio/SoundEngine';
import { ACHIEVEMENTS, getAchievementProgress } from '../game/config/achievements';
import { CHASSIS_SKINS, REACTOR_EFFECTS } from '../game/config/cosmetics';
import type { AchievementStore, ChassisSkinId, ReactorEffectId } from '../game/types';

interface AchievementsModalProps {
  store: AchievementStore;
  chassisSkin: ChassisSkinId;
  reactorEffect: ReactorEffectId;
  onEquipCosmetics: (chassis: ChassisSkinId, reactor: ReactorEffectId) => void;
  onClose: () => void;
}

export function AchievementsModal({
  store,
  chassisSkin,
  reactorEffect,
  onEquipCosmetics,
  onClose,
}: AchievementsModalProps) {
  const [tab, setTab] = useState<'medals' | 'cosmetics'>('medals');
  const unlockedCount = ACHIEVEMENTS.filter((a) => Boolean(store.unlocked[a.id])).length;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06070A]/86 p-4 backdrop-blur-sm"
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="achievements-modal-title"
        initial={{ opacity: 0, scale: 0.97, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 8 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
        onClick={(e) => e.stopPropagation()}
        className="irn-plate relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-[#2B323F] p-4 sm:p-6"
      >
        <div className="irn-hazard-stripe absolute inset-x-0 top-0 h-1.5 border-b border-[#2B323F]" />

        <div className="mt-1 flex items-start justify-between gap-4">
          <div>
            <div className="font-mono text-[10px] font-semibold tracking-[0.2em] text-[#AD8AE4] uppercase">
              Service Commendations // {unlockedCount} / {ACHIEVEMENTS.length} Unlocked
            </div>
            <h2
              id="achievements-modal-title"
              className="mt-0.5 font-display text-3xl font-bold tracking-wide text-[#EDE8DC] uppercase"
            >
              Medals & Cosmetics
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close achievements"
            className="flex h-9 w-9 items-center justify-center rounded border border-[#2B323F] bg-[#0D0F13] text-[#A6A094] transition-colors hover:border-[#EDE8DC]/40 hover:text-[#EDE8DC]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Sub-navigation tabs */}
        <div className="mt-4 grid grid-cols-2 gap-2 rounded border border-[#2B323F] bg-[#0D0F13] p-1">
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              setTab('medals');
            }}
            className={`inline-flex items-center justify-center gap-2 rounded-xs py-2 font-mono text-xs font-semibold uppercase transition-colors ${
              tab === 'medals'
                ? 'bg-[#1D232E] text-[#EDE8DC]'
                : 'text-[#A6A094] hover:text-[#EDE8DC]'
            }`}
          >
            <Award className="h-3.5 w-3.5 text-[#D98A2B]" />
            <span>Achievements ({unlockedCount}/{ACHIEVEMENTS.length})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              setTab('cosmetics');
            }}
            className={`inline-flex items-center justify-center gap-2 rounded-xs py-2 font-mono text-xs font-semibold uppercase transition-colors ${
              tab === 'cosmetics'
                ? 'bg-[#1D232E] text-[#EDE8DC]'
                : 'text-[#A6A094] hover:text-[#EDE8DC]'
            }`}
          >
            <Palette className="h-3.5 w-3.5 text-[#AD8AE4]" />
            <span>Cosmetic Finishes</span>
          </button>
        </div>

        {tab === 'medals' ? (
          <div className="mt-4 space-y-2.5">
            {ACHIEVEMENTS.map((ach) => {
              const unlocked = Boolean(store.unlocked[ach.id]);
              const progress = getAchievementProgress(ach.id, store);
              const pct = Math.max(0, Math.min(100, Math.round((progress / ach.target) * 100)));

              return (
                <div
                  key={ach.id}
                  className={`rounded border p-3.5 transition-colors ${
                    unlocked
                      ? 'border-[#D98A2B]/55 bg-[#15171F]'
                      : 'border-[#2B323F] bg-[#0E1117]/90'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div
                        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded border ${
                          unlocked
                            ? 'border-[#D98A2B]/65 bg-[#D98A2B]/15 text-[#E5AA56]'
                            : 'border-[#2B323F] bg-[#0B0D11] text-[#A6A094]/60'
                        }`}
                      >
                        {unlocked ? <Award className="h-4.5 w-4.5" /> : <Lock className="h-4 w-4" />}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-display text-lg font-bold tracking-wide text-[#EDE8DC] uppercase">
                            {ach.title}
                          </h3>
                          {unlocked && (
                            <span className="rounded border border-[#4D9A9B]/55 bg-[#4D9A9B]/15 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-[#72B9B8] uppercase">
                              Unlocked
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#A6A094]">{ach.description}</p>
                        {ach.rewardLabel && (
                          <div className="mt-1 font-mono text-[10px] text-[#AD8AE4]">
                            {ach.rewardLabel}
                          </div>
                        )}
                      </div>
                    </div>

                    <span className="shrink-0 font-mono text-xs font-semibold text-[#EDE8DC] tabular-nums">
                      {progress} / {ach.target}
                    </span>
                  </div>

                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-xs bg-[#090B0E]">
                    <div
                      className={`h-full transition-all duration-300 ${
                        unlocked ? 'bg-[#D98A2B]' : 'bg-[#4D9A9B]/75'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            <div>
              <div className="mb-2 font-mono text-[10px] font-semibold tracking-[0.18em] text-[#D98A2B] uppercase">
                Operator Chassis Finishes
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {CHASSIS_SKINS.map((skin) => {
                  const unlocked =
                    !skin.unlockAchievementId || Boolean(store.unlocked[skin.unlockAchievementId]);
                  const equipped = chassisSkin === skin.id;
                  return (
                    <button
                      key={skin.id}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => {
                        soundEngine.playUiClick();
                        onEquipCosmetics(skin.id, reactorEffect);
                      }}
                      className={`flex items-start justify-between gap-3 rounded border p-3 text-left transition-colors ${
                        equipped
                          ? 'border-[#EDE8DC]/75 bg-[#1B212C]'
                          : unlocked
                            ? 'border-[#2B323F] bg-[#101319] hover:border-[#EDE8DC]/35'
                            : 'cursor-not-allowed border-[#2B323F]/60 bg-[#0B0D11]/80 opacity-65'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <span
                          className="mt-0.5 h-5 w-5 shrink-0 rounded border border-white/25"
                          style={{ backgroundColor: skin.previewHex }}
                        />
                        <div>
                          <div className="text-xs font-semibold text-[#EDE8DC]">{skin.name}</div>
                          <div className="text-[11px] text-[#A6A094]">
                            {unlocked ? skin.description : skin.unlockRequirementText}
                          </div>
                        </div>
                      </div>
                      {equipped ? (
                        <Check className="h-4 w-4 shrink-0 text-[#72B9B8]" />
                      ) : !unlocked ? (
                        <Lock className="h-3.5 w-3.5 shrink-0 text-[#A6A094]" />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="mb-2 font-mono text-[10px] font-semibold tracking-[0.18em] text-[#AD8AE4] uppercase">
                Reactor Core & Trail Effects
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {REACTOR_EFFECTS.map((fx) => {
                  const unlocked =
                    !fx.unlockAchievementId || Boolean(store.unlocked[fx.unlockAchievementId]);
                  const equipped = reactorEffect === fx.id;
                  return (
                    <button
                      key={fx.id}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => {
                        soundEngine.playUiClick();
                        onEquipCosmetics(chassisSkin, fx.id);
                      }}
                      className={`flex items-start justify-between gap-3 rounded border p-3 text-left transition-colors ${
                        equipped
                          ? 'border-[#EDE8DC]/75 bg-[#1B212C]'
                          : unlocked
                            ? 'border-[#2B323F] bg-[#101319] hover:border-[#EDE8DC]/35'
                            : 'cursor-not-allowed border-[#2B323F]/60 bg-[#0B0D11]/80 opacity-65'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <span
                          className="mt-0.5 h-5 w-5 shrink-0 rounded-full border border-white/25"
                          style={{ backgroundColor: fx.previewHex }}
                        />
                        <div>
                          <div className="text-xs font-semibold text-[#EDE8DC]">{fx.name}</div>
                          <div className="text-[11px] text-[#A6A094]">
                            {unlocked ? fx.description : fx.unlockRequirementText}
                          </div>
                        </div>
                      </div>
                      {equipped ? (
                        <Check className="h-4 w-4 shrink-0 text-[#72B9B8]" />
                      ) : !unlocked ? (
                        <Lock className="h-3.5 w-3.5 shrink-0 text-[#A6A094]" />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-5 inline-flex h-10 w-full items-center justify-center rounded border border-[#4D9A9B]/60 bg-[#4D9A9B] font-display text-base font-bold tracking-wider text-[#0D0F13] uppercase transition-colors hover:bg-[#72B9B8]"
        >
          Close
        </button>
      </motion.div>
    </motion.div>
  );
}
