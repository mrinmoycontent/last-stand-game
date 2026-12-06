import { BEST_RECORD_STORAGE_KEY } from '../config/constants';
import type { OperatorBestRecord, OperatorId, PersonalBest } from '../types';

const DEFAULT_BEST: PersonalBest = {
  bestTimeSeconds: 0,
  bestKills: 0,
  bestLevel: 0,
  bestWave: 0,
  bestScore: 0,
  byOperator: {},
};

const DEFAULT_OP_RECORD: OperatorBestRecord = {
  bestScore: 0,
  bestTimeSeconds: 0,
  bestKills: 0,
  bestLevel: 0,
  bestWave: 0,
  runsCompleted: 0,
};

function sanitizeOperatorRecord(raw: unknown): OperatorBestRecord {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_OP_RECORD };
  const r = raw as Partial<OperatorBestRecord>;
  return {
    bestScore: typeof r.bestScore === 'number' ? r.bestScore : 0,
    bestTimeSeconds: typeof r.bestTimeSeconds === 'number' ? r.bestTimeSeconds : 0,
    bestKills: typeof r.bestKills === 'number' ? r.bestKills : 0,
    bestLevel: typeof r.bestLevel === 'number' ? r.bestLevel : 0,
    bestWave: typeof r.bestWave === 'number' ? r.bestWave : 0,
    runsCompleted: typeof r.runsCompleted === 'number' ? r.runsCompleted : 0,
  };
}

export function loadPersonalBest(): PersonalBest {
  try {
    const raw = localStorage.getItem(BEST_RECORD_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_BEST, byOperator: {} };
    const parsed = JSON.parse(raw) as Partial<PersonalBest>;
    const byOperator: Partial<Record<OperatorId, OperatorBestRecord>> = {};
    if (parsed.byOperator && typeof parsed.byOperator === 'object') {
      const ops: OperatorId[] = ['vanguard', 'striker', 'engineer'];
      for (const op of ops) {
        if (parsed.byOperator[op]) {
          byOperator[op] = sanitizeOperatorRecord(parsed.byOperator[op]);
        }
      }
    }
    return {
      bestTimeSeconds: typeof parsed.bestTimeSeconds === 'number' ? parsed.bestTimeSeconds : 0,
      bestKills: typeof parsed.bestKills === 'number' ? parsed.bestKills : 0,
      bestLevel: typeof parsed.bestLevel === 'number' ? parsed.bestLevel : 0,
      bestWave: typeof parsed.bestWave === 'number' ? parsed.bestWave : 0,
      bestScore: typeof parsed.bestScore === 'number' ? parsed.bestScore : 0,
      byOperator,
    };
  } catch {
    return { ...DEFAULT_BEST, byOperator: {} };
  }
}

export function getOperatorBestRecord(best: PersonalBest, operatorId: OperatorId): OperatorBestRecord {
  return best.byOperator[operatorId] ?? { ...DEFAULT_OP_RECORD };
}

export function updatePersonalBest(
  elapsedSeconds: number,
  kills: number,
  level: number,
  wave = 1,
  score = 0,
  operatorId: OperatorId = 'vanguard',
): {
  best: PersonalBest;
  isNewBestTime: boolean;
  isNewBestKills: boolean;
  isNewBestScore: boolean;
  isNewBestWave: boolean;
  isNewOperatorBestScore: boolean;
} {
  const prev = loadPersonalBest();
  const isNewBestTime = elapsedSeconds > 0 && elapsedSeconds > prev.bestTimeSeconds;
  const isNewBestKills = kills > 0 && kills > prev.bestKills;
  const isNewBestScore = score > 0 && score > prev.bestScore;
  const isNewBestWave = wave > 0 && wave > prev.bestWave;

  const prevOp = getOperatorBestRecord(prev, operatorId);
  const isNewOperatorBestScore = score > 0 && score > prevOp.bestScore;

  const nextOp: OperatorBestRecord = {
    bestScore: Math.max(prevOp.bestScore, Math.floor(score)),
    bestTimeSeconds: Math.max(prevOp.bestTimeSeconds, Math.floor(elapsedSeconds)),
    bestKills: Math.max(prevOp.bestKills, kills),
    bestLevel: Math.max(prevOp.bestLevel, level),
    bestWave: Math.max(prevOp.bestWave, wave),
    runsCompleted: prevOp.runsCompleted + 1,
  };

  const next: PersonalBest = {
    bestTimeSeconds: Math.max(prev.bestTimeSeconds, Math.floor(elapsedSeconds)),
    bestKills: Math.max(prev.bestKills, kills),
    bestLevel: Math.max(prev.bestLevel, level),
    bestWave: Math.max(prev.bestWave, wave),
    bestScore: Math.max(prev.bestScore, Math.floor(score)),
    byOperator: {
      ...prev.byOperator,
      [operatorId]: nextOp,
    },
  };

  try {
    localStorage.setItem(BEST_RECORD_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota or sandbox errors
  }

  return {
    best: next,
    isNewBestTime,
    isNewBestKills,
    isNewBestScore,
    isNewBestWave,
    isNewOperatorBestScore,
  };
}
