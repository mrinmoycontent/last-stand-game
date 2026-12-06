import { BookOpen, Play, SlidersHorizontal, Volume2, VolumeX, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { soundEngine } from '../game/audio/SoundEngine';
import type { PersonalBest, VisualSettings } from '../game/types';
import { formatDuration } from '../game/utils/format';
import { SettingsPanel } from './SettingsPanel';

interface MainMenuProps {
  best: PersonalBest;
  muted: boolean;
  volume: number;
  isFullscreen: boolean;
  visualSettings: VisualSettings;
  onPlay: () => void;
  onToggleMute: () => void;
  onVolumeChange: (nextVolume: number) => void;
  onToggleFullscreen: () => void;
  onUpdateVisualSettings: (next: VisualSettings) => void;
}

type ActiveSubModal = 'none' | 'settings' | 'howto';

export function MainMenu({
  best,
  muted,
  volume,
  isFullscreen,
  visualSettings,
  onPlay,
  onToggleMute,
  onVolumeChange,
  onToggleFullscreen,
  onUpdateVisualSettings,
}: MainMenuProps) {
  const [subModal, setSubModal] = useState<ActiveSubModal>('none');
  const [reactorReady, setReactorReady] = useState(false);
  const hasRecord = best.bestTimeSeconds > 0 || best.bestKills > 0;

  // Cinematic reactor activation beat on menu mount
  useEffect(() => {
    const timer = window.setTimeout(() => setReactorReady(true), 220);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (subModal === 'none') return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        soundEngine.playUiClick();
        setSubModal('none');
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [subModal]);

  const openModal = (target: ActiveSubModal) => {
    soundEngine.unlock();
    soundEngine.playUiClick();
    setSubModal(target);
  };

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-between overflow-y-auto bg-radial from-[#0D0F13]/40 via-[#0D0F13]/78 to-[#07080B]/96 p-5 sm:p-8 lg:p-10">
      {/* Subtle architectural blueprint lines & film texture */}
      <div className="irn-blueprint-grid pointer-events-none fixed inset-0 opacity-70" />
      <div className="irn-film-grain pointer-events-none fixed inset-0 opacity-60" />

      {/* Top Facility Telemetry Header */}
      <header className="relative z-10 flex items-center justify-between gap-4">
        <div className="inline-flex items-center gap-3 rounded border border-[#2B323F] bg-[#12151B]/90 px-3.5 py-1.5 backdrop-blur-md">
          <span
            className={`h-2 w-2 rounded-full transition-colors duration-700 ${
              reactorReady
                ? 'bg-[#D98A2B] shadow-[0_0_8px_rgba(217,138,43,0.85)]'
                : 'bg-[#4D9A9B]'
            }`}
          />
          <span className="font-mono text-[11px] font-medium tracking-[0.18em] text-[#EDE8DC]/85 uppercase">
            Facility-09 // Perimeter Reactor
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          className="inline-flex h-10 items-center gap-2 rounded border border-[#2B323F] bg-[#12151B]/90 px-3.5 font-mono text-xs font-medium text-[#EDE8DC] backdrop-blur-md transition-colors hover:border-[#EDE8DC]/35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D98A2B]"
        >
          {muted ? (
            <VolumeX className="h-4 w-4 text-[#A6A094]" />
          ) : (
            <Volume2 className="h-4 w-4 text-[#72B9B8]" />
          )}
          <span className="whitespace-nowrap">{muted ? 'AUDIO OFF' : 'AUDIO ON'}</span>
        </button>
      </header>

      {/* Main Architectural Split Layout */}
      <main className="relative z-10 mx-auto my-auto grid w-full max-w-6xl grid-cols-1 items-center gap-8 py-4 lg:grid-cols-12 lg:gap-12">
        {/* Left: Original Branding, Navigation & Service Record */}
        <motion.section
          initial={{ opacity: 0, x: -14 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="flex flex-col items-start text-left lg:col-span-7"
        >
          {/* Original Unit Crest + Designation Tag */}
          <div className="flex items-center gap-3.5">
            <svg
              width="44"
              height="44"
              viewBox="0 0 44 44"
              aria-hidden="true"
              className="shrink-0"
            >
              <polygon
                points="22,3 35,8.5 41,22 35,35.5 22,41 9,35.5 3,22 9,8.5"
                fill="#171B22"
                stroke="#4D9A9B"
                strokeWidth="1.8"
              />
              <polygon
                points="22,10 31,14 34,22 31,30 22,34 13,30 10,22 13,14"
                fill="#0E1116"
                stroke="#EDE8DC"
                strokeOpacity="0.35"
                strokeWidth="1.1"
              />
              <circle cx="22" cy="22" r="4.2" fill="#D98A2B" />
              <circle cx="22" cy="22" r="1.8" fill="#EDE8DC" />
            </svg>

            <div>
              <div className="font-mono text-[11px] font-semibold tracking-[0.26em] text-[#D98A2B] uppercase">
                Automated Defence Protocol
              </div>
              <div className="font-mono text-[11px] tracking-[0.16em] text-[#A6A094]">
                UNIT MARK-IV // REACTOR CONTAINMENT
              </div>
            </div>
          </div>

          {/* Industrial Stencil Wordmark */}
          <h1 className="mt-5 font-display text-6xl font-extrabold tracking-[0.04em] text-[#EDE8DC] uppercase sm:text-7xl lg:text-8xl">
            LAST STAND
          </h1>

          {/* Precision Rule & Hazard Accent */}
          <div className="mt-3 flex w-full max-w-md items-center gap-3">
            <div className="h-0.5 w-14 bg-[#D98A2B]" />
            <div className="h-px flex-1 bg-[#2B323F]" />
            <span className="font-mono text-[10px] tracking-[0.2em] text-[#72B9B8] uppercase">
              {reactorReady ? 'CORE ONLINE' : 'IGNITION...'}
            </span>
          </div>

          <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#A6A094] sm:text-base">
            Hold the sub-level reactor deck against encroaching autonomous machines. Recover
            shattered violet containment shards to retrofit your chassis and ordnance in the field.
          </p>

          {/* Primary & Secondary Action Hierarchy */}
          <div className="mt-8 flex w-full max-w-md flex-col gap-3">
            <button
              type="button"
              onClick={onPlay}
              className="group relative flex h-14 w-full items-center justify-between overflow-hidden rounded border border-[#E5AA56]/60 bg-linear-to-r from-[#D98A2B] to-[#B86E1D] px-6 font-display text-xl font-bold tracking-[0.08em] text-[#0D0F13] uppercase shadow-[0_10px_32px_-8px_rgba(217,138,43,0.45)] transition-all duration-150 hover:from-[#E5AA56] hover:to-[#D98A2B] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EDE8DC]"
            >
              <span className="flex items-center gap-3">
                <Play className="h-5 w-5 fill-current" />
                <span>Initiate Defence</span>
              </span>
              <span className="rounded border border-[#0D0F13]/30 bg-[#0D0F13]/15 px-2.5 py-0.5 font-mono text-xs font-semibold">
                ENTER
              </span>
            </button>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => openModal('howto')}
                className="inline-flex h-11 items-center justify-center gap-2 rounded border border-[#2B323F] bg-[#14171D]/92 px-4 font-mono text-xs font-semibold tracking-wider text-[#EDE8DC] uppercase transition-colors hover:border-[#4D9A9B]/65 hover:bg-[#1A1F28] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#72B9B8]"
              >
                <BookOpen className="h-4 w-4 text-[#72B9B8]" />
                <span>Field Manual</span>
              </button>

              <button
                type="button"
                onClick={() => openModal('settings')}
                className="inline-flex h-11 items-center justify-center gap-2 rounded border border-[#2B323F] bg-[#14171D]/92 px-4 font-mono text-xs font-semibold tracking-wider text-[#EDE8DC] uppercase transition-colors hover:border-[#D98A2B]/65 hover:bg-[#1A1F28] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D98A2B]"
              >
                <SlidersHorizontal className="h-4 w-4 text-[#E5AA56]" />
                <span>System Config</span>
              </button>
            </div>
          </div>

          {/* Service Record Telemetry Strip */}
          {hasRecord && (
            <div className="mt-7 grid w-full max-w-md grid-cols-3 gap-2.5">
              <div className="irn-bezel rounded border border-[#2B323F] px-3 py-2.5">
                <div className="font-mono text-[10px] tracking-wider text-[#A6A094] uppercase">
                  Longest Hold
                </div>
                <div className="mt-1 font-mono text-lg font-semibold text-[#EDE8DC] tabular-nums">
                  {formatDuration(best.bestTimeSeconds)}
                </div>
              </div>

              <div className="irn-bezel rounded border border-[#2B323F] px-3 py-2.5">
                <div className="font-mono text-[10px] tracking-wider text-[#A6A094] uppercase">
                  Neutralized
                </div>
                <div className="mt-1 font-mono text-lg font-semibold text-[#EDE8DC] tabular-nums">
                  {best.bestKills}
                </div>
              </div>

              <div className="irn-bezel rounded border border-[#2B323F] px-3 py-2.5">
                <div className="font-mono text-[10px] tracking-wider text-[#A6A094] uppercase">
                  Peak Core
                </div>
                <div className="mt-1 font-mono text-lg font-semibold text-[#AD8AE4] tabular-nums">
                  LVL {best.bestLevel}
                </div>
              </div>
            </div>
          )}
        </motion.section>

        {/* Right: Cinematic Reactor Activation Schematic */}
        <motion.aside
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.55, delay: 0.12, ease: 'easeOut' }}
          aria-hidden="true"
          className="hidden items-center justify-center lg:col-span-5 lg:flex"
        >
          <div className="irn-plate relative flex h-[370px] w-[370px] items-center justify-center overflow-hidden rounded-lg border border-[#2B323F]">
            {/* Corner Index Ticks */}
            <div className="irn-hazard-stripe absolute inset-x-0 top-0 h-2 border-b border-[#2B323F]" />
            <div className="absolute top-4 left-4 font-mono text-[10px] tracking-widest text-[#A6A094]">
              RX-09 // TURBINE
            </div>
            <div className="absolute top-4 right-4 font-mono text-[10px] tracking-widest text-[#72B9B8]">
              {reactorReady ? 'ARMED' : 'BOOT'}
            </div>

            {/* Ambient Reactor Pool Glow */}
            <div className="animate-reactor-pulse absolute h-52 w-52 rounded-full bg-radial from-[#4D9A9B]/22 via-[#D98A2B]/10 to-transparent blur-xl" />

            {/* Multi-Ring Mechanical Reactor SVG */}
            <svg width="290" height="290" viewBox="0 0 290 290" className="relative">
              {/* Outer static stator frame */}
              <circle
                cx="145"
                cy="145"
                r="128"
                fill="none"
                stroke="#2B323F"
                strokeWidth="1.5"
              />
              <circle
                cx="145"
                cy="145"
                r="116"
                fill="none"
                stroke="#4D9A9B"
                strokeOpacity="0.32"
                strokeWidth="1"
                strokeDasharray="12 8"
              />

              {/* Rotating outer turbine ring */}
              <g className="origin-center animate-turbine-cw" style={{ transformOrigin: '145px 145px' }}>
                {Array.from({ length: 12 }).map((_, idx) => {
                  const angle = idx * 30;
                  return (
                    <rect
                      key={idx}
                      x="143"
                      y="32"
                      width="4"
                      height="14"
                      rx="1"
                      fill={idx % 3 === 0 ? '#D98A2B' : '#37404D'}
                      transform={`rotate(${angle} 145 145)`}
                    />
                  );
                })}
              </g>

              {/* Counter-rotating inner containment ring */}
              <g className="origin-center animate-turbine-ccw" style={{ transformOrigin: '145px 145px' }}>
                <circle
                  cx="145"
                  cy="145"
                  r="76"
                  fill="none"
                  stroke="#EDE8DC"
                  strokeOpacity="0.22"
                  strokeWidth="2"
                  strokeDasharray="34 18 10 18"
                />
                {Array.from({ length: 6 }).map((_, idx) => {
                  const angle = idx * 60;
                  return (
                    <polygon
                      key={idx}
                      points="145,86 151,116 141,116"
                      fill="#232A35"
                      stroke="#4D9A9B"
                      strokeOpacity="0.55"
                      strokeWidth="1"
                      transform={`rotate(${angle} 145 145)`}
                    />
                  );
                })}
              </g>

              {/* Central Armoured Defence Unit Core */}
              <polygon
                points="145,109 170,120 181,145 170,170 145,181 120,170 109,145 120,120"
                fill="#181D25"
                stroke="#72B9B8"
                strokeWidth="2"
              />
              <circle
                cx="145"
                cy="145"
                r="16"
                fill="#0D0F13"
                stroke="#D98A2B"
                strokeWidth="1.6"
              />
              <circle
                cx="145"
                cy="145"
                r={reactorReady ? 7 : 3}
                fill="#EDE8DC"
                className="transition-all duration-700"
              />
            </svg>

            {/* Bottom Diagnostic Telemetry */}
            <div className="absolute inset-x-4 bottom-3 flex items-center justify-between border-t border-[#2B323F] pt-2 font-mono text-[10px] tracking-wider text-[#A6A094]">
              <span>ORDNANCE: TWIN-RAIL</span>
              <span className="text-[#D98A2B]">THREAT: IMMINENT</span>
            </div>
          </div>
        </motion.aside>
      </main>

      {/* Bottom Controls Reference Strip */}
      <footer className="relative z-10 mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 border-t border-[#2B323F]/80 pt-4 text-xs text-[#A6A094]">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <span className="inline-flex items-center gap-2">
            <kbd className="rounded border border-[#2B323F] bg-[#14171D] px-2 py-0.5 font-mono text-[11px] font-medium text-[#EDE8DC]">
              WASD / Arrows
            </kbd>
            <span>Drive Chassis</span>
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="font-mono text-[11px] font-semibold text-[#72B9B8]">AUTO-TURRET</span>
            <span>Locks Nearest Hostile</span>
          </span>
          <span className="inline-flex items-center gap-2">
            <kbd className="rounded border border-[#2B323F] bg-[#14171D] px-2 py-0.5 font-mono text-[11px] font-medium text-[#EDE8DC]">
              Esc / P
            </kbd>
            <span>Standby / Pause</span>
          </span>
        </div>

        <span className="font-mono text-[10px] tracking-widest text-[#A6A094]/75 uppercase">
          Industrial Reactor Noir // Original Build
        </span>
      </footer>

      {/* Field Manual & System Config Modals */}
      <AnimatePresence>
        {subModal === 'settings' && (
          <motion.div
            key="settings-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setSubModal('none')}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#06070A]/84 p-4 backdrop-blur-sm"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="settings-modal-title"
              initial={{ opacity: 0, scale: 0.97, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              onClick={(e) => e.stopPropagation()}
              className="irn-plate relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-lg border border-[#2B323F] p-6"
            >
              <div className="irn-hazard-stripe absolute inset-x-0 top-0 h-1.5 border-b border-[#2B323F]" />

              <div className="mt-1 flex items-start justify-between gap-4">
                <div>
                  <div className="font-mono text-[10px] font-semibold tracking-[0.2em] text-[#D98A2B] uppercase">
                    Facility Engineering
                  </div>
                  <h2
                    id="settings-modal-title"
                    className="mt-0.5 font-display text-3xl font-bold tracking-wide text-[#EDE8DC] uppercase"
                  >
                    System Config
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => openModal('none')}
                  aria-label="Close system config"
                  className="flex h-9 w-9 items-center justify-center rounded border border-[#2B323F] bg-[#0D0F13] text-[#A6A094] transition-colors hover:border-[#EDE8DC]/40 hover:text-[#EDE8DC]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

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

              <button
                type="button"
                onClick={() => openModal('none')}
                className="mt-5 inline-flex h-10 w-full items-center justify-center rounded border border-[#E5AA56]/50 bg-[#D98A2B] font-display text-base font-bold tracking-wider text-[#0D0F13] uppercase transition-colors hover:bg-[#E5AA56]"
              >
                Confirm Settings
              </button>
            </motion.div>
          </motion.div>
        )}

        {subModal === 'howto' && (
          <motion.div
            key="howto-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setSubModal('none')}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#06070A]/84 p-4 backdrop-blur-sm"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="howto-modal-title"
              initial={{ opacity: 0, scale: 0.97, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              onClick={(e) => e.stopPropagation()}
              className="irn-plate relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-lg border border-[#2B323F] p-6"
            >
              <div className="irn-hazard-stripe absolute inset-x-0 top-0 h-1.5 border-b border-[#2B323F]" />

              <div className="mt-1 flex items-start justify-between gap-4">
                <div>
                  <div className="font-mono text-[10px] font-semibold tracking-[0.2em] text-[#72B9B8] uppercase">
                    Operations Briefing
                  </div>
                  <h2
                    id="howto-modal-title"
                    className="mt-0.5 font-display text-3xl font-bold tracking-wide text-[#EDE8DC] uppercase"
                  >
                    Field Manual
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => openModal('none')}
                  aria-label="Close field manual"
                  className="flex h-9 w-9 items-center justify-center rounded border border-[#2B323F] bg-[#0D0F13] text-[#A6A094] transition-colors hover:border-[#EDE8DC]/40 hover:text-[#EDE8DC]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-5 space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded border border-[#2B323F] bg-[#101319] p-3.5">
                    <div className="font-mono text-[11px] font-semibold tracking-wider text-[#72B9B8] uppercase">
                      01 // Mobility & Kiting
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#A6A094]">
                      Steer your armoured chassis with{' '}
                      <strong className="font-mono text-[#EDE8DC]">WASD</strong> or{' '}
                      <strong className="font-mono text-[#EDE8DC]">Arrow Keys</strong>. Keep clear
                      of surrounding machinery and use the central reactor deck to kite swarms.
                    </p>
                  </div>

                  <div className="rounded border border-[#2B323F] bg-[#101319] p-3.5">
                    <div className="font-mono text-[11px] font-semibold tracking-wider text-[#72B9B8] uppercase">
                      02 // Twin-Rail Auto-Fire
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#A6A094]">
                      Fire-control automatically tracks the closest hostile machine within range and
                      discharges tungsten-teal kinetic lances.
                    </p>
                  </div>

                  <div className="rounded border border-[#2B323F] bg-[#101319] p-3.5">
                    <div className="font-mono text-[11px] font-semibold tracking-wider text-[#AD8AE4] uppercase">
                      03 // Reactor Shards
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#A6A094]">
                      Destroyed machines drop violet containment shards. Collect them to charge your
                      core and install hardware modules via{' '}
                      <strong className="font-mono text-[#EDE8DC]">1 / 2 / 3</strong>.
                    </p>
                  </div>

                  <div className="rounded border border-[#2B323F] bg-[#101319] p-3.5">
                    <div className="font-mono text-[11px] font-semibold tracking-wider text-[#E5AA56] uppercase">
                      04 // Escalating Waves
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#A6A094]">
                      Every 30 seconds hostile wave density intensifies. Watch for amber proximity
                      anticipation rings before close-range impacts.
                    </p>
                  </div>
                </div>

                {/* Hostile Classification with Original Mechanical SVGs */}
                <div className="rounded border border-[#2B323F] bg-[#101319] p-4">
                  <div className="mb-3 font-mono text-[10px] font-semibold tracking-[0.18em] text-[#D98A2B] uppercase">
                    Hostile Machine Silhouettes
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="flex items-center gap-3 rounded border border-[#2B323F]/80 bg-[#0B0D11] p-2.5">
                      <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
                        <polygon points="18,6 28,11 23,14 18,11" fill="#252B36" stroke="#C24B45" strokeWidth="1.2" />
                        <polygon points="18,26 28,21 23,18 18,21" fill="#252B36" stroke="#C24B45" strokeWidth="1.2" />
                        <polygon points="22,16 16,7 6,10 4,16 6,22 16,25" fill="#232934" stroke="#737D8F" strokeWidth="1.3" />
                        <rect x="16" y="13" width="3" height="6" fill="#D98A2B" />
                      </svg>
                      <div>
                        <div className="text-xs font-semibold text-[#EDE8DC]">Stalker</div>
                        <div className="text-[11px] text-[#A6A094]">Pursuit unit</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 rounded border border-[#2B323F]/80 bg-[#0B0D11] p-2.5">
                      <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
                        <polygon
                          points="27,16 17,6 6,9 11,14 5,16 11,18 6,23 17,26"
                          fill="#202630"
                          stroke="#D96B52"
                          strokeWidth="1.4"
                        />
                        <circle cx="17" cy="16" r="2.3" fill="#F0BE74" />
                      </svg>
                      <div>
                        <div className="text-xs font-semibold text-[#EDE8DC]">Rusher</div>
                        <div className="text-[11px] text-[#A6A094]">Fast attack drone</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 rounded border border-[#2B323F]/80 bg-[#0B0D11] p-2.5">
                      <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
                        <rect x="6" y="6" width="18" height="20" rx="3" fill="#242B36" stroke="#7B8698" strokeWidth="1.5" />
                        <polygon points="21,6 28,11 28,21 21,26" fill="#2B323E" stroke="#C24B45" strokeWidth="1.5" />
                        <circle cx="15" cy="16" r="4.5" fill="#D98A2B" />
                      </svg>
                      <div>
                        <div className="text-xs font-semibold text-[#EDE8DC]">Brute</div>
                        <div className="text-[11px] text-[#A6A094]">Heavy assault</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => openModal('none')}
                className="mt-5 inline-flex h-10 w-full items-center justify-center rounded border border-[#4D9A9B]/60 bg-[#4D9A9B] font-display text-base font-bold tracking-wider text-[#0D0F13] uppercase transition-colors hover:bg-[#72B9B8]"
              >
                Return to Terminal
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
