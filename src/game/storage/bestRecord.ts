import { BEST_RECORD_STORAGE_KEY } from '../config/constants';
import type { PersonalBest } from '../types';

const DEFAULT_BEST: PersonalBest = {
  bestTimeSeconds: 0,
  bestKills: 0,
  bestLevel: 0,
  bestWave: 0,
  bestScore: 0,
};

export function loadPersonalBest(): PersonalBest {
  try {
    const raw = localStorage.getItem(BEST_RECORD_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_BEST };
    const parsed = JSON.parse(raw) as Partial<PersonalBest>;
    return {
      bestTimeSeconds: typeof parsed.bestTimeSeconds === 'number' ? parsed.bestTimeSeconds : 0,
      bestKills: typeof parsed.bestKills === 'number' ? parsed.bestKills : 0,
      bestLevel: typeof parsed.bestLevel === 'number' ? parsed.bestLevel : 0,
      bestWave: typeof parsed.bestWave === 'number' ? parsed.bestWave : 0,
      bestScore: typeof parsed.bestScore === 'number' ? parsed.bestScore : 0,
    };
  } catch {
    return { ...DEFAULT_BEST };
  }
}

export function updatePersonalBest(
  elapsedSeconds: number,
  kills: number,
  level: number,
  wave = 1,
  score = 0,
): {
  best: PersonalBest;
  isNewBestTime: boolean;
  isNewBestKills: boolean;
  isNewBestScore: boolean;
  isNewBestWave: boolean;
} {
  const prev = loadPersonalBest();
  const isNewBestTime = elapsedSeconds > 0 && elapsedSeconds > prev.bestTimeSeconds;
  const isNewBestKills = kills > 0 && kills > prev.bestKills;
  const isNewBestScore = score > 0 && score > prev.bestScore;
  const isNewBestWave = wave > 0 && wave > prev.bestWave;

  const next: PersonalBest = {
    bestTimeSeconds: Math.max(prev.bestTimeSeconds, Math.floor(elapsedSeconds)),
    bestKills: Math.max(prev.bestKills, kills),
    bestLevel: Math.max(prev.bestLevel, level),
    bestWave: Math.max(prev.bestWave, wave),
    bestScore: Math.max(prev.bestScore, Math.floor(score)),
  };

  try {
    localStorage.setItem(BEST_RECORD_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota or sandbox errors
  }

  return { best: next, isNewBestTime, isNewBestKills, isNewBestScore, isNewBestWave };
}
