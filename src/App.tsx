import type Phaser from 'phaser';
import { useCallback, useEffect, useRef, useState } from 'react';
import { GameOverModal } from './components/GameOverModal';
import { HudOverlay } from './components/HudOverlay';
import { LevelUpModal } from './components/LevelUpModal';
import { MainMenu } from './components/MainMenu';
import { PauseModal } from './components/PauseModal';
import { soundEngine } from './game/audio/SoundEngine';
import { getXpRequiredForLevel, INITIAL_PLAYER_STATS } from './game/config/constants';
import { createLastStandGame } from './game/createGame';
import { gameEvents } from './game/events/gameEvents';
import { loadPersonalBest } from './game/storage/bestRecord';
import type {
  GameScreen,
  HudSnapshot,
  PersonalBest,
  RunSummary,
  UpgradeChoice,
  UpgradeId,
} from './game/types';

const INITIAL_HUD: HudSnapshot = {
  hp: INITIAL_PLAYER_STATS.hp,
  maxHp: INITIAL_PLAYER_STATS.maxHp,
  xp: 0,
  xpToNext: getXpRequiredForLevel(1),
  level: 1,
  elapsedSeconds: 0,
  kills: 0,
  wave: 1,
  upgrades: {},
};

export default function App() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const engineReadyRef = useRef(false);
  const pendingStartRef = useRef(false);
  const [screen, setScreen] = useState<GameScreen>('MENU');
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [levelChoices, setLevelChoices] = useState<UpgradeChoice[]>([]);
  const [levelUpNumber, setLevelUpNumber] = useState<number>(2);
  const [runSummary, setRunSummary] = useState<RunSummary | null>(null);
  const [best, setBest] = useState<PersonalBest>(() => loadPersonalBest());
  const [muted, setMuted] = useState<boolean>(() => soundEngine.isMuted());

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
          setHud(INITIAL_HUD);
          setRunSummary(null);
          setScreen('PLAYING');
          gameEvents.emit('cmd:start');
        }
      }),
      gameEvents.on('game:menu', () => {
        setScreen('MENU');
        setBest(loadPersonalBest());
      }),
      gameEvents.on('game:hud', (snapshot) => {
        setHud(snapshot);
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
        setBest(loadPersonalBest());
        setScreen('GAME_OVER');
      }),
    ];

    const game = createLastStandGame(container);
    gameRef.current = game;

    return () => {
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
    setHud(INITIAL_HUD);
    setRunSummary(null);
    setScreen('PLAYING');
    gameEvents.emit('cmd:start');
  }, []);

  const handlePause = useCallback(() => {
    gameEvents.emit('cmd:pause');
  }, []);

  const handleResume = useCallback(() => {
    gameEvents.emit('cmd:resume');
  }, []);

  const handleRestart = useCallback(() => {
    setHud(INITIAL_HUD);
    setRunSummary(null);
    setScreen('PLAYING');
    gameEvents.emit('cmd:restart');
  }, []);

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

  // Global keyboard shortcuts for crisp arcade flow
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;

      if (screen === 'PLAYING' && (event.key === 'Escape' || event.key === 'p' || event.key === 'P')) {
        event.preventDefault();
        handlePause();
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

      if (screen === 'MENU' && event.key === 'Enter') {
        event.preventDefault();
        handleStart();
        return;
      }

      if (screen === 'GAME_OVER' && event.key === 'Enter') {
        event.preventDefault();
        handleRestart();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, levelChoices, handlePause, handleResume, handleSelectUpgrade, handleStart, handleRestart]);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#111317]">
      {/* Responsive Full-Viewport Phaser 3 Game Canvas */}
      <div
        ref={containerRef}
        className="h-full w-full"
        aria-label="Last Stand game arena"
      />

      {/* Gameplay HUD */}
      {screen !== 'MENU' && (
        <HudOverlay
          hud={hud}
          muted={muted}
          onPause={handlePause}
          onToggleMute={handleToggleMute}
        />
      )}

      {/* Main Menu Overlay */}
      {screen === 'MENU' && (
        <MainMenu
          best={best}
          muted={muted}
          onPlay={handleStart}
          onToggleMute={handleToggleMute}
        />
      )}

      {/* Level-Up Upgrade Selection Modal */}
      {screen === 'LEVEL_UP' && (
        <LevelUpModal
          level={levelUpNumber}
          choices={levelChoices}
          onSelect={handleSelectUpgrade}
        />
      )}

      {/* Pause Modal */}
      {screen === 'PAUSED' && (
        <PauseModal
          hud={hud}
          muted={muted}
          onResume={handleResume}
          onRestart={handleRestart}
          onMainMenu={handleMainMenu}
          onToggleMute={handleToggleMute}
        />
      )}

      {/* Game Over Debrief Modal */}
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
