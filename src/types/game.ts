export type GameMode =
  | 'career-path'
  | 'higher-lower'
  | 'sudden-death'
  | 'top-10'
  | 'starting-xi'
  | 'playerdle'
  | 'club-trail'
  | 'who-am-i'
  | 'daily';

export type Difficulty = 'casual' | 'pundit' | 'legend';

export type LeagueFilter = 'all' | 'world' | 'egypt';

export type ContentRegion = 'world' | 'egypt' | 'both';

export interface CareerStep {
  club: string;
  years: string;
  flag: string;
  isLoan?: boolean;
}

export interface CareerPlayer {
  id: string;
  name: string;
  aliases?: string[];
  nationality: string;
  flag: string;
  position: string;
  initials: string;
  accentColor: string;
  difficulty: Difficulty;
  region?: ContentRegion;
  career: CareerStep[];
  options: string[];
  funFact: string;
}

export type StatCategory =
  | 'Champions League Titles'
  | 'Premier League Goals'
  | 'La Liga Goals'
  | 'World Cup Goals'
  | 'Champions League Goals'
  | 'Serie A Goals'
  | 'Bundesliga Goals'
  | 'International Goals'
  | 'Egyptian League Titles'
  | 'CAF Champions League Titles'
  | 'Egypt International Goals'
  | 'Egyptian Player Trophies';

export interface StatEntity {
  id: string;
  name: string;
  subtitle: string;
  type: 'player' | 'club';
  flag: string;
  initials: string;
  accentColor: string;
  statCategory: StatCategory;
  statValue: number;
  statUnit: string;
  difficulty: Difficulty;
  region?: ContentRegion;
  hint: string;
}

export type TriviaCategory =
  | 'World Cup'
  | "Ballon d'Or"
  | 'Champions League'
  | 'Premier League'
  | 'La Liga'
  | 'Serie A'
  | 'Bundesliga'
  | 'FC Barcelona'
  | 'Transfers & Records'
  | 'Egyptian League'
  | 'AFCON & Africa';

export interface TriviaQuestion {
  id: string;
  question: string;
  category: TriviaCategory;
  options: string[];
  correctIndex: number;
  hint: string;
  explanation: string;
  difficulty: Difficulty;
  region?: ContentRegion;
}

export interface Top10Entry {
  rank: number;
  name: string;
  aliases: string[];
  stat: string;
  flag: string;
}

export interface Top10List {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  difficulty: Difficulty;
  region?: ContentRegion;
  entries: Top10Entry[];
}

export interface SquadPlayer {
  slotId: string;
  name: string;
  aliases: string[];
  number: number;
  position: string;
  flag: string;
  initials: string;
  /** X coordinate percentage (0-100) left-to-right on pitch */
  x: number;
  /** Y coordinate percentage (0-100) top(attack)-to-bottom(GK) on pitch */
  y: number;
}

export interface StartingXISquad {
  id: string;
  title: string;
  subtitle: string;
  formation: string;
  accentColor: string;
  difficulty: Difficulty;
  region?: ContentRegion;
  players: SquadPlayer[];
}

export interface PlayerdleEntry {
  id: string;
  answer: string; // Uppercase A-Z, 5-7 letters
  fullName: string;
  nationality: string;
  flag: string;
  position: string;
  clubHint: string;
  difficulty: Difficulty;
  region?: ContentRegion;
}

export interface WhoAmIEntry {
  id: string;
  name: string;
  aliases?: string[];
  nationality: string;
  flag: string;
  initials: string;
  accentColor: string;
  difficulty: Difficulty;
  region?: ContentRegion;
  /** 6 progressively stronger clues: Era, League, Nationality, Position, Trophy/Stat, Iconic Moment */
  clues: [
    { label: string; text: string },
    { label: string; text: string },
    { label: string; text: string },
    { label: string; text: string },
    { label: string; text: string },
    { label: string; text: string },
  ];
}

export interface GameResult {
  mode: GameMode;
  difficulty: Difficulty;
  score: number;
  correctCount: number;
  totalAnswered: number;
  maxStreak: number;
  isNewHighScore: boolean;
  previousHighScore: number;
  hintsUsed?: number;
  egyptCorrect?: number;
  wordleBestAttempts?: number;
  dailyOutcomes?: boolean[];
  dailyChallengeNumber?: number;
}

export interface DailyProgress {
  lastCompletedDate: string | null;
  currentDailyStreak: number;
  bestDailyStreak: number;
  completedDates: string[];
  todayResult: {
    date: string;
    challengeNumber: number;
    outcomes: boolean[];
    score: number;
  } | null;
}

export interface StoredStats {
  highScores: Record<GameMode, number>;
  modePlayCounts: Record<GameMode, number>;
  bestStreak: number;
  totalGamesPlayed: number;
  totalCorrect: number;
  totalAnswered: number;
  xp: number;
  egyptCorrect: number;
  unlockedAchievements: string[];
  preferredDifficulty: Difficulty;
  preferredLeague: LeagueFilter;
  daily: DailyProgress;
  muted: boolean;
}

export interface DifficultyConfig {
  id: Difficulty;
  label: string;
  subtitle: string;
  careerTimer: number;
  higherLowerTimer: number;
  suddenDeathTimer: number;
  top10Timer: number;
  startingXITimer: number;
  pointsMultiplier: number;
  accent: string;
}
