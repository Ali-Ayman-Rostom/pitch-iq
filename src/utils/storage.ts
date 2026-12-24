import {
  DailyProgress,
  Difficulty,
  GameMode,
  GameResult,
  LeagueFilter,
  StoredStats,
} from '../types/game';
import { AchievementDef, evaluateNewAchievements } from './achievements';
import { getTodayDateKey, getYesterdayDateKey } from './dailyChallenge';

const STORAGE_KEY = 'pitch_iq_stats_v1';

const DEFAULT_MODE_RECORD: Record<GameMode, number> = {
  'career-path': 0,
  'higher-lower': 0,
  'sudden-death': 0,
  'top-10': 0,
  'starting-xi': 0,
  playerdle: 0,
  'club-trail': 0,
  'who-am-i': 0,
  daily: 0,
};

const DEFAULT_DAILY: DailyProgress = {
  lastCompletedDate: null,
  currentDailyStreak: 0,
  bestDailyStreak: 0,
  completedDates: [],
  todayResult: null,
};

const DEFAULT_STATS: StoredStats = {
  highScores: { ...DEFAULT_MODE_RECORD },
  modePlayCounts: { ...DEFAULT_MODE_RECORD },
  bestStreak: 0,
  totalGamesPlayed: 0,
  totalCorrect: 0,
  totalAnswered: 0,
  xp: 0,
  egyptCorrect: 0,
  unlockedAchievements: [],
  preferredDifficulty: 'pundit',
  preferredLeague: 'all',
  daily: { ...DEFAULT_DAILY },
  muted: false,
};

export function loadStats(): StoredStats {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        ...DEFAULT_STATS,
        highScores: { ...DEFAULT_MODE_RECORD },
        modePlayCounts: { ...DEFAULT_MODE_RECORD },
        daily: { ...DEFAULT_DAILY },
      };
    }
    const parsed = JSON.parse(raw) as Partial<StoredStats>;
    const todayKey = getTodayDateKey();
    const yesterdayKey = getYesterdayDateKey();

    const rawDaily = parsed.daily ?? DEFAULT_DAILY;
    // Keep daily streak alive only if completed today or yesterday
    const streakAlive =
      rawDaily.lastCompletedDate === todayKey ||
      rawDaily.lastCompletedDate === yesterdayKey;

    const todayResult =
      rawDaily.todayResult && rawDaily.todayResult.date === todayKey
        ? rawDaily.todayResult
        : null;

    return {
      highScores: {
        ...DEFAULT_MODE_RECORD,
        ...(parsed.highScores ?? {}),
      },
      modePlayCounts: {
        ...DEFAULT_MODE_RECORD,
        ...(parsed.modePlayCounts ?? {}),
      },
      bestStreak: parsed.bestStreak ?? 0,
      totalGamesPlayed: parsed.totalGamesPlayed ?? 0,
      totalCorrect: parsed.totalCorrect ?? 0,
      totalAnswered: parsed.totalAnswered ?? 0,
      xp: parsed.xp ?? 0,
      egyptCorrect: parsed.egyptCorrect ?? 0,
      unlockedAchievements: Array.isArray(parsed.unlockedAchievements)
        ? parsed.unlockedAchievements
        : [],
      preferredDifficulty: (parsed.preferredDifficulty as Difficulty) ?? 'pundit',
      preferredLeague: (parsed.preferredLeague as LeagueFilter) ?? 'all',
      daily: {
        lastCompletedDate: rawDaily.lastCompletedDate ?? null,
        currentDailyStreak: streakAlive ? rawDaily.currentDailyStreak ?? 0 : 0,
        bestDailyStreak: rawDaily.bestDailyStreak ?? 0,
        completedDates: Array.isArray(rawDaily.completedDates)
          ? rawDaily.completedDates
          : [],
        todayResult,
      },
      muted: parsed.muted ?? false,
    };
  } catch {
    return {
      ...DEFAULT_STATS,
      highScores: { ...DEFAULT_MODE_RECORD },
      modePlayCounts: { ...DEFAULT_MODE_RECORD },
      daily: { ...DEFAULT_DAILY },
    };
  }
}

export function saveStats(stats: StoredStats): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function recordGameOutcome(
  current: StoredStats,
  raw: Omit<GameResult, 'isNewHighScore' | 'previousHighScore'>,
  activeLeague: LeagueFilter
): {
  updated: StoredStats;
  isNewHighScore: boolean;
  previousHighScore: number;
  newlyUnlocked: AchievementDef[];
} {
  const previousHighScore = current.highScores[raw.mode] ?? 0;
  const isNewHighScore = raw.score > previousHighScore && raw.score > 0;

  // Update Daily Challenge streak & completion if mode === 'daily'
  let nextDaily = current.daily;
  if (raw.mode === 'daily' && raw.dailyOutcomes && raw.dailyChallengeNumber) {
    const todayKey = getTodayDateKey();
    const yesterdayKey = getYesterdayDateKey();
    const alreadyDoneToday = current.daily.lastCompletedDate === todayKey;

    const nextDailyStreak = alreadyDoneToday
      ? current.daily.currentDailyStreak
      : current.daily.lastCompletedDate === yesterdayKey
        ? current.daily.currentDailyStreak + 1
        : 1;

    const completedDates = Array.from(
      new Set([...current.daily.completedDates, todayKey])
    ).slice(-30);

    nextDaily = {
      lastCompletedDate: todayKey,
      currentDailyStreak: nextDailyStreak,
      bestDailyStreak: Math.max(current.daily.bestDailyStreak, nextDailyStreak),
      completedDates,
      todayResult: {
        date: todayKey,
        challengeNumber: raw.dailyChallengeNumber,
        outcomes: raw.dailyOutcomes,
        score: raw.score,
      },
    };
  }

  const addedEgyptCorrect =
    raw.egyptCorrect ?? (activeLeague === 'egypt' ? raw.correctCount : 0);

  const earnedXp = Math.max(25, Math.round(raw.score / 8) + raw.correctCount * 10);

  const tentative: StoredStats = {
    ...current,
    highScores: {
      ...current.highScores,
      [raw.mode]: Math.max(previousHighScore, raw.score),
    },
    modePlayCounts: {
      ...current.modePlayCounts,
      [raw.mode]: (current.modePlayCounts[raw.mode] ?? 0) + 1,
    },
    bestStreak: Math.max(current.bestStreak, raw.maxStreak),
    totalGamesPlayed: current.totalGamesPlayed + 1,
    totalCorrect: current.totalCorrect + raw.correctCount,
    totalAnswered: current.totalAnswered + raw.totalAnswered,
    egyptCorrect: current.egyptCorrect + addedEgyptCorrect,
    xp: current.xp + earnedXp,
    daily: nextDaily,
  };

  const newlyUnlocked = evaluateNewAchievements(tentative, raw);
  const bonusXp = newlyUnlocked.reduce((sum, a) => sum + a.xpReward, 0);

  const updated: StoredStats = {
    ...tentative,
    xp: tentative.xp + bonusXp,
    unlockedAchievements: [
      ...tentative.unlockedAchievements,
      ...newlyUnlocked.map((a) => a.id),
    ],
  };

  saveStats(updated);
  return { updated, isNewHighScore, previousHighScore, newlyUnlocked };
}

export function getFavoriteMode(stats: StoredStats): GameMode | null {
  let bestMode: GameMode | null = null;
  let bestCount = 0;
  for (const [mode, count] of Object.entries(stats.modePlayCounts) as [
    GameMode,
    number,
  ][]) {
    if (count > bestCount) {
      bestCount = count;
      bestMode = mode;
    }
  }
  return bestMode;
}

export function getBadgeRank(accuracyPct: number, score: number) {
  if (score >= 900 && accuracyPct >= 80) {
    return {
      title: "Ballon d'Or Winner",
      tier: 'legendary' as const,
      description: "Generational football brain. Pure Ballon d'Or class.",
      color: 'text-amber-400',
      border: 'border-amber-500/40',
      bg: 'bg-amber-500/15',
    };
  }
  if (score >= 550 || accuracyPct >= 75) {
    return {
      title: 'Club Captain',
      tier: 'gold' as const,
      description: 'Commanding tactical knowledge and clutch composure.',
      color: 'text-emerald-400',
      border: 'border-emerald-500/40',
      bg: 'bg-emerald-500/15',
    };
  }
  if (score >= 250 || accuracyPct >= 50) {
    return {
      title: 'First-Team Starter',
      tier: 'silver' as const,
      description: 'Solid matchday sharpness. Ready for European nights.',
      color: 'text-sky-400',
      border: 'border-sky-500/40',
      bg: 'bg-sky-500/15',
    };
  }
  return {
    title: 'Benchwarmer',
    tier: 'bronze' as const,
    description: 'Warm up on the touchline and go again for the starting XI.',
    color: 'text-slate-300',
    border: 'border-slate-600/50',
    bg: 'bg-slate-700/30',
  };
}
