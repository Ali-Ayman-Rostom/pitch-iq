import { GameResult, StoredStats } from '../types/game';

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: string;
  xpReward: number;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first-kickoff',
    title: 'First Kickoff',
    description: 'Complete your first match in Pitch IQ.',
    icon: '⚽',
    xpReward: 50,
  },
  {
    id: 'daily-regular',
    title: 'Daily Regular',
    description: 'Complete a Pitch IQ Daily Challenge.',
    icon: '📅',
    xpReward: 100,
  },
  {
    id: 'daily-streak-3',
    title: 'Matchday Habit',
    description: 'Reach a 3-day Daily Challenge streak.',
    icon: '🔥',
    xpReward: 200,
  },
  {
    id: 'cairo-specialist',
    title: 'Cairo Derby Specialist',
    description: 'Answer 5 Egyptian League questions correctly.',
    icon: '🇪🇬',
    xpReward: 150,
  },
  {
    id: 'no-hints',
    title: 'No Hints Needed',
    description: 'Finish a match with 80%+ accuracy and zero hints.',
    icon: '🧠',
    xpReward: 150,
  },
  {
    id: 'sniper',
    title: 'Sniper',
    description: 'Reach a 10+ correct answer streak in any mode.',
    icon: '🎯',
    xpReward: 250,
  },
  {
    id: 'xi-master',
    title: 'XI Master',
    description: 'Complete all 11 starters in a Starting XI squad.',
    icon: '🛡️',
    xpReward: 250,
  },
  {
    id: 'top10-sweep',
    title: 'Clean Sweep',
    description: 'Unlock all 10 entries in a Top 10 list.',
    icon: '📋',
    xpReward: 250,
  },
  {
    id: 'wordle-pro',
    title: 'Wordle Striker',
    description: 'Solve a Playerdle surname in 3 tries or fewer.',
    icon: '🟩',
    xpReward: 150,
  },
  {
    id: 'ballon-dor',
    title: "Ballon d'Or Class",
    description: 'Score 1,000+ points in a single match.',
    icon: '🏆',
    xpReward: 300,
  },
];

export interface ManagerRank {
  title: string;
  minXp: number;
  nextXp: number | null;
  color: string;
}

export const MANAGER_RANKS: ManagerRank[] = [
  { title: 'Youth Coach', minXp: 0, nextXp: 300, color: 'text-slate-300' },
  { title: 'Assistant Manager', minXp: 300, nextXp: 900, color: 'text-sky-400' },
  { title: 'First-Team Manager', minXp: 900, nextXp: 2000, color: 'text-emerald-400' },
  { title: 'Title Winner', minXp: 2000, nextXp: 4000, color: 'text-amber-400' },
  { title: 'Hall of Fame Legend', minXp: 4000, nextXp: null, color: 'text-yellow-300' },
];

export function getManagerRank(xp: number): {
  current: ManagerRank;
  progressPct: number;
  xpToNext: number;
} {
  let current = MANAGER_RANKS[0];
  for (const rank of MANAGER_RANKS) {
    if (xp >= rank.minXp) current = rank;
  }

  if (current.nextXp === null) {
    return { current, progressPct: 100, xpToNext: 0 };
  }

  const span = current.nextXp - current.minXp;
  const gained = xp - current.minXp;
  const progressPct = Math.max(0, Math.min(100, Math.round((gained / span) * 100)));
  return { current, progressPct, xpToNext: Math.max(0, current.nextXp - xp) };
}

export function evaluateNewAchievements(
  stats: StoredStats,
  result: Omit<GameResult, 'isNewHighScore' | 'previousHighScore'>
): AchievementDef[] {
  const already = new Set(stats.unlockedAchievements);
  const newlyUnlocked: AchievementDef[] = [];

  const check = (id: string, condition: boolean) => {
    if (condition && !already.has(id)) {
      const def = ACHIEVEMENTS.find((a) => a.id === id);
      if (def) newlyUnlocked.push(def);
    }
  };

  const accuracy =
    result.totalAnswered > 0 ? (result.correctCount / result.totalAnswered) * 100 : 0;

  check('first-kickoff', stats.totalGamesPlayed >= 1);
  check('daily-regular', result.mode === 'daily');
  check('daily-streak-3', stats.daily.currentDailyStreak >= 3);
  check('cairo-specialist', stats.egyptCorrect >= 5);
  check(
    'no-hints',
    result.totalAnswered >= 4 && accuracy >= 80 && (result.hintsUsed ?? 0) === 0
  );
  check('sniper', result.maxStreak >= 10 || stats.bestStreak >= 10);
  check('xi-master', result.mode === 'starting-xi' && result.correctCount >= 11);
  check('top10-sweep', result.mode === 'top-10' && result.correctCount >= 10);
  check(
    'wordle-pro',
    result.mode === 'playerdle' &&
      result.wordleBestAttempts !== undefined &&
      result.wordleBestAttempts <= 3
  );
  check('ballon-dor', result.score >= 1000);

  return newlyUnlocked;
}
