import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  Flame,
  Footprints,
  SkipForward,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { CAREER_PLAYERS, DIFFICULTY_CONFIGS } from '../data/footballData';
import { Difficulty, GameResult, LeagueFilter } from '../types/game';
import { drawFromDeck } from '../utils/deckTracker';
import { isFuzzyMatch } from '../utils/fuzzyMatch';
import { filterByLeague } from '../utils/gameHelpers';
import { soundEngine } from '../utils/sound';
import { AvatarBadge } from './AvatarBadge';
import { PlayerAutocomplete } from './PlayerAutocomplete';

interface ClubTrailGameProps {
  difficulty: Difficulty;
  league: LeagueFilter;
  onFinish: (result: Omit<GameResult, 'isNewHighScore' | 'previousHighScore'>) => void;
}

const TOTAL_ROUNDS = 5;

export function ClubTrailGame({ difficulty, league, onFinish }: ClubTrailGameProps) {
  const config = DIFFICULTY_CONFIGS[difficulty];
  const rounds = useMemo(() => {
    const eligible = filterByLeague(CAREER_PLAYERS, league).filter(
      (p) => p.career.length >= 3
    );
    return drawFromDeck(`club-trail:${league}`, eligible, TOTAL_ROUNDS, difficulty);
  }, [difficulty, league]);

  const [roundIdx, setRoundIdx] = useState(0);
  const [revealedCount, setRevealedCount] = useState(1);
  const [wrongGuesses, setWrongGuesses] = useState<string[]>([]);
  const [roundStatus, setRoundStatus] = useState<'playing' | 'won' | 'lost'>('playing');
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [lastPoints, setLastPoints] = useState(0);

  const current = rounds[roundIdx];
  const totalClubs = current.career.length;

  // Fewer clubs needed = dramatically higher score
  const potentialPoints = Math.round(
    Math.max(60, 260 - (revealedCount - 1) * Math.round(180 / Math.max(1, totalClubs - 1))) *
      config.pointsMultiplier
  );

  const revealNextClub = () => {
    if (roundStatus !== 'playing') return;
    if (revealedCount < totalClubs) {
      setRevealedCount((c) => c + 1);
      soundEngine.playHint();
    } else {
      // Out of clubs to reveal — round lost
      setRoundStatus('lost');
      setStreak(0);
      setLastPoints(0);
      soundEngine.playWrong();
    }
  };

  const handleGuess = (guess: string) => {
    if (roundStatus !== 'playing') return;

    if (isFuzzyMatch(guess, current.name, current.aliases ?? [])) {
      const nextStreak = streak + 1;
      const streakBonus = Math.min(streak * 20, 80);
      const earned = potentialPoints + Math.round(streakBonus * config.pointsMultiplier);

      setRoundStatus('won');
      setRevealedCount(totalClubs);
      setScore((s) => s + earned);
      setStreak(nextStreak);
      setMaxStreak((m) => Math.max(m, nextStreak));
      setCorrectCount((c) => c + 1);
      setLastPoints(earned);
      soundEngine.playCorrect(nextStreak);
    } else {
      setWrongGuesses((prev) => [...prev, guess]);
      if (revealedCount < totalClubs) {
        setRevealedCount((c) => c + 1);
        soundEngine.playWrong();
      } else {
        setRoundStatus('lost');
        setStreak(0);
        setLastPoints(0);
        soundEngine.playWrong();
      }
    }
  };

  const handleNextRound = () => {
    if (roundIdx + 1 >= rounds.length) {
      soundEngine.playWhistle();
      onFinish({
        mode: 'club-trail',
        difficulty,
        score,
        correctCount,
        totalAnswered: rounds.length,
        maxStreak,
      });
      return;
    }

    setRoundIdx((i) => i + 1);
    setRevealedCount(1);
    setWrongGuesses([]);
    setRoundStatus('playing');
    setLastPoints(0);
  };

  return (
    <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Top HUD */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-1.5 text-xs font-bold tracking-wider text-sky-300 uppercase">
            <Footprints className="h-3.5 w-3.5" />
            PLAYER <span className="font-mono-num">{roundIdx + 1}</span> / {rounds.length}
          </span>
          <span className="rounded-xl border border-white/10 bg-[#111827] px-3 py-1.5 text-xs font-bold text-slate-300">
            CLUBS <span className="font-mono-num text-emerald-400">{revealedCount}</span> / {totalClubs}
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
              <span className="font-mono-num">{streak}</span>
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

      <div key={current.id} className="glass-card rounded-3xl p-5 sm:p-7 animate-card-flip">
        {/* Header */}
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold tracking-widest text-sky-400 uppercase">
              Club Trail · Progressive Career
            </span>
            <h2 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
              SOLVE WITH AS FEW CLUBS AS POSSIBLE
            </h2>
          </div>

          {roundStatus === 'playing' && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-right">
              <div className="text-[10px] font-bold tracking-wider text-amber-300 uppercase">
                Current Value
              </div>
              <div className="font-mono-num text-sm font-extrabold text-amber-400">
                +{potentialPoints} pts
              </div>
            </div>
          )}
        </div>

        {/* Progressive Club Stepper */}
        <div className="mb-5 rounded-2xl border border-white/[0.07] bg-[#0a0f1c]/75 p-4">
          <div className="flex flex-col gap-1.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2">
            {current.career.map((step, idx) => {
              const isVisible = idx < revealedCount || roundStatus !== 'playing';
              return (
                <div
                  key={`${step.club}-${idx}`}
                  className="flex flex-col items-stretch sm:flex-row sm:items-center sm:gap-2"
                >
                  {isVisible ? (
                    <div className="flex items-center justify-between gap-2.5 rounded-xl border border-emerald-500/30 bg-[#111827] px-3 py-2 shadow-sm animate-pop sm:justify-start">
                      <div className="flex items-center gap-2">
                        <span className="text-base leading-none" aria-hidden="true">
                          {step.flag}
                        </span>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-bold text-white">{step.club}</span>
                            {step.isLoan && (
                              <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-bold text-sky-300 uppercase">
                                Loan
                              </span>
                            )}
                          </div>
                          <div className="font-mono-num hidden text-[11px] font-medium text-emerald-400/90 sm:block">
                            {step.years}
                          </div>
                        </div>
                      </div>
                      <div className="font-mono-num text-[11px] font-medium text-emerald-400/90 sm:hidden">
                        {step.years}
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center rounded-xl border border-dashed border-white/10 bg-white/[0.02] px-4 py-2.5 text-xs font-semibold text-slate-600">
                      Club #{idx + 1} Locked
                    </div>
                  )}

                  {idx < totalClubs - 1 && (
                    <>
                      <div className="flex justify-center py-0.5 sm:hidden" aria-hidden="true">
                        <ArrowDown className="h-3.5 w-3.5 text-emerald-500/60" />
                      </div>
                      <ArrowRight
                        className="hidden h-4 w-4 shrink-0 text-emerald-500/60 sm:block"
                        aria-hidden="true"
                      />
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Search Input + Skip Button */}
        {roundStatus === 'playing' && (
          <div className="space-y-3">
            <PlayerAutocomplete
              onGuess={handleGuess}
              excludeGuesses={wrongGuesses}
              placeholder="Start typing a player name..."
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {wrongGuesses.map((wg, i) => (
                  <span
                    key={`${wg}-${i}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-500/35 bg-rose-500/10 px-2.5 py-1 text-xs font-semibold text-rose-300"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    {wg}
                  </span>
                ))}
              </div>

              <button
                type="button"
                onClick={revealNextClub}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2 text-xs font-bold text-amber-300 transition hover:bg-amber-500/20 cursor-pointer"
              >
                <SkipForward className="h-3.5 w-3.5" />
                {revealedCount < totalClubs ? 'Skip / Next Club' : 'Give Up'}
              </button>
            </div>
          </div>
        )}

        {/* Post-Round Reveal */}
        {roundStatus !== 'playing' && (
          <div className="mt-5 flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-[#0a0f1c]/85 p-4 sm:flex-row sm:items-center animate-pop">
            <div className="flex items-center gap-3.5">
              <AvatarBadge
                initials={current.initials}
                flag={current.flag}
                accentColor={current.accentColor}
                size="sm"
              />
              <div>
                <p
                  className={`text-sm font-bold ${
                    roundStatus === 'won' ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {roundStatus === 'won'
                    ? `Brilliant! ${current.name} (+${lastPoints} pts)`
                    : `Out of clubs — it was ${current.name}`}
                </p>
                <p className="mt-0.5 text-xs text-slate-400">
                  <strong className="text-amber-400">Did You Know?</strong> {current.funFact}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleNextRound}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-extrabold text-[#0a0f1c] shadow-lg shadow-emerald-500/25 transition hover:bg-emerald-400 cursor-pointer"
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
