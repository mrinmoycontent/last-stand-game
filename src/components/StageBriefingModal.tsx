import { ArrowLeft, Crosshair, Play, Shield, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import { STAGE_BY_ID } from '../game/config/stages';
import type { OperatorDefinition, StageId } from '../game/types';

interface StageBriefingModalProps {
  stageId: StageId;
  operator: OperatorDefinition;
  preserveBuild?: boolean;
  onDeploy: () => void;
  onBack: () => void;
}

export function StageBriefingModal({
  stageId,
  operator,
  preserveBuild = false,
  onDeploy,
  onBack,
}: StageBriefingModalProps) {
  const stage = STAGE_BY_ID[stageId];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06070B]/88 p-3 backdrop-blur-md sm:p-6"
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="briefing-title"
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        className="irn-plate relative max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-lg border p-5 sm:p-6"
        style={{ borderColor: `${stage.accentHex}75` }}
      >
        <div
          className="absolute inset-x-0 top-0 h-1.5"
          style={{ backgroundColor: stage.accentHex }}
        />

        <div className="mt-1 flex items-center justify-between gap-3">
          <div
            className="font-mono text-[10px] font-bold tracking-[0.2em] uppercase"
            style={{ color: stage.accentHex }}
          >
            {stage.code} // {stage.missionTitle} // WAVES {stage.waveStart}–{stage.waveEnd}
          </div>
          <span className="rounded border border-[#2B323F] bg-[#0D1015] px-2 py-0.5 font-mono text-[10px] text-[#EDE8DC] uppercase">
            {stage.subtitle}
          </span>
        </div>

        <h2
          id="briefing-title"
          className="mt-1 font-display text-3xl font-extrabold tracking-wide text-[#EDE8DC] uppercase sm:text-4xl"
        >
          {stage.name}
        </h2>

        <p className="mt-2.5 border-l-2 border-[#2B323F] pl-3 text-xs leading-relaxed text-[#A6A094] italic">
          {stage.storyContext}
        </p>

        <p className="mt-2.5 text-sm leading-relaxed text-[#EDE8DC]/85">{stage.briefing}</p>

        {/* Primary Objective */}
        <div
          className="mt-4 rounded border bg-[#0E1218] p-3.5"
          style={{ borderColor: `${stage.accentHex}55` }}
        >
          <div
            className="flex items-center gap-2 font-mono text-[10px] font-bold tracking-[0.18em] uppercase"
            style={{ color: stage.accentHex }}
          >
            <Crosshair className="h-3.5 w-3.5" />
            <span>Primary Objective: {stage.objectiveTitle}</span>
          </div>
          <div className="mt-1 text-xs text-[#A6A094]">{stage.objectiveDescription}</div>
        </div>

        {/* Sector Features & Operator */}
        <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded border border-[#2B323F] bg-[#0C0F14] p-3">
            <div className="font-mono text-[10px] font-semibold tracking-[0.16em] text-[#72B9B8] uppercase">
              Sector Telemetry
            </div>
            <ul className="mt-1.5 space-y-1">
              {stage.environmentFeatures.map((feat) => (
                <li key={feat} className="text-xs leading-snug text-[#A6A094]">
                  • {feat}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded border border-[#2B323F] bg-[#0C0F14] p-3">
            <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-[0.16em] text-[#E5AA56] uppercase">
              <Shield className="h-3 w-3" />
              <span>Deployed Unit</span>
            </div>
            <div className="mt-1.5 font-display text-lg font-bold text-[#EDE8DC] uppercase">
              {operator.name}
            </div>
            <div className="font-mono text-[10px] text-[#A6A094]">{operator.codename}</div>
            {preserveBuild ? (
              <div className="mt-2 inline-flex items-center gap-1 font-mono text-[10px] text-[#72B9B8]">
                <Sparkles className="h-3 w-3" />
                <span>Upgrades & Loadout Preserved</span>
              </div>
            ) : stage.id > 1 ? (
              <div className="mt-2 font-mono text-[10px] text-[#72B9B8]">
                Stage {stage.id} Tactical Power Boost Applied
              </div>
            ) : null}
          </div>
        </div>

        {/* Actions */}
        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded border border-[#2B323F] bg-[#0D0F13] px-4 font-mono text-xs font-semibold tracking-wider text-[#A6A094] uppercase transition-colors hover:border-[#EDE8DC]/40 hover:text-[#EDE8DC]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back</span>
          </button>

          <button
            type="button"
            onClick={onDeploy}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded border border-[#E5AA56]/60 bg-linear-to-r from-[#D98A2B] to-[#B86E1D] px-5 font-display text-lg font-bold tracking-wider text-[#0D0F13] uppercase transition-all hover:from-[#E5AA56] hover:to-[#D98A2B] sm:flex-1"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Deploy — {stage.code}</span>
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
