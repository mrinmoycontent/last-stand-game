import { Home, RotateCcw } from 'lucide-react';
import { UPGRADE_BY_ID } from '../game/config/upgrades';
import type { PersonalBest, RunSummary, UpgradeId } from '../game/types';
import { formatDuration } from '../game/utils/format';

interface GameOverModalProps {
  summary: RunSummary;
  best: PersonalBest;
  onRestart: () => void;
  onMainMenu: () => void;
}

export function GameOverModal({ summary, best, onRestart, onMainMenu }: GameOverModalProps) {
  const activeUpgrades = (Object.entries(summary.upgrades) as Array<[UpgradeId, number]>).filter(
    ([, rank]) => rank > 0,
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="gameover-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#0B0D11]/85 p-5 backdrop-blur-sm"
    >
      <div className="w-full max-w-lg rounded-lg border border-white/10 bg-[#161920] p-7 sm:p-9">
        <div className="text-center">
          <div className="font-mono text-xs font-medium text-[#F87171]">Run Ended</div>
          <h2
            id="gameover-title"
            className="mt-1.5 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl"
          >
            Game Over
          </h2>
          {(summary.isNewBestTime || summary.isNewBestKills) && (
            <p className="mt-2 text-xs font-medium text-[#C084FC]">
              {summary.isNewBestTime && summary.isNewBestKills
                ? 'New personal best survival time and defeat record'
                : summary.isNewBestTime
                  ? 'New personal best survival time'
                  : 'New personal best enemies defeated'}
            </p>
          )}
        </div>

        {/* Run Metrics Grid */}
        <div className="mt-7 grid grid-cols-3 gap-4 border-y border-white/10 py-5 text-center">
          <div>
            <div className="text-xs text-slate-400">Survived</div>
            <div className="mt-1 font-mono text-2xl font-semibold text-white tabular-nums">
              {formatDuration(summary.elapsedSeconds)}
            </div>
            <div className="mt-1 text-xs text-slate-500 tabular-nums">
              Best {formatDuration(best.bestTimeSeconds)}
            </div>
          </div>

          <div className="border-x border-white/10 px-2">
            <div className="text-xs text-slate-400">Defeated</div>
            <div className="mt-1 font-mono text-2xl font-semibold text-white tabular-nums">
              {summary.kills}
            </div>
            <div className="mt-1 text-xs text-slate-500 tabular-nums">Best {best.bestKills}</div>
          </div>

          <div>
            <div className="text-xs text-slate-400">Level</div>
            <div className="mt-1 font-mono text-2xl font-semibold text-[#C084FC] tabular-nums">
              {summary.level}
            </div>
            <div className="mt-1 text-xs text-slate-500 tabular-nums">Wave {summary.wave}</div>
          </div>
        </div>

        {/* Upgrades Acquired */}
        {activeUpgrades.length > 0 && (
          <div className="mt-5">
            <div className="mb-2.5 text-xs font-medium text-slate-400">Upgrades Acquired</div>
            <div className="grid grid-cols-2 gap-x-5 gap-y-1.5 text-xs">
              {activeUpgrades.map(([id, rank]) => {
                const def = UPGRADE_BY_ID[id];
                if (!def) return null;
                return (
                  <div key={id} className="flex items-center justify-between text-slate-300">
                    <span className="truncate">{def.name}</span>
                    <span className="font-mono text-slate-400 tabular-nums">Lv {rank}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="mt-8 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={onRestart}
            className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-md bg-[#22D3EE] px-6 font-display text-sm font-semibold text-[#0B1218] transition-colors hover:bg-[#67E8F9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#22D3EE]"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Play Again</span>
          </button>

          <button
            type="button"
            onClick={onMainMenu}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-white/10 bg-[#111317] px-5 text-sm font-medium text-slate-300 transition-colors hover:border-white/25 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#22D3EE]"
          >
            <Home className="h-4 w-4" />
            <span>Main Menu</span>
          </button>
        </div>
      </div>
    </div>
  );
}
