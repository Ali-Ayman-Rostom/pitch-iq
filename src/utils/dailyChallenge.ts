import {
  CAREER_PLAYERS,
  HIGHER_LOWER_ENTITIES,
  TRIVIA_QUESTIONS,
  WHO_AM_I_ENTRIES,
} from '../data/footballData';
import {
  CareerPlayer,
  StatEntity,
  TriviaQuestion,
  WhoAmIEntry,
} from '../types/game';

/** Returns local date string in YYYY-MM-DD format */
export function getTodayDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayDateKey(date = new Date()): string {
  const prev = new Date(date);
  prev.setDate(prev.getDate() - 1);
  return getTodayDateKey(prev);
}

/** Deterministic challenge number (days since 2026-01-01) */
export function getDailyChallengeNumber(date = new Date()): number {
  const start = new Date(2026, 0, 1);
  const current = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.floor((current.getTime() - start.getTime()) / 86_400_000);
  return Math.max(1, diffDays + 1);
}

/** Milliseconds until next local midnight */
export function getCountdownToMidnight(now = new Date()): string {
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const diffSec = Math.max(0, Math.floor((midnight.getTime() - now.getTime()) / 1000));
  const hh = String(Math.floor(diffSec / 3600)).padStart(2, '0');
  const mm = String(Math.floor((diffSec % 3600) / 60)).padStart(2, '0');
  const ss = String(diffSec % 60).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

/** Deterministic string hash + mulberry32 PRNG */
function hashString(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle<T>(items: T[], rand: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export interface DailyChallengeDeck {
  dateKey: string;
  challengeNumber: number;
  careerPath: CareerPlayer & { shuffledOptions: string[] };
  higherLower: { left: StatEntity; right: StatEntity };
  clubTrail: CareerPlayer;
  whoAmI: WhoAmIEntry;
  trivia: TriviaQuestion;
}

/**
 * Generates the exact same 5 mixed rounds for every user playing on `dateKey`:
 * 1. Career Path · 2. Higher or Lower · 3. Club Trail · 4. Who Am I? · 5. Trivia
 */
export function getDailyChallengeDeck(dateKey = getTodayDateKey()): DailyChallengeDeck {
  const rand = mulberry32(hashString(`pitch-iq-daily-${dateKey}`));
  const challengeNumber = getDailyChallengeNumber(new Date(`${dateKey}T12:00:00`));

  // 1. Career Path
  const cpIdx = Math.floor(rand() * CAREER_PLAYERS.length);
  const cpBase = CAREER_PLAYERS[cpIdx];
  const careerPath = {
    ...cpBase,
    shuffledOptions: seededShuffle(cpBase.options, rand),
  };

  // 2. Higher or Lower (valid pair from same category with distinct stat values)
  const categories = Array.from(new Set(HIGHER_LOWER_ENTITIES.map((e) => e.statCategory)));
  const chosenCat = categories[Math.floor(rand() * categories.length)];
  const catEntities = seededShuffle(
    HIGHER_LOWER_ENTITIES.filter((e) => e.statCategory === chosenCat),
    rand
  );
  const left = catEntities[0];
  const right =
    catEntities.find((e) => e.statValue !== left.statValue) ?? catEntities[1] ?? left;

  // 3. Club Trail (distinct from Career Path player, >= 3 clubs)
  const ctPool = CAREER_PLAYERS.filter(
    (p) => p.career.length >= 3 && p.id !== cpBase.id
  );
  const clubTrail = ctPool[Math.floor(rand() * ctPool.length)];

  // 4. Who Am I? (distinct from Career Path & Club Trail)
  const waiPool = WHO_AM_I_ENTRIES.filter(
    (w) => w.name !== cpBase.name && w.name !== clubTrail.name
  );
  const whoAmI = waiPool[Math.floor(rand() * waiPool.length)] ?? WHO_AM_I_ENTRIES[0];

  // 5. Trivia
  const trivia = TRIVIA_QUESTIONS[Math.floor(rand() * TRIVIA_QUESTIONS.length)];

  return {
    dateKey,
    challengeNumber,
    careerPath,
    higherLower: { left, right },
    clubTrail,
    whoAmI,
    trivia,
  };
}

export function formatDailyShareText(
  challengeNumber: number,
  outcomes: boolean[],
  streak: number,
  score: number
): string {
  const correct = outcomes.filter(Boolean).length;
  const grid = outcomes.map((ok) => (ok ? '🟩' : '🟥')).join('');
  return `Pitch IQ Daily #${challengeNumber} — ${correct}/${outcomes.length} ${grid}\n🔥 Daily Streak: ${streak} | Score: ${score.toLocaleString()}\nPlay Pitch IQ!`;
}
