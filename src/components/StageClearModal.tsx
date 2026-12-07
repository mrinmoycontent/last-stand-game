import { ArrowRight, CheckCircle2, HeartPulse, Home, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import { OPERATOR_BY_ID } from '../game/config/operators';
import { STAGE_BY_ID } from '../game/config/stages';
import type { StageClearSummary } from '../game/types';
import { formatDuration } from '../game/utils/format';

interface StageClearModalProps {
  summary: StageClearSummary;
  onContinueNextStage: () => void;
  onMainMenu: () => void;
}

export function StageClearModal({
  summary,
  onContinueNextStage,
  onMainMenu,
}: StageClearModalProps) {
  const op = OPERATOR_BY_ID[summary.operatorId];
  const nextStageDef = summary.nextStage ? STAGE_BY_ID[summary.nextStage] : null;
  const upgradeCount = Object.values(summary.upgrades).reduce((acc, lvl) => acc + (lvl ?? 0), 0);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06080B]/88 p-4 backdrop-blur-md"
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="stage-clear-title"
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
        className="irn-plate relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-lg border border-[#4D9A9B]/70 p-6"
      >
        <div className="irn-hazard-stripe absolute inset-x-0 top-0 h-1.5 border-b border-[#2B323F]" />

        <div className="mt-1 flex items-center gap-2 font-mono text-[11px] font-bold tracking-[0.2em] text-[#72B9B8] uppercase">
          <CheckCircle2 className="h-4 w-4" />
          <span>Sector Objective Complete // {op.name}</span>
        </div>

        <h2
          id="stage-clear-title"
          className="mt-1 font-display text-3xl font-extrabold tracking-wide text-[#EDE8DC] uppercase sm:text-4xl"
        >
          Stage 0{summary.completedStage} Secured
        </h2>
        <div className="font-mono text-xs text-[#A6A094] uppercase">{summary.stageName}</div>

        {/* Hull Restoration Banner */}
        <div className="mt-4 flex items-center justify-between gap-3 rounded border border-[#4D9A9B]/55 bg-[#0F181A] px-3.5 py-2.5">
          <div className="flex items-center gap-2.5">
            <HeartPulse className="h-5 w-5 text-[#72B9B8]" />
            <div>
              <div className="font-mono text-[10px] font-bold tracking-wider text-[#72B9B8] uppercase">
                Field Repair & Resupply
              </div>
              <div className="text-xs text-[#EDE8DC]">
                Hull restored {summary.hpBeforeRestore} →{' '}
                <strong className="font-mono text-[#EDE8DC]">
                  {summary.hpAfterRestore}/{summary.maxHp}
                </strong>{' '}
                (+{summary.hpRestored} HP)
              </div>
            </div>
          </div>

          <span className="rounded border border-[#4D9A9B]/50 bg-[#0D0F13] px-2.5 py-1 font-mono text-[11px] font-bold text-[#72B9B8]">
            +{summary.stageBonusScore} PTS
          </span>
        </div>

        {/* Stats */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded border border-[#2B323F] bg-[#0D1015] p-2.5">
            <div className="font-mono text-[9px] text-[#A6A094] uppercase">Total Score</div>
            <div className="mt-0.5 font-mono text-base font-bold text-[#E5AA56] tabular-nums">
              {summary.totalScore.toLocaleString()}
            </div>
          </div>
          <div className="rounded border border-[#2B323F] bg-[#0D1015] p-2.5">
            <div className="font-mono text-[9px] text-[#A6A094] uppercase">Time</div>
            <div className="mt-0.5 font-mono text-base font-bold text-[#EDE8DC] tabular-nums">
              {formatDuration(summary.elapsedSeconds)}
            </div>
          </div>
          <div className="rounded border border-[#2B323F] bg-[#0D1015] p-2.5">
            <div className="font-mono text-[9px] text-[#A6A094] uppercase">Defeated</div>
            <div className="mt-0.5 font-mono text-base font-bold text-[#EDE8DC] tabular-nums">
              {summary.kills}
            </div>
          </div>
          <div className="rounded border border-[#2B323F] bg-[#0D1015] p-2.5">
            <div className="font-mono text-[9px] text-[#A6A094] uppercase">Upgrades</div>
            <div className="mt-0.5 font-mono text-base font-bold text-[#AD8AE4] tabular-nums">
              LVL {summary.level} ({upgradeCount})
            </div>
          </div>
        </div>

        {/* Carry-over Notice + Next Stage */}
        {nextStageDef && (
          <div className="mt-4 rounded border border-[#2B323F] bg-[#10141B] p-3">
            <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.16em] text-[#E5AA56] uppercase">
              <Sparkles className="h-3.5 w-3.5" />
              <span>
                Next Sector Unlocked: {nextStageDef.code} — {nextStageDef.name}
              </span>
            </div>
            <div className="mt-1 text-xs text-[#A6A094]">
              All equipment upgrades, level progression, and kills carry directly into{' '}
              <span className="text-[#EDE8DC]">{nextStageDef.name}</span>.
            </div>
          </div>
        )}

        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={onMainMenu}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded border border-[#2B323F] bg-[#0D0F13] px-4 font-mono text-xs font-semibold tracking-wider text-[#A6A094] uppercase transition-colors hover:border-[#EDE8DC]/40 hover:text-[#EDE8DC]"
          >
            <Home className="h-4 w-4" />
            <span>Menu</span>
          </button>

          <button
            type="button"
            onClick={onContinueNextStage}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded border border-[#E5AA56]/60 bg-linear-to-r from-[#D98A2B] to-[#B86E1D] px-5 font-display text-lg font-bold tracking-wider text-[#0D0F13] uppercase transition-all hover:from-[#E5AA56] hover:to-[#D98A2B] sm:flex-1"
          >
            <span>Proceed to {nextStageDef ? nextStageDef.code : 'Next Sector'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
