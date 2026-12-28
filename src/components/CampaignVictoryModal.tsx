import { Award, CheckCircle2, Home, Infinity as InfinityIcon, Radio, RotateCcw, Trophy } from 'lucide-react';
import { motion } from 'motion/react';
import { OPERATOR_BY_ID } from '../game/config/operators';
import { STAGE_BY_ID } from '../game/config/stages';
import type { RunSummary } from '../game/types';
import { formatDuration } from '../game/utils/format';

interface CampaignVictoryModalProps {
  summary: RunSummary;
  onRestartCampaign: () => void;
  onStartEndless: () => void;
  onMainMenu: () => void;
}

export function CampaignVictoryModal({
  summary,
  onRestartCampaign,
  onStartEndless,
  onMainMenu,
}: CampaignVictoryModalProps) {
  const op = OPERATOR_BY_ID[summary.operatorId];
  const finalStageDef = STAGE_BY_ID[4];
  const finalTransmission = finalStageDef.nextTransmission;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06070B]/90 p-4 backdrop-blur-md"
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="campaign-victory-title"
        initial={{ opacity: 0, scale: 0.95, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
        className="irn-plate relative max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-lg border border-[#E5AA56]/75 p-6"
      >
        <div className="irn-hazard-stripe absolute inset-x-0 top-0 h-2 border-b border-[#2B323F]" />

        <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 font-mono text-[11px] font-bold tracking-[0.2em] text-[#E5AA56] uppercase">
            <Trophy className="h-4 w-4" />
            <span>Reactor Warden Eliminated // Facility-09 Secured</span>
          </div>
          <span className="rounded border border-[#72B9B8]/60 bg-[#72B9B8]/15 px-2 py-0.5 font-mono text-[10px] font-bold text-[#72B9B8] uppercase">
            4 / 4 Stages Cleared
          </span>
        </div>

        <h2
          id="campaign-victory-title"
          className="mt-1 font-display text-4xl font-extrabold tracking-wide text-[#EDE8DC] uppercase sm:text-5xl"
        >
          Campaign Complete
        </h2>
        <div className="mt-1 font-mono text-xs text-[#A6A094] uppercase">
          Operator {summary.callsign} · {op.name} ({op.codename})
        </div>

        {/* Grade & Performance Reasons */}
        <div className="mt-4 flex items-center justify-between gap-4 rounded border border-[#E5AA56]/55 bg-[#15120D] p-4">
          <div>
            <div className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#E5AA56] uppercase">
              Final Command Rating // {summary.rank.title}
            </div>
            <ul className="mt-1.5 space-y-0.5 text-xs text-[#EDE8DC]/85">
              {summary.rank.reasons.map((reason) => (
                <li key={reason} className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3 w-3 shrink-0 text-[#72B9B8]" />
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-md border-2 border-[#E5AA56] bg-[#0D0F13]">
            <span className="font-mono text-[9px] text-[#A6A094] uppercase">Grade</span>
            <span className="font-display text-3xl font-extrabold leading-none text-[#E5AA56]">
              {summary.rank.grade}
            </span>
          </div>
        </div>

        {/* Metrics */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded border border-[#2B323F] bg-[#0D1015] p-3">
            <div className="font-mono text-[10px] text-[#A6A094] uppercase">Final Score</div>
            <div className="mt-0.5 font-mono text-lg font-bold text-[#E5AA56] tabular-nums">
              {summary.score.toLocaleString()}
            </div>
          </div>
          <div className="rounded border border-[#2B323F] bg-[#0D1015] p-3">
            <div className="font-mono text-[10px] text-[#A6A094] uppercase">Campaign Time</div>
            <div className="mt-0.5 font-mono text-lg font-bold text-[#EDE8DC] tabular-nums">
              {formatDuration(summary.elapsedSeconds)}
            </div>
          </div>
          <div className="rounded border border-[#2B323F] bg-[#0D1015] p-3">
            <div className="font-mono text-[10px] text-[#A6A094] uppercase">Hostiles Purged</div>
            <div className="mt-0.5 font-mono text-lg font-bold text-[#EDE8DC] tabular-nums">
              {summary.kills}
            </div>
          </div>
          <div className="rounded border border-[#2B323F] bg-[#0D1015] p-3">
            <div className="font-mono text-[10px] text-[#A6A094] uppercase">Core Level</div>
            <div className="mt-0.5 font-mono text-lg font-bold text-[#AD8AE4] tabular-nums">
              LVL {summary.level}
            </div>
          </div>
        </div>

        {summary.newlyUnlockedAchievements.length > 0 && (
          <div className="mt-3 flex items-center gap-2 rounded border border-[#8B64C7]/60 bg-[#15111E] px-3 py-2 text-xs text-[#E9DDF8]">
            <Award className="h-4 w-4 text-[#AD8AE4]" />
            <span>
              {summary.newlyUnlockedAchievements.length} Medal(s) earned during this operation.
            </span>
          </div>
        )}

        {/* Final Story Transmission */}
        <div className="mt-4 rounded border border-[#72B9B8]/45 bg-[#0B0F14] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-mono text-[10px] font-bold tracking-[0.18em] text-[#72B9B8] uppercase">
              <Radio className="h-3.5 w-3.5" />
              <span>Final Story Transmission // {finalTransmission.channel}</span>
            </div>
            <span className="font-mono text-[10px] text-[#A6A094] uppercase">
              FROM: {finalTransmission.sender}
            </span>
          </div>
          <div className="mt-2 font-mono text-xs font-semibold text-[#EDE8DC]">
            RE: {finalTransmission.subject}
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[#EDE8DC]/85 italic">
            “{finalTransmission.message}”
          </p>
        </div>

        {/* Controls */}
        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={onRestartCampaign}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded border border-[#E5AA56]/60 bg-linear-to-r from-[#D98A2B] to-[#B86E1D] px-4 font-display text-base font-bold tracking-wider text-[#0D0F13] uppercase transition-all hover:from-[#E5AA56] hover:to-[#D98A2B] sm:flex-1"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Replay Campaign</span>
          </button>

          <button
            type="button"
            onClick={onStartEndless}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded border border-[#4D9A9B]/65 bg-[#111C1E] px-4 font-mono text-xs font-semibold tracking-wider text-[#72B9B8] uppercase transition-colors hover:border-[#72B9B8]"
          >
            <InfinityIcon className="h-4 w-4" />
            <span>Endless Mode</span>
          </button>

          <button
            type="button"
            onClick={onMainMenu}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded border border-[#2B323F] bg-[#0D0F13] px-4 font-mono text-xs font-semibold tracking-wider text-[#A6A094] uppercase transition-colors hover:border-[#EDE8DC]/40 hover:text-[#EDE8DC]"
          >
            <Home className="h-4 w-4" />
            <span>Menu</span>
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
