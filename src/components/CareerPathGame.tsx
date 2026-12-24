import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  Flame,
  Lightbulb,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { CAREER_PLAYERS, DIFFICULTY_CONFIGS } from '../data/footballData';
import { Difficulty, GameResult, LeagueFilter } from '../types/game';
import { drawFromDeck } from '../utils/deckTracker';
import { filterByLeague, shuffle } from '../utils/gameHelpers';
import { soundEngine } from '../utils/sound';
import { AnimatedScore } from './AnimatedScore';
import { AvatarBadge } from './AvatarBadge';
import { TimerBar } from './TimerBar';

interface CareerPathGameProps {
  difficulty: Difficulty;
  league: LeagueFilter;
  onFinish: (result: Omit<GameResult, 'isNewHighScore' | 'previousHighScore'>) => void;
}

const TOTAL_ROUNDS = 8;

export function CareerPathGame({ difficulty, league, onFinish }: CareerPathGameProps) {
  const config = DIFFICULTY_CONFIGS[difficulty];

  const rounds = useMemo(
    () =>
      drawFromDeck(
        `career-path:${league}`,
        filterByLeague(CAREER_PLAYERS, league),
        TOTAL_ROUNDS,
        difficulty
      ).map((player) => ({
        ...player,
        shuffledOptions: shuffle(player.options),
      })),
    [difficulty, league]
  );

  const [roundIdx, setRoundIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [hintUsed, setHintUsed] = useState(false);
  const [totalHintsUsed, setTotalHintsUsed] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [timeLeft, setTimeLeft] = useState(config.careerTimer);
  const [lastPoints, setLastPoints] = useState<number | null>(null);

  const lastTickSecRef = useRef<number>(config.careerTimer);
  const expiredRef = useRef(false);
  const current = rounds[roundIdx];
  const isAnswered = selectedOption !== null || timedOut;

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
  }, [isAnswered, roundIdx]);

  // Handle timer expiry cleanly outside state updater (StrictMode-safe)
  useEffect(() => {
    if (timeLeft <= 0 && !isAnswered && !expiredRef.current) {
      expiredRef.current = true;
      setTimedOut(true);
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

  const handlePick = (option: string) => {
    if (isAnswered) return;
    setSelectedOption(option);

    const isCorrect = option === current.name;
    if (isCorrect) {
      const nextStreak = streak + 1;
      const basePoints = 100 + Math.round(timeLeft * 5) + Math.min(streak * 15, 75);
      const scaled = Math.round(basePoints * config.pointsMultiplier);
      const earned = hintUsed ? Math.round(scaled / 2) : scaled;

      setScore((s) => s + earned);
      setStreak(nextStreak);
      setMaxStreak((m) => Math.max(m, nextStreak));
      setCorrectCount((c) => c + 1);
      setLastPoints(earned);
      soundEngine.playCorrect(nextStreak);
    } else {
      setStreak(0);
      setLastPoints(0);
      soundEngine.playWrong();
    }
  };

  const handleNext = () => {
    if (roundIdx + 1 >= rounds.length) {
      soundEngine.playWhistle();
      onFinish({
        mode: 'career-path',
        difficulty,
        score,
        correctCount,
        totalAnswered: rounds.length,
        maxStreak,
        hintsUsed: totalHintsUsed,
      });
      return;
    }

    setRoundIdx((i) => i + 1);
    setSelectedOption(null);
    setTimedOut(false);
    setHintUsed(false);
    setLastPoints(null);
    setTimeLeft(config.careerTimer);
    lastTickSecRef.current = config.careerTimer;
  };

  const isCorrectSelection = selectedOption === current.name;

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
        const opt = current.shuffledOptions[Number(e.key) - 1];
        if (opt) {
          e.preventDefault();
          handlePick(opt);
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
        <div className="flex items-center gap-2.5">
          <span className="rounded-xl border border-white/10 bg-[#111827] px-3 py-1.5 text-xs font-bold tracking-wider text-slate-300">
            PLAYER <span className="font-mono-num text-emerald-400">{roundIdx + 1}</span> / {rounds.length}
          </span>
          <span className="rounded-xl border border-white/10 bg-[#111827] px-3 py-1.5 text-xs font-semibold text-slate-400 uppercase">
            {config.label} · {config.pointsMultiplier}x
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
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-right">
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

      {/* Timer Bar */}
      <div className="mb-6">
        <TimerBar timeLeft={timeLeft} totalTime={config.careerTimer} />
      </div>

      {/* Main Question Card */}
      <div
        key={current.id}
        className={`glass-card relative rounded-3xl p-5 sm:p-7 animate-card-flip ${
          isAnswered && isCorrectSelection
            ? 'animate-correct-pulse border-emerald-500/70'
            : isAnswered && !isCorrectSelection
              ? 'animate-shake border-red-500/70'
              : ''
        }`}
      >
        {isAnswered && isCorrectSelection && lastPoints !== null && lastPoints > 0 && (
          <div
            aria-live="polite"
            className="pointer-events-none absolute top-4 right-5 z-20 rounded-lg border border-emerald-400/50 bg-emerald-500/20 px-2.5 py-1 font-mono-num text-sm font-extrabold text-emerald-300 animate-float-score"
          >
            +{lastPoints} pts{streak >= 2 ? ` · 🔥${streak}` : ''}
          </div>
        )}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold tracking-widest text-emerald-400 uppercase">
              Guess The Player
            </span>
            <h2 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
              WHOSE CAREER PATH IS THIS?
            </h2>
          </div>

          <button
            type="button"
            onClick={handleUseHint}
            disabled={hintUsed || isAnswered}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition cursor-pointer disabled:cursor-not-allowed ${
              hintUsed
                ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                : 'border-white/10 bg-white/[0.04] text-slate-300 hover:border-amber-500/40 hover:bg-amber-500/10 hover:text-amber-300 disabled:opacity-45'
            }`}
          >
            <Lightbulb className="h-3.5 w-3.5" />
            {hintUsed ? 'Hint Active (-50% pts)' : 'Use Hint (-50% pts)'}
          </button>
        </div>

        {/* Hint Banner */}
        {hintUsed && (
          <div className="mb-5 flex items-center gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200 animate-pop">
            <span className="text-xl" aria-hidden="true">
              {current.flag}
            </span>
            <div>
              <span className="text-[11px] font-bold tracking-wider text-amber-400 uppercase">
                Scout Report
              </span>
              <p className="font-medium text-white">
                Nationality: <span className="text-amber-300">{current.nationality}</span> · Position:{' '}
                <span className="text-amber-300">{current.position}</span>
              </p>
            </div>
          </div>
        )}

        {/* Career Path Visual Timeline */}
        <div className="mb-6 rounded-2xl border border-white/[0.07] bg-[#0a0f1c]/75 p-3.5 sm:p-5">
          {/* Mobile: clean vertical timeline stepper; Desktop: horizontal wrapped flow */}
          <div className="flex flex-col gap-1.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-1.5 sm:gap-y-2.5">
            {current.career.map((step, index) => (
              <div
                key={`${step.club}-${step.years}-${index}`}
                className="flex flex-col items-stretch sm:flex-row sm:items-center sm:gap-1.5"
              >
                <div className="flex items-center justify-between gap-2.5 rounded-xl border border-white/10 bg-[#111827] px-3 py-2 shadow-sm sm:justify-start">
                  <div className="flex items-center gap-2.5">
                    <span className="text-base leading-none" aria-hidden="true">
                      {step.flag}
                    </span>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-bold text-white leading-tight">
                          {step.club}
                        </span>
                        {step.isLoan && (
                          <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-bold text-sky-300 uppercase">
                            Loan
                          </span>
                        )}
                      </div>
                      <div className="font-mono-num text-[11px] font-medium text-emerald-400/90 sm:block hidden">
                        {step.years}
                      </div>
                    </div>
                  </div>
                  <div className="font-mono-num text-[11px] font-medium text-emerald-400/90 sm:hidden">
                    {step.years}
                  </div>
                </div>

                {index < current.career.length - 1 && (
                  <>
                    <div className="flex justify-center py-0.5 sm:hidden" aria-hidden="true">
                      <ArrowDown className="h-3.5 w-3.5 text-emerald-500/75" />
                    </div>
                    <ArrowRight
                      className="hidden h-4 w-4 shrink-0 text-emerald-500/75 sm:block"
                      aria-hidden="true"
                    />
                  </>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* 4 Multiple Choice Options */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {current.shuffledOptions.map((option, i) => {
            const isThisCorrect = option === current.name;
            const isThisSelected = option === selectedOption;

            let btnStyle = 'pixel-btn-dark text-[#ecfdf5]';
            if (isAnswered) {
              if (isThisCorrect) {
                btnStyle = 'pixel-btn-green text-[#041008]';
              } else if (isThisSelected) {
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
                onClick={() => handlePick(option)}
                className={`pixel-btn group flex items-center justify-between px-4 py-3.5 text-left font-bold cursor-pointer disabled:cursor-default ${btnStyle}`}
              >
                <span className="flex items-center gap-3">
                  <span className="font-mono-num flex h-7 w-7 items-center justify-center rounded-lg bg-white/[0.06] text-xs font-bold text-slate-400">
                    {i + 1}
                  </span>
                  <span className="text-base">{option}</span>
                </span>
                {isAnswered && isThisCorrect && (
                  <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
                )}
                {isAnswered && isThisSelected && !isThisCorrect && (
                  <XCircle className="h-5 w-5 text-red-400 shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        {/* Post-Answer Reveal Footer */}
        {isAnswered && (
          <div className="mt-6 flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-[#0a0f1c]/85 p-4 sm:flex-row sm:items-center animate-pop">
            <div className="flex items-center gap-3.5">
              <AvatarBadge
                initials={current.initials}
                flag={current.flag}
                accentColor={current.accentColor}
                size="sm"
              />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`text-sm font-bold ${
                      isCorrectSelection ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    {isCorrectSelection
                      ? `Spot on! +${lastPoints ?? 0} pts`
                      : timedOut
                        ? `Time's up! It was ${current.name}`
                        : `Not quite — it was ${current.name}`}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-400">
                  <strong className="text-amber-400">Did You Know?</strong> {current.funFact}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleNext}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-[#0a0f1c] shadow-lg shadow-emerald-500/25 transition hover:bg-emerald-400 cursor-pointer"
            >
              {roundIdx + 1 >= rounds.length ? (
                <>
                  <Sparkles className="h-4 w-4" />
                  Full-Time Summary
                </>
              ) : (
                <>
                  Next Player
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
