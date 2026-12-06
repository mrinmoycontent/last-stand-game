import { Maximize2, Minimize2, Volume2, VolumeX } from 'lucide-react';
import { soundEngine } from '../game/audio/SoundEngine';
import type { ScreenShakeMode, VisualSettings } from '../game/types';

interface SettingsPanelProps {
  muted: boolean;
  volume: number;
  isFullscreen: boolean;
  visualSettings: VisualSettings;
  onToggleMute: () => void;
  onVolumeChange: (nextVolume: number) => void;
  onToggleFullscreen: () => void;
  onUpdateVisualSettings: (next: VisualSettings) => void;
}

function ToggleRow({
  label,
  description,
  enabled,
  onToggle,
}: {
  label: string;
  description: string;
  enabled: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="flex w-full items-center justify-between gap-3 rounded border border-[#2B323F]/80 bg-[#0F1217]/80 px-3.5 py-2.5 text-left transition-colors hover:border-[#EDE8DC]/25"
    >
      <div className="min-w-0">
        <div className="text-xs font-medium text-[#EDE8DC]">{label}</div>
        <div className="text-[11px] text-[#A6A094]">{description}</div>
      </div>
      <span
        className={`shrink-0 rounded border px-2.5 py-0.5 font-mono text-[11px] font-semibold tracking-wider uppercase ${
          enabled
            ? 'border-[#4D9A9B]/60 bg-[#4D9A9B]/18 text-[#EDE8DC]'
            : 'border-white/10 bg-white/5 text-[#A6A094]'
        }`}
      >
        {enabled ? 'ON' : 'OFF'}
      </span>
    </button>
  );
}

/** Shared industrial settings & accessibility console used by Main Menu and Pause screens. */
export function SettingsPanel({
  muted,
  volume,
  isFullscreen,
  visualSettings,
  onToggleMute,
  onVolumeChange,
  onToggleFullscreen,
  onUpdateVisualSettings,
}: SettingsPanelProps) {
  const handleShakeChange = (mode: ScreenShakeMode) => {
    soundEngine.playUiClick();
    onUpdateVisualSettings({ ...visualSettings, screenShake: mode });
  };

  const toggleFlag = (
    key:
      | 'showDamageNumbers'
      | 'showTargetReticle'
      | 'showEnemyHealthBars'
      | 'highContrastUnits'
      | 'reducedMotion',
  ) => {
    soundEngine.playUiClick();
    onUpdateVisualSettings({ ...visualSettings, [key]: !visualSettings[key] });
  };

  return (
    <div className="space-y-4">
      {/* Audio & Display */}
      <div className="space-y-2.5 rounded border border-[#2B323F] bg-[#12161D]/90 p-3.5">
        <div className="font-mono text-[10px] font-semibold tracking-[0.18em] text-[#D98A2B] uppercase">
          Audio & Display
        </div>

        <div className="flex items-center justify-between gap-3 rounded border border-[#2B323F]/70 bg-[#0D1015] px-3 py-2.5">
          <div className="flex items-center gap-2.5">
            {muted ? (
              <VolumeX className="h-4 w-4 text-[#A6A094]" />
            ) : (
              <Volume2 className="h-4 w-4 text-[#72B9B8]" />
            )}
            <div>
              <div className="text-xs font-medium text-[#EDE8DC]">Synthesized Audio</div>
              <div className="font-mono text-[10px] text-[#A6A094] tabular-nums">
                Output {muted ? 'Muted' : `${Math.round(volume * 100)}%`}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            className={`rounded border px-3 py-1 font-mono text-[11px] font-semibold transition-colors ${
              !muted
                ? 'border-[#4D9A9B]/60 bg-[#4D9A9B]/18 text-[#EDE8DC]'
                : 'border-white/10 bg-white/5 text-[#A6A094]'
            }`}
          >
            {muted ? 'MUTED' : 'ACTIVE'}
          </button>
        </div>

        <div className="flex items-center gap-3 px-1">
          <span className="font-mono text-[10px] tracking-wider text-[#A6A094] uppercase">
            Gain
          </span>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={Math.round(volume * 100)}
            onChange={(e) => onVolumeChange(Number(e.target.value) / 100)}
            aria-label="Master audio volume"
            className="h-1.5 flex-1 cursor-pointer appearance-none rounded bg-[#232A35] accent-[#D98A2B]"
          />
          <span className="w-9 text-right font-mono text-[11px] text-[#EDE8DC] tabular-nums">
            {Math.round(volume * 100)}%
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleFullscreen}
          className="flex w-full items-center justify-between gap-3 rounded border border-[#2B323F]/70 bg-[#0D1015] px-3 py-2.5 text-left transition-colors hover:border-[#EDE8DC]/25"
        >
          <div className="flex items-center gap-2.5">
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4 text-[#E5AA56]" />
            ) : (
              <Maximize2 className="h-4 w-4 text-[#72B9B8]" />
            )}
            <div>
              <div className="text-xs font-medium text-[#EDE8DC]">Display Mode</div>
              <div className="text-[11px] text-[#A6A094]">Toggle borderless fullscreen view</div>
            </div>
          </div>
          <span className="rounded border border-white/15 bg-white/5 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#EDE8DC]">
            {isFullscreen ? 'EXIT FULL' : 'FULLSCREEN'}
          </span>
        </button>
      </div>

      {/* Camera Shake */}
      <div className="rounded border border-[#2B323F] bg-[#12161D]/90 p-3.5">
        <div className="font-mono text-[10px] font-semibold tracking-[0.18em] text-[#D98A2B] uppercase">
          Camera Impulse
        </div>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {(['off', 'subtle', 'standard'] as const).map((mode) => {
            const active = visualSettings.screenShake === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => handleShakeChange(mode)}
                className={`rounded border py-1.5 font-mono text-[11px] font-semibold uppercase transition-colors ${
                  active
                    ? 'border-[#D98A2B]/70 bg-[#D98A2B]/18 text-[#EDE8DC]'
                    : 'border-[#2B323F] bg-[#0D1015] text-[#A6A094] hover:text-[#EDE8DC]'
                }`}
              >
                {mode}
              </button>
            );
          })}
        </div>
      </div>

      {/* Accessibility & Instrumentation */}
      <div className="space-y-2 rounded border border-[#2B323F] bg-[#12161D]/90 p-3.5">
        <div className="font-mono text-[10px] font-semibold tracking-[0.18em] text-[#D98A2B] uppercase">
          Accessibility & Instrumentation
        </div>

        <ToggleRow
          label="High-Contrast Unit Rings"
          description="Warm ivory silhouette rings around hostile machines"
          enabled={visualSettings.highContrastUnits}
          onToggle={() => toggleFlag('highContrastUnits')}
        />
        <ToggleRow
          label="Reduced Motion"
          description="Minimizes screen shake, particle bursts, and UI motion"
          enabled={visualSettings.reducedMotion}
          onToggle={() => toggleFlag('reducedMotion')}
        />
        <ToggleRow
          label="Floating Damage Readouts"
          description="Numeric impact values above struck targets"
          enabled={visualSettings.showDamageNumbers}
          onToggle={() => toggleFlag('showDamageNumbers')}
        />
        <ToggleRow
          label="Fire-Control Lock Reticle"
          description="Amber targeting brackets on locked enemy"
          enabled={visualSettings.showTargetReticle}
          onToggle={() => toggleFlag('showTargetReticle')}
        />
        <ToggleRow
          label="Enemy Hull Gauges"
          description="Compact damage bars above injured hostiles"
          enabled={visualSettings.showEnemyHealthBars}
          onToggle={() => toggleFlag('showEnemyHealthBars')}
        />
      </div>
    </div>
  );
}
