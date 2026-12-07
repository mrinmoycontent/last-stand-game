import {
  Award,
  BookOpen,
  Edit3,
  Infinity as InfinityIcon,
  Info,
  Map,
  Play,
  Radar,
  Shield,
  SlidersHorizontal,
  UserCheck,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { soundEngine } from '../game/audio/SoundEngine';
import { ACHIEVEMENTS } from '../game/config/achievements';
import { BESTIARY_ORDER } from '../game/config/bestiary';
import { getChassisSkinById, getReactorEffectById } from '../game/config/cosmetics';
import { OPERATOR_BY_ID } from '../game/config/operators';
import { loadBestiary } from '../game/storage/bestiary';
import { sanitizeCallsign } from '../game/storage/profile';
import type {
  AchievementStore,
  CampaignProgressStore,
  ChassisSkinId,
  OperatorId,
  PersonalBest,
  PlayerProfile,
  ReactorEffectId,
  VisualSettings,
} from '../game/types';
import { formatDuration } from '../game/utils/format';
import { AchievementsModal } from './AchievementsModal';
import { BestiaryModal } from './BestiaryModal';
import { CreditsModal, GAME_VERSION } from './CreditsModal';
import { FieldManualModal } from './FieldManualModal';
import { OperatorPreviewSvg } from './OperatorPreviewSvg';
import { OperatorSelectModal } from './OperatorSelectModal';
import { SettingsPanel } from './SettingsPanel';

interface MainMenuProps {
  best: PersonalBest;
  profile: PlayerProfile;
  achievements: AchievementStore;
  campaign: CampaignProgressStore;
  muted: boolean;
  volume: number;
  isFullscreen: boolean;
  visualSettings: VisualSettings;
  onOpenCampaign: () => void;
  onPlayEndless: () => void;
  onSaveCallsign: (raw: string) => void;
  onSelectOperator: (id: OperatorId) => void;
  onEquipCosmetics: (chassis: ChassisSkinId, reactor: ReactorEffectId) => void;
  onResetTutorial: () => void;
  onToggleMute: () => void;
  onVolumeChange: (nextVolume: number) => void;
  onToggleFullscreen: () => void;
  onUpdateVisualSettings: (next: VisualSettings) => void;
}

type ActiveSubModal =
  | 'none'
  | 'operators'
  | 'bestiary'
  | 'achievements'
  | 'settings'
  | 'howto'
  | 'callsign'
  | 'credits';

export function MainMenu({
  best,
  profile,
  achievements,
  campaign,
  muted,
  volume,
  isFullscreen,
  visualSettings,
  onOpenCampaign,
  onPlayEndless,
  onSaveCallsign,
  onSelectOperator,
  onEquipCosmetics,
  onResetTutorial,
  onToggleMute,
  onVolumeChange,
  onToggleFullscreen,
  onUpdateVisualSettings,
}: MainMenuProps) {
  const [subModal, setSubModal] = useState<ActiveSubModal>('none');
  const [pendingModeAfterCallsign, setPendingModeAfterCallsign] = useState<'none' | 'campaign' | 'endless'>('none');
  const [callsignDraft, setCallsignDraft] = useState(profile.callsign);
  const [reactorReady, setReactorReady] = useState(false);
  const hasRecord = best.bestTimeSeconds > 0 || best.bestKills > 0 || best.bestScore > 0;

  const activeOp = OPERATOR_BY_ID[profile.selectedOperator];
  const activeChassis = getChassisSkinById(profile.chassisSkin);
  const activeReactor = getReactorEffectById(profile.reactorEffect);
  const unlockedMedals = ACHIEVEMENTS.filter((a) => Boolean(achievements.unlocked[a.id])).length;
  const bestiaryStore = loadBestiary();
  const discoveredBestiary = BESTIARY_ORDER.filter(
    (id) => Boolean(bestiaryStore.entries[id]?.discovered),
  ).length;

  useEffect(() => {
    const timer = window.setTimeout(() => setReactorReady(true), 220);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    setCallsignDraft(profile.callsign);
  }, [profile.callsign]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;
      if (subModal !== 'none') {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          soundEngine.playUiClick();
          setPendingModeAfterCallsign('none');
          setSubModal('none');
        }
        return;
      }
      if (event.key === 'Enter') {
        event.preventDefault();
        if (!profile.callsignConfigured) {
          setPendingModeAfterCallsign('campaign');
          openModal('callsign');
        } else {
          onOpenCampaign();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [subModal, profile.callsignConfigured, onOpenCampaign]);

  const openModal = (target: ActiveSubModal) => {
    soundEngine.unlock();
    soundEngine.playUiClick();
    if (target === 'callsign') {
      setCallsignDraft(profile.callsignConfigured ? profile.callsign : '');
    }
    setSubModal(target);
  };

  const handleCampaignClick = () => {
    if (!profile.callsignConfigured) {
      setPendingModeAfterCallsign('campaign');
      openModal('callsign');
      return;
    }
    onOpenCampaign();
  };

  const handleEndlessClick = () => {
    if (!profile.callsignConfigured) {
      setPendingModeAfterCallsign('endless');
      openModal('callsign');
      return;
    }
    onPlayEndless();
  };

  const handleSubmitCallsign = (event: React.FormEvent) => {
    event.preventDefault();
    soundEngine.unlock();
    soundEngine.playUiClick();
    onSaveCallsign(callsignDraft);
    const nextAction = pendingModeAfterCallsign;
    setPendingModeAfterCallsign('none');
    setSubModal('none');
    if (nextAction === 'campaign') {
      onOpenCampaign();
    } else if (nextAction === 'endless') {
      onPlayEndless();
    }
  };

  const previewCallsign = sanitizeCallsign(callsignDraft);

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-between overflow-y-auto bg-radial from-[#0D0F13]/40 via-[#0D0F13]/78 to-[#07080B]/96 p-5 sm:p-8 lg:p-10">
      <div className="irn-blueprint-grid pointer-events-none fixed inset-0 opacity-70" />
      <div className="irn-film-grain pointer-events-none fixed inset-0 opacity-60" />

      {/* Top Facility Telemetry & Operator Callsign Header */}
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-3">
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

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setPendingModeAfterCallsign('none');
              openModal('callsign');
            }}
            title="Edit Operator Callsign"
            className="inline-flex h-10 items-center gap-2 rounded border border-[#2B323F] bg-[#12151B]/90 px-3.5 font-mono text-xs font-medium text-[#EDE8DC] backdrop-blur-md transition-colors hover:border-[#D98A2B]/65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D98A2B]"
          >
            <UserCheck className="h-3.5 w-3.5 text-[#D98A2B]" />
            <span className="text-[#A6A094]">OP:</span>
            <span className="font-semibold text-[#EDE8DC]">{profile.callsign}</span>
            <Edit3 className="h-3 w-3 text-[#A6A094]" />
          </button>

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
            <span className="hidden whitespace-nowrap sm:inline">
              {muted ? 'AUDIO OFF' : 'AUDIO ON'}
            </span>
          </button>
        </div>
      </header>

      {/* Main Architectural Split Layout */}
      <main className="relative z-10 mx-auto my-auto grid w-full max-w-6xl grid-cols-1 items-center gap-8 py-4 lg:grid-cols-12 lg:gap-12">
        {/* Left: Branding, Operator Card, Navigation & Service Record */}
        <motion.section
          initial={{ opacity: 0, x: -14 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="flex flex-col items-start text-left lg:col-span-7"
        >
          <div className="flex items-center gap-3.5">
            <OperatorPreviewSvg
              operatorId={activeOp.id}
              accentHex={activeReactor.previewHex}
              chassisTintHex={activeChassis.tintNum ? activeChassis.previewHex : undefined}
              className="h-12 w-12 shrink-0"
            />
            <div>
              <div className="font-mono text-[11px] font-semibold tracking-[0.24em] text-[#D98A2B] uppercase">
                Automated Defence Protocol
              </div>
              <div className="font-mono text-[11px] tracking-[0.14em] text-[#A6A094]">
                UNIT: {activeOp.name.toUpperCase()} ·{' '}
                {visualSettings.combatMode === 'manual' ? 'MANUAL FIRE' : 'AUTO-FIRE'}
              </div>
            </div>
          </div>

          <h1 className="mt-4 font-display text-6xl font-extrabold tracking-[0.04em] text-[#EDE8DC] uppercase sm:text-7xl lg:text-8xl">
            LAST STAND
          </h1>

          <div className="mt-2.5 flex w-full max-w-md items-center gap-3">
            <div className="h-0.5 w-14 bg-[#D98A2B]" />
            <div className="h-px flex-1 bg-[#2B323F]" />
            <span className="font-mono text-[10px] tracking-[0.2em] text-[#72B9B8] uppercase">
              {reactorReady ? 'CORE ONLINE' : 'IGNITION...'}
            </span>
          </div>

          <p className="mt-3.5 max-w-lg text-sm leading-relaxed text-[#A6A094] sm:text-base">
            Deploy Vanguard, Striker, or Engineer onto the sub-level reactor deck. Harvest violet
            shards, unlock chassis cosmetics, and endure escalating waves.
          </p>

          {/* Primary & Secondary Action Hierarchy */}
          <div className="mt-6 flex w-full max-w-md flex-col gap-2.5">
            <button
              type="button"
              onClick={handleCampaignClick}
              className="group relative flex h-13 w-full items-center justify-between overflow-hidden rounded border border-[#E5AA56]/60 bg-linear-to-r from-[#D98A2B] to-[#B86E1D] px-6 font-display text-xl font-bold tracking-[0.08em] text-[#0D0F13] uppercase shadow-[0_10px_32px_-8px_rgba(217,138,43,0.45)] transition-all duration-150 hover:from-[#E5AA56] hover:to-[#D98A2B] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EDE8DC]"
            >
              <span className="flex items-center gap-3">
                <Map className="h-5 w-5" />
                <span>Campaign ({campaign.completedStages.length}/4 Stages)</span>
              </span>
              <span className="rounded border border-[#0D0F13]/30 bg-[#0D0F13]/15 px-2.5 py-0.5 font-mono text-xs font-semibold">
                ENTER
              </span>
            </button>

            <button
              type="button"
              onClick={handleEndlessClick}
              className="flex h-11 w-full items-center justify-between rounded border border-[#4D9A9B]/60 bg-[#10181B]/95 px-5 font-display text-base font-bold tracking-[0.08em] text-[#EDE8DC] uppercase transition-colors hover:border-[#72B9B8] hover:bg-[#162226]"
            >
              <span className="flex items-center gap-2.5">
                <InfinityIcon className="h-4 w-4 text-[#72B9B8]" />
                <span>Endless Survival</span>
              </span>
              <span className="flex items-center gap-1.5 font-mono text-[10px] tracking-wider text-[#72B9B8]">
                <Play className="h-3 w-3 fill-current" />
                <span>DEPLOY</span>
              </span>
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => openModal('operators')}
                className="inline-flex h-11 items-center justify-center gap-2 rounded border border-[#2B323F] bg-[#14171D]/92 px-3 font-mono text-xs font-semibold tracking-wider text-[#EDE8DC] uppercase transition-colors hover:border-[#4D9A9B]/65 hover:bg-[#1A1F28]"
              >
                <Shield className="h-4 w-4 text-[#4D9A9B]" />
                <span>Operators ({activeOp.name})</span>
              </button>

              <button
                type="button"
                onClick={() => openModal('achievements')}
                className="inline-flex h-11 items-center justify-center gap-2 rounded border border-[#2B323F] bg-[#14171D]/92 px-3 font-mono text-xs font-semibold tracking-wider text-[#EDE8DC] uppercase transition-colors hover:border-[#8B64C7]/65 hover:bg-[#1A1F28]"
              >
                <Award className="h-4 w-4 text-[#AD8AE4]" />
                <span>Medals ({unlockedMedals}/{ACHIEVEMENTS.length})</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => openModal('bestiary')}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded border border-[#2B323F] bg-[#14171D]/92 px-2.5 font-mono text-[11px] font-semibold tracking-wider text-[#EDE8DC] uppercase transition-colors hover:border-[#C24B45]/65 hover:bg-[#1A1F28]"
              >
                <Radar className="h-3.5 w-3.5 text-[#C24B45]" />
                <span>Bestiary ({discoveredBestiary}/{BESTIARY_ORDER.length})</span>
              </button>

              <button
                type="button"
                onClick={() => openModal('howto')}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded border border-[#2B323F] bg-[#14171D]/92 px-2.5 font-mono text-[11px] font-semibold tracking-wider text-[#EDE8DC] uppercase transition-colors hover:border-[#4D9A9B]/65 hover:bg-[#1A1F28]"
              >
                <BookOpen className="h-3.5 w-3.5 text-[#72B9B8]" />
                <span>Guide</span>
              </button>

              <button
                type="button"
                onClick={() => openModal('settings')}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded border border-[#2B323F] bg-[#14171D]/92 px-2.5 font-mono text-[11px] font-semibold tracking-wider text-[#EDE8DC] uppercase transition-colors hover:border-[#D98A2B]/65 hover:bg-[#1A1F28]"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#E5AA56]" />
                <span>Settings</span>
              </button>
            </div>
          </div>

          {/* Service Record Telemetry Strip */}
          {hasRecord && (
            <div className="mt-5 grid w-full max-w-md grid-cols-2 gap-2 sm:grid-cols-4">
              <div className="irn-bezel rounded border border-[#2B323F] px-3 py-2">
                <div className="font-mono text-[10px] tracking-wider text-[#A6A094] uppercase">
                  Best Score
                </div>
                <div className="mt-0.5 font-mono text-base font-semibold text-[#E5AA56] tabular-nums">
                  {best.bestScore.toLocaleString()}
                </div>
              </div>

              <div className="irn-bezel rounded border border-[#2B323F] px-3 py-2">
                <div className="font-mono text-[10px] tracking-wider text-[#A6A094] uppercase">
                  Best Hold
                </div>
                <div className="mt-0.5 font-mono text-base font-semibold text-[#EDE8DC] tabular-nums">
                  {formatDuration(best.bestTimeSeconds)}
                </div>
              </div>

              <div className="irn-bezel rounded border border-[#2B323F] px-3 py-2">
                <div className="font-mono text-[10px] tracking-wider text-[#A6A094] uppercase">
                  Defeated
                </div>
                <div className="mt-0.5 font-mono text-base font-semibold text-[#EDE8DC] tabular-nums">
                  {best.bestKills}
                </div>
              </div>

              <div className="irn-bezel rounded border border-[#2B323F] px-3 py-2">
                <div className="font-mono text-[10px] tracking-wider text-[#A6A094] uppercase">
                  Peak Lvl
                </div>
                <div className="mt-0.5 font-mono text-base font-semibold text-[#AD8AE4] tabular-nums">
                  {best.bestLevel}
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
            <div className="irn-hazard-stripe absolute inset-x-0 top-0 h-2 border-b border-[#2B323F]" />
            <div className="absolute top-4 left-4 font-mono text-[10px] tracking-widest text-[#A6A094]">
              RX-09 // {activeOp.codename}
            </div>
            <div className="absolute top-4 right-4 font-mono text-[10px] tracking-widest text-[#72B9B8]">
              {reactorReady ? 'ARMED' : 'BOOT'}
            </div>

            <div className="animate-reactor-pulse absolute h-52 w-52 rounded-full bg-radial from-[#4D9A9B]/22 via-[#D98A2B]/10 to-transparent blur-xl" />

            <svg width="290" height="290" viewBox="0 0 290 290" className="relative">
              <circle cx="145" cy="145" r="128" fill="none" stroke="#2B323F" strokeWidth="1.5" />
              <circle
                cx="145"
                cy="145"
                r="116"
                fill="none"
                stroke={activeOp.accentHex}
                strokeOpacity="0.35"
                strokeWidth="1"
                strokeDasharray="12 8"
              />

              <g className="origin-center animate-turbine-cw" style={{ transformOrigin: '145px 145px' }}>
                {Array.from({ length: 12 }).map((_, idx) => (
                  <rect
                    key={idx}
                    x="143"
                    y="32"
                    width="4"
                    height="14"
                    rx="1"
                    fill={idx % 3 === 0 ? activeOp.accentHex : '#37404D'}
                    transform={`rotate(${idx * 30} 145 145)`}
                  />
                ))}
              </g>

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
                {Array.from({ length: 6 }).map((_, idx) => (
                  <polygon
                    key={idx}
                    points="145,86 151,116 141,116"
                    fill="#232A35"
                    stroke={activeOp.accentHex}
                    strokeOpacity="0.55"
                    strokeWidth="1"
                    transform={`rotate(${idx * 60} 145 145)`}
                  />
                ))}
              </g>

              <polygon
                points="145,109 170,120 181,145 170,170 145,181 120,170 109,145 120,120"
                fill="#181D25"
                stroke={activeOp.accentHex}
                strokeWidth="2"
              />
              <circle cx="145" cy="145" r="16" fill="#0D0F13" stroke="#D98A2B" strokeWidth="1.6" />
              <circle
                cx="145"
                cy="145"
                r={reactorReady ? 7 : 3}
                fill="#EDE8DC"
                className="transition-all duration-700"
              />
            </svg>

            <div className="absolute inset-x-4 bottom-3 flex items-center justify-between border-t border-[#2B323F] pt-2 font-mono text-[10px] tracking-wider text-[#A6A094]">
              <span>SKILL: {activeOp.abilityName.toUpperCase()}</span>
              <span className="text-[#D98A2B]">THREAT: IMMINENT</span>
            </div>
          </div>
        </motion.aside>
      </main>

      {/* Bottom Controls & Version/Credits Strip */}
      <footer className="relative z-10 mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 border-t border-[#2B323F]/80 pt-4 text-xs text-[#A6A094]">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <span className="inline-flex items-center gap-2">
            <kbd className="rounded border border-[#2B323F] bg-[#14171D] px-2 py-0.5 font-mono text-[11px] font-medium text-[#EDE8DC]">
              WASD / Arrows
            </kbd>
            <span>Move</span>
          </span>
          <span className="inline-flex items-center gap-2">
            <kbd className="rounded border border-[#2B323F] bg-[#14171D] px-2 py-0.5 font-mono text-[11px] font-medium text-[#72B9B8]">
              LMB / Space
            </kbd>
            <span>Fire</span>
          </span>
          <span className="inline-flex items-center gap-2">
            <kbd className="rounded border border-[#2B323F] bg-[#14171D] px-2 py-0.5 font-mono text-[11px] font-medium text-[#E5AA56]">
              Shift / E / RMB
            </kbd>
            <span>Special Ability</span>
          </span>
        </div>

        <button
          type="button"
          onClick={() => openModal('credits')}
          className="inline-flex items-center gap-1.5 rounded border border-[#2B323F] bg-[#12151B] px-2.5 py-1 font-mono text-[10px] tracking-wider text-[#A6A094] uppercase transition-colors hover:border-[#EDE8DC]/40 hover:text-[#EDE8DC]"
        >
          <Info className="h-3 w-3 text-[#72B9B8]" />
          <span>{GAME_VERSION} // Credits</span>
        </button>
      </footer>

      {/* Sub-Modals */}
      <AnimatePresence>
        {subModal === 'operators' && (
          <OperatorSelectModal
            key="operators-modal"
            selectedOperator={profile.selectedOperator}
            chassisSkin={profile.chassisSkin}
            reactorEffect={profile.reactorEffect}
            best={best}
            achievements={achievements}
            onSelectOperator={onSelectOperator}
            onEquipCosmetics={onEquipCosmetics}
            onDeploy={() => {
              setSubModal('none');
              handleCampaignClick();
            }}
            onClose={() => openModal('none')}
          />
        )}

        {subModal === 'bestiary' && (
          <BestiaryModal key="bestiary-modal" onClose={() => openModal('none')} />
        )}

        {subModal === 'achievements' && (
          <AchievementsModal
            key="achievements-modal"
            store={achievements}
            chassisSkin={profile.chassisSkin}
            reactorEffect={profile.reactorEffect}
            onEquipCosmetics={onEquipCosmetics}
            onClose={() => openModal('none')}
          />
        )}

        {subModal === 'credits' && (
          <CreditsModal key="credits-modal" onClose={() => openModal('none')} />
        )}

        {subModal === 'callsign' && (
          <motion.div
            key="callsign-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => {
              setPendingModeAfterCallsign('none');
              setSubModal('none');
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#06070A]/86 p-4 backdrop-blur-sm"
          >
            <motion.form
              onSubmit={handleSubmitCallsign}
              role="dialog"
              aria-modal="true"
              aria-labelledby="callsign-modal-title"
              initial={{ opacity: 0, scale: 0.97, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              onClick={(e) => e.stopPropagation()}
              className="irn-plate relative w-full max-w-md rounded-lg border border-[#2B323F] p-6"
            >
              <div className="irn-hazard-stripe absolute inset-x-0 top-0 h-1.5 border-b border-[#2B323F]" />

              <div className="mt-1 flex items-start justify-between gap-4">
                <div>
                  <div className="font-mono text-[10px] font-semibold tracking-[0.2em] text-[#D98A2B] uppercase">
                    Operator Registration
                  </div>
                  <h2
                    id="callsign-modal-title"
                    className="mt-0.5 font-display text-3xl font-bold tracking-wide text-[#EDE8DC] uppercase"
                  >
                    Enter Callsign
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPendingModeAfterCallsign('none');
                    openModal('none');
                  }}
                  aria-label="Close callsign dialog"
                  className="flex h-9 w-9 items-center justify-center rounded border border-[#2B323F] bg-[#0D0F13] text-[#A6A094] transition-colors hover:border-[#EDE8DC]/40 hover:text-[#EDE8DC]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-[#A6A094]">
                Set your local defence unit callsign for HUD telemetry and mission debrief records.
                Leave blank to deploy as <strong className="font-mono text-[#EDE8DC]">RECRUIT</strong>.
              </p>

              <div className="mt-4">
                <label
                  htmlFor="callsign-input"
                  className="mb-1.5 block font-mono text-[10px] font-semibold tracking-wider text-[#A6A094] uppercase"
                >
                  Operator Callsign (Max 14 chars)
                </label>
                <input
                  id="callsign-input"
                  type="text"
                  autoFocus
                  maxLength={14}
                  value={callsignDraft}
                  onChange={(e) => setCallsignDraft(e.target.value)}
                  placeholder="RECRUIT"
                  className="h-11 w-full rounded border border-[#2B323F] bg-[#0B0D11] px-3.5 font-mono text-sm font-semibold tracking-wider text-[#EDE8DC] uppercase placeholder:text-[#A6A094]/50 focus:border-[#D98A2B] focus:outline-none"
                />
                <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] text-[#A6A094]">
                  <span>Saved locally on this device</span>
                  <span>
                    Active ID: <strong className="text-[#72B9B8]">{previewCallsign}</strong>
                  </span>
                </div>
              </div>

              <div className="mt-5 flex gap-2.5">
                <button
                  type="submit"
                  className="inline-flex h-10 flex-1 items-center justify-center rounded border border-[#E5AA56]/60 bg-[#D98A2B] font-display text-base font-bold tracking-wider text-[#0D0F13] uppercase transition-colors hover:bg-[#E5AA56]"
                >
                  {pendingModeAfterCallsign !== 'none' ? 'Confirm & Continue' : 'Save Callsign'}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}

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
          <FieldManualModal
            key="howto-modal"
            onClose={() => openModal('none')}
            onReplayTutorial={() => {
              soundEngine.playUiClick();
              onResetTutorial();
              setSubModal('none');
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
