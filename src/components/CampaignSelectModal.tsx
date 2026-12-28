import { CheckCircle2, ChevronRight, Lock, Play, RotateCcw, Shield, X } from 'lucide-react';
import { motion } from 'motion/react';
import { soundEngine } from '../game/audio/SoundEngine';
import { CAMPAIGN_STAGES } from '../game/config/stages';
import type { CampaignProgressStore, EnvironmentTheme, OperatorDefinition, StageId } from '../game/types';

interface CampaignSelectModalProps {
  campaign: CampaignProgressStore;
  activeOperator: OperatorDefinition;
  onSelectStage: (stageId: StageId) => void;
  onResetProgress: () => void;
  onClose: () => void;
}

function EnvironmentThumbnail({ env, locked }: { env: EnvironmentTheme; locked: boolean }) {
  return (
    <svg viewBox="0 0 88 64" className="h-14 w-20 shrink-0 rounded border border-[#2B323F] bg-[#090B0E]" aria-hidden="true">
      {env === 'foundry' && (
        <g opacity={locked ? 0.32 : 1}>
          <rect x="6" y="10" width="76" height="44" fill="#13171F" stroke="#363F4E" />
          <line x1="10" y1="22" x2="78" y2="22" stroke="#D98A2B" strokeWidth="2" strokeDasharray="6 3" />
          <line x1="10" y1="42" x2="78" y2="42" stroke="#D98A2B" strokeWidth="2" strokeDasharray="6 3" />
          <circle cx="44" cy="32" r="11" fill="#1D120D" stroke="#E5AA56" strokeWidth="2" />
          <circle cx="44" cy="32" r="4.5" fill="#F0BE74" />
        </g>
      )}
      {env === 'cooling' && (
        <g opacity={locked ? 0.32 : 1}>
          <rect x="6" y="10" width="76" height="44" fill="#0B1317" stroke="#2C5E60" />
          <rect x="10" y="15" width="68" height="7" rx="2" fill="#4D9A9B" opacity="0.65" />
          <rect x="10" y="42" width="68" height="7" rx="2" fill="#4D9A9B" opacity="0.65" />
          <circle cx="44" cy="32" r="9" fill="#091519" stroke="#72B9B8" strokeWidth="2" />
          <line x1="36" y1="32" x2="52" y2="32" stroke="#EDE8DC" strokeWidth="1.5" />
          <line x1="44" y1="24" x2="44" y2="40" stroke="#EDE8DC" strokeWidth="1.5" />
        </g>
      )}
      {env === 'containment' && (
        <g opacity={locked ? 0.32 : 1}>
          <rect x="6" y="10" width="76" height="44" fill="#100D18" stroke="#583D82" />
          <line x1="16" y1="14" x2="72" y2="50" stroke="#8B64C7" strokeWidth="2" opacity="0.7" />
          <line x1="72" y1="14" x2="16" y2="50" stroke="#8B64C7" strokeWidth="2" opacity="0.7" />
          <polygon points="44,18 56,25 56,39 44,46 32,39 32,25" fill="#191326" stroke="#AD8AE4" strokeWidth="2" />
          <circle cx="44" cy="32" r="4" fill="#E9DDF8" />
        </g>
      )}
      {env === 'vault' && (
        <g opacity={locked ? 0.32 : 1}>
          <rect x="6" y="10" width="76" height="44" fill="#120E14" stroke="#8C312D" />
          <rect x="34" y="8" width="20" height="6" fill="#D98A2B" />
          <rect x="34" y="50" width="20" height="6" fill="#D98A2B" />
          <polygon points="44,17 58,24 58,40 44,47 30,40 30,24" fill="#1D1418" stroke="#C24B45" strokeWidth="2.2" />
          <circle cx="44" cy="32" r="6" fill="#D98A2B" />
          <circle cx="44" cy="32" r="2.5" fill="#F4EFE4" />
        </g>
      )}
      {locked && (
        <g>
          <rect x="6" y="10" width="76" height="44" fill="rgba(7,8,11,0.55)" />
        </g>
      )}
    </svg>
  );
}

export function CampaignSelectModal({
  campaign,
  activeOperator,
  onSelectStage,
  onResetProgress,
  onClose,
}: CampaignSelectModalProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06070A]/86 p-3 backdrop-blur-sm sm:p-6"
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="campaign-select-title"
        initial={{ opacity: 0, scale: 0.97, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 8 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
        onClick={(e) => e.stopPropagation()}
        className="irn-plate relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-lg border border-[#2B323F] p-5 sm:p-6"
      >
        <div className="irn-hazard-stripe absolute inset-x-0 top-0 h-1.5 border-b border-[#2B323F]" />

        <div className="mt-1 flex items-start justify-between gap-4 border-b border-[#2B323F] pb-4">
          <div>
            <div className="font-mono text-[10px] font-semibold tracking-[0.2em] text-[#D98A2B] uppercase">
              Campaign Operations // {campaign.completedStages.length}/4 Sectors Secured
            </div>
            <h2
              id="campaign-select-title"
              className="mt-0.5 font-display text-3xl font-bold tracking-wide text-[#EDE8DC] uppercase"
            >
              Select Deployment Stage
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close stage selection"
            className="flex h-9 w-9 items-center justify-center rounded border border-[#2B323F] bg-[#0D0F13] text-[#A6A094] transition-colors hover:border-[#EDE8DC]/40 hover:text-[#EDE8DC]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Active Operator Readout */}
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded border border-[#2B323F] bg-[#0D1015] px-3.5 py-2 text-xs">
          <div className="flex items-center gap-2">
            <Shield className="h-3.5 w-3.5 text-[#72B9B8]" />
            <span className="font-mono text-[#A6A094] uppercase">Assigned Unit:</span>
            <span className="font-mono font-semibold text-[#EDE8DC] uppercase">
              {activeOperator.name} ({activeOperator.codename})
            </span>
          </div>
          {campaign.campaignCompletions > 0 && (
            <span className="rounded border border-[#D98A2B]/60 bg-[#D98A2B]/15 px-2 py-0.5 font-mono text-[10px] font-bold text-[#E5AA56] uppercase">
              Campaign Cleared ×{campaign.campaignCompletions}
            </span>
          )}
        </div>

        {/* 4 Stage Cards */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {CAMPAIGN_STAGES.map((stage) => {
            const isUnlocked = stage.id <= campaign.highestUnlockedStage;
            const isCompleted = campaign.completedStages.includes(stage.id);
            const bestStageScore = campaign.bestStageScores[stage.id];

            return (
              <button
                key={stage.id}
                type="button"
                disabled={!isUnlocked}
                onClick={() => {
                  soundEngine.playUiClick();
                  onSelectStage(stage.id);
                }}
                style={{
                  borderColor: isUnlocked ? `${stage.accentHex}70` : undefined,
                }}
                className={`group flex flex-col justify-between rounded-md border p-3.5 text-left transition-all ${
                  isUnlocked
                    ? 'bg-[#10141B]/95 hover:bg-[#161C26]'
                    : 'cursor-not-allowed border-[#232833] bg-[#0A0C10]/80 opacity-65'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <EnvironmentThumbnail env={stage.environment} locked={!isUnlocked} />
                      <div>
                        <div
                          className="font-mono text-[10px] font-bold tracking-[0.16em] uppercase"
                          style={{ color: isUnlocked ? stage.accentHex : '#6B7687' }}
                        >
                          {stage.code} · Waves {stage.waveStart}–{stage.waveEnd}
                        </div>
                        <h3 className="mt-0.5 font-display text-xl font-bold tracking-wide text-[#EDE8DC] uppercase">
                          {stage.name}
                        </h3>
                        <div className="font-mono text-[10px] text-[#A6A094]">{stage.missionTitle}</div>
                      </div>
                    </div>

                    {isCompleted ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#72B9B8]" />
                    ) : !isUnlocked ? (
                      <Lock className="h-4 w-4 shrink-0 text-[#6B7687]" />
                    ) : (
                      <ChevronRight className="h-4 w-4 shrink-0 text-[#E5AA56] transition-transform group-hover:translate-x-0.5" />
                    )}
                  </div>

                  <p className="mt-2.5 text-xs leading-snug text-[#A6A094]">
                    {isUnlocked
                      ? stage.objectiveDescription
                      : `Complete Stage 0${stage.id - 1} to unlock this facility sector.`}
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-[#232934] pt-2.5 font-mono text-[10px] uppercase">
                  <span className="text-[#A6A094]">
                    {bestStageScore ? `Best: ${bestStageScore.toLocaleString()}` : stage.objectiveTitle}
                  </span>
                  <span
                    className="inline-flex items-center gap-1 font-semibold"
                    style={{ color: isUnlocked ? '#EDE8DC' : '#6B7687' }}
                  >
                    {isUnlocked ? (
                      <>
                        <Play className="h-3 w-3 fill-current" />
                        <span>{isCompleted ? 'Replay Stage' : 'Briefing'}</span>
                      </>
                    ) : (
                      <span>Locked</span>
                    )}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Footer Actions */}
        <div className="mt-5 flex flex-col gap-2.5 border-t border-[#2B323F] pt-4 sm:flex-row sm:items-center sm:justify-between">
          {campaign.completedStages.length > 0 || campaign.highestUnlockedStage > 1 ? (
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                onResetProgress();
              }}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded border border-[#C24B45]/50 bg-[#1A1112] px-3.5 font-mono text-xs font-semibold tracking-wider text-[#F3D4CC] uppercase transition-colors hover:border-[#C24B45]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Restart Campaign Progress</span>
            </button>
          ) : (
            <div className="font-mono text-[11px] text-[#A6A094]">
              Upgrades, XP, and hull carry seamlessly across campaign stages.
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-10 items-center justify-center rounded border border-[#2B323F] bg-[#0D0F13] px-5 font-mono text-xs font-semibold tracking-wider text-[#EDE8DC] uppercase transition-colors hover:border-[#EDE8DC]/40"
          >
            Back to Menu
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
