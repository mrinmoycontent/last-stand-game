import type {
  AchievementId,
  BestiaryId,
  ChassisSkinId,
  HudAnnouncement,
  HudSnapshot,
  OperatorId,
  ReactorEffectId,
  RunSummary,
  StageClearSummary,
  StageId,
  UpgradeChoice,
  UpgradeId,
  VisualSettings,
} from '../types';

export interface GameEventMap {
  // Game -> UI
  'game:ready': void;
  'game:hud': HudSnapshot;
  'game:announcement': HudAnnouncement;
  'game:achievement': AchievementId;
  'game:bestiary-discovered': BestiaryId;
  'game:level-up': {
    level: number;
    choices: UpgradeChoice[];
  };
  'game:paused': HudSnapshot;
  'game:resumed': void;
  'game:stage-clear': StageClearSummary;
  'game:campaign-victory': RunSummary;
  'game:over': RunSummary;
  'game:menu': void;

  // UI -> Game
  'cmd:start': void;
  'cmd:start-campaign': { stageId: StageId; preserveBuild: boolean };
  'cmd:start-endless': void;
  'cmd:next-stage': void;
  'cmd:pause': void;
  'cmd:resume': void;
  'cmd:restart': void;
  'cmd:menu': void;
  'cmd:select-upgrade': UpgradeId;
  'cmd:settings': VisualSettings;
  'cmd:callsign': string;
  'cmd:operator': OperatorId;
  'cmd:cosmetics': { chassisSkin: ChassisSkinId; reactorEffect: ReactorEffectId };
  'cmd:ability': void;
  'cmd:touch-move': { x: number; y: number };
  'cmd:touch-fire': { active: boolean; angle?: number };
}

type EventKey = keyof GameEventMap;
type Listener<K extends EventKey> = (payload: GameEventMap[K]) => void;

class TypedEventBus {
  private listeners = new Map<EventKey, Set<Listener<EventKey>>>();

  on<K extends EventKey>(event: K, listener: Listener<K>): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(listener as Listener<EventKey>);

    return () => {
      set?.delete(listener as Listener<EventKey>);
    };
  }

  emit<K extends EventKey>(
    event: K,
    ...args: GameEventMap[K] extends void ? [] : [GameEventMap[K]]
  ): void {
    const set = this.listeners.get(event);
    if (!set || set.size === 0) return;

    const payload = args[0] as GameEventMap[K];
    for (const listener of Array.from(set)) {
      listener(payload);
    }
  }

  clear(): void {
    this.listeners.clear();
  }
}

export const gameEvents = new TypedEventBus();
