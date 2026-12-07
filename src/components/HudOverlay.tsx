import { Award, CheckCircle2, Crosshair, Pause, Radar, ShieldAlert, Volume2, VolumeX, X, Zap } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { ACHIEVEMENT_BY_ID } from '../game/config/achievements';
import { BESTIARY_ENTRIES } from '../game/config/bestiary';
import { OPERATOR_BY_ID } from '../game/config/operators';
import { gameEvents } from '../game/events/gameEvents';
import type { AchievementId, BestiaryId, HudAnnouncement, HudSnapshot, TouchControlsMode } from '../game/types';
import { formatDuration } from '../game/utils/format';

interface HudOverlayProps {
  hud: HudSnapshot;
  callsign: string;
  announcement: HudAnnouncement | null;
  achievementBanner: AchievementId | null;
  bestiaryBanner: BestiaryId | null;
  showTutorial: boolean;
  touchControlsMode: TouchControlsMode;
  muted: boolean;
  onPause: () => void;
  onToggleMute: () => void;
  onToggleCombatMode: () => void;
  onActivateAbility: () => void;
  onDismissTutorial: () => void;
}

const ANNOUNCEMENT_TONES: Record<HudAnnouncement['tone'], string> = {
  amber: 'border-[#D98A2B]/70 bg-[#18140E]/90 text-[#E5AA56]',
  teal: 'border-[#4D9A9B]/70 bg-[#0F1719]/90 text-[#72B9B8]',
  violet: 'border-[#8B64C7]/70 bg-[#15111D]/90 text-[#E9DDF8]',
  crimson: 'border-[#C24B45]/80 bg-[#1B1011]/90 text-[#F3D4CC]',
};

export function HudOverlay({
  hud,
  callsign,
  announcement,
  achievementBanner,
  bestiaryBanner,
  showTutorial,
  touchControlsMode,
  muted,
  onPause,
  onToggleMute,
  onToggleCombatMode,
  onActivateAbility,
  onDismissTutorial,
}: HudOverlayProps) {
  const hpRatio = hud.maxHp > 0 ? Math.max(0, Math.min(1, hud.hp / hud.maxHp)) : 0;
  const xpRatio = hud.xpToNext > 0 ? Math.max(0, Math.min(1, hud.xp / hud.xpToNext)) : 0;
  const lowHp = hpRatio <= 0.3;

  const op = OPERATOR_BY_ID[hud.operatorId];
  const abilityReady = hud.abilityCooldownMs <= 0;
  const abilityActive = hud.abilityActiveMs > 0;
  const abilityProgress = abilityActive
    ? Math.max(0, Math.min(1, hud.abilityActiveMs / Math.max(1, hud.abilityMaxActiveMs)))
    : abilityReady
      ? 1
      : 1 - Math.max(0, Math.min(1, hud.abilityCooldownMs / Math.max(1, hud.abilityMaxCooldownMs)));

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

  const [isTouchDevice, setIsTouchDevice] = useState(false);
  useEffect(() => {
    const checkTouch = () => {
      const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
      const smallViewport = window.innerWidth <= 820 && ('ontouchstart' in window || navigator.maxTouchPoints > 0);
      setIsTouchDevice(coarse || smallViewport);
    };
    checkTouch();
    window.addEventListener('resize', checkTouch);
    return () => window.removeEventListener('resize', checkTouch);
  }, []);

  const showTouchPads =
    touchControlsMode === 'always' || (touchControlsMode === 'auto' && isTouchDevice);

  const tutorialComplete = hud.hasMoved && hud.hasFired && hud.hasCollectedXp;
  useEffect(() => {
    if (!showTutorial || !tutorialComplete) return;
    const timer = window.setTimeout(() => {
      onDismissTutorial();
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [showTutorial, tutorialComplete, onDismissTutorial]);

  const movePadRef = useRef<HTMLDivElement | null>(null);
  const firePadRef = useRef<HTMLDivElement | null>(null);
  const [moveKnob, setMoveKnob] = useState({ x: 0, y: 0 });
  const [fireKnob, setFireKnob] = useState({ x: 0, y: 0, active: false });

  const updateTouchMove = (clientX: number, clientY: number) => {
    const el = movePadRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy) || 1;
    const clamped = Math.min(dist, maxR);
    const nx = (dx / dist) * (clamped / maxR);
    const ny = (dy / dist) * (clamped / maxR);
    setMoveKnob({ x: (dx / dist) * clamped, y: (dy / dist) * clamped });
    gameEvents.emit('cmd:touch-move', { x: nx, y: ny });
  };

  const resetTouchMove = () => {
    setMoveKnob({ x: 0, y: 0 });
    gameEvents.emit('cmd:touch-move', { x: 0, y: 0 });
  };

  const updateTouchFire = (clientX: number, clientY: number) => {
    const el = firePadRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxR);
    const angle = dist > 6 ? Math.atan2(dy, dx) : undefined;
    setFireKnob({
      x: dist > 0 ? (dx / dist) * clamped : 0,
      y: dist > 0 ? (dy / dist) * clamped : 0,
      active: true,
    });
    gameEvents.emit('cmd:touch-fire', { active: true, angle });
  };

  const resetTouchFire = () => {
    setFireKnob({ x: 0, y: 0, active: false });
    gameEvents.emit('cmd:touch-fire', { active: false });
  };

  useEffect(() => {
    const resetVisualKnobs = () => {
      setMoveKnob({ x: 0, y: 0 });
      setFireKnob({ x: 0, y: 0, active: false });
    };
    const unsubs = [
      gameEvents.on('game:paused', resetVisualKnobs),
      gameEvents.on('game:level-up', resetVisualKnobs),
      gameEvents.on('game:stage-clear', resetVisualKnobs),
      gameEvents.on('game:campaign-victory', resetVisualKnobs),
      gameEvents.on('game:over', resetVisualKnobs),
      gameEvents.on('game:menu', resetVisualKnobs),
    ];
    return () => {
      for (const unsub of unsubs) unsub();
    };
  }, []);

  const achievementDef = achievementBanner ? ACHIEVEMENT_BY_ID[achievementBanner] : null;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between overflow-hidden">
      {/* Top Tactical Instrumentation Strip */}
      <div className="flex w-full flex-col items-center">
        <header className="flex w-full flex-wrap items-start justify-between gap-2 px-3 pt-3 sm:flex-nowrap sm:gap-3 sm:px-6 sm:pt-4">
          {/* Left: Operator Callsign, Unit & Hull Integrity */}
          <div
            className={`irn-bezel order-1 w-[178px] max-w-[52vw] rounded border px-2.5 py-2 backdrop-blur-md transition-colors sm:w-68 sm:px-3.5 sm:py-2.5 ${
              lowHp ? 'border-[#C24B45]/75' : 'border-[#2B323F]'
            }`}
          >
            <div className="mb-1 flex items-center justify-between gap-2 border-b border-white/8 pb-1 font-mono text-[10px]">
              <span className="truncate font-semibold tracking-wider text-[#D98A2B] uppercase">
                {callsign} · {op.name}
              </span>
              <span className="shrink-0 text-[#AD8AE4] tabular-nums">
                LVL {String(hud.level).padStart(2, '0')}
              </span>
            </div>

            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold tracking-wider text-[#EDE8DC] uppercase">
                {lowHp ? (
                  <ShieldAlert className="h-3 w-3 animate-pulse text-[#C24B45]" />
                ) : (
                  <span className="h-1.5 w-1.5 rounded-xs" style={{ backgroundColor: op.accentHex }} />
                )}
                <span>{lowHp ? 'Critical' : 'Hull'}</span>
              </span>
              <span
                className={`font-mono text-[11px] font-semibold tabular-nums sm:text-xs ${
                  lowHp ? 'text-[#E5AA56]' : 'text-[#EDE8DC]'
                }`}
              >
                {hud.hp}
                <span className="text-[#A6A094]">/{hud.maxHp}</span>
              </span>
            </div>

            <div className="relative h-2 w-full overflow-hidden rounded-xs border border-white/10 bg-[#0B0D11]">
              <div
                className="absolute inset-y-0 left-0 bg-[#D98A2B]/65 transition-[width] duration-500 ease-out"
                style={{ width: `${trailHpRatio * 100}%` }}
              />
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
          <div className="irn-bezel relative order-3 flex w-full items-center justify-center gap-3 rounded border border-[#2B323F] px-3 py-1.5 text-center backdrop-blur-md sm:order-2 sm:w-auto sm:flex-col sm:gap-0 sm:px-5 sm:py-2">
            <div className="absolute inset-x-3 top-0 h-0.5 bg-[#D98A2B]/75" />
            <div className="font-mono text-base font-bold tracking-tight text-[#EDE8DC] tabular-nums sm:text-2xl">
              {formatDuration(hud.elapsedSeconds)}
            </div>
            <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-wider uppercase tabular-nums sm:mt-0.5 sm:text-[11px]">
              <span className="text-[#D98A2B]">Wave {String(hud.wave).padStart(2, '0')}</span>
              <span aria-hidden="true" className="text-[#2B323F]">
                |
              </span>
              <span className="text-[#EDE8DC]">{hud.kills} Defeated</span>
            </div>
          </div>

          {/* Right: Combat Mode Live Switcher & System Controls */}
          <div
            className="pointer-events-auto order-2 flex items-center gap-1.5 sm:order-3 sm:gap-2"
            onMouseDown={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleCombatMode();
              }}
              title="Switch Manual / Auto-Fire mode live"
              aria-label={`Combat mode: ${hud.combatMode}. Click to switch.`}
              className={`irn-bezel flex h-9 items-center gap-1.5 rounded border px-2 font-mono text-[10px] font-semibold tracking-wider uppercase backdrop-blur-md transition-colors sm:h-10 sm:gap-2 sm:px-3 sm:text-[11px] ${
                hud.combatMode === 'manual'
                  ? 'border-[#D98A2B]/65 text-[#E5AA56] hover:border-[#E5AA56]'
                  : 'border-[#4D9A9B]/65 text-[#72B9B8] hover:border-[#72B9B8]'
              }`}
            >
              <Crosshair className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">
                {hud.combatMode === 'manual' ? 'Manual' : 'Auto-Fire'}
              </span>
              <span className="sm:hidden">{hud.combatMode === 'manual' ? 'MAN' : 'AUTO'}</span>
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  hud.fireCooldownRatio > 0.1 ? 'bg-[#D98A2B]/50' : 'bg-[#EDE8DC]'
                }`}
              />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              title={muted ? 'Unmute audio' : 'Mute audio'}
              className="flex h-9 w-9 items-center justify-center rounded border border-[#2B323F] bg-[#12151B]/90 text-[#EDE8DC] backdrop-blur-md transition-colors hover:border-[#EDE8DC]/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D98A2B] sm:h-10 sm:w-10"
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
              className="flex h-9 w-9 items-center justify-center rounded border border-[#2B323F] bg-[#12151B]/90 text-[#EDE8DC] backdrop-blur-md transition-colors hover:border-[#D98A2B]/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D98A2B] sm:h-10 sm:w-10"
            >
              <Pause className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Explicit Campaign Stage Objective Strip */}
        {hud.stageObjective && (
          <div className="mx-auto mt-1.5 w-full max-w-md rounded border border-[#2B323F] bg-[#0D1016]/90 px-3 py-1.5 backdrop-blur-md">
            <div className="flex items-center justify-between gap-2 font-mono text-[10px] font-semibold tracking-wider uppercase">
              <span className="truncate text-[#EDE8DC]">
                {hud.stageObjective.stageCode} · {hud.stageObjective.stageName}
              </span>
              <span className="shrink-0 text-[#E5AA56]">{hud.stageObjective.phaseLabel}</span>
            </div>
            <div className="mt-0.5 flex items-center justify-between gap-2 text-[10px]">
              <span className="truncate text-[#A6A094]">
                OBJ: <span className="text-[#72B9B8]">{hud.stageObjective.objectiveDetail}</span>
              </span>
              <span className="shrink-0 font-mono text-[#A6A094] tabular-nums">
                {Math.round(hud.stageObjective.progressRatio * 100)}%
              </span>
            </div>
            <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-[#1C212B]">
              <div
                className="h-full bg-linear-to-r from-[#4D9A9B] via-[#D98A2B] to-[#E5AA56] transition-[width] duration-200"
                style={{ width: `${Math.round(hud.stageObjective.progressRatio * 100)}%` }}
              />
            </div>
          </div>
        )}

        {/* Reactor Warden Dedicated Boss Health Bar */}
        <AnimatePresence>
          {hud.boss && (
            <motion.div
              key="boss-hud-bar"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="mx-auto mt-2 w-full max-w-lg rounded border border-[#C24B45]/75 bg-[#120D10]/92 px-3.5 py-2 shadow-xl backdrop-blur-md"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      hud.boss.phase === 2 ? 'animate-pulse bg-[#C24B45]' : 'bg-[#D98A2B]'
                    }`}
                  />
                  <span className="font-display text-sm font-bold tracking-[0.12em] text-[#EDE8DC] uppercase">
                    {hud.boss.name}
                  </span>
                  <span className="hidden font-mono text-[10px] tracking-wider text-[#A6A094] uppercase sm:inline">
                    // {hud.boss.title}
                  </span>
                </div>
                <div className="flex items-center gap-2 font-mono text-[10px] font-semibold tabular-nums">
                  <span
                    className={`rounded border px-1.5 py-0.5 ${
                      hud.boss.phase === 2
                        ? 'border-[#C24B45]/80 bg-[#C24B45]/25 text-[#F3D4CC]'
                        : 'border-[#D98A2B]/65 bg-[#D98A2B]/15 text-[#E5AA56]'
                    }`}
                  >
                    PHASE {hud.boss.phase}
                  </span>
                  <span className="text-[#EDE8DC]">
                    {hud.boss.hp}/{hud.boss.maxHp}
                  </span>
                </div>
              </div>
              <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-xs border border-[#2B323F] bg-[#08090C] p-0.5">
                <div
                  className={`h-full rounded-xs transition-[width] duration-150 ${
                    hud.boss.phase === 2
                      ? 'bg-linear-to-r from-[#8E2E2B] via-[#C24B45] to-[#E5AA56]'
                      : 'bg-linear-to-r from-[#B86E1D] to-[#C24B45]'
                  }`}
                  style={{
                    width: `${Math.max(0, Math.min(100, (hud.boss.hp / Math.max(1, hud.boss.maxHp)) * 100))}%`,
                  }}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Wave / Milestone / Ability Announcement Toast */}
        <AnimatePresence>
          {announcement && (
            <motion.div
              key={announcement.id}
              initial={{ opacity: 0, y: -10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.96 }}
              transition={{ duration: 0.22 }}
              className={`mt-2 rounded border px-4 py-1.5 text-center shadow-lg backdrop-blur-md ${ANNOUNCEMENT_TONES[announcement.tone]}`}
            >
              <div className="font-mono text-xs font-bold tracking-[0.18em] uppercase">
                {announcement.title}
              </div>
              <div className="font-mono text-[10px] text-[#EDE8DC]/85">{announcement.subtitle}</div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bestiary Discovery Toast */}
        <AnimatePresence>
          {bestiaryBanner && BESTIARY_ENTRIES[bestiaryBanner] && (
            <motion.div
              key={`bestiary-${bestiaryBanner}`}
              initial={{ opacity: 0, y: -8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.96 }}
              transition={{ duration: 0.22 }}
              className="mt-2 inline-flex items-center gap-2.5 rounded border border-[#4D9A9B]/80 bg-[#0E1719]/95 px-4 py-1.5 shadow-xl backdrop-blur-md"
            >
              <Radar className="h-4 w-4 text-[#72B9B8]" />
              <div className="text-left">
                <div className="font-mono text-[10px] font-bold tracking-[0.16em] text-[#72B9B8] uppercase">
                  Threat Cataloged: {BESTIARY_ENTRIES[bestiaryBanner].name}
                </div>
                <div className="font-mono text-[10px] text-[#EDE8DC]/80">
                  Bestiary dossier unlocked · Check Pause or Menu
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Achievement Medal Unlocked Toast */}
        <AnimatePresence>
          {achievementDef && (
            <motion.div
              key={`ach-${achievementDef.id}`}
              initial={{ opacity: 0, y: -8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.96 }}
              transition={{ duration: 0.22 }}
              className="mt-2 inline-flex items-center gap-2.5 rounded border border-[#D98A2B]/80 bg-[#18140E]/95 px-4 py-1.5 shadow-xl backdrop-blur-md"
            >
              <Award className="h-4 w-4 text-[#E5AA56]" />
              <div className="text-left">
                <div className="font-mono text-[10px] font-bold tracking-[0.16em] text-[#E5AA56] uppercase">
                  Medal Unlocked: {achievementDef.title}
                </div>
                {achievementDef.rewardLabel && (
                  <div className="font-mono text-[10px] text-[#EDE8DC]/80">
                    {achievementDef.rewardLabel}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Region: Tutorial, Ability Cooldown Control, Touch Controls & XP Bar */}
      <div className="flex flex-col gap-2 px-3 pb-3 sm:px-6 sm:pb-4">
        <AnimatePresence>
          {showTutorial && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.2 }}
              onMouseDown={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
              className="pointer-events-auto mx-auto flex w-full max-w-2xl flex-wrap items-center justify-between gap-3 rounded border border-[#4D9A9B]/55 bg-[#10141B]/92 px-3.5 py-2 shadow-xl backdrop-blur-md"
            >
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px]">
                <span className="font-mono text-[10px] font-bold tracking-wider text-[#D98A2B] uppercase">
                  Field Guide:
                </span>

                <span
                  className={`inline-flex items-center gap-1.5 font-mono ${
                    hud.hasMoved ? 'text-[#72B9B8] line-through opacity-75' : 'text-[#EDE8DC]'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Move (WASD / Arrows)</span>
                </span>

                <span
                  className={`inline-flex items-center gap-1.5 font-mono ${
                    hud.hasFired ? 'text-[#72B9B8] line-through opacity-75' : 'text-[#EDE8DC]'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>
                    {hud.combatMode === 'manual' ? 'Aim & Fire (LMB / Space)' : 'Auto-Fire Active'}
                  </span>
                </span>

                <span
                  className={`inline-flex items-center gap-1.5 font-mono ${
                    hud.hasCollectedXp ? 'text-[#AD8AE4] line-through opacity-75' : 'text-[#EDE8DC]'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Collect Violet XP</span>
                </span>
              </div>

              <button
                type="button"
                onClick={onDismissTutorial}
                className="inline-flex items-center gap-1 rounded border border-[#2B323F] bg-[#0D0F13] px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wider text-[#A6A094] uppercase transition-colors hover:border-[#EDE8DC]/40 hover:text-[#EDE8DC]"
              >
                <span>Skip</span>
                <X className="h-3 w-3" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Compact Touch Controls (when enabled) */}
        {showTouchPads && (
          <div
            className="flex items-end justify-between px-1 pb-1"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div
              ref={movePadRef}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.currentTarget.setPointerCapture(e.pointerId);
                updateTouchMove(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (e.buttons === 0 && e.pressure === 0) return;
                updateTouchMove(e.clientX, e.clientY);
              }}
              onPointerUp={() => resetTouchMove()}
              onPointerCancel={() => resetTouchMove()}
              className="pointer-events-auto relative flex h-24 w-24 touch-none items-center justify-center rounded-full border border-[#4D9A9B]/45 bg-[#10141B]/70 backdrop-blur-sm"
              aria-label="Touch movement pad"
            >
              <span className="font-mono text-[9px] tracking-widest text-[#A6A094] uppercase">
                Move
              </span>
              <div
                className="pointer-events-none absolute h-9 w-9 rounded-full border border-[#72B9B8]/80 bg-[#4D9A9B]/35"
                style={{ transform: `translate(${moveKnob.x}px, ${moveKnob.y}px)` }}
              />
            </div>

            {hud.combatMode === 'manual' ? (
              <div
                ref={firePadRef}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  updateTouchFire(e.clientX, e.clientY);
                }}
                onPointerMove={(e) => {
                  if (!fireKnob.active) return;
                  updateTouchFire(e.clientX, e.clientY);
                }}
                onPointerUp={() => resetTouchFire()}
                onPointerCancel={() => resetTouchFire()}
                className={`pointer-events-auto relative flex h-24 w-24 touch-none items-center justify-center rounded-full border backdrop-blur-sm ${
                  fireKnob.active
                    ? 'border-[#E5AA56] bg-[#D98A2B]/30'
                    : 'border-[#D98A2B]/55 bg-[#10141B]/70'
                }`}
                aria-label="Touch aim and fire pad"
              >
                <span className="font-mono text-[9px] font-semibold tracking-widest text-[#E5AA56] uppercase">
                  Aim/Fire
                </span>
                <div
                  className="pointer-events-none absolute h-9 w-9 rounded-full border border-[#E5AA56] bg-[#D98A2B]/40"
                  style={{ transform: `translate(${fireKnob.x}px, ${fireKnob.y}px)` }}
                />
              </div>
            ) : (
              <div className="rounded border border-[#4D9A9B]/40 bg-[#10141B]/75 px-3 py-2 font-mono text-[10px] tracking-wider text-[#72B9B8] uppercase">
                Auto-Fire Active
              </div>
            )}
          </div>
        )}

        {/* Bottom Operator Ability Cooldown + Reactor XP Bar Row */}
        <footer className="flex w-full flex-col gap-2 sm:flex-row sm:items-stretch">
          {/* Operator Special Ability Control & Cooldown Gauge */}
          <button
            type="button"
            disabled={!abilityReady}
            onMouseDown={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.currentTarget.blur();
              onActivateAbility();
            }}
            aria-label={`${hud.abilityName} ability (${
              abilityActive
                ? 'Active'
                : abilityReady
                  ? 'Ready'
                  : `${(hud.abilityCooldownMs / 1000).toFixed(1)}s cooldown`
            })`}
            className={`irn-bezel pointer-events-auto relative flex w-full shrink-0 flex-col justify-between overflow-hidden rounded border px-3 py-2 text-left backdrop-blur-md transition-colors sm:w-56 ${
              abilityActive
                ? 'border-[#E5AA56] shadow-[0_0_18px_rgba(217,138,43,0.3)]'
                : abilityReady
                  ? 'border-[#4D9A9B]/75 hover:border-[#EDE8DC]/60'
                  : 'border-[#2B323F] opacity-85'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[#EDE8DC] uppercase">
                <Zap className="h-3.5 w-3.5" style={{ color: op.accentHex }} />
                <span>{hud.abilityName}</span>
              </span>
              <span
                className={`font-mono text-[10px] font-bold tabular-nums uppercase ${
                  abilityActive
                    ? 'text-[#E5AA56]'
                    : abilityReady
                      ? 'text-[#72B9B8]'
                      : 'text-[#A6A094]'
                }`}
              >
                {abilityActive
                  ? `ACTIVE ${(hud.abilityActiveMs / 1000).toFixed(1)}s`
                  : abilityReady
                    ? 'READY [SHIFT/E]'
                    : `${(hud.abilityCooldownMs / 1000).toFixed(1)}s`}
              </span>
            </div>

            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-xs bg-[#0B0D11]">
              <div
                className="h-full transition-[width] duration-100 ease-linear"
                style={{
                  width: `${abilityProgress * 100}%`,
                  backgroundColor: abilityActive ? '#E5AA56' : op.accentHex,
                }}
              />
            </div>
          </button>

          {/* Controlled-Violet Reactor Charge Bar */}
          <div className="irn-bezel flex-1 rounded border border-[#2B323F] px-3.5 py-2 backdrop-blur-md">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2.5">
                <span className="rounded border border-[#8B64C7]/50 bg-[#8B64C7]/20 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#E9DDF8] tabular-nums">
                  CORE LVL {String(hud.level).padStart(2, '0')}
                </span>
                <span className="hidden font-mono text-[10px] tracking-[0.16em] text-[#A6A094] uppercase md:inline">
                  Containment Shard Charge ({Math.round(xpRatio * 100)}%)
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
    </div>
  );
}
