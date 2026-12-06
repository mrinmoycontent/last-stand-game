import { motion } from 'motion/react';
import type { UpgradeChoice, UpgradeId } from '../game/types';
import { UPGRADE_ACCENT_STYLES, UpgradeIcon } from './UpgradeIcon';

interface LevelUpModalProps {
  level: number;
  choices: UpgradeChoice[];
  onSelect: (upgradeId: UpgradeId) => void;
}

export function LevelUpModal({ level, choices, onSelect }: LevelUpModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="level-up-title"
      className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-[#07080B]/86 p-4 backdrop-blur-md sm:p-6"
    >
      <div className="w-full max-w-4xl">
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="mb-6 text-center sm:mb-7"
        >
          <div className="inline-flex items-center gap-2 rounded border border-[#8B64C7]/50 bg-[#8B64C7]/15 px-3.5 py-1 font-mono text-[11px] font-semibold tracking-[0.2em] text-[#E9DDF8] uppercase">
            <span className="h-1.5 w-1.5 rounded-full bg-[#AD8AE4]" />
            <span>Core Level {String(level).padStart(2, '0')} // Retrofit Bay</span>
          </div>

          <h2
            id="level-up-title"
            className="mt-3 font-display text-4xl font-bold tracking-wide text-[#EDE8DC] uppercase sm:text-5xl"
          >
            Install Equipment Module
          </h2>

          <p className="mt-2 text-sm text-[#A6A094]">
            Select one hardware modification to mount onto your unit. Quick-latch with{' '}
            <kbd className="rounded border border-[#2B323F] bg-[#14171D] px-1.5 py-0.5 font-mono text-xs text-[#EDE8DC]">
              1
            </kbd>{' '}
            <kbd className="rounded border border-[#2B323F] bg-[#14171D] px-1.5 py-0.5 font-mono text-xs text-[#EDE8DC]">
              2
            </kbd>{' '}
            <kbd className="rounded border border-[#2B323F] bg-[#14171D] px-1.5 py-0.5 font-mono text-xs text-[#EDE8DC]">
              3
            </kbd>
          </p>
        </motion.div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {choices.map((choice, index) => {
            const accent = UPGRADE_ACCENT_STYLES[choice.accent];
            const pipCount = Math.min(choice.maxLevel, 6);

            return (
              <motion.button
                key={choice.id}
                type="button"
                initial={{ opacity: 0, y: 14, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.22, delay: index * 0.05, ease: 'easeOut' }}
                onClick={() => onSelect(choice.id)}
                className={`irn-plate group relative flex flex-col justify-between overflow-hidden rounded-lg border border-[#2B323F] p-5 text-left transition-all duration-150 hover:-translate-y-1 hover:bg-[#191E28] active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 sm:p-6 ${accent.borderHover}`}
              >
                {/* Top beveled accent bar */}
                <div
                  className={`absolute inset-x-0 top-0 h-0.5 bg-linear-to-r ${accent.topBar}`}
                />

                {/* Subtle hover ambient glow */}
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute -top-10 -right-10 h-32 w-32 rounded-full opacity-0 transition-opacity duration-200 ${accent.glow}`}
                />

                <div className="relative z-10">
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded border transition-transform duration-150 group-hover:scale-105 ${accent.iconBox}`}
                    >
                      <UpgradeIcon id={choice.id} className="h-6 w-6" />
                    </div>

                    <div className="flex flex-col items-end gap-1.5">
                      <span
                        className={`rounded border px-2 py-0.5 font-mono text-[10px] font-semibold tracking-widest uppercase ${accent.badge}`}
                      >
                        {choice.category}
                      </span>

                      <div
                        className="flex items-center gap-1"
                        aria-label={`Rank ${choice.nextLevel} of ${choice.maxLevel}`}
                      >
                        {Array.from({ length: pipCount }).map((_, pipIndex) => {
                          const isCurrent = pipIndex < choice.currentLevel;
                          const isNext = pipIndex === choice.currentLevel;
                          return (
                            <span
                              key={pipIndex}
                              className={`h-1.5 w-3 rounded-xs transition-all ${
                                isCurrent
                                  ? 'bg-[#EDE8DC]/75'
                                  : isNext
                                    ? `${accent.pipFilled} animate-pulse`
                                    : 'bg-white/10'
                              }`}
                            />
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex items-baseline justify-between gap-2">
                    <h3 className="font-display text-2xl font-bold tracking-wide text-[#EDE8DC] uppercase">
                      {choice.name}
                    </h3>
                    <span className="shrink-0 font-mono text-xs text-[#A6A094] tabular-nums">
                      MK {choice.currentLevel} → <strong className="text-[#EDE8DC]">{choice.nextLevel}</strong>
                    </span>
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-[#A6A094] sm:text-sm">
                    {choice.description}
                  </p>
                </div>

                {/* Stat improvement comparison footer */}
                <div className="relative z-10 mt-5 flex items-center justify-between gap-2 border-t border-[#2B323F] pt-3.5">
                  <span className={`font-mono text-xs font-semibold ${accent.statText}`}>
                    {choice.statSummary}
                  </span>
                  <span
                    className={`rounded border px-2 py-0.5 font-mono text-xs font-semibold opacity-85 transition-opacity group-hover:opacity-100 ${accent.keyBg}`}
                  >
                    [{index + 1}]
                  </span>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
