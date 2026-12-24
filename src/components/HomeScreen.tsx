import { useEffect, useState } from 'react';
import {
  ArrowUpDown,
  Calendar,
  Check,
  ChevronRight,
  Clock,
  Flame,
  Footprints,
  Gauge,
  GitCommitHorizontal,
  Grid3X3,
  HelpCircle,
  ListOrdered,
  Share2,
  Shield,
  Trophy,
  Zap,
} from 'lucide-react';
import { DIFFICULTY_CONFIGS } from '../data/footballData';
import { Difficulty, GameMode, LeagueFilter, StoredStats } from '../types/game';
import {
  formatDailyShareText,
  getCountdownToMidnight,
  getDailyChallengeNumber,
  getTodayDateKey,
} from '../utils/dailyChallenge';

interface HomeScreenProps {
  difficulty: Difficulty;
  onSelectDifficulty: (d: Difficulty) => void;
  league: LeagueFilter;
  onSelectLeague: (l: LeagueFilter) => void;
  onSelectMode: (mode: GameMode) => void;
  stats: StoredStats;
}

const LEAGUE_OPTIONS: { id: LeagueFilter; label: string; shortLabel: string }[] = [
  { id: 'all', label: 'All Football', shortLabel: 'All' },
  { id: 'world', label: 'European & World', shortLabel: 'World' },
  { id: 'egypt', label: 'Egyptian League 🇪🇬', shortLabel: 'Egypt 🇪🇬' },
];

const MODES: {
  id: GameMode;
  title: string;
  badge: string;
  description: string;
  meta: string;
  icon: typeof GitCommitHorizontal;
  accentBg: string;
  accentText: string;
  accentBorder: string;
}[] = [
  {
    id: 'career-path',
    title: 'Career Path',
    badge: 'GUESS THE PLAYER',
    description:
      "Trace a player's club-by-club timeline across leagues and eras to name the mystery star.",
    meta: '85+ Players · 8 Rds',
    icon: GitCommitHorizontal,
    accentBg: 'bg-emerald-500/12',
    accentText: 'text-emerald-400',
    accentBorder: 'hover:border-emerald-500/50',
  },
  {
    id: 'higher-lower',
    title: 'Higher or Lower',
    badge: 'STAT DUEL',
    description:
      'Compare goals, trophies, caps & CAF/UCL titles head-to-head with live stat reveals.',
    meta: '80+ Dockets · Streak',
    icon: ArrowUpDown,
    accentBg: 'bg-amber-500/12',
    accentText: 'text-amber-400',
    accentBorder: 'hover:border-amber-500/50',
  },
  {
    id: 'sudden-death',
    title: 'Sudden Death',
    badge: 'BLITZ TRIVIA',
    description:
      'Rapid-fire trivia with 3 retro health hearts and a 10-second match clock.',
    meta: '94+ Qs · 3 Hearts',
    icon: Zap,
    accentBg: 'bg-rose-500/12',
    accentText: 'text-rose-400',
    accentBorder: 'hover:border-rose-500/50',
  },
  {
    id: 'top-10',
    title: 'Top 10',
    badge: 'LIST GUESSER',
    description:
      'Fill 10 numbered slots for UCL, World Cup, AFCON & Egyptian League records with autocomplete.',
    meta: '14 Lists · Autocomplete',
    icon: ListOrdered,
    accentBg: 'bg-teal-500/12',
    accentText: 'text-teal-400',
    accentBorder: 'hover:border-teal-500/50',
  },
  {
    id: 'starting-xi',
    title: 'Starting XI',
    badge: 'NAME THE SQUAD',
    description:
      'Tap any numbered jersey on the tactical pitch to fill classic club & international XIs.',
    meta: '12 Classic XIs · Pitch',
    icon: Shield,
    accentBg: 'bg-sky-500/12',
    accentText: 'text-sky-400',
    accentBorder: 'hover:border-sky-500/50',
  },
  {
    id: 'playerdle',
    title: 'Playerdle',
    badge: 'FOOTY WORDLE',
    description:
      'Crack 5, 6, or 7-letter footballer surnames in 6 tries with an on-screen keyboard.',
    meta: '59 Names · Unlimited',
    icon: Grid3X3,
    accentBg: 'bg-lime-500/12',
    accentText: 'text-lime-400',
    accentBorder: 'hover:border-lime-500/50',
  },
  {
    id: 'club-trail',
    title: 'Club Trail',
    badge: 'PROGRESSIVE PATH',
    description:
      'Start with only Club #1 and reveal stops one by one. Fewer clubs needed = higher score.',
    meta: '5 Rds · Autocomplete',
    icon: Footprints,
    accentBg: 'bg-cyan-500/12',
    accentText: 'text-cyan-400',
    accentBorder: 'hover:border-cyan-500/50',
  },
  {
    id: 'who-am-i',
    title: 'Who Am I?',
    badge: '6 PROGRESSIVE HINTS',
    description:
      'Solve the mystery player from 1 vague clue up to 6 progressive career & trophy hints.',
    meta: '31 Stars · Autocomplete',
    icon: HelpCircle,
    accentBg: 'bg-violet-500/12',
    accentText: 'text-violet-400',
    accentBorder: 'hover:border-violet-500/50',
  },
];

export function HomeScreen({
  difficulty,
  onSelectDifficulty,
  league,
  onSelectLeague,
  onSelectMode,
  stats,
}: HomeScreenProps) {
  const accuracy =
    stats.totalAnswered > 0
      ? Math.round((stats.totalCorrect / stats.totalAnswered) * 100)
      : 0;

  const todayKey = getTodayDateKey();
  const dailyNumber = getDailyChallengeNumber();
  const completedToday = stats.daily.lastCompletedDate === todayKey && stats.daily.todayResult !== null;
  const [countdown, setCountdown] = useState(() => getCountdownToMidnight());
  const [copiedDaily, setCopiedDaily] = useState(false);

  useEffect(() => {
    if (!completedToday) return;
    const t = window.setInterval(() => setCountdown(getCountdownToMidnight()), 1000);
    return () => window.clearInterval(t);
  }, [completedToday]);

  // Last 7 days calendar strip
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const key = getTodayDateKey(d);
    const label = d.toLocaleDateString('en-US', { weekday: 'narrow' });
    return {
      key,
      label,
      done: stats.daily.completedDates.includes(key),
      isToday: key === todayKey,
    };
  });

  const handleShareDaily = async () => {
    if (!stats.daily.todayResult) return;
    const text = formatDailyShareText(
      stats.daily.todayResult.challengeNumber,
      stats.daily.todayResult.outcomes,
      stats.daily.currentDailyStreak,
      stats.daily.todayResult.score
    );
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback for non-HTTPS contexts
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedDaily(true);
    window.setTimeout(() => setCopiedDaily(false), 2200);
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 animate-card-slide">
      {/* Calm, Spacious Hero */}
      <section className="mx-auto mb-8 max-w-3xl text-center sm:mb-10">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 font-pixel text-[8px] text-emerald-300 sm:text-[9px]">
          <span>★</span>
          <span>RETRO FOOTBALL ARCADE · 2026 EDITION</span>
        </div>

        <h1 className="font-pixel text-2xl leading-relaxed text-white sm:text-4xl">
          TEST YOUR{' '}
          <span className="whitespace-nowrap text-emerald-400">
            PITCH <span className="text-amber-400">IQ</span>
          </span>
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
          Eight clean football quiz modes covering European giants, World Cup legends, and the Egyptian Premier League — with smart autocomplete and no-repeat decks.
        </p>

        {/* Clean Stats Row */}
        <div className="mx-auto mt-6 grid max-w-lg grid-cols-3 gap-3">
          <div className="led-box flex flex-col justify-between px-3 py-3 text-center">
            <div className="flex items-center justify-center gap-1.5 text-[11px] font-semibold tracking-wider text-slate-400 uppercase whitespace-nowrap">
              <Trophy className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
              Games
            </div>
            <div className="font-mono-num mt-1 text-xl font-bold text-white">
              {stats.totalGamesPlayed}
            </div>
          </div>
          <div className="led-box flex flex-col justify-between px-3 py-3 text-center">
            <div className="flex items-center justify-center gap-1.5 text-[11px] font-semibold tracking-wider text-slate-400 uppercase whitespace-nowrap">
              <Flame className="h-3.5 w-3.5 shrink-0 text-amber-400" />
              Streak
            </div>
            <div className="font-mono-num mt-1 text-xl font-bold text-amber-400">
              {stats.bestStreak}
            </div>
          </div>
          <div className="led-box flex flex-col justify-between px-3 py-3 text-center">
            <div className="flex items-center justify-center gap-1.5 text-[11px] font-semibold tracking-wider text-slate-400 uppercase whitespace-nowrap">
              <Gauge className="h-3.5 w-3.5 shrink-0 text-sky-400" />
              Accuracy
            </div>
            <div className="font-mono-num mt-1 text-xl font-bold text-sky-400">
              {stats.totalAnswered > 0 ? `${accuracy}%` : '—'}
            </div>
          </div>
        </div>
      </section>

      {/* Prominent Daily Challenge Banner */}
      <section className="mx-auto mb-7 max-w-5xl">
        <div className="pixel-card flex flex-col justify-between gap-4 border-amber-500/35 bg-gradient-to-r from-[#122218] via-[#111c15] to-[#172116] p-5 sm:flex-row sm:items-center sm:p-6">
          <div className="min-w-0 flex-1">
            <div className="mb-1.5 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 font-pixel text-[8px] text-amber-300">
                <Calendar className="h-3 w-3" />
                PITCH IQ DAILY #{dailyNumber}
              </span>
              {stats.daily.currentDailyStreak > 0 && (
                <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-bold text-emerald-300">
                  <Flame className="h-3 w-3 text-amber-400" />
                  {stats.daily.currentDailyStreak} Day Streak
                </span>
              )}
            </div>

            <h2 className="text-lg font-extrabold text-white sm:text-xl">
              {completedToday
                ? `Daily #${dailyNumber} Completed · ${stats.daily.todayResult?.outcomes.filter(Boolean).length}/5`
                : 'Today’s 5-Round Mixed Football Gauntlet'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400 sm:text-sm">
              {completedToday ? (
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-amber-400" />
                  Come back in{' '}
                  <strong className="font-mono-num text-amber-300">{countdown}</strong>
                  {stats.daily.todayResult && (
                    <span className="ml-2">
                      {stats.daily.todayResult.outcomes.map((o) => (o ? '🟩' : '🟥')).join('')}
                    </span>
                  )}
                </span>
              ) : (
                'Same 5 rounds for everyone today: Career Path, Higher/Lower, Club Trail, Who Am I? & Trivia.'
              )}
            </p>

            {/* 7-Day Streak Calendar */}
            <div className="mt-3 flex items-center gap-1.5">
              {last7Days.map((day) => (
                <div
                  key={day.key}
                  title={day.key}
                  className={`flex h-6 w-6 items-center justify-center rounded border font-mono-num text-[10px] font-bold ${
                    day.done
                      ? 'border-emerald-400 bg-emerald-500/25 text-emerald-300'
                      : day.isToday
                        ? 'border-amber-400/60 bg-amber-500/10 text-amber-300'
                        : 'border-white/10 bg-[#0b140e] text-slate-500'
                  }`}
                >
                  {day.label}
                </div>
              ))}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            {completedToday ? (
              <button
                type="button"
                onClick={handleShareDaily}
                className="pixel-btn pixel-btn-amber inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold cursor-pointer"
              >
                {copiedDaily ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
                {copiedDaily ? 'Copied!' : 'Share Score'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onSelectMode('daily')}
                className="pixel-btn pixel-btn-amber inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold cursor-pointer"
              >
                Play Daily
                <ChevronRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Controls Bar: League Pool + Difficulty */}
      <div className="mx-auto mb-8 grid max-w-5xl grid-cols-1 gap-5 lg:grid-cols-2">
        {/* League Filter */}
        <section className="pixel-card p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="font-pixel text-[9px] text-slate-300 uppercase">
              LEAGUE POOL
            </h2>
            <span className="truncate text-xs text-emerald-400">
              {league === 'egypt'
                ? 'Al Ahly · Zamalek · Pharaohs'
                : league === 'world'
                  ? 'UCL · PL · La Liga · Serie A'
                  : 'World + Egyptian League'}
            </span>
          </div>

          <div role="tablist" aria-label="League filter" className="grid grid-cols-3 gap-2">
            {LEAGUE_OPTIONS.map((opt) => {
              const active = league === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onSelectLeague(opt.id)}
                  className={`pixel-btn flex items-center justify-center whitespace-nowrap px-2 py-2.5 text-xs font-bold cursor-pointer ${
                    active
                      ? opt.id === 'egypt'
                        ? 'pixel-btn-amber'
                        : 'pixel-btn-green'
                      : 'pixel-btn-dark text-slate-300'
                  }`}
                >
                  <span className="hidden sm:inline">{opt.label}</span>
                  <span className="sm:hidden">{opt.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Difficulty Selector */}
        <section className="pixel-card p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="font-pixel text-[9px] text-slate-300 uppercase">
              DIFFICULTY
            </h2>
            <span className="text-xs text-slate-400">
              Multiplier:{' '}
              <strong className="font-mono-num text-amber-400">
                {DIFFICULTY_CONFIGS[difficulty].pointsMultiplier}x
              </strong>
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {(['casual', 'pundit', 'legend'] as Difficulty[]).map((level) => {
              const cfg = DIFFICULTY_CONFIGS[level];
              const isSelected = difficulty === level;

              const btnTheme = isSelected
                ? level === 'casual'
                  ? 'pixel-btn-green'
                  : level === 'pundit'
                    ? 'pixel-btn-amber'
                    : 'pixel-btn-red'
                : 'pixel-btn-dark text-slate-300';

              return (
                <button
                  key={level}
                  type="button"
                  onClick={() => onSelectDifficulty(level)}
                  className={`pixel-btn flex items-center justify-center gap-1.5 whitespace-nowrap px-2 py-2.5 text-xs font-bold cursor-pointer ${btnTheme}`}
                >
                  <span>{cfg.label}</span>
                  <span
                    className={`font-mono-num rounded px-1 py-0.5 text-[10px] ${
                      isSelected ? 'bg-black/20' : 'bg-white/[0.06] text-slate-400'
                    }`}
                  >
                    {cfg.pointsMultiplier}x
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* 8 Spacious Game Mode Cards */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-pixel text-[10px] text-slate-300 uppercase">
            CHOOSE GAME MODE
          </h2>
          <span className="text-xs font-medium text-slate-400">
            8 Modes · Anti-Repeat Deck Active
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {MODES.map((mode) => {
            const Icon = mode.icon;
            const highScore = stats.highScores[mode.id] ?? 0;

            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => onSelectMode(mode.id)}
                className={`group pixel-card flex flex-col justify-between p-5 text-left transition-all duration-150 hover:-translate-y-0.5 cursor-pointer ${mode.accentBorder}`}
              >
                <div>
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 ${mode.accentBg} ${mode.accentText}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="led-box px-2.5 py-1 text-right">
                      <div className="text-[9px] font-semibold tracking-wider text-slate-400 uppercase">
                        Best
                      </div>
                      <div className="font-mono-num text-xs font-bold text-amber-400">
                        {highScore.toLocaleString()}
                      </div>
                    </div>
                  </div>

                  <div className={`text-[10px] font-bold tracking-widest uppercase ${mode.accentText}`}>
                    {mode.badge}
                  </div>
                  <h3 className="mt-1 text-lg font-extrabold text-white">
                    {mode.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                    {mode.description}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-white/[0.08] pt-3.5">
                  <span className="font-mono-num text-[11px] text-slate-400">
                    {mode.meta}
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-xs font-bold text-emerald-400 transition-transform group-hover:translate-x-0.5">
                    Play
                    <ChevronRight className="h-4 w-4" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </main>
  );
}
