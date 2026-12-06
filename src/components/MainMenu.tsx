import { Play, Volume2, VolumeX } from 'lucide-react';
import type { PersonalBest } from '../game/types';
import { formatDuration } from '../game/utils/format';

interface MainMenuProps {
  best: PersonalBest;
  muted: boolean;
  onPlay: () => void;
  onToggleMute: () => void;
}

export function MainMenu({ best, muted, onPlay, onToggleMute }: MainMenuProps) {
  const hasRecord = best.bestTimeSeconds > 0 || best.bestKills > 0;

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-between bg-[#111317]/78 p-6 backdrop-blur-[2px] sm:p-10">
      {/* Minimalist Top Bar */}
      <div className="flex items-center justify-between">
        <span className="font-display text-sm font-semibold tracking-wide text-slate-300">
          Last Stand
        </span>
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          className="flex h-10 items-center gap-2 rounded-md border border-white/10 bg-[#161920]/90 px-3.5 text-xs font-medium text-slate-300 transition-colors hover:border-white/25 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#22D3EE]"
        >
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          <span className="whitespace-nowrap">{muted ? 'Sound Off' : 'Sound On'}</span>
        </button>
      </div>

      {/* Central Focal Anchor */}
      <main className="mx-auto flex w-full max-w-lg flex-col items-center text-center">
        {/* Geometric Emblem matching Phaser player visual language */}
        <svg
          width="64"
          height="64"
          viewBox="0 0 64 64"
          aria-hidden="true"
          className="mb-6 drop-shadow-[0_0_20px_rgba(34,211,238,0.45)]"
        >
          <polygon
            points="32,6 50,14 58,32 50,50 32,58 14,50 6,32 14,14"
            fill="#0B2B36"
            stroke="#22D3EE"
            strokeWidth="2.2"
          />
          <polygon points="32,20 44,32 32,44 20,32" fill="#CFFAFE" />
        </svg>

        <h1 className="font-display text-5xl font-bold tracking-tight text-white [text-wrap:balance] sm:text-6xl">
          Last Stand
        </h1>

        <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-400 sm:text-base">
          Outmaneuver encroaching swarms, auto-fire on the nearest threat, and gather violet XP to
          evolve your build.
        </p>

        <div className="mt-9 flex flex-col items-center gap-4">
          <button
            type="button"
            onClick={onPlay}
            className="inline-flex h-12 min-w-[200px] items-center justify-center gap-2.5 rounded-md bg-[#22D3EE] px-8 font-display text-base font-semibold text-[#0B1218] shadow-[0_0_28px_rgba(34,211,238,0.32)] transition-transform duration-150 hover:bg-[#67E8F9] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#22D3EE]"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Play</span>
          </button>

          {hasRecord && (
            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-slate-400 tabular-nums">
              <span>
                Best Time{' '}
                <strong className="font-mono font-medium text-slate-200">
                  {formatDuration(best.bestTimeSeconds)}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Most Defeated{' '}
                <strong className="font-mono font-medium text-slate-200">{best.bestKills}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Highest Level{' '}
                <strong className="font-mono font-medium text-[#C084FC]">{best.bestLevel}</strong>
              </span>
            </div>
          )}
        </div>
      </main>

      {/* Bottom Controls Reference */}
      <footer className="mx-auto flex w-full max-w-2xl flex-wrap items-center justify-center gap-x-6 gap-y-2 border-t border-white/10 pt-5 text-xs text-slate-400">
        <span>
          <strong className="font-mono font-medium text-slate-200">WASD / Arrows</strong> Move
        </span>
        <span aria-hidden="true">·</span>
        <span>
          <strong className="font-mono font-medium text-[#22D3EE]">Auto-Fire</strong> Nearest Enemy
        </span>
        <span aria-hidden="true">·</span>
        <span>
          <strong className="font-mono font-medium text-slate-200">Esc / P</strong> Pause
        </span>
      </footer>
    </div>
  );
}
