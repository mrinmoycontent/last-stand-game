import { Pause, ShieldAlert, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { HudSnapshot } from '../game/types';
import { formatDuration } from '../game/utils/format';

interface HudOverlayProps {
  hud: HudSnapshot;
  muted: boolean;
  onPause: () => void;
  onToggleMute: () => void;
}

export function HudOverlay({ hud, muted, onPause, onToggleMute }: HudOverlayProps) {
  const hpRatio = hud.maxHp > 0 ? Math.max(0, Math.min(1, hud.hp / hud.maxHp)) : 0;
  const xpRatio = hud.xpToNext > 0 ? Math.max(0, Math.min(1, hud.xp / hud.xpToNext)) : 0;
  const lowHp = hpRatio <= 0.3;

  // Delayed trailing damage bar for crisp mechanical instrumentation feedback
  const [trailHpRatio, setTrailHpRatio] = useState(hpRatio);
  const prevHpRatioRef = useRef(hpRatio);

  useEffect(() => {
    if (hpRatio >= prevHpRatioRef.current) {
      setTrailHpRatio(hpRatio);
    } else {
      const timer = window.setTimeout(() => {
        setTrailHpRatio(hpRatio);
      }, 200);
      prevHpRatioRef.current = hpRatio;
      return () => window.clearTimeout(timer);
    }
    prevHpRatioRef.current = hpRatio;
  }, [hpRatio]);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between">
      {/* Top Tactical Instrumentation Strip */}
      <header className="flex items-start justify-between gap-2.5 px-3.5 pt-3.5 sm:px-6 sm:pt-5">
        {/* Left: Hull Integrity Gauge */}
        <div
          className={`irn-bezel w-44 rounded border px-3 py-2 backdrop-blur-md transition-colors sm:w-64 sm:px-3.5 sm:py-2.5 ${
            lowHp ? 'border-[#C24B45]/75' : 'border-[#2B323F]'
          }`}
        >
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-[0.16em] text-[#EDE8DC] uppercase">
              {lowHp ? (
                <ShieldAlert className="h-3.5 w-3.5 animate-pulse text-[#C24B45]" />
              ) : (
                <span className="h-2 w-2 rounded-xs bg-[#4D9A9B]" />
              )}
              <span>{lowHp ? 'Hull Critical' : 'Hull Integrity'}</span>
            </span>
            <span
              className={`font-mono text-xs font-semibold tabular-nums ${
                lowHp ? 'text-[#E5AA56]' : 'text-[#EDE8DC]'
              }`}
            >
              {hud.hp}
              <span className="text-[#A6A094]">/{hud.maxHp}</span>
            </span>
          </div>

          <div className="relative h-2.5 w-full overflow-hidden rounded-xs border border-white/10 bg-[#0B0D11]">
            {/* Trailing damage ghost bar */}
            <div
              className="absolute inset-y-0 left-0 bg-[#D98A2B]/65 transition-[width] duration-500 ease-out"
              style={{ width: `${trailHpRatio * 100}%` }}
            />
            {/* Active health bar */}
            <div
              className={`relative h-full transition-[width] duration-150 ease-out ${
                lowHp
                  ? 'bg-linear-to-r from-[#8C312D] to-[#C24B45]'
                  : 'bg-linear-to-r from-[#2C5E60] via-[#4D9A9B] to-[#72B9B8]'
              }`}
              style={{ width: `${hpRatio * 100}%` }}
            />
          </div>
        </div>

        {/* Center: Mission Clock & Sector Wave */}
        <div className="irn-bezel relative flex flex-col items-center rounded border border-[#2B323F] px-4 py-1.5 text-center backdrop-blur-md sm:px-6 sm:py-2">
          <div className="absolute inset-x-4 top-0 h-0.5 bg-[#D98A2B]/75" />
          <div className="font-mono text-xl font-bold tracking-tight text-[#EDE8DC] tabular-nums sm:text-3xl">
            {formatDuration(hud.elapsedSeconds)}
          </div>
          <div className="mt-0.5 flex items-center gap-2 font-mono text-[10px] font-semibold tracking-[0.14em] uppercase tabular-nums sm:text-[11px]">
            <span className="text-[#D98A2B]">Wave {String(hud.wave).padStart(2, '0')}</span>
            <span aria-hidden="true" className="text-[#2B323F]">
              |
            </span>
            <span className="text-[#AD8AE4]">Core {String(hud.level).padStart(2, '0')}</span>
          </div>
        </div>

        {/* Right: Neutralized Counter & System Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="irn-bezel rounded border border-[#2B323F] px-3 py-1.5 text-right backdrop-blur-md sm:px-3.5 sm:py-2">
            <div className="font-mono text-[10px] font-medium tracking-[0.14em] text-[#A6A094] uppercase">
              Neutralized
            </div>
            <div className="font-mono text-lg font-bold leading-tight text-[#EDE8DC] tabular-nums sm:text-xl">
              {hud.kills}
            </div>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              title={muted ? 'Unmute audio' : 'Mute audio'}
              className="flex h-10 w-10 items-center justify-center rounded border border-[#2B323F] bg-[#12151B]/90 text-[#EDE8DC] backdrop-blur-md transition-colors hover:border-[#EDE8DC]/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D98A2B]"
            >
              {muted ? (
                <VolumeX className="h-4 w-4 text-[#A6A094]" />
              ) : (
                <Volume2 className="h-4 w-4 text-[#72B9B8]" />
              )}
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              aria-label="Pause game"
              title="Pause (Esc or P)"
              className="flex h-10 w-10 items-center justify-center rounded border border-[#2B323F] bg-[#12151B]/90 text-[#EDE8DC] backdrop-blur-md transition-colors hover:border-[#D98A2B]/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D98A2B]"
            >
              <Pause className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Bottom Controlled-Violet Reactor Charge Bar */}
      <footer className="w-full px-3.5 pb-3.5 sm:px-6 sm:pb-5">
        <div className="irn-bezel rounded border border-[#2B323F] px-3.5 py-2 backdrop-blur-md">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2.5">
              <span className="rounded border border-[#8B64C7]/50 bg-[#8B64C7]/20 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#E9DDF8] tabular-nums">
                CORE LVL {String(hud.level).padStart(2, '0')}
              </span>
              <span className="hidden font-mono text-[10px] tracking-[0.16em] text-[#A6A094] uppercase sm:inline">
                Containment Shard Charge
              </span>
            </div>
            <span className="font-mono text-xs text-[#EDE8DC] tabular-nums">
              {hud.xp} <span className="text-[#A6A094]">/ {hud.xpToNext}</span>
            </span>
          </div>

          <div className="relative h-2 w-full overflow-hidden rounded-xs border border-white/10 bg-[#0B0D11]">
            <div
              className="relative h-full bg-linear-to-r from-[#583D82] via-[#8B64C7] to-[#AD8AE4] transition-[width] duration-200 ease-out"
              style={{ width: `${xpRatio * 100}%` }}
            >
              {xpRatio > 0.02 && (
                <span className="absolute inset-y-0 right-0 w-1 bg-[#EDE8DC]/85" />
              )}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
