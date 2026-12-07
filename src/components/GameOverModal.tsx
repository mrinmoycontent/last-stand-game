import { Award, Home, RotateCcw } from 'lucide-react';
import { motion } from 'motion/react';
import { ACHIEVEMENT_BY_ID } from '../game/config/achievements';
import { OPERATOR_BY_ID } from '../game/config/operators';
import { STAGE_BY_ID } from '../game/config/stages';
import { UPGRADE_BY_ID } from '../game/config/upgrades';
import { getOperatorBestRecord } from '../game/storage/bestRecord';
import type { PersonalBest, RunRankGrade, RunSummary, UpgradeId } from '../game/types';
import { formatDuration } from '../game/utils/format';
import { UPGRADE_ACCENT_STYLES, UpgradeIcon } from './UpgradeIcon';

interface GameOverModalProps {
  summary: RunSummary;
  best: PersonalBest;
  onRestart: () => void;
  onMainMenu: () => void;
}

const RANK_STYLES: Record<RunRankGrade, { box: string; letter: string }> = {
  S: {
    box: 'border-[#E5AA56]/80 bg-[#221A0E] shadow-[0_0_24px_rgba(217,138,43,0.28)]',
    letter: 'text-[#E5AA56]',
  },
  A: {
    box: 'border-[#AD8AE4]/75 bg-[#1B1426]',
    letter: 'text-[#AD8AE4]',
  },
  B: {
    box: 'border-[#4D9A9B]/75 bg-[#101E20]',
    letter: 'text-[#72B9B8]',
  },
  C: {
    box: 'border-[#EDE8DC]/40 bg-[#181C24]',
    letter: 'text-[#EDE8DC]',
  },
  D: {
    box: 'border-[#C24B45]/55 bg-[#1B1113]',
    letter: 'text-[#C24B45]',
  },
};

export function GameOverModal({ summary, best, onRestart, onMainMenu }: GameOverModalProps) {
  const activeUpgrades = (Object.entries(summary.upgrades) as Array<[UpgradeId, number]>).filter(
    ([, rank]) => rank > 0,
  );
  const hasNewRecord =
    summary.isNewBestScore ||
    summary.isNewBestTime ||
    summary.isNewBestKills ||
    summary.isNewBestWave ||
    summary.isNewOperatorBestScore;

  const op = OPERATOR_BY_ID[summary.operatorId];
  const opBest = getOperatorBestRecord(best, summary.operatorId);
  const rankStyle = RANK_STYLES[summary.rank.grade];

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
        className="irn-plate relative max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-lg border border-[#2B323F] p-5 sm:p-7"
      >
        <div className="absolute inset-x-0 top-0 h-1 bg-linear-to-r from-[#8C312D] via-[#C24B45] to-[#D98A2B]" />

        <div className="text-center">
          <div className="font-mono text-[10px] font-semibold tracking-[0.22em] text-[#C24B45] uppercase">
            {summary.gameMode === 'campaign'
              ? `${STAGE_BY_ID[summary.stageReached].code} (${STAGE_BY_ID[summary.stageReached].name}) // `
              : 'Endless Survival // '}
            {summary.callsign} ({op.name})
          </div>
          <h2
            id="gameover-title"
            className="mt-1 font-display text-4xl font-extrabold tracking-wide text-[#EDE8DC] uppercase sm:text-5xl"
          >
            Unit Offline
          </h2>

          {hasNewRecord && (
            <div className="mt-2.5 inline-flex items-center gap-1.5 rounded border border-[#8B64C7]/55 bg-[#8B64C7]/18 px-3 py-1 font-mono text-[11px] font-semibold text-[#E9DDF8]">
              <Award className="h-3.5 w-3.5 text-[#AD8AE4]" />
              <span>
                {summary.isNewBestScore
                  ? 'New Facility Best Score!'
                  : summary.isNewOperatorBestScore
                    ? `New ${op.name} Personal Best!`
                    : summary.isNewBestTime
                      ? 'New Longest Survival Record!'
                      : summary.isNewBestKills
                        ? 'New Units Neutralized Record!'
                        : 'New Wave Milestone Record!'}
              </span>
            </div>
          )}
        </div>

        {/* Performance Rank & Rationale */}
        <div className="mt-4 flex items-center gap-4 rounded border border-[#2B323F] bg-[#0D0F13]/95 p-3.5">
          <div
            className={`flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded border ${rankStyle.box}`}
          >
            <span className="font-mono text-[9px] tracking-widest text-[#A6A094] uppercase">
              Rank
            </span>
            <span className={`font-display text-4xl font-extrabold leading-none ${rankStyle.letter}`}>
              {summary.rank.grade}
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2">
              <div className="font-display text-lg font-bold tracking-wide text-[#EDE8DC] uppercase">
                {summary.rank.title}
              </div>
              <div className="font-mono text-xl font-bold text-[#E5AA56] tabular-nums">
                {summary.score.toLocaleString()} pts
              </div>
            </div>
            <ul className="mt-1 space-y-0.5 text-[11px] text-[#A6A094]">
              {summary.rank.reasons.map((reason, idx) => (
                <li key={idx}>• {reason}</li>
              ))}
            </ul>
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

        {/* Selected Operator Best Comparison */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded border border-[#2B323F]/80 bg-[#0D0F13]/75 px-3.5 py-2 font-mono text-[11px] text-[#A6A094]">
          <span>
            <strong style={{ color: op.accentHex }}>{op.name.toUpperCase()}</strong> PERSONAL BEST:
          </span>
          <span className="tabular-nums text-[#EDE8DC]">
            {opBest.bestScore.toLocaleString()} pts · {formatDuration(opBest.bestTimeSeconds)} ·{' '}
            {opBest.bestKills} kills (Runs: {opBest.runsCompleted})
          </span>
        </div>

        {/* Newly Unlocked Medals in This Run */}
        {summary.newlyUnlockedAchievements.length > 0 && (
          <div className="mt-3 rounded border border-[#D98A2B]/50 bg-[#18140E]/85 p-3">
            <div className="mb-1.5 font-mono text-[10px] font-semibold tracking-wider text-[#E5AA56] uppercase">
              Medals Earned This Run
            </div>
            <div className="flex flex-wrap gap-1.5">
              {summary.newlyUnlockedAchievements.map((id) => {
                const def = ACHIEVEMENT_BY_ID[id];
                if (!def) return null;
                return (
                  <span
                    key={id}
                    className="inline-flex items-center gap-1 rounded border border-[#D98A2B]/40 bg-[#0D0F13] px-2 py-0.5 font-mono text-[10px] text-[#EDE8DC]"
                  >
                    <Award className="h-3 w-3 text-[#E5AA56]" />
                    <span>{def.title}</span>
                  </span>
                );
              })}
            </div>
          </div>
        )}

        {/* Mounted Equipment Loadout */}
        {activeUpgrades.length > 0 && (
          <div className="mt-4">
            <div className="mb-2 font-mono text-[10px] font-semibold tracking-[0.18em] text-[#A6A094] uppercase">
              Final Equipment Loadout
            </div>
            <div className="grid max-h-28 grid-cols-2 gap-2 overflow-y-auto pr-1 text-xs">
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
        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={onRestart}
            className="inline-flex h-11 min-h-11 shrink-0 items-center justify-center gap-2 rounded border border-[#E5AA56]/60 bg-linear-to-r from-[#D98A2B] to-[#B86E1D] px-6 font-display text-base font-bold tracking-wider text-[#0D0F13] uppercase transition-all hover:from-[#E5AA56] hover:to-[#D98A2B] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EDE8DC] sm:flex-1"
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
