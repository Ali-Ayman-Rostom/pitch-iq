import { Difficulty } from '../types/game';
import { shuffle } from './gameHelpers';

const SEEN_STORAGE_KEY = 'pitch_iq_seen_decks_v1';

type SeenStore = Record<string, string[]>;

function loadSeenStore(): SeenStore {
  try {
    const raw = localStorage.getItem(SEEN_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as SeenStore;
  } catch {
    return {};
  }
}

function saveSeenStore(store: SeenStore): void {
  try {
    localStorage.setItem(SEEN_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage errors
  }
}

function orderByDifficulty<T extends { difficulty?: Difficulty }>(
  items: T[],
  difficulty?: Difficulty
): T[] {
  if (!difficulty) return shuffle(items);

  const casual = shuffle(items.filter((i) => i.difficulty === 'casual'));
  const pundit = shuffle(items.filter((i) => i.difficulty === 'pundit'));
  const legend = shuffle(items.filter((i) => i.difficulty === 'legend'));
  const other = shuffle(items.filter((i) => !i.difficulty));

  if (difficulty === 'casual') {
    return [...casual, ...pundit, ...legend, ...other];
  }
  if (difficulty === 'pundit') {
    return [...shuffle([...pundit, ...casual]), ...legend, ...other];
  }
  return [...shuffle([...legend, ...pundit]), ...casual, ...other];
}

/**
 * Draws `count` unique items from `pool` without repeating previously seen items
 * until the entire pool for `deckKey` has been exhausted. Persists seen IDs in localStorage.
 */
export function drawFromDeck<T extends { id: string; difficulty?: Difficulty }>(
  deckKey: string,
  pool: T[],
  count: number,
  difficulty?: Difficulty
): T[] {
  if (pool.length === 0) return [];
  const targetCount = Math.min(count, pool.length);

  const store = loadSeenStore();
  const seenSet = new Set(store[deckKey] ?? []);

  const unseen = pool.filter((item) => !seenSet.has(item.id));
  const orderedUnseen = orderByDifficulty(unseen, difficulty);

  const picked: T[] = [];
  const pickedIds = new Set<string>();

  for (const item of orderedUnseen) {
    if (picked.length >= targetCount) break;
    picked.push(item);
    pickedIds.add(item.id);
  }

  let nextSeenIds: string[];

  if (picked.length < targetCount) {
    // Entire pool cycled! Reset deck and top up from remaining items not yet picked in this batch
    const remainder = pool.filter((item) => !pickedIds.has(item.id));
    const orderedRemainder = orderByDifficulty(remainder, difficulty);
    for (const item of orderedRemainder) {
      if (picked.length >= targetCount) break;
      picked.push(item);
      pickedIds.add(item.id);
    }
    nextSeenIds = Array.from(pickedIds);
  } else {
    for (const id of pickedIds) seenSet.add(id);
    // If we just exhausted the entire pool, reset for next session
    nextSeenIds = seenSet.size >= pool.length ? [] : Array.from(seenSet);
  }

  store[deckKey] = nextSeenIds;
  saveSeenStore(store);

  return picked;
}

export function markSeen(deckKey: string, id: string, poolSize: number): void {
  const store = loadSeenStore();
  const seenSet = new Set(store[deckKey] ?? []);
  seenSet.add(id);
  store[deckKey] = seenSet.size >= poolSize ? [] : Array.from(seenSet);
  saveSeenStore(store);
}

export function getDeckProgress(deckKey: string, poolSize: number): { seen: number; total: number } {
  const store = loadSeenStore();
  const seen = Math.min((store[deckKey] ?? []).length, poolSize);
  return { seen, total: poolSize };
}
