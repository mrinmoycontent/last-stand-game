import type { CampaignProgressStore, StageId } from '../types';

const CAMPAIGN_STORAGE_KEY = 'last_stand_campaign_v1';

function createDefaultCampaignStore(): CampaignProgressStore {
  return {
    highestUnlockedStage: 1,
    completedStages: [],
    campaignCompletions: 0,
    bestStageScores: {},
  };
}

function isValidStageId(value: unknown): value is StageId {
  return value === 1 || value === 2 || value === 3 || value === 4;
}

/** Loads locally persisted 4-stage campaign progression. */
export function loadCampaignProgress(): CampaignProgressStore {
  const fallback = createDefaultCampaignStore();
  try {
    const raw = localStorage.getItem(CAMPAIGN_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<CampaignProgressStore>;

    const completed: StageId[] = Array.isArray(parsed.completedStages)
      ? Array.from(new Set(parsed.completedStages.filter(isValidStageId))).sort()
      : [];

    const maxCompleted = completed.length > 0 ? Math.max(...completed) : 0;
    const derivedUnlocked = Math.min(4, maxCompleted + 1) as StageId;
    const storedUnlocked = isValidStageId(parsed.highestUnlockedStage)
      ? parsed.highestUnlockedStage
      : 1;
    const highestUnlockedStage = Math.max(derivedUnlocked, storedUnlocked) as StageId;

    const bestStageScores: Partial<Record<StageId, number>> = {};
    if (parsed.bestStageScores && typeof parsed.bestStageScores === 'object') {
      for (const stage of [1, 2, 3, 4] as StageId[]) {
        const val = parsed.bestStageScores[stage];
        if (typeof val === 'number' && val >= 0) {
          bestStageScores[stage] = Math.floor(val);
        }
      }
    }

    return {
      highestUnlockedStage,
      completedStages: completed,
      campaignCompletions:
        typeof parsed.campaignCompletions === 'number' && parsed.campaignCompletions >= 0
          ? Math.floor(parsed.campaignCompletions)
          : 0,
      bestStageScores,
    };
  } catch {
    return fallback;
  }
}

export function saveCampaignProgress(store: CampaignProgressStore): void {
  try {
    localStorage.setItem(CAMPAIGN_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage errors in sandboxed contexts
  }
}

/** Marks a campaign stage completed, unlocks the next stage, and records best stage score. */
export function recordStageCompletion(
  stageId: StageId,
  score: number,
): {
  store: CampaignProgressStore;
  unlockedNextStage: boolean;
} {
  const store = loadCampaignProgress();
  const prevHighest = store.highestUnlockedStage;

  if (!store.completedStages.includes(stageId)) {
    store.completedStages.push(stageId);
    store.completedStages.sort();
  }

  if (stageId < 4 && store.highestUnlockedStage <= stageId) {
    store.highestUnlockedStage = (stageId + 1) as StageId;
  }

  if (stageId === 4) {
    store.campaignCompletions += 1;
  }

  const prevBest = store.bestStageScores[stageId] ?? 0;
  if (score > prevBest) {
    store.bestStageScores[stageId] = Math.floor(score);
  }

  saveCampaignProgress(store);
  return {
    store,
    unlockedNextStage: store.highestUnlockedStage > prevHighest,
  };
}

/** Resets campaign progression back to Stage 01 when the player restarts campaign progress. */
export function resetCampaignProgress(): CampaignProgressStore {
  const fresh = createDefaultCampaignStore();
  saveCampaignProgress(fresh);
  return fresh;
}
