import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Flame,
  Lightbulb,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import { DIFFICULTY_CONFIGS, HIGHER_LOWER_ENTITIES } from '../data/footballData';
import { Difficulty, GameResult, LeagueFilter, StatCategory, StatEntity } from '../types/game';
import { drawFromDeck } from '../utils/deckTracker';
import { filterByLeague, shuffle } from '../utils/gameHelpers';
import { soundEngine } from '../utils/sound';
import { AvatarBadge } from './AvatarBadge';
import { TimerBar } from './TimerBar';

interface HigherLowerGameProps {
  difficulty: Difficulty;
  league: LeagueFilter;
  onFinish: (result: Omit<GameResult, 'isNewHighScore' | 'previousHighScore'>) => void;
}

interface StatPair {
  id: string;
  left: StatEntity;
  right: StatEntity;
  category: StatCategory;
  difficulty: Difficulty;
}

function buildPairs(difficulty: Difficulty, league: LeagueFilter): StatPair[] {
  const filtered = filterByLeague(HIGHER_LOWER_ENTITIES, league);
  const categories = shuffle(Array.from(new Set(filtered.map((e) => e.statCategory))));

  const allPairs: StatPair[] = [];

  for (const cat of categories) {
    const group = shuffle(filtered.filter((e) => e.statCategory === cat));
    for (let i = 0; i < group.length - 1; i++) {
      const a = group[i];
      const b = group[i + 1];
      if (a.statValue !== b.statValue) {
        const pairId = [a.id, b.id].sort().join('__');
        allPairs.push({
          id: pairId,
          left: a,
          right: b,
          category: cat,
          difficulty: b.difficulty,
        });
      }
    }
  }

  return drawFromDeck(`higher-lower:${league}`, allPairs, Math.min(20, allPairs.length), difficulty);
}

export function HigherLowerGame({ difficulty, league, onFinish }: HigherLowerGameProps) {
  const config = DIFFICULTY_CONFIGS[difficulty];
  const pairs = useMemo(() => buildPairs(difficulty, league), [difficulty, league]);

  const [pairIdx, setPairIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [hintUsed, setHintUsed] = useState(false);
  const [choice, setChoice] = useState<'higher' | 'lower' | 'timeout' | null>(null);
  const [outcome, setOutcome] = useState<'correct' | 'wrong' | null>(null);
  const [displayValue, setDisplayValue] = useState(0);
  const [timeLeft, setTimeLeft] = useState(config.higherLowerTimer);
  const [lastPoints, setLastPoints] = useState(0);

  const lastTickSecRef = useRef<number>(config.higherLowerTimer);
  const expiredRef = useRef(false);
  const current = pairs[pairIdx];
  const isRevealed = choice !== null;

  // Countdown timer
  useEffect(() => {
    if (isRevealed) return;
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
  }, [isRevealed, pairIdx]);

  // Handle timer expiry cleanly outside state updater (StrictMode-safe)
  useEffect(() => {
    if (timeLeft <= 0 && !isRevealed && !expiredRef.current) {
      expiredRef.current = true;
      setChoice('timeout');
      setOutcome('wrong');
      setDisplayValue(current.right.statValue);
      setLastPoints(0);
      soundEngine.playWrong();
    }
  }, [timeLeft, isRevealed, current.right.statValue]);

  // Smooth count-up animation when revealed
  useEffect(() => {
    if (!isRevealed) {
      setDisplayValue(0);
      return;
    }

    const target = current.right.statValue;
    const duration = 520;
    const start = performance.now();
    let rafId = 0;

    const animate = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / duration);
      // easeOutCubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(target * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(animate);
      }
    };

    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
  }, [isRevealed, current.right.statValue]);

  const handleUseHint = () => {
    if (hintUsed || isRevealed) return;
    setHintUsed(true);
    soundEngine.playHint();
  };

  const handleGuess = (guess: 'higher' | 'lower') => {
    if (isRevealed) return;
    setChoice(guess);

    const isRightHigher = current.right.statValue >= current.left.statValue;
    const isCorrect =
      (guess === 'higher' && isRightHigher) ||
      (guess === 'lower' && !isRightHigher);

    if (isCorrect) {
      const nextStreak = streak + 1;
      const basePoints = 90 + Math.round(timeLeft * 4) + Math.min(streak * 20, 120);
      const scaled = Math.round(basePoints * config.pointsMultiplier);
      const earned = hintUsed ? Math.round(scaled / 2) : scaled;

      setOutcome('correct');
      setScore((s) => s + earned);
      setStreak(nextStreak);
      setMaxStreak((m) => Math.max(m, nextStreak));
      setCorrectCount((c) => c + 1);
      setLastPoints(earned);
      soundEngine.playCorrect(nextStreak);
    } else {
      setOutcome('wrong');
      setLastPoints(0);
      soundEngine.playWrong();
    }
  };

  const handleContinue = () => {
    const totalAnswered = pairIdx + 1;

    if (outcome === 'wrong' || pairIdx + 1 >= pairs.length) {
      soundEngine.playWhistle();
      onFinish({
        mode: 'higher-lower',
        difficulty,
        score,
        correctCount,
        totalAnswered,
        maxStreak,
      });
      return;
    }

    setPairIdx((i) => i + 1);
    setChoice(null);
    setOutcome(null);
    setHintUsed(false);
    setLastPoints(0);
    setTimeLeft(config.higherLowerTimer);
    lastTickSecRef.current = config.higherLowerTimer;
  };

  return (
    <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Top HUD */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-bold tracking-wider text-amber-300 uppercase">
            <Trophy className="h-3.5 w-3.5" />
            {current.category}
          </span>
          <span className="rounded-xl border border-white/10 bg-[#111827] px-3 py-1.5 text-xs font-semibold text-slate-400">
            DUEL <span className="font-mono-num text-white">{pairIdx + 1}</span>
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          {streak > 0 && (
            <div
              className={`flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-300 ${
                streak >= 2 ? 'animate-streak-pulse' : ''
              }`}
            >
              <Flame className="h-4 w-4 text-amber-400" />
              <span className="font-mono-num">{streak}</span> STREAK
            </div>
          )}
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5">
            <span className="mr-2 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              Score
            </span>
            <span className="font-mono-num text-base font-extrabold text-emerald-400">
              {score.toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      {/* Timer */}
      <div className="mb-6">
        <TimerBar timeLeft={timeLeft} totalTime={config.higherLowerTimer} />
      </div>

      {/* Header + Hint */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
          DOES <span className="text-amber-400">{current.right.name.toUpperCase()}</span> HAVE MORE OR FEWER?
        </h2>
        <button
          type="button"
          onClick={handleUseHint}
          disabled={hintUsed || isRevealed}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer disabled:cursor-not-allowed ${
            hintUsed
              ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
              : 'border-white/10 bg-white/[0.04] text-slate-300 hover:border-amber-500/40 hover:bg-amber-500/10 hover:text-amber-300 disabled:opacity-45'
          }`}
        >
          <Lightbulb className="h-3.5 w-3.5" />
          {hintUsed ? 'Hint Active (-50% pts)' : 'Hint (-50% pts)'}
        </button>
      </div>

      {hintUsed && (
        <div className="mb-5 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-sm text-amber-200 animate-pop">
          <strong className="text-amber-400">Scout Clue:</strong> {current.right.hint}
        </div>
      )}

      {/* Side-by-Side Comparison Cards */}
      <div
        key={`${current.left.id}-${current.right.id}-${pairIdx}`}
        className="relative grid grid-cols-1 gap-4 md:grid-cols-2 animate-card-slide"
      >
        {/* VS Badge (Desktop Center) */}
        <div className="pointer-events-none absolute top-1/2 left-1/2 z-20 hidden -translate-x-1/2 -translate-y-1/2 md:flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-[#0a0f1c] font-display text-lg font-extrabold text-amber-400 shadow-xl">
          VS
        </div>

        {/* Left Card (Known Stat) */}
        <div className="glass-card flex flex-col items-center justify-between rounded-3xl p-6 text-center">
          <div className="flex flex-col items-center">
            <AvatarBadge
              initials={current.left.initials}
              flag={current.left.flag}
              accentColor={current.left.accentColor}
              type={current.left.type}
              size="lg"
            />
            <h3 className="font-display mt-4 text-3xl font-extrabold text-white">
              {current.left.name}
            </h3>
            <p className="text-xs font-medium text-slate-400">{current.left.subtitle}</p>
          </div>

          <div className="mt-6 w-full rounded-2xl border border-white/[0.07] bg-[#0a0f1c]/80 py-5 px-4">
            <div className="text-[11px] font-bold tracking-widest text-slate-400 uppercase">
              {current.category}
            </div>
            <div className="font-mono-num mt-1 text-5xl font-extrabold text-emerald-400">
              {current.left.statValue.toLocaleString()}
            </div>
            <div className="mt-1 text-xs font-semibold text-slate-400 uppercase">
              {current.left.statUnit}
            </div>
          </div>
        </div>

        {/* VS Divider (Mobile) */}
        <div className="flex items-center justify-center gap-3 py-0.5 md:hidden" aria-hidden="true">
          <div className="h-px flex-1 bg-white/10" />
          <div className="flex h-9 w-9 items-center justify-center rounded-full border border-amber-500/40 bg-[#0a0f1c] font-display text-sm font-extrabold text-amber-400 shadow-lg">
            VS
          </div>
          <div className="h-px flex-1 bg-white/10" />
        </div>

        {/* Right Card (Challenger) */}
        <div
          className={`glass-card flex flex-col items-center justify-between rounded-3xl p-6 text-center transition-all ${
            outcome === 'correct'
              ? 'border-emerald-500/60 shadow-[0_0_32px_-8px_rgba(16,185,129,0.55)]'
              : outcome === 'wrong'
                ? 'border-red-500/60 animate-shake'
                : ''
          }`}
        >
          <div className="flex flex-col items-center">
            <AvatarBadge
              initials={current.right.initials}
              flag={current.right.flag}
              accentColor={current.right.accentColor}
              type={current.right.type}
              size="lg"
            />
            <h3 className="font-display mt-4 text-3xl font-extrabold text-white">
              {current.right.name}
            </h3>
            <p className="text-xs font-medium text-slate-400">{current.right.subtitle}</p>
          </div>

          <div className="mt-6 w-full rounded-2xl border border-white/[0.07] bg-[#0a0f1c]/80 py-5 px-4">
            <div className="text-[11px] font-bold tracking-widest text-slate-400 uppercase">
              {current.category}
            </div>

            {!isRevealed ? (
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleGuess('higher')}
                  className="pixel-btn pixel-btn-green flex flex-col items-center justify-center gap-1 py-3.5 cursor-pointer"
                >
                  <ArrowUp className="h-5 w-5" />
                  <span className="font-pixel text-[11px]">
                    HIGHER
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handleGuess('lower')}
                  className="pixel-btn pixel-btn-red flex flex-col items-center justify-center gap-1 py-3.5 cursor-pointer"
                >
                  <ArrowDown className="h-5 w-5" />
                  <span className="font-pixel text-[11px]">
                    LOWER
                  </span>
                </button>
              </div>
            ) : (
              <div className="animate-pop">
                <div
                  className={`font-mono-num mt-1 text-5xl font-extrabold ${
                    outcome === 'correct' ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {displayValue.toLocaleString()}
                </div>
                <div className="mt-1 text-xs font-semibold text-slate-400 uppercase">
                  {current.right.statUnit}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Reveal Result Footer */}
      {isRevealed && (
        <div className="mt-5 glass-card flex flex-col justify-between gap-4 rounded-2xl p-4 sm:flex-row sm:items-center animate-pop">
          <div className="flex items-center gap-3">
            {outcome === 'correct' ? (
              <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-400" />
            ) : (
              <XCircle className="h-6 w-6 shrink-0 text-red-400" />
            )}
            <div>
              <p
                className={`text-sm font-bold ${
                  outcome === 'correct' ? 'text-emerald-400' : 'text-red-400'
                }`}
              >
                {outcome === 'correct'
                  ? `Nailed it! +${lastPoints} pts`
                  : choice === 'timeout'
                    ? 'Time expired! Streak over.'
                    : 'Wrong call! Streak ended.'}
              </p>
              <p className="text-xs text-slate-400">
                {current.right.name} ({current.right.statValue}) vs {current.left.name} ({current.left.statValue})
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleContinue}
            className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition cursor-pointer ${
              outcome === 'correct' && pairIdx + 1 < pairs.length
                ? 'bg-emerald-500 text-[#0a0f1c] hover:bg-emerald-400 shadow-lg shadow-emerald-500/25'
                : 'bg-amber-500 text-[#0a0f1c] hover:bg-amber-400 shadow-lg shadow-amber-500/25'
            }`}
          >
            {outcome === 'correct' && pairIdx + 1 < pairs.length ? (
              <>
                Next Duel
                <ArrowRight className="h-4 w-4" />
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                View Full-Time Summary
              </>
            )}
          </button>
        </div>
      )}
    </main>
  );
}
