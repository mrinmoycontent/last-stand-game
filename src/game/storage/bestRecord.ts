import { BEST_RECORD_STORAGE_KEY } from '../config/constants';
import type { PersonalBest } from '../types';

const DEFAULT_BEST: PersonalBest = {
  bestTimeSeconds: 0,
  bestKills: 0,
  bestLevel: 0,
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
    };
  } catch {
    return { ...DEFAULT_BEST };
  }
}

export function updatePersonalBest(
  elapsedSeconds: number,
  kills: number,
  level: number,
): { best: PersonalBest; isNewBestTime: boolean; isNewBestKills: boolean } {
  const prev = loadPersonalBest();
  const isNewBestTime = elapsedSeconds > 0 && elapsedSeconds > prev.bestTimeSeconds;
  const isNewBestKills = kills > 0 && kills > prev.bestKills;

  const next: PersonalBest = {
    bestTimeSeconds: Math.max(prev.bestTimeSeconds, Math.floor(elapsedSeconds)),
    bestKills: Math.max(prev.bestKills, kills),
    bestLevel: Math.max(prev.bestLevel, level),
  };

  try {
    localStorage.setItem(BEST_RECORD_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota or sandbox errors
  }

  return { best: next, isNewBestTime, isNewBestKills };
}
