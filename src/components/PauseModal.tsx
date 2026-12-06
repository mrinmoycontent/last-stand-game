import { Home, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { UPGRADE_BY_ID } from '../game/config/upgrades';
import type { HudSnapshot, UpgradeId } from '../game/types';
import { formatDuration } from '../game/utils/format';

interface PauseModalProps {
  hud: HudSnapshot;
  muted: boolean;
  onResume: () => void;
  onRestart: () => void;
  onMainMenu: () => void;
  onToggleMute: () => void;
}

export function PauseModal({
  hud,
  muted,
  onResume,
  onRestart,
  onMainMenu,
  onToggleMute,
}: PauseModalProps) {
  const activeUpgrades = (Object.entries(hud.upgrades) as Array<[UpgradeId, number]>).filter(
    ([, rank]) => rank > 0,
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#0B0D11]/80 p-5 backdrop-blur-sm"
    >
      <div className="w-full max-w-md rounded-lg border border-white/10 bg-[#161920] p-7 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="pause-title" className="font-display text-3xl font-bold tracking-tight text-white">
              Paused
            </h2>
            <p className="mt-1 text-xs text-slate-400 tabular-nums">
              {formatDuration(hud.elapsedSeconds)} · {hud.kills} Defeated · Level {hud.level}
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-white/10 bg-[#111317] text-slate-300 transition-colors hover:border-white/25 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#22D3EE]"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>

        {/* Active Upgrades Summary */}
        {activeUpgrades.length > 0 && (
          <div className="mt-6 border-t border-white/10 pt-5">
            <div className="mb-2.5 text-xs font-medium text-slate-400">Active Upgrades</div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
              {activeUpgrades.map(([id, rank]) => {
                const def = UPGRADE_BY_ID[id];
                if (!def) return null;
                return (
                  <div key={id} className="flex items-center justify-between text-slate-300">
                    <span className="truncate">{def.name}</span>
                    <span className="font-mono text-slate-400 tabular-nums">Lv {rank}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Primary & Secondary Actions */}
        <div className="mt-7 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-[#22D3EE] px-5 font-display text-sm font-semibold text-[#0B1218] transition-colors hover:bg-[#67E8F9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#22D3EE]"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Resume</span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onRestart}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-white/10 bg-[#111317] px-4 text-sm font-medium text-slate-200 transition-colors hover:border-white/25 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#22D3EE]"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Restart</span>
            </button>

            <button
              type="button"
              onClick={onMainMenu}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-white/10 bg-[#111317] px-4 text-sm font-medium text-slate-300 transition-colors hover:border-white/25 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#22D3EE]"
            >
              <Home className="h-4 w-4" />
              <span>Main Menu</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
