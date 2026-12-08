import { SAVE_KEY } from '@/config/game';
import { getLevel } from '@/levels/worlds';

/** Minimal storage interface so the save system is testable in Node. */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface BestEntry {
  coins: number;
  score: number;
}

export interface SaveData {
  version: 2;
  /** Level ids the player may enter. */
  unlocked: string[];
  /** Personal bests per level id. */
  best: Record<string, BestEntry>;
  /** Mishti Journey souvenirs (mishti boxes + mini-game stamps), stable ids. */
  souvenirs: string[];
}

const DEFAULT_UNLOCKED = ['1-1'];

function defaultSave(): SaveData {
  return { version: 2, unlocked: [...DEFAULT_UNLOCKED], best: {}, souvenirs: [] };
}

function detectStorage(): StorageLike | null {
  try {
    if (typeof window === 'undefined') return null;
    if (typeof localStorage === 'undefined') return null;
    return localStorage;
  } catch {
    return null;
  }
}

/**
 * Progress persistence. Deliberately boring: one JSON blob, one version field.
 *
 * If you add fields later, bump `version` and extend `migrate()` so old saves
 * keep working instead of silently resetting a participant's progress.
 */
export class SaveManager {
  private data: SaveData;

  constructor(private storage: StorageLike | null = detectStorage()) {
    this.data = this.load();
  }

  private load(): SaveData {
    if (!this.storage) return defaultSave();
    try {
      const raw = this.storage.getItem(SAVE_KEY);
      if (!raw) return defaultSave();
      return this.migrate(JSON.parse(raw) as Partial<SaveData>);
    } catch {
      return defaultSave();
    }
  }

  private migrate(raw: { version?: number; [key: string]: unknown }): SaveData {
    if (raw?.version !== 1 && raw?.version !== 2) return defaultSave();
    const validId = (id: unknown): id is string => typeof id === 'string' && Boolean(getLevel(id));
    const validCount = (n: unknown) => Number.isSafeInteger(n) && Number(n) >= 0;
    const best: Record<string, BestEntry> = {};
    const rawBest = (raw.best as Record<string, { coins?: unknown; score?: unknown }>) ?? {};
    for (const [id, record] of Object.entries(rawBest)) {
      if (validId(id) && record && validCount(record.coins) && validCount(record.score)) {
        best[id] = { coins: record.coins as number, score: record.score as number };
      }
    }
    const rawSouvenirs = raw.souvenirs;
    const souvenirs = Array.isArray(rawSouvenirs)
      ? [...new Set(rawSouvenirs.filter((id): id is string => typeof id === 'string' && id.length > 0 && id.length < 64))]
      : [];
    const rawUnlocked = raw.unlocked;
    const unlocked =
      Array.isArray(rawUnlocked) && rawUnlocked.length > 0
        ? [...new Set([...DEFAULT_UNLOCKED, ...rawUnlocked.filter(validId)])]
        : [...DEFAULT_UNLOCKED];
    return {
      version: 2,
      unlocked,
      best,
      souvenirs,
    };
  }

  private persist(): void {
    if (!this.storage) return;
    try {
      this.storage.setItem(SAVE_KEY, JSON.stringify(this.data));
    } catch {
      // Private mode / quota — progress simply will not persist.
    }
  }

  get snapshot(): SaveData {
    return {
      version: this.data.version,
      unlocked: [...this.data.unlocked],
      best: { ...this.data.best },
      souvenirs: [...this.data.souvenirs],
    };
  }

  isUnlocked(levelId: string): boolean {
    return this.data.unlocked.includes(levelId);
  }

  unlock(levelId: string): void {
    if (this.isUnlocked(levelId)) return;
    this.data.unlocked.push(levelId);
    this.persist();
  }

  /** Unlock every provided level id (used by the Level Select judge shortcut). */
  unlockAll(levelIds: string[]): void {
    let changed = false;
    for (const id of levelIds) {
      if (!this.isUnlocked(id)) {
        this.data.unlocked.push(id);
        changed = true;
      }
    }
    if (changed) this.persist();
  }

  bestFor(levelId: string): BestEntry | undefined {
    return this.data.best[levelId];
  }

  recordBest(levelId: string, entry: BestEntry): void {
    const previous = this.data.best[levelId];
    this.data.best[levelId] = {
      coins: Math.max(previous?.coins ?? 0, entry.coins),
      score: Math.max(previous?.score ?? 0, entry.score),
    };
    this.persist();
  }

  hasSouvenir(id: string): boolean {
    return this.data.souvenirs.includes(id);
  }

  /**
   * Record a journey souvenir (mishti box or mini-game stamp).
   * Returns true only the first time the id is earned — retries can never
   * duplicate rewards, because already-earned ids are filtered at spawn time.
   */
  addSouvenir(id: string): boolean {
    if (this.hasSouvenir(id)) return false;
    this.data.souvenirs.push(id);
    this.persist();
    return true;
  }

  get souvenirs(): string[] {
    return [...this.data.souvenirs];
  }

  reset(): void {
    this.data = defaultSave();
    this.persist();
  }
}

export const save = new SaveManager();
