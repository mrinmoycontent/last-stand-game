import { Pause, Volume2, VolumeX } from 'lucide-react';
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

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between">
      {/* Top HUD Bar */}
      <header className="flex items-start justify-between gap-4 px-5 pt-4 sm:px-7 sm:pt-5">
        {/* Left: Health Meter */}
        <div className="w-44 sm:w-56">
          <div className="mb-1.5 flex items-baseline justify-between text-xs">
            <span className="font-medium text-slate-400">
              Health {lowHp ? '· Low' : ''}
            </span>
            <span
              className={`font-mono tabular-nums font-medium ${
                lowHp ? 'text-[#F87171]' : 'text-slate-200'
              }`}
            >
              {hud.hp} / {hud.maxHp}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-sm bg-[#1A1E26] ring-1 ring-white/10">
            <div
              className={`h-full transition-[width] duration-150 ease-out ${
                lowHp
                  ? 'bg-[#EF4444] shadow-[0_0_12px_rgba(239,68,68,0.65)]'
                  : 'bg-[#22D3EE] shadow-[0_0_12px_rgba(34,211,238,0.55)]'
              }`}
              style={{ width: `${hpRatio * 100}%` }}
            />
          </div>
        </div>

        {/* Center: Survival Timer & Wave */}
        <div className="flex flex-col items-center text-center">
          <div className="font-mono text-2xl font-semibold tracking-tight text-white tabular-nums sm:text-3xl">
            {formatDuration(hud.elapsedSeconds)}
          </div>
          <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-400 tabular-nums">
            <span>Wave {hud.wave}</span>
            <span aria-hidden="true">·</span>
            <span>Level {hud.level}</span>
          </div>
        </div>

        {/* Right: Kill Counter & Controls */}
        <div className="flex items-center gap-4 sm:gap-5">
          <div className="text-right">
            <div className="text-xs text-slate-400">Defeated</div>
            <div className="font-mono text-lg font-semibold text-white tabular-nums sm:text-xl">
              {hud.kills}
            </div>
          </div>

          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              title={muted ? 'Unmute audio' : 'Mute audio'}
              className="flex h-10 w-10 items-center justify-center rounded-md border border-white/10 bg-[#161920]/90 text-slate-300 transition-colors hover:border-white/25 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#22D3EE]"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              aria-label="Pause game"
              title="Pause (Esc or P)"
              className="flex h-10 w-10 items-center justify-center rounded-md border border-white/10 bg-[#161920]/90 text-slate-300 transition-colors hover:border-[#22D3EE]/50 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#22D3EE]"
            >
              <Pause className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Bottom Violet XP Bar */}
      <footer className="w-full px-5 pb-4 sm:px-7 sm:pb-5">
        <div className="mb-1.5 flex items-center justify-between text-xs text-slate-400">
          <span className="font-medium text-[#C084FC]">Level {hud.level}</span>
          <span className="font-mono tabular-nums text-slate-400">
            {hud.xp} / {hud.xpToNext} XP
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-sm bg-[#1A1E26] ring-1 ring-white/10">
          <div
            className="h-full bg-[#A855F7] shadow-[0_0_14px_rgba(168,85,247,0.75)] transition-[width] duration-150 ease-out"
            style={{ width: `${xpRatio * 100}%` }}
          />
        </div>
      </footer>
    </div>
  );
}
