import { BESTIARY_ORDER } from '../config/bestiary';
import type { BestiaryId, BestiaryRecord, BestiaryStore } from '../types';

const BESTIARY_STORAGE_KEY = 'last_stand_bestiary_v1';

function createEmptyStore(): BestiaryStore {
  const entries = {} as Record<BestiaryId, BestiaryRecord>;
  for (const id of BESTIARY_ORDER) {
    entries[id] = {
      discovered: false,
      encounters: 0,
      defeats: 0,
    };
  }
  return { entries };
}

/** Loads locally persisted Threat Intelligence / Bestiary discovery and defeat telemetry. */
export function loadBestiary(): BestiaryStore {
  const fallback = createEmptyStore();
  try {
    const raw = localStorage.getItem(BESTIARY_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<BestiaryStore>;
    if (!parsed.entries) return fallback;

    for (const id of BESTIARY_ORDER) {
      const incoming = parsed.entries[id];
      if (!incoming) continue;
      fallback.entries[id] = {
        discovered: Boolean(incoming.discovered),
        firstEncounteredAt:
          typeof incoming.firstEncounteredAt === 'string'
            ? incoming.firstEncounteredAt
            : undefined,
        encounters:
          typeof incoming.encounters === 'number' && incoming.encounters >= 0
            ? Math.floor(incoming.encounters)
            : 0,
        defeats:
          typeof incoming.defeats === 'number' && incoming.defeats >= 0
            ? Math.floor(incoming.defeats)
            : 0,
      };
    }
    return fallback;
  } catch {
    return fallback;
  }
}

export function saveBestiary(store: BestiaryStore): void {
  try {
    localStorage.setItem(BESTIARY_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota / sandbox restrictions
  }
}

/** Records an enemy encounter; returns true if this is a brand-new Bestiary unlock. */
export function recordBestiaryEncounter(id: BestiaryId): {
  store: BestiaryStore;
  newlyDiscovered: boolean;
} {
  const store = loadBestiary();
  const entry = store.entries[id];
  const newlyDiscovered = !entry.discovered;
  entry.discovered = true;
  if (!entry.firstEncounteredAt) {
    entry.firstEncounteredAt = new Date().toISOString();
  }
  entry.encounters += 1;
  saveBestiary(store);
  return { store, newlyDiscovered };
}

/** Increments defeat telemetry for an enemy class and ensures it is marked discovered. */
export function recordBestiaryDefeat(id: BestiaryId): BestiaryStore {
  const store = loadBestiary();
  const entry = store.entries[id];
  if (!entry.discovered) {
    entry.discovered = true;
    entry.firstEncounteredAt = new Date().toISOString();
  }
  entry.defeats += 1;
  saveBestiary(store);
  return store;
}
