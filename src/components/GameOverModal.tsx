import { Award, Home, RotateCcw } from 'lucide-react';
import { motion } from 'motion/react';
import { UPGRADE_BY_ID } from '../game/config/upgrades';
import type { PersonalBest, RunSummary, UpgradeId } from '../game/types';
import { formatDuration } from '../game/utils/format';
import { UPGRADE_ACCENT_STYLES, UpgradeIcon } from './UpgradeIcon';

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
  const hasNewRecord =
    summary.isNewBestScore || summary.isNewBestTime || summary.isNewBestKills || summary.isNewBestWave;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="gameover-title"
      className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-[#07080B]/88 p-4 backdrop-blur-md sm:p-6"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
        className="irn-plate relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-lg border border-[#2B323F] p-6 sm:p-8"
      >
        <div className="absolute inset-x-0 top-0 h-1 bg-linear-to-r from-[#8C312D] via-[#C24B45] to-[#D98A2B]" />

        <div className="text-center">
          <div className="font-mono text-[10px] font-semibold tracking-[0.22em] text-[#C24B45] uppercase">
            Perimeter Breached // Operator {summary.callsign}
          </div>
          <h2
            id="gameover-title"
            className="mt-1 font-display text-4xl font-extrabold tracking-wide text-[#EDE8DC] uppercase sm:text-5xl"
          >
            Unit Offline
          </h2>

          {hasNewRecord && (
            <div className="mt-3 inline-flex items-center gap-1.5 rounded border border-[#8B64C7]/55 bg-[#8B64C7]/18 px-3 py-1 font-mono text-[11px] font-semibold text-[#E9DDF8]">
              <Award className="h-3.5 w-3.5 text-[#AD8AE4]" />
              <span>
                {summary.isNewBestScore
                  ? 'New Facility Best Score!'
                  : summary.isNewBestTime
                    ? 'New Longest Survival Record!'
                    : summary.isNewBestKills
                      ? 'New Units Neutralized Record!'
                      : 'New Wave Milestone Record!'}
              </span>
            </div>
          )}
        </div>

        {/* Final Tactical Score & Best Score Comparison */}
        <div className="mt-5 flex items-center justify-between rounded border border-[#D98A2B]/40 bg-[#0D0F13]/95 px-4 py-3">
          <div>
            <div className="font-mono text-[10px] tracking-[0.18em] text-[#A6A094] uppercase">
              Final Combat Score
            </div>
            <div className="mt-0.5 font-mono text-[11px] text-[#D98A2B] tabular-nums">
              Best Score: <strong className="text-[#EDE8DC]">{best.bestScore.toLocaleString()}</strong>
            </div>
          </div>
          <div className="font-mono text-3xl font-bold text-[#EDE8DC] tabular-nums">
            {summary.score.toLocaleString()}
          </div>
        </div>

        {/* Debrief Telemetry Grid (Time, Kills, Level, Wave) */}
        <div className="mt-3 grid grid-cols-2 gap-2.5 text-center sm:grid-cols-4">
          <div className="rounded border border-[#2B323F] bg-[#0D0F13]/85 px-2.5 py-2.5">
            <div className="font-mono text-[10px] tracking-wider text-[#A6A094] uppercase">
              Survived
            </div>
            <div className="mt-0.5 font-mono text-lg font-bold text-[#EDE8DC] tabular-nums">
              {formatDuration(summary.elapsedSeconds)}
            </div>
            <div className="mt-0.5 font-mono text-[10px] text-[#A6A094] tabular-nums">
              Best <span className="text-[#EDE8DC]">{formatDuration(best.bestTimeSeconds)}</span>
            </div>
          </div>

          <div className="rounded border border-[#2B323F] bg-[#0D0F13]/85 px-2.5 py-2.5">
            <div className="font-mono text-[10px] tracking-wider text-[#A6A094] uppercase">
              Defeated
            </div>
            <div className="mt-0.5 font-mono text-lg font-bold text-[#EDE8DC] tabular-nums">
              {summary.kills}
            </div>
            <div className="mt-0.5 font-mono text-[10px] text-[#A6A094] tabular-nums">
              Best <span className="text-[#EDE8DC]">{best.bestKills}</span>
            </div>
          </div>

          <div className="rounded border border-[#2B323F] bg-[#0D0F13]/85 px-2.5 py-2.5">
            <div className="font-mono text-[10px] tracking-wider text-[#A6A094] uppercase">
              Level
            </div>
            <div className="mt-0.5 font-mono text-lg font-bold text-[#AD8AE4] tabular-nums">
              {summary.level}
            </div>
            <div className="mt-0.5 font-mono text-[10px] text-[#A6A094] tabular-nums">
              Peak <span className="text-[#E9DDF8]">{best.bestLevel}</span>
            </div>
          </div>

          <div className="rounded border border-[#2B323F] bg-[#0D0F13]/85 px-2.5 py-2.5">
            <div className="font-mono text-[10px] tracking-wider text-[#A6A094] uppercase">
              Wave
            </div>
            <div className="mt-0.5 font-mono text-lg font-bold text-[#D98A2B] tabular-nums">
              {summary.wave}
            </div>
            <div className="mt-0.5 font-mono text-[10px] text-[#A6A094] tabular-nums">
              Peak <span className="text-[#E5AA56]">{best.bestWave}</span>
            </div>
          </div>
        </div>

        {summary.elitesDefeated > 0 && (
          <div className="mt-2.5 rounded border border-[#8B64C7]/35 bg-[#15111D]/80 px-3 py-1.5 text-center font-mono text-[11px] text-[#E9DDF8]">
            Elite Machines Neutralized:{' '}
            <strong className="text-[#E5AA56]">{summary.elitesDefeated}</strong>
          </div>
        )}

        {/* Mounted Equipment Loadout */}
        {activeUpgrades.length > 0 && (
          <div className="mt-4">
            <div className="mb-2 font-mono text-[10px] font-semibold tracking-[0.18em] text-[#A6A094] uppercase">
              Final Equipment Loadout
            </div>
            <div className="grid max-h-32 grid-cols-2 gap-2 overflow-y-auto pr-1 text-xs">
              {activeUpgrades.map(([id, rank]) => {
                const def = UPGRADE_BY_ID[id];
                if (!def) return null;
                const accent = UPGRADE_ACCENT_STYLES[def.accent];
                return (
                  <div
                    key={id}
                    className="flex items-center justify-between gap-2 rounded border border-[#2B323F]/80 bg-[#0E1117] px-2.5 py-1.5"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span className={`shrink-0 ${accent.statText}`}>
                        <UpgradeIcon id={id} className="h-4 w-4" />
                      </span>
                      <span className="truncate text-[#EDE8DC]">{def.name}</span>
                    </div>
                    <span className="shrink-0 font-mono text-[11px] font-semibold text-[#A6A094] tabular-nums">
                      MK {rank}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Replay & Return Controls */}
        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={onRestart}
            className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded border border-[#E5AA56]/60 bg-linear-to-r from-[#D98A2B] to-[#B86E1D] px-6 font-display text-base font-bold tracking-wider text-[#0D0F13] uppercase transition-all hover:from-[#E5AA56] hover:to-[#D98A2B] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EDE8DC]"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Redeploy Unit</span>
            <span className="ml-1 rounded border border-[#0D0F13]/30 bg-[#0D0F13]/15 px-1.5 py-0.5 font-mono text-[10px]">
              ENTER
            </span>
          </button>

          <button
            type="button"
            onClick={onMainMenu}
            className="inline-flex h-11 items-center justify-center gap-2 rounded border border-[#2B323F] bg-[#0D0F13] px-5 font-mono text-xs font-semibold tracking-wider text-[#EDE8DC] uppercase transition-colors hover:border-[#EDE8DC]/35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D98A2B]"
          >
            <Home className="h-4 w-4" />
            <span>Main Menu</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}
