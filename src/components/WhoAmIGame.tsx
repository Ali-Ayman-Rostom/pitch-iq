import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Flame,
  HelpCircle,
  Lightbulb,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { DIFFICULTY_CONFIGS, WHO_AM_I_ENTRIES } from '../data/footballData';
import { Difficulty, GameResult, LeagueFilter } from '../types/game';
import { drawFromDeck } from '../utils/deckTracker';
import { isFuzzyMatch } from '../utils/fuzzyMatch';
import { filterByLeague } from '../utils/gameHelpers';
import { soundEngine } from '../utils/sound';
import { AvatarBadge } from './AvatarBadge';
import { PlayerAutocomplete } from './PlayerAutocomplete';

interface WhoAmIGameProps {
  difficulty: Difficulty;
  league: LeagueFilter;
  onFinish: (result: Omit<GameResult, 'isNewHighScore' | 'previousHighScore'>) => void;
}

const TOTAL_ROUNDS = 5;
const CLUE_POINT_TIERS = [280, 230, 185, 145, 105, 70];

export function WhoAmIGame({ difficulty, league, onFinish }: WhoAmIGameProps) {
  const config = DIFFICULTY_CONFIGS[difficulty];
  const rounds = useMemo(
    () =>
      drawFromDeck(
        `who-am-i:${league}`,
        filterByLeague(WHO_AM_I_ENTRIES, league),
        TOTAL_ROUNDS,
        difficulty
      ),
    [difficulty, league]
  );

  const [roundIdx, setRoundIdx] = useState(0);
  const [cluesShown, setCluesShown] = useState(1);
  const [wrongGuesses, setWrongGuesses] = useState<string[]>([]);
  const [roundStatus, setRoundStatus] = useState<'playing' | 'won' | 'lost'>('playing');
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [lastPoints, setLastPoints] = useState(0);

  const current = rounds[roundIdx];
  const potentialPoints = Math.round(
    (CLUE_POINT_TIERS[cluesShown - 1] ?? 70) * config.pointsMultiplier
  );

  const handleNextHint = () => {
    if (roundStatus !== 'playing') return;
    if (cluesShown < 6) {
      setCluesShown((c) => c + 1);
      soundEngine.playHint();
    } else {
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
      const streakBonus = Math.round(Math.min(streak * 20, 80) * config.pointsMultiplier);
      const earned = potentialPoints + streakBonus;

      setRoundStatus('won');
      setCluesShown(6);
      setScore((s) => s + earned);
      setStreak(nextStreak);
      setMaxStreak((m) => Math.max(m, nextStreak));
      setCorrectCount((c) => c + 1);
      setLastPoints(earned);
      soundEngine.playCorrect(nextStreak);
    } else {
      setWrongGuesses((prev) => [...prev, guess]);
      if (cluesShown < 6) {
        setCluesShown((c) => c + 1);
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
        mode: 'who-am-i',
        difficulty,
        score,
        correctCount,
        totalAnswered: rounds.length,
        maxStreak,
      });
      return;
    }

    setRoundIdx((i) => i + 1);
    setCluesShown(1);
    setWrongGuesses([]);
    setRoundStatus('playing');
    setLastPoints(0);
  };

  return (
    <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Top HUD */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-purple-500/35 bg-purple-500/15 px-3 py-1.5 text-xs font-bold tracking-wider text-purple-300 uppercase">
            <HelpCircle className="h-3.5 w-3.5" />
            MYSTERY <span className="font-mono-num">{roundIdx + 1}</span> / {rounds.length}
          </span>
          <span className="rounded-xl border border-white/10 bg-[#111827] px-3 py-1.5 text-xs font-bold text-slate-300">
            CLUES <span className="font-mono-num text-amber-400">{cluesShown}</span> / 6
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
            <span className="text-[11px] font-bold tracking-widest text-purple-400 uppercase">
              Who Am I? · Progressive Hints
            </span>
            <h2 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
              IDENTIFY THE MYSTERY PLAYER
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

        {/* Progressive Clue Cards */}
        <div className="mb-5 space-y-2.5">
          {current.clues.slice(0, cluesShown).map((clue, idx) => (
            <div
              key={clue.label}
              className="flex items-start gap-3 rounded-2xl border border-white/10 bg-[#0a0f1c]/80 px-4 py-3 animate-card-slide"
            >
              <span className="font-mono-num flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-purple-500/20 text-xs font-extrabold text-purple-300">
                {idx + 1}
              </span>
              <div>
                <div className="text-[10px] font-bold tracking-widest text-emerald-400 uppercase">
                  {clue.label}
                </div>
                <p className="mt-0.5 text-sm leading-relaxed text-slate-200">{clue.text}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Searchable Player Input + Next Hint */}
        {roundStatus === 'playing' && (
          <div className="space-y-3">
            <PlayerAutocomplete
              onGuess={handleGuess}
              excludeGuesses={wrongGuesses}
              placeholder="Search and select your guess..."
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
                onClick={handleNextHint}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2 text-xs font-bold text-amber-300 transition hover:bg-amber-500/20 cursor-pointer"
              >
                <Lightbulb className="h-3.5 w-3.5" />
                {cluesShown < 6 ? `Next Hint (${cluesShown}/6)` : 'Give Up'}
              </button>
            </div>
          </div>
        )}

        {/* Reveal Footer */}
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
                    ? `Spot on! It's ${current.name} (+${lastPoints} pts)`
                    : `Mystery revealed: ${current.name}`}
                </p>
                <p className="mt-0.5 text-xs text-slate-400">
                  <strong className="text-amber-400">Did You Know?</strong>{' '}
                  {current.flag} {current.nationality} — {current.clues[5].text}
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
                  Next Mystery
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
