import { AnimatePresence } from 'motion/react';
import type Phaser from 'phaser';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CampaignSelectModal } from './components/CampaignSelectModal';
import { CampaignVictoryModal } from './components/CampaignVictoryModal';
import { GameOverModal } from './components/GameOverModal';
import { HudOverlay } from './components/HudOverlay';
import { LevelUpModal } from './components/LevelUpModal';
import { MainMenu } from './components/MainMenu';
import { PauseModal } from './components/PauseModal';
import { StageBriefingModal } from './components/StageBriefingModal';
import { StageClearModal } from './components/StageClearModal';
import { soundEngine } from './game/audio/SoundEngine';
import { getXpRequiredForLevel } from './game/config/constants';
import { OPERATOR_BY_ID } from './game/config/operators';
import { createLastStandGame } from './game/createGame';
import { gameEvents } from './game/events/gameEvents';
import {
  ensureDesktopWindowFocus,
  getDesktopFullscreenState,
  toggleDesktopFullscreen,
} from './game/platform/desktopWindow';
import { loadAchievementStore } from './game/storage/achievements';
import { loadPersonalBest } from './game/storage/bestRecord';
import { loadCampaignProgress, resetCampaignProgress } from './game/storage/campaign';
import {
  loadPlayerProfile,
  saveEquippedCosmetics,
  savePlayerCallsign,
  saveSelectedOperator,
  saveTutorialDismissed,
} from './game/storage/profile';
import { loadVisualSettings, saveVisualSettings } from './game/storage/settings';
import type {
  AchievementId,
  AchievementStore,
  BestiaryId,
  CampaignProgressStore,
  ChassisSkinId,
  GameMode,
  GameScreen,
  HudAnnouncement,
  HudSnapshot,
  OperatorId,
  PersonalBest,
  PlayerProfile,
  ReactorEffectId,
  RunSummary,
  StageClearSummary,
  StageId,
  UpgradeChoice,
  UpgradeId,
  VisualSettings,
} from './game/types';

const IS_CRAZYGAMES_BUILD = import.meta.env.VITE_CRAZYGAMES === 'true';

const SCROLL_BLOCKED_PLAY_KEYS = new Set([
  'Space',
  ' ',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
]);

function isEditableEventTarget(target: EventTarget | null): boolean {
  const el = target instanceof Element ? target : document.activeElement;
  if (!el) return false;
  const tag = el.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    (el instanceof HTMLElement && el.isContentEditable)
  );
}

function createInitialHud(
  combatMode: VisualSettings['combatMode'],
  operatorId: OperatorId,
  gameMode: GameMode = 'endless',
): HudSnapshot {
  const op = OPERATOR_BY_ID[operatorId];
  return {
    gameMode,
    operatorId,
    hp: op.stats.hp,
    maxHp: op.stats.maxHp,
    xp: 0,
    xpToNext: getXpRequiredForLevel(1),
    level: 1,
    elapsedSeconds: 0,
    kills: 0,
    elitesDefeated: 0,
    wave: 1,
    combatMode,
    fireCooldownRatio: 0,
    abilityName: op.abilityName,
    abilityCooldownMs: 0,
    abilityMaxCooldownMs: op.abilityCooldownMs,
    abilityActiveMs: 0,
    abilityMaxActiveMs: op.abilityDurationMs,
    hasMoved: false,
    hasFired: false,
    hasCollectedXp: false,
    upgrades: {},
    boss: null,
    stageObjective: null,
  };
}

export default function App() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const engineReadyRef = useRef(false);
  const pendingStartRef = useRef(false);

  const [visualSettings, setVisualSettings] = useState<VisualSettings>(() => loadVisualSettings());
  const [profile, setProfile] = useState<PlayerProfile>(() => loadPlayerProfile());
  const [achievements, setAchievements] = useState<AchievementStore>(() => loadAchievementStore());
  const [campaign, setCampaign] = useState<CampaignProgressStore>(() => loadCampaignProgress());
  const [screen, setScreen] = useState<GameScreen>('MENU');
  const [selectedStageId, setSelectedStageId] = useState<StageId>(1);
  const [briefingPreserveBuild, setBriefingPreserveBuild] = useState(false);
  const [stageClearSummary, setStageClearSummary] = useState<StageClearSummary | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(() =>
    createInitialHud(loadVisualSettings().combatMode, loadPlayerProfile().selectedOperator),
  );
  const [announcement, setAnnouncement] = useState<HudAnnouncement | null>(null);
  const [achievementBanner, setAchievementBanner] = useState<AchievementId | null>(null);
  const [bestiaryBanner, setBestiaryBanner] = useState<BestiaryId | null>(null);
  const [levelChoices, setLevelChoices] = useState<UpgradeChoice[]>([]);
  const [levelUpNumber, setLevelUpNumber] = useState<number>(2);
  const [runSummary, setRunSummary] = useState<RunSummary | null>(null);
  const [best, setBest] = useState<PersonalBest>(() => loadPersonalBest());
  const [muted, setMuted] = useState<boolean>(() => soundEngine.isMuted());
  const [volume, setVolume] = useState<number>(() => soundEngine.getVolume());
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() => Boolean(document.fullscreenElement));
  const screenRef = useRef<GameScreen>(screen);

  useEffect(() => {
    screenRef.current = screen;
  }, [screen]);

  useEffect(() => {
    if (IS_CRAZYGAMES_BUILD) return;
    let active = true;
    void getDesktopFullscreenState().then((initial) => {
      if (active) setIsFullscreen(initial);
    });
    void ensureDesktopWindowFocus();

    const onFullscreenChange = () => {
      void getDesktopFullscreenState().then((next) => {
        if (active) setIsFullscreen(next);
      });
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => {
      active = false;
      document.removeEventListener('fullscreenchange', onFullscreenChange);
    };
  }, []);

  useEffect(() => {
    const suspendForBackground = () => {
      soundEngine.setVisibilitySuspended(true);
      if (screenRef.current === 'PLAYING') {
        gameEvents.emit('cmd:pause');
      }
    };

    const resumeIfVisible = () => {
      if (!document.hidden) {
        soundEngine.setVisibilitySuspended(false);
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        suspendForBackground();
      } else {
        resumeIfVisible();
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', suspendForBackground);
    window.addEventListener('blur', suspendForBackground);
    window.addEventListener('focus', resumeIfVisible);
    window.addEventListener('pointerdown', resumeIfVisible, { passive: true });

    if (document.hidden) {
      soundEngine.setVisibilitySuspended(true);
    }

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', suspendForBackground);
      window.removeEventListener('blur', suspendForBackground);
      window.removeEventListener('focus', resumeIfVisible);
      window.removeEventListener('pointerdown', resumeIfVisible);
    };
  }, []);

  useEffect(() => {
    if (!announcement) return;
    const timer = window.setTimeout(() => {
      setAnnouncement(null);
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [announcement]);

  useEffect(() => {
    if (!achievementBanner) return;
    const timer = window.setTimeout(() => {
      setAchievementBanner(null);
    }, 3600);
    return () => window.clearTimeout(timer);
  }, [achievementBanner]);

  useEffect(() => {
    if (!bestiaryBanner) return;
    const timer = window.setTimeout(() => {
      setBestiaryBanner(null);
    }, 3400);
    return () => window.clearTimeout(timer);
  }, [bestiaryBanner]);

  // Mount Phaser 3 engine once and subscribe to typed EventBus before boot
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    engineReadyRef.current = false;

    const unsubs = [
      gameEvents.on('game:ready', () => {
        engineReadyRef.current = true;
        if (pendingStartRef.current) {
          pendingStartRef.current = false;
          const p = loadPlayerProfile();
          setHud(createInitialHud(loadVisualSettings().combatMode, p.selectedOperator));
          setRunSummary(null);
          setAnnouncement(null);
          setScreen('PLAYING');
          gameEvents.emit('cmd:start');
        }
      }),
      gameEvents.on('game:menu', () => {
        setScreen('MENU');
        setAnnouncement(null);
        setAchievementBanner(null);
        setBest(loadPersonalBest());
        setAchievements(loadAchievementStore());
        setCampaign(loadCampaignProgress());
      }),
      gameEvents.on('game:hud', (snapshot) => {
        setHud(snapshot);
      }),
      gameEvents.on('game:announcement', (nextAnnouncement) => {
        setAnnouncement(nextAnnouncement);
      }),
      gameEvents.on('game:achievement', (achId) => {
        setAchievementBanner(achId);
        setAchievements(loadAchievementStore());
      }),
      gameEvents.on('game:bestiary-discovered', (bestiaryId) => {
        setBestiaryBanner(bestiaryId);
      }),
      gameEvents.on('game:paused', (snapshot) => {
        setHud(snapshot);
        setScreen('PAUSED');
      }),
      gameEvents.on('game:resumed', () => {
        setScreen('PLAYING');
      }),
      gameEvents.on('game:level-up', ({ level, choices }) => {
        setLevelUpNumber(level);
        setLevelChoices(choices);
        setScreen('LEVEL_UP');
      }),
      gameEvents.on('game:stage-clear', (summary) => {
        setStageClearSummary(summary);
        setAnnouncement(null);
        setCampaign(loadCampaignProgress());
        setAchievements(loadAchievementStore());
        setScreen('STAGE_CLEAR');
      }),
      gameEvents.on('game:campaign-victory', (summary) => {
        setRunSummary(summary);
        setAnnouncement(null);
        setCampaign(loadCampaignProgress());
        setBest(loadPersonalBest());
        setAchievements(loadAchievementStore());
        setScreen('CAMPAIGN_VICTORY');
      }),
      gameEvents.on('game:over', (summary) => {
        setRunSummary(summary);
        setAnnouncement(null);
        setBest(loadPersonalBest());
        setAchievements(loadAchievementStore());
        setScreen('GAME_OVER');
      }),
    ];

    const game = createLastStandGame(container);
    gameRef.current = game;

    const syncScale = () => {
      const rect = container.getBoundingClientRect();
      const w = Math.max(320, Math.floor(rect.width || window.innerWidth));
      const h = Math.max(240, Math.floor(rect.height || window.innerHeight));
      if (gameRef.current && (gameRef.current.scale.width !== w || gameRef.current.scale.height !== h)) {
        gameRef.current.scale.resize(w, h);
      }
    };

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            syncScale();
          })
        : null;
    resizeObserver?.observe(container);
    window.addEventListener('resize', syncScale);

    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener('resize', syncScale);
      engineReadyRef.current = false;
      pendingStartRef.current = false;
      for (const unsub of unsubs) {
        unsub();
      }
      if (gameRef.current) {
        gameRef.current.destroy(true);
        gameRef.current = null;
      }
    };
  }, []);

  const handleStartEndless = useCallback(() => {
    if (!engineReadyRef.current) {
      pendingStartRef.current = true;
      return;
    }
    setHud(createInitialHud(visualSettings.combatMode, profile.selectedOperator, 'endless'));
    setRunSummary(null);
    setStageClearSummary(null);
    setAnnouncement(null);
    setScreen('PLAYING');
    gameEvents.emit('cmd:start-endless');
  }, [visualSettings.combatMode, profile.selectedOperator]);

  const handleOpenCampaign = useCallback(() => {
    setCampaign(loadCampaignProgress());
    setScreen('STAGE_SELECT');
  }, []);

  const handleSelectCampaignStage = useCallback((stageId: StageId) => {
    setSelectedStageId(stageId);
    setBriefingPreserveBuild(false);
    setScreen('BRIEFING');
  }, []);

  const handleResetCampaign = useCallback(() => {
    setCampaign(resetCampaignProgress());
  }, []);

  const handleDeployBriefingStage = useCallback(() => {
    if (!engineReadyRef.current) return;
    setRunSummary(null);
    setAnnouncement(null);
    setScreen('PLAYING');
    if (briefingPreserveBuild) {
      setStageClearSummary(null);
      gameEvents.emit('cmd:next-stage');
    } else {
      setStageClearSummary(null);
      setHud(createInitialHud(visualSettings.combatMode, profile.selectedOperator, 'campaign'));
      gameEvents.emit('cmd:start-campaign', { stageId: selectedStageId, preserveBuild: false });
    }
  }, [briefingPreserveBuild, selectedStageId, visualSettings.combatMode, profile.selectedOperator]);

  const handleContinueFromStageClear = useCallback(() => {
    if (!stageClearSummary?.nextStage) return;
    soundEngine.playUiClick();
    setSelectedStageId(stageClearSummary.nextStage);
    setBriefingPreserveBuild(true);
    setScreen('BRIEFING');
  }, [stageClearSummary]);

  const handlePause = useCallback(() => {
    gameEvents.emit('cmd:pause');
  }, []);

  const handleResume = useCallback(() => {
    gameEvents.emit('cmd:resume');
  }, []);

  const handleRestart = useCallback(() => {
    setHud(createInitialHud(visualSettings.combatMode, profile.selectedOperator));
    setRunSummary(null);
    setAnnouncement(null);
    setScreen('PLAYING');
    gameEvents.emit('cmd:restart');
  }, [visualSettings.combatMode, profile.selectedOperator]);

  const handleMainMenu = useCallback(() => {
    gameEvents.emit('cmd:menu');
  }, []);

  const handleSelectUpgrade = useCallback((upgradeId: UpgradeId) => {
    gameEvents.emit('cmd:select-upgrade', upgradeId);
  }, []);

  const handleToggleMute = useCallback(() => {
    const nextMuted = soundEngine.toggleMuted();
    setMuted(nextMuted);
  }, []);

  const handleVolumeChange = useCallback((nextVolume: number) => {
    soundEngine.setVolume(nextVolume);
    setVolume(soundEngine.getVolume());
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    soundEngine.playUiClick();
    void toggleDesktopFullscreen()
      .then((nextState) => {
        setIsFullscreen(nextState);
      })
      .catch(() => {});
  }, []);

  const handleUpdateVisualSettings = useCallback((next: VisualSettings) => {
    setVisualSettings(next);
    saveVisualSettings(next);
    soundEngine.setMusicEnabled(next.musicEnabled);
    soundEngine.setVolumes({
      sfxVolume: next.sfxVolume,
      ambienceVolume: next.ambienceVolume,
      musicVolume: next.musicVolume,
    });
    gameEvents.emit('cmd:settings', next);
  }, []);

  const handleToggleCombatMode = useCallback(() => {
    soundEngine.playUiClick();
    setVisualSettings((prev) => {
      const next: VisualSettings = {
        ...prev,
        combatMode: prev.combatMode === 'manual' ? 'auto' : 'manual',
      };
      saveVisualSettings(next);
      gameEvents.emit('cmd:settings', next);
      return next;
    });
  }, []);

  const handleActivateAbility = useCallback(() => {
    gameEvents.emit('cmd:ability');
  }, []);

  const handleSaveCallsign = useCallback((raw: string) => {
    const updated = savePlayerCallsign(raw);
    setProfile(updated);
    gameEvents.emit('cmd:callsign', updated.callsign);
  }, []);

  const handleSelectOperator = useCallback((operatorId: OperatorId) => {
    const updated = saveSelectedOperator(operatorId);
    setProfile(updated);
    gameEvents.emit('cmd:operator', operatorId);
  }, []);

  const handleEquipCosmetics = useCallback(
    (chassisSkin: ChassisSkinId, reactorEffect: ReactorEffectId) => {
      const updated = saveEquippedCosmetics(chassisSkin, reactorEffect);
      setProfile(updated);
      gameEvents.emit('cmd:cosmetics', { chassisSkin, reactorEffect });
    },
    [],
  );

  const handleDismissTutorial = useCallback(() => {
    setProfile(saveTutorialDismissed(true));
  }, []);

  const handleResetTutorial = useCallback(() => {
    setProfile(saveTutorialDismissed(false));
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isEditableEventTarget(event.target)) return;

      if (
        screen === 'PLAYING' &&
        (SCROLL_BLOCKED_PLAY_KEYS.has(event.code) || SCROLL_BLOCKED_PLAY_KEYS.has(event.key))
      ) {
        event.preventDefault();
      }

      if (event.repeat) return;

      if (event.key === 'F11') {
        if (!IS_CRAZYGAMES_BUILD) {
          event.preventDefault();
          handleToggleFullscreen();
        }
        return;
      }

      if (screen === 'PLAYING' && (event.key === 'Escape' || event.key === 'p' || event.key === 'P')) {
        event.preventDefault();
        handlePause();
        return;
      }

      if (screen === 'PLAYING' && (event.key === 'e' || event.key === 'E' || event.key === 'Shift')) {
        event.preventDefault();
        handleActivateAbility();
        return;
      }

      if (screen === 'PAUSED' && (event.key === 'Escape' || event.key === 'p' || event.key === 'P')) {
        event.preventDefault();
        handleResume();
        return;
      }

      if (screen === 'LEVEL_UP') {
        if (event.key === '1' && levelChoices[0]) {
          event.preventDefault();
          handleSelectUpgrade(levelChoices[0].id);
        } else if (event.key === '2' && levelChoices[1]) {
          event.preventDefault();
          handleSelectUpgrade(levelChoices[1].id);
        } else if (event.key === '3' && levelChoices[2]) {
          event.preventDefault();
          handleSelectUpgrade(levelChoices[2].id);
        }
        return;
      }

      if (screen === 'GAME_OVER' && event.key === 'Enter') {
        event.preventDefault();
        handleRestart();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    screen,
    levelChoices,
    handlePause,
    handleResume,
    handleSelectUpgrade,
    handleActivateAbility,
    handleRestart,
    handleToggleFullscreen,
  ]);

  const showActiveHud = screen === 'PLAYING' || screen === 'LEVEL_UP' || screen === 'PAUSED';

  return (
    <div
      className={`fixed inset-0 overflow-hidden bg-[#0D0F13] ${
        visualSettings.reducedMotion ? 'reduced-motion' : ''
      }`}
    >
      {/* Responsive Full-Viewport Phaser 3 Game Canvas */}
      <div
        ref={containerRef}
        className="absolute inset-0 h-full w-full overflow-hidden"
        aria-label="Last Stand game arena"
      />

      {/* Restrained Atmospheric Noir Screen Vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-10 bg-radial from-transparent via-transparent to-[#06070A]/65"
      />

      {/* Gameplay HUD */}
      {showActiveHud && (
        <HudOverlay
          hud={hud}
          callsign={profile.callsign}
          announcement={announcement}
          achievementBanner={achievementBanner}
          bestiaryBanner={bestiaryBanner}
          showTutorial={screen === 'PLAYING' && !profile.tutorialDismissed}
          touchControlsMode={visualSettings.touchControls}
          muted={muted}
          onPause={handlePause}
          onToggleMute={handleToggleMute}
          onToggleCombatMode={handleToggleCombatMode}
          onActivateAbility={handleActivateAbility}
          onDismissTutorial={handleDismissTutorial}
        />
      )}

      {/* Main Menu Overlay */}
      {screen === 'MENU' && (
        <MainMenu
          best={best}
          profile={profile}
          achievements={achievements}
          campaign={campaign}
          muted={muted}
          volume={volume}
          isFullscreen={isFullscreen}
          visualSettings={visualSettings}
          onOpenCampaign={handleOpenCampaign}
          onPlayEndless={handleStartEndless}
          onSaveCallsign={handleSaveCallsign}
          onSelectOperator={handleSelectOperator}
          onEquipCosmetics={handleEquipCosmetics}
          onResetTutorial={handleResetTutorial}
          onToggleMute={handleToggleMute}
          onVolumeChange={handleVolumeChange}
          onToggleFullscreen={handleToggleFullscreen}
          onUpdateVisualSettings={handleUpdateVisualSettings}
        />
      )}

      {/* Campaign Stage Selection & Mission Briefing */}
      <AnimatePresence>
        {screen === 'STAGE_SELECT' && (
          <CampaignSelectModal
            key="campaign-select"
            campaign={campaign}
            activeOperator={OPERATOR_BY_ID[profile.selectedOperator]}
            onSelectStage={handleSelectCampaignStage}
            onResetProgress={handleResetCampaign}
            onClose={handleMainMenu}
          />
        )}

        {screen === 'BRIEFING' && (
          <StageBriefingModal
            key={`briefing-${selectedStageId}`}
            stageId={selectedStageId}
            operator={OPERATOR_BY_ID[profile.selectedOperator]}
            preserveBuild={briefingPreserveBuild}
            onDeploy={handleDeployBriefingStage}
            onBack={() => {
              soundEngine.playUiClick();
              if (briefingPreserveBuild && stageClearSummary) {
                setScreen('STAGE_CLEAR');
              } else {
                setScreen('STAGE_SELECT');
              }
            }}
          />
        )}

        {screen === 'STAGE_CLEAR' && stageClearSummary && (
          <StageClearModal
            key={`stage-clear-${stageClearSummary.completedStage}`}
            summary={stageClearSummary}
            onContinueNextStage={handleContinueFromStageClear}
            onMainMenu={handleMainMenu}
          />
        )}

        {screen === 'CAMPAIGN_VICTORY' && runSummary && (
          <CampaignVictoryModal
            key="campaign-victory"
            summary={runSummary}
            onRestartCampaign={() => {
              setSelectedStageId(1);
              setBriefingPreserveBuild(false);
              setScreen('BRIEFING');
            }}
            onStartEndless={handleStartEndless}
            onMainMenu={handleMainMenu}
          />
        )}
      </AnimatePresence>

      {/* Level-Up Equipment Module Selection Modal */}
      {screen === 'LEVEL_UP' && (
        <LevelUpModal
          level={levelUpNumber}
          choices={levelChoices}
          onSelect={handleSelectUpgrade}
        />
      )}

      {/* Pause & Settings Modal */}
      {screen === 'PAUSED' && (
        <PauseModal
          hud={hud}
          callsign={profile.callsign}
          muted={muted}
          volume={volume}
          isFullscreen={isFullscreen}
          visualSettings={visualSettings}
          onResume={handleResume}
          onRestart={handleRestart}
          onMainMenu={handleMainMenu}
          onToggleMute={handleToggleMute}
          onVolumeChange={handleVolumeChange}
          onToggleFullscreen={handleToggleFullscreen}
          onUpdateVisualSettings={handleUpdateVisualSettings}
          onReplayTutorial={handleResetTutorial}
        />
      )}

      {/* Mission Debrief Game Over Modal */}
      {screen === 'GAME_OVER' && runSummary && (
        <GameOverModal
          summary={runSummary}
          best={best}
          onRestart={handleRestart}
          onMainMenu={handleMainMenu}
        />
      )}
    </div>
  );
}
