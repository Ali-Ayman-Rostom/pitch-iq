import { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  Delete,
  Flame,
  Grid3X3,
  Lightbulb,
  Share2,
  Sparkles,
} from 'lucide-react';
import { DIFFICULTY_CONFIGS, PLAYERDLE_PLAYERS } from '../data/footballData';
import { Difficulty, GameResult, LeagueFilter, PlayerdleEntry } from '../types/game';
import { drawFromDeck } from '../utils/deckTracker';
import { filterByLeague } from '../utils/gameHelpers';
import { soundEngine } from '../utils/sound';

interface PlayerdleGameProps {
  difficulty: Difficulty;
  league: LeagueFilter;
  onFinish: (result: Omit<GameResult, 'isNewHighScore' | 'previousHighScore'>) => void;
}

type TileState = 'exact' | 'present' | 'absent' | 'empty';

const MAX_ATTEMPTS = 6;
const KEYBOARD_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BACK'],
];

function evaluateGuess(guess: string, answer: string): TileState[] {
  const result: TileState[] = Array(answer.length).fill('absent');
  const remaining: Record<string, number> = {};

  for (let i = 0; i < answer.length; i++) {
    if (guess[i] === answer[i]) {
      result[i] = 'exact';
    } else {
      remaining[answer[i]] = (remaining[answer[i]] ?? 0) + 1;
    }
  }

  for (let i = 0; i < answer.length; i++) {
    if (result[i] === 'exact') continue;
    const ch = guess[i];
    if ((remaining[ch] ?? 0) > 0) {
      result[i] = 'present';
      remaining[ch] -= 1;
    }
  }

  return result;
}

const STATE_PRIORITY: Record<TileState, number> = {
  empty: 0,
  absent: 1,
  present: 2,
  exact: 3,
};

export function PlayerdleGame({ difficulty, league, onFinish }: PlayerdleGameProps) {
  const config = DIFFICULTY_CONFIGS[difficulty];

  const [entry, setEntry] = useState<PlayerdleEntry>(
    () =>
      drawFromDeck(
        `playerdle:${league}`,
        filterByLeague(PLAYERDLE_PLAYERS, league),
        1,
        difficulty
      )[0]
  );
  const [guesses, setGuesses] = useState<string[]>([]);
  const [currentGuess, setCurrentGuess] = useState('');
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing');
  const [shakeRow, setShakeRow] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [hintUsed, setHintUsed] = useState(false);

  // Session stats across unlimited rounds
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [solvedCount, setSolvedCount] = useState(0);
  const [roundsPlayed, setRoundsPlayed] = useState(0);
  const [lastEarned, setLastEarned] = useState(0);
  const [bestAttempts, setBestAttempts] = useState<number | undefined>(undefined);
  const [copiedGrid, setCopiedGrid] = useState(false);

  const wordLen = entry.answer.length;

  // Compute keyboard letter states
  const keyStates: Record<string, TileState> = {};
  for (const g of guesses) {
    const evals = evaluateGuess(g, entry.answer);
    for (let i = 0; i < g.length; i++) {
      const ch = g[i];
      const nextState = evals[i];
      const prevState = keyStates[ch] ?? 'empty';
      if (STATE_PRIORITY[nextState] > STATE_PRIORITY[prevState]) {
        keyStates[ch] = nextState;
      }
    }
  }

  const triggerNotice = (msg: string) => {
    setNotice(msg);
    setShakeRow(true);
    window.setTimeout(() => setShakeRow(false), 380);
  };

  const handleKey = useCallback(
    (key: string) => {
      if (status !== 'playing') return;

      if (key === 'BACK' || key === 'BACKSPACE') {
        setCurrentGuess((prev) => prev.slice(0, -1));
        setNotice(null);
        return;
      }

      if (key === 'ENTER') {
        if (currentGuess.length < wordLen) {
          triggerNotice(`Need ${wordLen} letters!`);
          soundEngine.playWrong();
          return;
        }

        const submitted = currentGuess.toUpperCase();
        const nextGuesses = [...guesses, submitted];
        setGuesses(nextGuesses);
        setCurrentGuess('');
        setNotice(null);

        if (submitted === entry.answer) {
          const attemptsUsed = nextGuesses.length;
          const nextStreak = streak + 1;
          const basePts = 110 + (MAX_ATTEMPTS - attemptsUsed) * 35 + Math.min(streak * 20, 100);
          const scaled = Math.round(basePts * config.pointsMultiplier);
          const earned = hintUsed ? Math.round(scaled / 2) : scaled;

          setStatus('won');
          setScore((s) => s + earned);
          setStreak(nextStreak);
          setMaxStreak((m) => Math.max(m, nextStreak));
          setSolvedCount((c) => c + 1);
          setRoundsPlayed((r) => r + 1);
          setLastEarned(earned);
          setBestAttempts((prev) =>
            prev === undefined ? attemptsUsed : Math.min(prev, attemptsUsed)
          );
          soundEngine.playCorrect(nextStreak);
        } else if (nextGuesses.length >= MAX_ATTEMPTS) {
          setStatus('lost');
          setStreak(0);
          setRoundsPlayed((r) => r + 1);
          setLastEarned(0);
          soundEngine.playWrong();
        } else {
          soundEngine.playTick(false);
        }
        return;
      }

      if (/^[A-Z]$/.test(key) && currentGuess.length < wordLen) {
        setCurrentGuess((prev) => prev + key);
        setNotice(null);
      }
    },
    [status, currentGuess, wordLen, guesses, entry.answer, streak, config.pointsMultiplier, hintUsed]
  );

  // Physical keyboard support
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Backspace') {
        handleKey('BACK');
      } else if (e.key === 'Enter') {
        handleKey('ENTER');
      } else if (/^[a-zA-Z]$/.test(e.key)) {
        handleKey(e.key.toUpperCase());
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleKey]);

  const handleUseHint = () => {
    if (hintUsed || status !== 'playing') return;
    setHintUsed(true);
    soundEngine.playHint();
  };

  const handleNextPlayer = () => {
    const next = drawFromDeck(
      `playerdle:${league}`,
      filterByLeague(PLAYERDLE_PLAYERS, league),
      1,
      difficulty
    )[0];
    setEntry(next);
    setGuesses([]);
    setCurrentGuess('');
    setStatus('playing');
    setHintUsed(false);
    setNotice(null);
    setLastEarned(0);
  };

  const handleShareWordle = async () => {
    const emojiRows = guesses
      .map((g) =>
        evaluateGuess(g, entry.answer)
          .map((st) => (st === 'exact' ? '🟩' : st === 'present' ? '🟨' : '⬛'))
          .join('')
      )
      .join('\n');
    const scoreLine = status === 'won' ? `${guesses.length}/${MAX_ATTEMPTS}` : `X/${MAX_ATTEMPTS}`;
    const text = `Pitch IQ Playerdle — ${scoreLine}\n${emojiRows}\n🔥 Streak: ${streak}`;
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
    setCopiedGrid(true);
    window.setTimeout(() => setCopiedGrid(false), 2200);
  };

  const handleFinishSession = () => {
    soundEngine.playWhistle();
    onFinish({
      mode: 'playerdle',
      difficulty,
      score,
      correctCount: solvedCount,
      totalAnswered: Math.max(1, roundsPlayed),
      maxStreak,
      wordleBestAttempts: bestAttempts,
    });
  };

  return (
    <main className="mx-auto max-w-2xl px-4 py-5 sm:px-6 sm:py-7">
      {/* Top HUD */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-bold tracking-wider text-emerald-300 uppercase">
            <Grid3X3 className="h-3.5 w-3.5" />
            {wordLen} Letters
          </span>
          <span className="rounded-xl border border-white/10 bg-[#111827] px-3 py-1.5 text-xs font-bold text-slate-300">
            SOLVED <span className="font-mono-num text-emerald-400">{solvedCount}</span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          {streak > 0 && (
            <div
              className={`flex items-center gap-1 rounded-xl border border-amber-500/40 bg-amber-500/15 px-2.5 py-1.5 text-xs font-bold text-amber-300 ${
                streak >= 2 ? 'animate-streak-pulse' : ''
              }`}
            >
              <Flame className="h-3.5 w-3.5 text-amber-400" />
              <span className="font-mono-num">{streak}</span>
            </div>
          )}
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5">
            <span className="mr-1.5 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
              Score
            </span>
            <span className="font-mono-num text-sm font-extrabold text-emerald-400">
              {score.toLocaleString()}
            </span>
          </div>
          {roundsPlayed > 0 && (
            <button
              type="button"
              onClick={handleFinishSession}
              className="rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-300 transition hover:bg-amber-500/25 cursor-pointer"
            >
              Finish
            </button>
          )}
        </div>
      </div>

      <div key={entry.id} className="glass-card rounded-3xl p-4 sm:p-6 animate-card-slide">
        {/* Header + Hint */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-bold tracking-widest text-emerald-400 uppercase">
              Footy Wordle · Unlimited
            </span>
            <h2 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
              GUESS THE {wordLen}-LETTER SURNAME
            </h2>
          </div>

          <button
            type="button"
            onClick={handleUseHint}
            disabled={hintUsed || status !== 'playing'}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer disabled:cursor-not-allowed ${
              hintUsed
                ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                : 'border-white/10 bg-white/[0.04] text-slate-300 hover:border-amber-500/40 hover:bg-amber-500/10 hover:text-amber-300 disabled:opacity-45'
            }`}
          >
            <Lightbulb className="h-3.5 w-3.5" />
            {hintUsed ? 'Hint Active' : 'Hint (-50% pts)'}
          </button>
        </div>

        {/* Hint Banner */}
        {hintUsed && (
          <div className="mb-4 flex items-center gap-2.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs sm:text-sm text-amber-200 animate-pop">
            <span className="text-lg" aria-hidden="true">
              {entry.flag}
            </span>
            <span>
              <strong className="text-amber-400">{entry.nationality}</strong> · {entry.position} ·{' '}
              <span className="text-slate-200">{entry.clubHint}</span>
            </span>
          </div>
        )}

        {/* Wordle Grid */}
        <div className="mx-auto my-3 flex flex-col items-center gap-1.5 sm:gap-2">
          {Array.from({ length: MAX_ATTEMPTS }).map((_, rowIdx) => {
            const isSubmitted = rowIdx < guesses.length;
            const isActiveRow = rowIdx === guesses.length && status === 'playing';
            const rowWord = isSubmitted
              ? guesses[rowIdx]
              : isActiveRow
                ? currentGuess
                : '';
            const evals = isSubmitted ? evaluateGuess(rowWord, entry.answer) : [];

            return (
              <div
                key={rowIdx}
                className={`flex gap-1.5 sm:gap-2 ${isActiveRow && shakeRow ? 'animate-shake' : ''}`}
              >
                {Array.from({ length: wordLen }).map((__, colIdx) => {
                  const char = rowWord[colIdx] ?? '';
                  const tileState: TileState = isSubmitted ? evals[colIdx] : 'empty';

                  const tileClass =
                    tileState === 'exact'
                      ? 'border-emerald-400 bg-emerald-500 text-[#04130b]'
                      : tileState === 'present'
                        ? 'border-amber-400 bg-amber-500 text-[#181002]'
                        : tileState === 'absent'
                          ? 'border-white/10 bg-[#0b140e] text-slate-500'
                          : char
                            ? 'border-white/35 bg-[#16241b] text-white'
                            : 'border-white/12 bg-[#0b140e] text-white';

                  const sizeClass =
                    wordLen >= 7
                      ? 'h-10 w-10 text-base sm:h-12 sm:w-12 sm:text-lg'
                      : 'h-11 w-11 text-lg sm:h-13 sm:w-13 sm:text-xl';

                  return (
                    <div
                      key={colIdx}
                      className={`flex items-center justify-center rounded-lg border font-mono-num font-extrabold uppercase transition-all ${sizeClass} ${tileClass}`}
                    >
                      {char}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>

        {/* Inline Notice */}
        <div className="h-5 text-center">
          {notice && <span className="text-xs font-bold text-rose-400">{notice}</span>}
        </div>

        {/* Post-Round Outcome */}
        {status !== 'playing' && (
          <div className="mb-4 flex flex-col items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0a0f1c]/85 p-4 sm:flex-row animate-pop">
            <div className="text-center sm:text-left">
              <p
                className={`text-sm font-bold ${
                  status === 'won' ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {status === 'won'
                  ? `Top Bins! ${entry.fullName} (+${lastEarned} pts)`
                  : `Missed! It was ${entry.fullName} (${entry.answer})`}
              </p>
              <p className="text-xs text-slate-400">
                {entry.flag} {entry.nationality} · {entry.position} · {entry.clubHint}
              </p>
            </div>
            <div className="flex flex-wrap shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={handleShareWordle}
                className="pixel-btn pixel-btn-amber inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-bold cursor-pointer"
              >
                {copiedGrid ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
                {copiedGrid ? 'Copied!' : 'Share'}
              </button>
              <button
                type="button"
                onClick={handleNextPlayer}
                className="pixel-btn pixel-btn-green inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold cursor-pointer sm:text-sm"
              >
                Play Next Player
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleFinishSession}
                className="pixel-btn pixel-btn-dark inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-bold text-amber-300 cursor-pointer sm:text-sm"
              >
                <Sparkles className="h-4 w-4" />
                Summary
              </button>
            </div>
          </div>
        )}

        {/* On-Screen QWERTY Keyboard */}
        <div className="mt-2 flex flex-col gap-1.5 select-none">
          {KEYBOARD_ROWS.map((row, rIdx) => (
            <div key={rIdx} className="flex justify-center gap-1 sm:gap-1.5">
              {row.map((key) => {
                const kState = keyStates[key] ?? 'empty';
                const isAction = key === 'ENTER' || key === 'BACK';

                const keyColor =
                  kState === 'exact'
                    ? 'pixel-btn-green'
                    : kState === 'present'
                      ? 'pixel-btn-amber'
                      : kState === 'absent'
                        ? 'border-white/[0.06] bg-[#0b140e] text-slate-600'
                        : isAction
                          ? 'pixel-btn-dark text-amber-300'
                          : 'pixel-btn-dark text-slate-100';

                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleKey(key)}
                    disabled={status !== 'playing'}
                    className={`pixel-btn flex h-11 items-center justify-center font-mono-num font-bold cursor-pointer disabled:opacity-60 ${
                      isAction
                        ? 'px-2.5 text-[11px] sm:px-3.5 sm:text-xs'
                        : 'flex-1 max-w-[40px] text-sm sm:max-w-[46px]'
                    } ${keyColor}`}
                  >
                    {key === 'BACK' ? <Delete className="h-4 w-4" /> : key}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
