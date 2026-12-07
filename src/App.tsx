import type Phaser from 'phaser';
import { useCallback, useEffect, useRef, useState } from 'react';
import { GameOverModal } from './components/GameOverModal';
import { HudOverlay } from './components/HudOverlay';
import { LevelUpModal } from './components/LevelUpModal';
import { MainMenu } from './components/MainMenu';
import { PauseModal } from './components/PauseModal';
import { soundEngine } from './game/audio/SoundEngine';
import { getXpRequiredForLevel } from './game/config/constants';
import { OPERATOR_BY_ID } from './game/config/operators';
import { createLastStandGame } from './game/createGame';
import { gameEvents } from './game/events/gameEvents';
import { loadAchievementStore } from './game/storage/achievements';
import { loadPersonalBest } from './game/storage/bestRecord';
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
  ChassisSkinId,
  GameScreen,
  HudAnnouncement,
  HudSnapshot,
  OperatorId,
  PersonalBest,
  PlayerProfile,
  ReactorEffectId,
  RunSummary,
  UpgradeChoice,
  UpgradeId,
  VisualSettings,
} from './game/types';

function createInitialHud(
  combatMode: VisualSettings['combatMode'],
  operatorId: OperatorId,
): HudSnapshot {
  const op = OPERATOR_BY_ID[operatorId];
  return {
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
  const [screen, setScreen] = useState<GameScreen>('MENU');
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

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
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

  const handleStart = useCallback(() => {
    if (!engineReadyRef.current) {
      pendingStartRef.current = true;
      return;
    }
    setHud(createInitialHud(visualSettings.combatMode, profile.selectedOperator));
    setRunSummary(null);
    setAnnouncement(null);
    setScreen('PLAYING');
    gameEvents.emit('cmd:start');
  }, [visualSettings.combatMode, profile.selectedOperator]);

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
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      void document.exitFullscreen?.().catch(() => {});
    }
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
      if (event.repeat) return;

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
    handleStart,
    handleRestart,
  ]);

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
      {screen !== 'MENU' && (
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
          muted={muted}
          volume={volume}
          isFullscreen={isFullscreen}
          visualSettings={visualSettings}
          onPlay={handleStart}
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
