import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Flame,
  Lightbulb,
  Sparkles,
  XCircle,
  Zap,
} from 'lucide-react';
import { DIFFICULTY_CONFIGS, TRIVIA_QUESTIONS } from '../data/footballData';
import { Difficulty, GameResult, LeagueFilter } from '../types/game';
import { drawFromDeck } from '../utils/deckTracker';
import { filterByLeague } from '../utils/gameHelpers';
import { soundEngine } from '../utils/sound';
import { AnimatedScore } from './AnimatedScore';
import { TimerBar } from './TimerBar';

interface SuddenDeathGameProps {
  difficulty: Difficulty;
  league: LeagueFilter;
  onFinish: (result: Omit<GameResult, 'isNewHighScore' | 'previousHighScore'>) => void;
}

const MAX_LIVES = 3;
const BLITZ_DECK_SIZE = 15;

function LifeIcon({ alive }: { alive: boolean }) {
  return (
    <div
      className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-all ${
        alive
          ? 'border-rose-500/45 bg-rose-500/15'
          : 'border-white/10 bg-[#0b140e] opacity-40 animate-pop'
      }`}
      title={alive ? 'Heart remaining' : 'Life lost'}
    >
      <svg
        viewBox="0 0 11 10"
        className={`h-4 w-4 ${alive ? 'text-rose-500' : 'text-slate-600'}`}
        fill="currentColor"
        shapeRendering="crispEdges"
      >
        <rect x="1" y="1" width="3" height="1" />
        <rect x="7" y="1" width="3" height="1" />
        <rect x="0" y="2" width="5" height="2" />
        <rect x="6" y="2" width="5" height="2" />
        <rect x="0" y="4" width="11" height="2" />
        <rect x="1" y="6" width="9" height="1" />
        <rect x="2" y="7" width="7" height="1" />
        <rect x="3" y="8" width="5" height="1" />
        <rect x="4" y="9" width="3" height="1" />
        {alive && <rect x="2" y="2" width="1" height="1" fill="#fecdd3" />}
      </svg>
    </div>
  );
}

export function SuddenDeathGame({ difficulty, league, onFinish }: SuddenDeathGameProps) {
  const config = DIFFICULTY_CONFIGS[difficulty];
  const questions = useMemo(
    () =>
      drawFromDeck(
        `sudden-death:${league}`,
        filterByLeague(TRIVIA_QUESTIONS, league),
        BLITZ_DECK_SIZE,
        difficulty
      ),
    [difficulty, league]
  );

  const [qIdx, setQIdx] = useState(0);
  const [lives, setLives] = useState(MAX_LIVES);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [hintUsed, setHintUsed] = useState(false);
  const [totalHintsUsed, setTotalHintsUsed] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [timeLeft, setTimeLeft] = useState(config.suddenDeathTimer);
  const [lastPoints, setLastPoints] = useState(0);

  const lastTickSecRef = useRef<number>(config.suddenDeathTimer);
  const expiredRef = useRef(false);
  const current = questions[qIdx];
  const isAnswered = selectedIdx !== null || timedOut;
  const isCorrect = selectedIdx === current.correctIndex;

  // Countdown timer
  useEffect(() => {
    if (isAnswered) return;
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
  }, [isAnswered, qIdx]);

  // Handle timer expiry cleanly outside state updater (StrictMode-safe)
  useEffect(() => {
    if (timeLeft <= 0 && !isAnswered && !expiredRef.current) {
      expiredRef.current = true;
      setTimedOut(true);
      setLives((l) => Math.max(0, l - 1));
      setStreak(0);
      setLastPoints(0);
      soundEngine.playWrong();
    }
  }, [timeLeft, isAnswered]);

  const handleUseHint = () => {
    if (hintUsed || isAnswered) return;
    setHintUsed(true);
    setTotalHintsUsed((h) => h + 1);
    soundEngine.playHint();
  };

  const handlePick = (idx: number) => {
    if (isAnswered) return;
    setSelectedIdx(idx);

    if (idx === current.correctIndex) {
      const nextStreak = streak + 1;
      const basePoints = 100 + Math.round(timeLeft * 8) + Math.min(streak * 20, 100);
      const scaled = Math.round(basePoints * config.pointsMultiplier);
      const earned = hintUsed ? Math.round(scaled / 2) : scaled;

      setScore((s) => s + earned);
      setStreak(nextStreak);
      setMaxStreak((m) => Math.max(m, nextStreak));
      setCorrectCount((c) => c + 1);
      setLastPoints(earned);
      soundEngine.playCorrect(nextStreak);
    } else {
      setLives((l) => Math.max(0, l - 1));
      setStreak(0);
      setLastPoints(0);
      soundEngine.playWrong();
    }
  };

  const handleNext = () => {
    const totalAnswered = qIdx + 1;
    if (lives <= 0 || qIdx + 1 >= questions.length) {
      soundEngine.playWhistle();
      onFinish({
        mode: 'sudden-death',
        difficulty,
        score,
        correctCount,
        totalAnswered,
        maxStreak,
        hintsUsed: totalHintsUsed,
      });
      return;
    }

    setQIdx((i) => i + 1);
    setSelectedIdx(null);
    setTimedOut(false);
    setHintUsed(false);
    setLastPoints(0);
    setTimeLeft(config.suddenDeathTimer);
    lastTickSecRef.current = config.suddenDeathTimer;
  };

  const gameOverNow = isAnswered && (lives <= 0 || qIdx + 1 >= questions.length);

  // Keyboard shortcuts: 1-4 answer, H hint, N / Enter next
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (isAnswered && (e.key === 'n' || e.key === 'N' || e.key === 'Enter')) {
        e.preventDefault();
        handleNext();
        return;
      }
      if (!isAnswered && (e.key === 'h' || e.key === 'H')) {
        e.preventDefault();
        handleUseHint();
        return;
      }
      if (!isAnswered && ['1', '2', '3', '4'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        if (idx < current.options.length) {
          e.preventDefault();
          handlePick(idx);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Top HUD */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        {/* Lives (Footballs / Red Cards) */}
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase mr-1">
            Lives
          </span>
          {Array.from({ length: MAX_LIVES }).map((_, i) => (
            <LifeIcon key={i} alive={i < lives} />
          ))}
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
            <AnimatedScore
              value={score}
              className="font-mono-num text-base font-extrabold text-emerald-400"
            />
          </div>
        </div>
      </div>

      {/* Timer */}
      <div className="mb-6">
        <TimerBar timeLeft={timeLeft} totalTime={config.suddenDeathTimer} />
      </div>

      {/* Trivia Card */}
      <div
        key={current.id}
        className={`glass-card relative rounded-3xl p-5 sm:p-7 animate-card-flip ${
          isAnswered && isCorrect
            ? 'animate-correct-pulse border-emerald-500/70'
            : isAnswered && !isCorrect
              ? 'animate-shake border-red-500/70'
              : ''
        }`}
      >
        {isAnswered && isCorrect && lastPoints > 0 && (
          <div
            aria-live="polite"
            className="pointer-events-none absolute top-4 right-5 z-20 rounded-lg border border-emerald-400/50 bg-emerald-500/20 px-2.5 py-1 font-mono-num text-sm font-extrabold text-emerald-300 animate-float-score"
          >
            +{lastPoints} pts{streak >= 2 ? ` · 🔥${streak}` : ''}
          </div>
        )}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/35 bg-rose-500/15 px-2.5 py-1 text-[11px] font-bold tracking-wider text-rose-300 uppercase">
              <Zap className="h-3.5 w-3.5" />
              {current.category}
            </span>
            <span className="font-mono-num text-xs font-semibold text-slate-400">
              Q{qIdx + 1} / {questions.length}
            </span>
          </div>

          <button
            type="button"
            onClick={handleUseHint}
            disabled={hintUsed || isAnswered}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer disabled:cursor-not-allowed ${
              hintUsed
                ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                : 'border-white/10 bg-white/[0.04] text-slate-300 hover:border-amber-500/40 hover:bg-amber-500/10 hover:text-amber-300 disabled:opacity-45'
            }`}
          >
            <Lightbulb className="h-3.5 w-3.5" />
            {hintUsed ? 'Hint Active (-50% pts)' : 'Use Hint (-50% pts)'}
          </button>
        </div>

        <h2 className="text-xl font-bold leading-snug text-white sm:text-2xl">
          {current.question}
        </h2>

        {hintUsed && (
          <div className="mt-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-sm text-amber-200 animate-pop">
            <strong className="text-amber-400">Hint:</strong> {current.hint}
          </div>
        )}

        {/* Answer Options */}
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {current.options.map((option, idx) => {
            const isRightOption = idx === current.correctIndex;
            const isSelectedOption = idx === selectedIdx;

            let btnStyle = 'pixel-btn-dark text-[#ecfdf5]';
            if (isAnswered) {
              if (isRightOption) {
                btnStyle = 'pixel-btn-green text-[#041008]';
              } else if (isSelectedOption) {
                btnStyle = 'pixel-btn-red text-white';
              } else {
                btnStyle = 'border-[#193d24] bg-[#07140b]/70 text-slate-500';
              }
            }

            return (
              <button
                key={option}
                type="button"
                disabled={isAnswered}
                onClick={() => handlePick(idx)}
                className={`pixel-btn flex items-center justify-between px-4 py-3.5 text-left font-bold cursor-pointer disabled:cursor-default ${btnStyle}`}
              >
                <span className="flex items-center gap-3">
                  <span className="font-mono-num flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] text-xs font-bold text-slate-400">
                    {idx + 1}
                  </span>
                  <span className="text-base">{option}</span>
                </span>
                {isAnswered && isRightOption && (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
                )}
                {isAnswered && isSelectedOption && !isRightOption && (
                  <XCircle className="h-5 w-5 shrink-0 text-red-400" />
                )}
              </button>
            );
          })}
        </div>

        {/* Post-Answer Feedback */}
        {isAnswered && (
          <div className="mt-6 flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-[#0a0f1c]/85 p-4 sm:flex-row sm:items-center animate-pop">
            <div>
              <p
                className={`text-sm font-bold ${
                  isCorrect ? 'text-emerald-400' : 'text-red-400'
                }`}
              >
                {isCorrect
                  ? `Goal! +${lastPoints} pts`
                  : timedOut
                    ? 'Time expired! Red card issued.'
                    : lives <= 0
                      ? 'Sent off! Out of lives.'
                      : 'Red card! 1 life lost.'}
              </p>
              <p className="mt-0.5 text-xs text-slate-400">{current.explanation}</p>
            </div>

            <button
              type="button"
              onClick={handleNext}
              className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition cursor-pointer ${
                gameOverNow
                  ? 'bg-amber-500 text-[#0a0f1c] hover:bg-amber-400 shadow-lg shadow-amber-500/25'
                  : 'bg-emerald-500 text-[#0a0f1c] hover:bg-emerald-400 shadow-lg shadow-emerald-500/25'
              }`}
            >
              {gameOverNow ? (
                <>
                  <Sparkles className="h-4 w-4" />
                  Full-Time Summary
                </>
              ) : (
                <>
                  Next Question
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
