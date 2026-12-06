import { ACHIEVEMENTS, getAchievementProgress } from '../config/achievements';
import type { AchievementId, AchievementStore, OperatorId } from '../types';

const ACHIEVEMENTS_STORAGE_KEY = 'last_stand_achievements_v1';

const DEFAULT_STORE: AchievementStore = {
  unlocked: {},
  totalKills: 0,
  totalElites: 0,
  totalRuns: 0,
  bestWave: 0,
  bestLevel: 0,
  bestTimeSeconds: 0,
  operatorsMastered: {},
};

export function loadAchievementStore(): AchievementStore {
  try {
    const raw = localStorage.getItem(ACHIEVEMENTS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STORE, unlocked: {}, operatorsMastered: {} };
    const parsed = JSON.parse(raw) as Partial<AchievementStore>;
    return {
      unlocked: parsed.unlocked && typeof parsed.unlocked === 'object' ? { ...parsed.unlocked } : {},
      totalKills: typeof parsed.totalKills === 'number' ? parsed.totalKills : 0,
      totalElites: typeof parsed.totalElites === 'number' ? parsed.totalElites : 0,
      totalRuns: typeof parsed.totalRuns === 'number' ? parsed.totalRuns : 0,
      bestWave: typeof parsed.bestWave === 'number' ? parsed.bestWave : 0,
      bestLevel: typeof parsed.bestLevel === 'number' ? parsed.bestLevel : 0,
      bestTimeSeconds: typeof parsed.bestTimeSeconds === 'number' ? parsed.bestTimeSeconds : 0,
      operatorsMastered:
        parsed.operatorsMastered && typeof parsed.operatorsMastered === 'object'
          ? { ...parsed.operatorsMastered }
          : {},
    };
  } catch {
    return { ...DEFAULT_STORE, unlocked: {}, operatorsMastered: {} };
  }
}

function saveAchievementStore(store: AchievementStore): void {
  try {
    localStorage.setItem(ACHIEVEMENTS_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota or sandbox errors
  }
}

function evaluateNewUnlocks(store: AchievementStore): AchievementId[] {
  const newlyUnlocked: AchievementId[] = [];
  const timestamp = new Date().toISOString();

  for (const def of ACHIEVEMENTS) {
    if (store.unlocked[def.id]) continue;
    const progress = getAchievementProgress(def.id, store);
    if (progress >= def.target) {
      store.unlocked[def.id] = timestamp;
      newlyUnlocked.push(def.id);
    }
  }

  return newlyUnlocked;
}

/** Updates incremental achievement milestones during active gameplay. */
export function recordLiveAchievementProgress(params: {
  killsDelta?: number;
  elitesDelta?: number;
  wave?: number;
  level?: number;
  elapsedSeconds?: number;
  runStarted?: boolean;
}): { store: AchievementStore; newlyUnlocked: AchievementId[] } {
  const store = loadAchievementStore();

  if (params.runStarted) {
    store.totalRuns += 1;
  }
  if (params.killsDelta && params.killsDelta > 0) {
    store.totalKills += params.killsDelta;
  }
  if (params.elitesDelta && params.elitesDelta > 0) {
    store.totalElites += params.elitesDelta;
  }
  if (typeof params.wave === 'number') {
    store.bestWave = Math.max(store.bestWave, params.wave);
  }
  if (typeof params.level === 'number') {
    store.bestLevel = Math.max(store.bestLevel, params.level);
  }
  if (typeof params.elapsedSeconds === 'number') {
    store.bestTimeSeconds = Math.max(store.bestTimeSeconds, Math.floor(params.elapsedSeconds));
  }

  const newlyUnlocked = evaluateNewUnlocks(store);
  saveAchievementStore(store);
  return { store, newlyUnlocked };
}

/** Records run completion (including operator mastery) and checks final unlocks. */
export function recordRunCompletionAchievements(params: {
  operatorId: OperatorId;
  wave: number;
  level: number;
  elapsedSeconds: number;
}): { store: AchievementStore; newlyUnlocked: AchievementId[] } {
  const store = loadAchievementStore();
  store.operatorsMastered[params.operatorId] = true;
  store.bestWave = Math.max(store.bestWave, params.wave);
  store.bestLevel = Math.max(store.bestLevel, params.level);
  store.bestTimeSeconds = Math.max(store.bestTimeSeconds, Math.floor(params.elapsedSeconds));

  const newlyUnlocked = evaluateNewUnlocks(store);
  saveAchievementStore(store);
  return { store, newlyUnlocked };
}
