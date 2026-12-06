import type { UpgradeAccent, UpgradeChoice, UpgradeId } from '../game/types';

interface LevelUpModalProps {
  level: number;
  choices: UpgradeChoice[];
  onSelect: (upgradeId: UpgradeId) => void;
}

const ACCENT_STYLES: Record<
  UpgradeAccent,
  { borderHover: string; statText: string; keyBg: string }
> = {
  cyan: {
    borderHover: 'hover:border-[#22D3EE]/70 focus-visible:outline-[#22D3EE]',
    statText: 'text-[#67E8F9]',
    keyBg: 'text-[#22D3EE]',
  },
  violet: {
    borderHover: 'hover:border-[#A855F7]/70 focus-visible:outline-[#A855F7]',
    statText: 'text-[#D8B4FE]',
    keyBg: 'text-[#C084FC]',
  },
  red: {
    borderHover: 'hover:border-[#F87171]/70 focus-visible:outline-[#F87171]',
    statText: 'text-[#FCA5A5]',
    keyBg: 'text-[#F87171]',
  },
};

export function LevelUpModal({ level, choices, onSelect }: LevelUpModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="level-up-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#0B0D11]/82 p-5 backdrop-blur-sm"
    >
      <div className="w-full max-w-3xl">
        <div className="mb-7 text-center">
          <div className="font-mono text-xs font-medium tracking-wider text-[#C084FC]">
            Level {level} Reached
          </div>
          <h2
            id="level-up-title"
            className="mt-1.5 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl"
          >
            Choose an Upgrade
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            Select one enhancement to continue. Press 1, 2, or 3 for quick selection.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {choices.map((choice, index) => {
            const accent = ACCENT_STYLES[choice.accent];
            return (
              <button
                key={choice.id}
                type="button"
                onClick={() => onSelect(choice.id)}
                className={`group flex flex-col justify-between rounded-lg border border-white/10 bg-[#161920] p-6 text-left transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#1B1F28] focus-visible:outline-2 focus-visible:outline-offset-2 ${accent.borderHover}`}
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>{choice.category}</span>
                    <span className="font-mono tabular-nums">
                      Rank {choice.currentLevel} → {choice.nextLevel}
                    </span>
                  </div>

                  <h3 className="mt-3 font-display text-xl font-semibold text-white">
                    {choice.name}
                  </h3>

                  <p className="mt-2 text-sm leading-relaxed text-slate-400">
                    {choice.description}
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4">
                  <span className={`font-mono text-xs font-medium ${accent.statText}`}>
                    {choice.statSummary}
                  </span>
                  <span
                    className={`font-mono text-xs font-semibold opacity-70 transition-opacity group-hover:opacity-100 ${accent.keyBg}`}
                  >
                    [{index + 1}]
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
