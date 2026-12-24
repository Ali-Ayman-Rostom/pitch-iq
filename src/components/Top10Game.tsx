import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  Flame,
  ListOrdered,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  DIFFICULTY_CONFIGS,
  SEARCHABLE_ALL_ENTITIES,
  TOP_10_LISTS,
} from '../data/footballData';
import { Difficulty, GameResult, LeagueFilter } from '../types/game';
import { drawFromDeck } from '../utils/deckTracker';
import { isFuzzyMatch } from '../utils/fuzzyMatch';
import { filterByLeague } from '../utils/gameHelpers';
import { soundEngine } from '../utils/sound';
import { PlayerAutocomplete } from './PlayerAutocomplete';
import { TimerBar } from './TimerBar';

interface Top10GameProps {
  difficulty: Difficulty;
  league: LeagueFilter;
  onFinish: (result: Omit<GameResult, 'isNewHighScore' | 'previousHighScore'>) => void;
}

export function Top10Game({ difficulty, league, onFinish }: Top10GameProps) {
  const config = DIFFICULTY_CONFIGS[difficulty];
  const list = useMemo(
    () =>
      drawFromDeck(
        `top-10:${league}`,
        filterByLeague(TOP_10_LISTS, league),
        1,
        difficulty
      )[0],
    [difficulty, league]
  );

  const [foundRanks, setFoundRanks] = useState<number[]>([]);
  const [recentRank, setRecentRank] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err' | 'dup'; text: string } | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [timeLeft, setTimeLeft] = useState(config.top10Timer);
  const [ended, setEnded] = useState(false);

  const lastTickSecRef = useRef<number>(config.top10Timer);
  const expiredRef = useRef(false);

  const foundSet = useMemo(() => new Set(foundRanks), [foundRanks]);
  const foundNames = useMemo(
    () => list.entries.filter((e) => foundSet.has(e.rank)).map((e) => e.name),
    [list.entries, foundSet]
  );
  const allFound = foundRanks.length >= list.entries.length;

  useEffect(() => {
    if (ended) return;
    expiredRef.current = false;

    const interval = window.setInterval(() => {
      setTimeLeft((prev) => {
        const next = Math.max(0, +(prev - 0.1).toFixed(1));
        const wholeSec = Math.ceil(next);
        if (wholeSec <= 5 && wholeSec > 0 && wholeSec !== lastTickSecRef.current) {
          lastTickSecRef.current = wholeSec;
          soundEngine.playTick(wholeSec <= 2);
        }
        return next;
      });
    }, 100);

    return () => window.clearInterval(interval);
  }, [ended]);

  useEffect(() => {
    if (timeLeft <= 0 && !ended && !expiredRef.current) {
      expiredRef.current = true;
      setEnded(true);
      soundEngine.playWhistle();
    }
  }, [timeLeft, ended]);

  const handleGuess = (guess: string) => {
    if (ended) return;
    const trimmed = guess.trim();
    if (!trimmed) return;

    const match = list.entries.find((entry) =>
      isFuzzyMatch(trimmed, entry.name, entry.aliases)
    );

    if (!match) {
      setStreak(0);
      setFeedback({ type: 'err', text: `"${trimmed}" isn't on this Top 10 list.` });
      soundEngine.playWrong();
      return;
    }

    if (foundSet.has(match.rank)) {
      setFeedback({ type: 'dup', text: `${match.name} (#${match.rank}) is already unlocked.` });
      return;
    }

    const nextFound = [...foundRanks, match.rank];
    const nextStreak = streak + 1;
    const basePts = 85 + match.rank * 5 + Math.min(streak * 10, 50);
    const earned = Math.round(basePts * config.pointsMultiplier);

    setFoundRanks(nextFound);
    setRecentRank(match.rank);
    setScore((s) => s + earned);
    setStreak(nextStreak);
    setMaxStreak((m) => Math.max(m, nextStreak));
    setFeedback({ type: 'ok', text: `#${match.rank} ${match.name} unlocked! +${earned} pts` });
    soundEngine.playCorrect(nextStreak);

    if (nextFound.length >= list.entries.length) {
      const timeBonus = Math.round(timeLeft * 2 * config.pointsMultiplier);
      setScore((s) => s + timeBonus);
      setEnded(true);
      soundEngine.playWhistle();
    }
  };

  const handleGiveUp = () => {
    if (ended) return;
    setEnded(true);
    soundEngine.playWhistle();
  };

  const handleFinish = () => {
    onFinish({
      mode: 'top-10',
      difficulty,
      score,
      correctCount: foundRanks.length,
      totalAnswered: list.entries.length,
      maxStreak,
    });
  };

  return (
    <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Top HUD */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300">
            <ListOrdered className="h-3.5 w-3.5" />
            {list.category}
          </span>
          <span className="led-box px-3 py-1.5 text-xs font-semibold text-slate-300">
            Found <span className="font-mono-num font-bold text-emerald-400">{foundRanks.length}</span> / 10
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          {streak > 0 && !ended && (
            <div
              className={`flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-300 ${
                streak >= 2 ? 'animate-streak-pulse' : ''
              }`}
            >
              <Flame className="h-3.5 w-3.5 text-amber-400" />
              <span className="font-mono-num">{streak}</span>
            </div>
          )}
          <div className="led-box px-3.5 py-1.5">
            <span className="mr-2 text-[11px] font-medium text-slate-400 uppercase">Score</span>
            <span className="font-mono-num text-sm font-bold text-emerald-400">
              {score.toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      {/* Timer */}
      <div className="mb-5">
        <TimerBar timeLeft={timeLeft} totalTime={config.top10Timer} />
      </div>

      <div className="pixel-card p-5 sm:p-7 animate-card-slide">
        {/* Header */}
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="font-pixel text-[9px] text-emerald-400 uppercase">
              TOP 10 LIST GUESSER
            </span>
            <h2 className="mt-1.5 text-xl font-extrabold text-white sm:text-2xl">
              {list.title}
            </h2>
            <p className="mt-0.5 text-sm text-slate-400">{list.subtitle}</p>
          </div>

          {!ended && (
            <button
              type="button"
              onClick={handleGiveUp}
              className="pixel-btn pixel-btn-dark inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-rose-300 hover:border-rose-500/50 cursor-pointer"
            >
              <Eye className="h-3.5 w-3.5" />
              Give Up / Reveal
            </button>
          )}
        </div>

        {/* Autocomplete Search Input */}
        {!ended && (
          <div className="mb-5">
            <PlayerAutocomplete
              onGuess={handleGuess}
              options={SEARCHABLE_ALL_ENTITIES}
              excludeGuesses={foundNames}
              placeholder="Search and select a name from the list..."
            />

            {feedback && (
              <p
                className={`mt-2 text-xs font-semibold ${
                  feedback.type === 'ok'
                    ? 'text-emerald-400'
                    : feedback.type === 'dup'
                      ? 'text-amber-400'
                      : 'text-rose-400'
                }`}
              >
                {feedback.text}
              </p>
            )}
          </div>
        )}

        {/* 10 Numbered Slots */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {list.entries.map((entry) => {
            const isFound = foundSet.has(entry.rank);
            const isMissedReveal = ended && !isFound;
            const isRecent = recentRank === entry.rank;

            return (
              <div
                key={entry.rank}
                className={`flex items-center justify-between rounded-lg border px-3.5 py-3 transition-all ${
                  isFound
                    ? `border-emerald-500/45 bg-emerald-500/10 ${isRecent ? 'animate-pop' : ''}`
                    : isMissedReveal
                      ? 'border-rose-500/35 bg-rose-500/10'
                      : 'border-white/[0.08] bg-[#0b140e]'
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`font-mono-num flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-xs font-bold ${
                      isFound
                        ? 'bg-emerald-500 text-[#04130b]'
                        : isMissedReveal
                          ? 'bg-rose-500/25 text-rose-300'
                          : 'bg-white/[0.06] text-slate-400'
                    }`}
                  >
                    {entry.rank}
                  </span>

                  {isFound || isMissedReveal ? (
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="text-sm leading-none" aria-hidden="true">
                        {entry.flag}
                      </span>
                      <span
                        className={`truncate text-sm font-semibold ${
                          isFound ? 'text-white' : 'text-rose-200'
                        }`}
                      >
                        {entry.name}
                      </span>
                    </div>
                  ) : (
                    <span className="font-mono-num text-xs tracking-widest text-slate-600">
                      — — — — — —
                    </span>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={`font-mono-num text-xs font-semibold ${
                      isFound
                        ? 'text-emerald-300'
                        : isMissedReveal
                          ? 'text-rose-300/80'
                          : 'text-slate-500'
                    }`}
                  >
                    {entry.stat}
                  </span>
                  {isFound && <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
                  {isMissedReveal && <XCircle className="h-4 w-4 text-rose-400" />}
                </div>
              </div>
            );
          })}
        </div>

        {/* End Banner */}
        {ended && (
          <div className="mt-6 flex flex-col items-center justify-between gap-4 rounded-lg border border-white/12 bg-[#0b140e] p-4 sm:flex-row animate-pop">
            <div>
              <p className={`text-sm font-bold ${allFound ? 'text-emerald-400' : 'text-amber-400'}`}>
                {allFound
                  ? 'Clean Sweep! You named all 10!'
                  : `Full Time! You named ${foundRanks.length} of 10.`}
              </p>
              <p className="text-xs text-slate-400">
                Missed entries are highlighted in crimson above.
              </p>
            </div>
            <button
              type="button"
              onClick={handleFinish}
              className="pixel-btn pixel-btn-green inline-flex shrink-0 items-center gap-2 px-5 py-2.5 text-sm font-bold cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
              Full-Time Summary
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
