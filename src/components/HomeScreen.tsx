import { useEffect, useState } from 'react';
import {
  ArrowUpDown,
  Calendar,
  Check,
  ChevronRight,
  Clock,
  Flame,
  Footprints,
  GitCommitHorizontal,
  Grid3X3,
  HelpCircle,
  ListOrdered,
  Share2,
  Shield,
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
  subtitle: string;
  icon: typeof GitCommitHorizontal;
  accentBg: string;
  accentText: string;
}[] = [
  {
    id: 'career-path',
    title: 'Career Path',
    subtitle: 'Guess the star from club timelines',
    icon: GitCommitHorizontal,
    accentBg: 'bg-emerald-500/15 border-emerald-500/30',
    accentText: 'text-emerald-400',
  },
  {
    id: 'higher-lower',
    title: 'Higher Lower',
    subtitle: 'Head-to-head goals & trophy duels',
    icon: ArrowUpDown,
    accentBg: 'bg-amber-500/15 border-amber-500/30',
    accentText: 'text-amber-400',
  },
  {
    id: 'sudden-death',
    title: 'Sudden Death',
    subtitle: '10s blitz trivia with 3 heart lives',
    icon: Zap,
    accentBg: 'bg-rose-500/15 border-rose-500/30',
    accentText: 'text-rose-400',
  },
  {
    id: 'top-10',
    title: 'Top 10',
    subtitle: 'Fill 10 slots of all-time records',
    icon: ListOrdered,
    accentBg: 'bg-teal-500/15 border-teal-500/30',
    accentText: 'text-teal-400',
  },
  {
    id: 'starting-xi',
    title: 'Starting XI',
    subtitle: 'Name classic lineups on the pitch',
    icon: Shield,
    accentBg: 'bg-sky-500/15 border-sky-500/30',
    accentText: 'text-sky-400',
  },
  {
    id: 'playerdle',
    title: 'Footy Wordle',
    subtitle: 'Crack 5–7 letter player surnames',
    icon: Grid3X3,
    accentBg: 'bg-lime-500/15 border-lime-500/30',
    accentText: 'text-lime-400',
  },
  {
    id: 'club-trail',
    title: 'Club Trail',
    subtitle: 'Unlock clubs one by one to score big',
    icon: Footprints,
    accentBg: 'bg-cyan-500/15 border-cyan-500/30',
    accentText: 'text-cyan-400',
  },
  {
    id: 'who-am-i',
    title: 'Who Am I?',
    subtitle: 'Solve mysteries in up to 6 clues',
    icon: HelpCircle,
    accentBg: 'bg-violet-500/15 border-violet-500/30',
    accentText: 'text-violet-400',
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
  const todayKey = getTodayDateKey();
  const dailyNumber = getDailyChallengeNumber();
  const completedToday =
    stats.daily.lastCompletedDate === todayKey && stats.daily.todayResult !== null;
  const [countdown, setCountdown] = useState(() => getCountdownToMidnight());
  const [copiedDaily, setCopiedDaily] = useState(false);

  useEffect(() => {
    if (!completedToday) return;
    const t = window.setInterval(() => setCountdown(getCountdownToMidnight()), 1000);
    return () => window.clearInterval(t);
  }, [completedToday]);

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
    <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-9 animate-card-slide">
      {/* Compact, Crisp Hero */}
      <section className="mx-auto mb-7 max-w-2xl text-center">
        <h1 className="font-pixel text-2xl leading-relaxed text-white sm:text-3xl">
          TEST YOUR{' '}
          <span className="whitespace-nowrap text-emerald-400">
            PITCH <span className="text-amber-400">IQ</span>
          </span>
        </h1>
        <p className="mt-2 text-sm text-slate-400 sm:text-base">
          European giants, World Cup legends &amp; Egyptian Premier League trivia.
        </p>
      </section>

      {/* Golden Stadium-Ticket Daily Challenge Banner */}
      <section className="mx-auto mb-7 max-w-5xl">
        <div className="ticket-banner relative overflow-hidden p-5 sm:p-6">
          {/* Subtle stadium-ticket side cutouts */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 -left-2.5 hidden h-5 w-5 -translate-y-1/2 rounded-full border border-amber-500/40 bg-[#0a1810] sm:block"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 -right-2.5 hidden h-5 w-5 -translate-y-1/2 rounded-full border border-amber-500/40 bg-[#0a1810] sm:block"
          />

          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center sm:px-2">
            <div className="min-w-0 flex-1">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-400/45 bg-amber-500/20 px-2.5 py-0.5 font-pixel text-[8px] text-amber-300">
                  <Calendar className="h-3 w-3" />
                  FEATURED MATCH · DAILY #{dailyNumber}
                </span>
                {stats.daily.currentDailyStreak > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/35 bg-emerald-500/15 px-2 py-0.5 font-mono-num text-[11px] font-bold text-emerald-300">
                    <Flame className="h-3 w-3 text-amber-400" />
                    {stats.daily.currentDailyStreak}d streak
                  </span>
                )}
              </div>

              <h2 className="text-lg font-extrabold tracking-tight text-white sm:text-xl">
                {completedToday
                  ? `Daily #${dailyNumber} Complete — ${stats.daily.todayResult?.outcomes.filter(Boolean).length}/5`
                  : 'Pitch IQ Daily · 5-Round Mixed Gauntlet'}
              </h2>
              <p className="mt-1 text-xs text-slate-300/80 sm:text-sm">
                {completedToday ? (
                  <span className="inline-flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-amber-400" />
                      Next match in{' '}
                      <strong className="font-mono-num text-amber-300">{countdown}</strong>
                    </span>
                    {stats.daily.todayResult && (
                      <span className="tracking-wider">
                        {stats.daily.todayResult.outcomes.map((o) => (o ? '🟩' : '🟥')).join('')}
                      </span>
                    )}
                  </span>
                ) : (
                  'Same 5 rounds worldwide: Career Path, Higher/Lower, Club Trail, Who Am I? & Trivia.'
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
                          ? 'border-amber-400/70 bg-amber-500/15 text-amber-300'
                          : 'border-white/10 bg-[#0b150f] text-slate-500'
                    }`}
                  >
                    {day.label}
                  </div>
                ))}
              </div>
            </div>

            {/* Perforated ticket stub CTA */}
            <div className="flex shrink-0 items-center sm:border-l sm:border-dashed sm:border-amber-500/30 sm:pl-6">
              {completedToday ? (
                <button
                  type="button"
                  onClick={handleShareDaily}
                  className="pixel-btn pixel-btn-amber inline-flex w-full items-center justify-center gap-2 px-5 py-3 text-sm font-bold cursor-pointer sm:w-auto"
                >
                  {copiedDaily ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
                  {copiedDaily ? 'Copied!' : 'Share Score'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onSelectMode('daily')}
                  className="pixel-btn pixel-btn-amber inline-flex w-full items-center justify-center gap-2 px-6 py-3 text-sm font-bold cursor-pointer sm:w-auto"
                >
                  Kick Off Daily
                  <ChevronRight className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Controls Bar: League Pool + Difficulty */}
      <div className="mx-auto mb-7 grid max-w-5xl grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="pixel-card p-4">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <h2 className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
              League Pool
            </h2>
            <span className="truncate text-xs font-medium text-emerald-400">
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
                  className={`pixel-btn flex items-center justify-center whitespace-nowrap px-2 py-2 text-xs font-bold cursor-pointer ${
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

        <section className="pixel-card p-4">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <h2 className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
              Difficulty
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
                  className={`pixel-btn flex items-center justify-center gap-1.5 whitespace-nowrap px-2 py-2 text-xs font-bold cursor-pointer ${btnTheme}`}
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

      {/* 8 Scannable, Uncluttered Game Mode Cards */}
      <section className="mx-auto max-w-5xl">
        <div className="mb-3.5 flex items-center justify-between">
          <h2 className="font-pixel text-[10px] text-slate-300 uppercase">
            GAME MODES
          </h2>
          <span className="text-xs text-slate-500">
            8 Modes · Zero Repeats
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {MODES.map((mode) => {
            const Icon = mode.icon;
            const highScore = stats.highScores[mode.id] ?? 0;

            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => onSelectMode(mode.id)}
                className="group pixel-card mode-card-hover flex min-h-[132px] flex-col justify-between p-4.5 text-left cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-lg border ${mode.accentBg} ${mode.accentText}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="font-mono-num rounded-md border border-white/10 bg-[#0b150f] px-2 py-0.5 text-[11px] font-semibold text-amber-400">
                    BEST: {highScore.toLocaleString()}
                  </span>
                </div>

                <div className="mt-4">
                  <h3 className="text-base font-bold tracking-tight text-white transition-colors group-hover:text-emerald-300">
                    {mode.title}
                  </h3>
                  <p className="mt-0.5 truncate text-xs text-slate-400">
                    {mode.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </main>
  );
}
