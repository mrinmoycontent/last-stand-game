import { BookOpen, Home, Play, Radar, RotateCcw, SlidersHorizontal, Wrench } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { soundEngine } from '../game/audio/SoundEngine';
import { UPGRADE_BY_ID } from '../game/config/upgrades';
import type { HudSnapshot, UpgradeId, VisualSettings } from '../game/types';
import { formatDuration } from '../game/utils/format';
import { BestiaryModal } from './BestiaryModal';
import { FieldManualModal } from './FieldManualModal';
import { SettingsPanel } from './SettingsPanel';
import { UPGRADE_ACCENT_STYLES, UpgradeIcon } from './UpgradeIcon';

interface PauseModalProps {
  hud: HudSnapshot;
  callsign: string;
  muted: boolean;
  volume: number;
  isFullscreen: boolean;
  visualSettings: VisualSettings;
  onResume: () => void;
  onRestart: () => void;
  onMainMenu: () => void;
  onToggleMute: () => void;
  onVolumeChange: (nextVolume: number) => void;
  onToggleFullscreen: () => void;
  onUpdateVisualSettings: (next: VisualSettings) => void;
  onReplayTutorial: () => void;
}

export function PauseModal({
  hud,
  callsign,
  muted,
  volume,
  isFullscreen,
  visualSettings,
  onResume,
  onRestart,
  onMainMenu,
  onToggleMute,
  onVolumeChange,
  onToggleFullscreen,
  onUpdateVisualSettings,
  onReplayTutorial,
}: PauseModalProps) {
  const [tab, setTab] = useState<'status' | 'settings'>('status');
  const [showManual, setShowManual] = useState(false);
  const [showBestiary, setShowBestiary] = useState(false);

  useEffect(() => {
    if (!showBestiary && !showManual) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        soundEngine.playUiClick();
        setShowBestiary(false);
        setShowManual(false);
      } else if (event.key === 'p' || event.key === 'P') {
        event.preventDefault();
        event.stopPropagation();
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [showBestiary, showManual]);

  const activeUpgrades = (Object.entries(hud.upgrades) as Array<[UpgradeId, number]>).filter(
    ([, rank]) => rank > 0,
  );

  const switchTab = (next: 'status' | 'settings') => {
    soundEngine.playUiClick();
    setTab(next);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#07080B]/84 p-4 backdrop-blur-md sm:p-6"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
        className="irn-plate relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-lg border border-[#2B323F] p-6 sm:p-7"
      >
        <div className="irn-hazard-stripe absolute inset-x-0 top-0 h-1.5 border-b border-[#2B323F]" />

        <div className="mt-1 flex items-start justify-between gap-3">
          <div>
            <div className="font-mono text-[10px] font-semibold tracking-[0.2em] text-[#D98A2B] uppercase">
              Standby // OP {callsign}
            </div>
            <h2
              id="pause-title"
              className="mt-0.5 font-display text-3xl font-bold tracking-wide text-[#EDE8DC] uppercase"
            >
              Mission Paused
            </h2>
          </div>

          <div className="flex rounded border border-[#2B323F] bg-[#0D0F13] p-0.5">
            <button
              type="button"
              onClick={() => switchTab('status')}
              title="Unit Status"
              aria-label="Unit Status"
              className={`flex h-8 w-8 items-center justify-center rounded-xs transition-colors ${
                tab === 'status'
                  ? 'bg-[#1D232E] text-[#EDE8DC]'
                  : 'text-[#A6A094] hover:text-[#EDE8DC]'
              }`}
            >
              <Wrench className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                setShowBestiary(true);
              }}
              title="Threat Intelligence Bestiary"
              aria-label="Bestiary"
              className="flex h-8 w-8 items-center justify-center rounded-xs text-[#A6A094] transition-colors hover:text-[#C24B45]"
            >
              <Radar className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                setShowManual(true);
              }}
              title="How to Play"
              aria-label="How to Play"
              className="flex h-8 w-8 items-center justify-center rounded-xs text-[#A6A094] transition-colors hover:text-[#72B9B8]"
            >
              <BookOpen className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => switchTab('settings')}
              title="Settings"
              aria-label="Settings"
              className={`flex h-8 w-8 items-center justify-center rounded-xs transition-colors ${
                tab === 'settings'
                  ? 'bg-[#1D232E] text-[#E5AA56]'
                  : 'text-[#A6A094] hover:text-[#EDE8DC]'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {tab === 'status' ? (
          <>
            {/* Live Instrumentation Readout */}
            <div className="mt-5 grid grid-cols-3 gap-2.5 rounded border border-[#2B323F] bg-[#0D0F13]/90 p-3 text-center">
              <div>
                <div className="font-mono text-[10px] tracking-wider text-[#A6A094] uppercase">
                  Duration
                </div>
                <div className="mt-0.5 font-mono text-lg font-semibold text-[#EDE8DC] tabular-nums">
                  {formatDuration(hud.elapsedSeconds)}
                </div>
              </div>
              <div className="border-x border-[#2B323F] px-2">
                <div className="font-mono text-[10px] tracking-wider text-[#A6A094] uppercase">
                  Defeated
                </div>
                <div className="mt-0.5 font-mono text-lg font-semibold text-[#EDE8DC] tabular-nums">
                  {hud.kills}
                </div>
              </div>
              <div>
                <div className="font-mono text-[10px] tracking-wider text-[#A6A094] uppercase">
                  Core / Wave
                </div>
                <div className="mt-0.5 font-mono text-lg font-semibold text-[#AD8AE4] tabular-nums">
                  {hud.level} <span className="text-xs text-[#A6A094]">/ W{hud.wave}</span>
                </div>
              </div>
            </div>

            {/* Quick How to Play access button */}
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                setShowManual(true);
              }}
              className="mt-3 flex w-full items-center justify-between rounded border border-[#2B323F] bg-[#0D0F13]/75 px-3.5 py-2 text-xs text-[#EDE8DC] transition-colors hover:border-[#4D9A9B]/60"
            >
              <span className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase">
                <BookOpen className="h-3.5 w-3.5 text-[#72B9B8]" />
                <span>Open How to Play Manual</span>
              </span>
              <span className="font-mono text-[10px] text-[#A6A094]">
                {visualSettings.combatMode === 'manual' ? 'MANUAL' : 'AUTO-FIRE'}
              </span>
            </button>

            {/* Active Equipment Modules */}
            {activeUpgrades.length > 0 && (
              <div className="mt-4">
                <div className="mb-2 font-mono text-[10px] font-semibold tracking-[0.18em] text-[#A6A094] uppercase">
                  Mounted Equipment ({activeUpgrades.length})
                </div>
                <div className="grid max-h-36 grid-cols-2 gap-2 overflow-y-auto pr-1 text-xs">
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
          </>
        ) : (
          <div className="mt-5">
            <SettingsPanel
              muted={muted}
              volume={volume}
              isFullscreen={isFullscreen}
              visualSettings={visualSettings}
              onToggleMute={onToggleMute}
              onVolumeChange={onVolumeChange}
              onToggleFullscreen={onToggleFullscreen}
              onUpdateVisualSettings={onUpdateVisualSettings}
            />
          </div>
        )}

        {/* Control Actions */}
        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded border border-[#E5AA56]/60 bg-linear-to-r from-[#D98A2B] to-[#B86E1D] px-5 font-display text-base font-bold tracking-wider text-[#0D0F13] uppercase transition-all hover:from-[#E5AA56] hover:to-[#D98A2B] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EDE8DC]"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Resume Defence</span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onRestart}
              className="inline-flex h-10 items-center justify-center gap-2 rounded border border-[#2B323F] bg-[#0D0F13] px-4 font-mono text-xs font-semibold tracking-wider text-[#EDE8DC] uppercase transition-colors hover:border-[#EDE8DC]/35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D98A2B]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Restart</span>
            </button>

            <button
              type="button"
              onClick={onMainMenu}
              className="inline-flex h-10 items-center justify-center gap-2 rounded border border-[#2B323F] bg-[#0D0F13] px-4 font-mono text-xs font-semibold tracking-wider text-[#A6A094] uppercase transition-colors hover:border-[#EDE8DC]/35 hover:text-[#EDE8DC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D98A2B]"
            >
              <Home className="h-3.5 w-3.5" />
              <span>Main Menu</span>
            </button>
          </div>
        </div>
      </motion.div>

      <AnimatePresence>
        {showBestiary && (
          <BestiaryModal
            key="pause-bestiary"
            onClose={() => {
              soundEngine.playUiClick();
              setShowBestiary(false);
            }}
          />
        )}

        {showManual && (
          <FieldManualModal
            key="pause-manual"
            onClose={() => {
              soundEngine.playUiClick();
              setShowManual(false);
            }}
            onReplayTutorial={() => {
              soundEngine.playUiClick();
              onReplayTutorial();
              setShowManual(false);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
