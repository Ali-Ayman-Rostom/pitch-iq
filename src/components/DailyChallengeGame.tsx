import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Calendar,
  CheckCircle2,
  Lightbulb,
  SkipForward,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { GameResult } from '../types/game';
import { getDailyChallengeDeck } from '../utils/dailyChallenge';
import { isFuzzyMatch } from '../utils/fuzzyMatch';
import { soundEngine } from '../utils/sound';
import { AnimatedScore } from './AnimatedScore';
import { AvatarBadge } from './AvatarBadge';
import { PlayerAutocomplete } from './PlayerAutocomplete';

interface DailyChallengeGameProps {
  onFinish: (result: Omit<GameResult, 'isNewHighScore' | 'previousHighScore'>) => void;
}

const ROUND_LABELS = [
  '1. Career Path',
  '2. Higher / Lower',
  '3. Club Trail',
  '4. Who Am I?',
  '5. Rapid Trivia',
];

export function DailyChallengeGame({ onFinish }: DailyChallengeGameProps) {
  const deck = useMemo(() => getDailyChallengeDeck(), []);

  const [roundIdx, setRoundIdx] = useState(0); // 0..4
  const [outcomes, setOutcomes] = useState<(boolean | null)[]>([null, null, null, null, null]);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [totalHintsUsed, setTotalHintsUsed] = useState(0);

  // Per-round interactive states
  const [answered, setAnswered] = useState(false);
  const [roundCorrect, setRoundCorrect] = useState(false);
  const [roundPoints, setRoundPoints] = useState(0);
  const [hintUsed, setHintUsed] = useState(false);
  const [selectedChoice, setSelectedChoice] = useState<string | number | null>(null);

  // Club Trail & Who Am I progressive counters
  const [clubsRevealed, setClubsRevealed] = useState(1);
  const [cluesRevealed, setCluesRevealed] = useState(1);
  const [wrongGuesses, setWrongGuesses] = useState<string[]>([]);

  const completeRound = (isCorrect: boolean, pts: number) => {
    setAnswered(true);
    setRoundCorrect(isCorrect);
    setRoundPoints(isCorrect ? pts : 0);
    setOutcomes((prev) => {
      const next = [...prev];
      next[roundIdx] = isCorrect;
      return next;
    });

    if (isCorrect) {
      const nextStreak = streak + 1;
      setScore((s) => s + pts);
      setStreak(nextStreak);
      setMaxStreak((m) => Math.max(m, nextStreak));
      soundEngine.playCorrect(nextStreak);
    } else {
      setStreak(0);
      soundEngine.playWrong();
    }
  };

  const handleNext = () => {
    if (roundIdx + 1 >= 5) {
      soundEngine.playWhistle();
      const finalOutcomes = outcomes.map((o) => Boolean(o));
      onFinish({
        mode: 'daily',
        difficulty: 'pundit',
        score,
        correctCount: finalOutcomes.filter(Boolean).length,
        totalAnswered: 5,
        maxStreak,
        hintsUsed: totalHintsUsed,
        dailyOutcomes: finalOutcomes,
        dailyChallengeNumber: deck.challengeNumber,
      });
      return;
    }

    setRoundIdx((i) => i + 1);
    setAnswered(false);
    setRoundCorrect(false);
    setRoundPoints(0);
    setHintUsed(false);
    setSelectedChoice(null);
    setClubsRevealed(1);
    setCluesRevealed(1);
    setWrongGuesses([]);
  };

  const handleTriggerHint = () => {
    if (answered) return;
    if (roundIdx === 0 || roundIdx === 1 || roundIdx === 4) {
      if (hintUsed) return;
      setHintUsed(true);
      setTotalHintsUsed((h) => h + 1);
      soundEngine.playHint();
    } else if (roundIdx === 2) {
      if (clubsRevealed < deck.clubTrail.career.length) {
        setClubsRevealed((c) => c + 1);
        setTotalHintsUsed((h) => h + 1);
        soundEngine.playHint();
      } else {
        completeRound(false, 0);
      }
    } else if (roundIdx === 3) {
      if (cluesRevealed < 6) {
        setCluesRevealed((c) => c + 1);
        setTotalHintsUsed((h) => h + 1);
        soundEngine.playHint();
      } else {
        completeRound(false, 0);
      }
    }
  };

  // Keyboard shortcuts: 1-4 for MCQ, H for hint, N / Enter for Next Round
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (answered && (e.key === 'n' || e.key === 'N' || e.key === 'Enter')) {
        e.preventDefault();
        handleNext();
        return;
      }

      if (!answered && (e.key === 'h' || e.key === 'H')) {
        e.preventDefault();
        handleTriggerHint();
        return;
      }

      if (!answered && ['1', '2', '3', '4'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        if (roundIdx === 0 && deck.careerPath.shuffledOptions[idx]) {
          e.preventDefault();
          const opt = deck.careerPath.shuffledOptions[idx];
          setSelectedChoice(opt);
          const ok = opt === deck.careerPath.name;
          completeRound(ok, hintUsed ? 100 : 200);
        } else if (roundIdx === 4 && deck.trivia.options[idx]) {
          e.preventDefault();
          setSelectedChoice(idx);
          const ok = idx === deck.trivia.correctIndex;
          completeRound(ok, hintUsed ? 100 : 200);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Top Daily HUD */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 font-pixel text-[9px] text-amber-300">
            <Calendar className="h-3.5 w-3.5" />
            DAILY #{deck.challengeNumber}
          </span>
          <span className="led-box px-3 py-1.5 text-xs font-semibold text-slate-300">
            {ROUND_LABELS[roundIdx]}
          </span>
        </div>

        <div className="flex items-center gap-3">
          {/* 5-Slot Emoji Progress Strip */}
          <div className="flex items-center gap-1.5" aria-label="Daily round progress">
            {outcomes.map((o, i) => (
              <div
                key={i}
                className={`h-3.5 w-3.5 rounded-[3px] border transition-all ${
                  o === true
                    ? 'border-emerald-400 bg-emerald-500'
                    : o === false
                      ? 'border-rose-400 bg-rose-500'
                      : i === roundIdx
                        ? 'border-amber-400 bg-amber-500/30'
                        : 'border-white/15 bg-[#0b140e]'
                }`}
              />
            ))}
          </div>

          <div className="led-box px-3.5 py-1.5">
            <span className="mr-2 text-[11px] font-medium text-slate-400 uppercase">Score</span>
            <AnimatedScore value={score} className="font-mono-num text-sm font-bold text-emerald-400" />
          </div>
        </div>
      </div>

      {/* Round Card */}
      <div
        key={roundIdx}
        className={`pixel-card relative p-5 sm:p-7 animate-card-flip ${
          answered && roundCorrect
            ? 'animate-correct-pulse border-emerald-500/70'
            : answered && !roundCorrect
              ? 'animate-shake border-red-500/70'
              : ''
        }`}
      >
        {answered && roundCorrect && roundPoints > 0 && (
          <div
            aria-live="polite"
            className="pointer-events-none absolute top-4 right-5 z-20 rounded-lg border border-emerald-400/50 bg-emerald-500/20 px-2.5 py-1 font-mono-num text-sm font-extrabold text-emerald-300 animate-float-score"
          >
            +{roundPoints} pts
          </div>
        )}
        {/* ROUND 1: CAREER PATH */}
        {roundIdx === 0 && (
          <>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-pixel text-[9px] text-emerald-400 uppercase">
                  ROUND 1 · CAREER PATH
                </span>
                <h2 className="mt-1 text-xl font-extrabold text-white">
                  Whose career path is this?
                </h2>
              </div>
              <button
                type="button"
                disabled={hintUsed || answered}
                onClick={handleTriggerHint}
                className="pixel-btn pixel-btn-dark inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-amber-300 disabled:opacity-45 cursor-pointer"
              >
                <Lightbulb className="h-3.5 w-3.5" />
                {hintUsed ? 'Hint Active' : 'Hint [H]'}
              </button>
            </div>

            {hintUsed && (
              <div className="mb-4 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200 animate-pop">
                {deck.careerPath.flag} <strong>{deck.careerPath.nationality}</strong> · {deck.careerPath.position}
              </div>
            )}

            <div className="mb-5 rounded-xl border border-white/10 bg-[#0b140e] p-4">
              <div className="flex flex-col gap-1.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2">
                {deck.careerPath.career.map((step, i) => (
                  <div key={`${step.club}-${i}`} className="flex flex-col sm:flex-row sm:items-center sm:gap-2">
                    <div className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#111c15] px-3 py-2 sm:justify-start">
                      <span className="text-sm">{step.flag}</span>
                      <div>
                        <div className="text-sm font-bold text-white">{step.club}</div>
                        <div className="font-mono-num hidden text-[11px] text-emerald-400 sm:block">{step.years}</div>
                      </div>
                      <div className="font-mono-num text-[11px] text-emerald-400 sm:hidden">{step.years}</div>
                    </div>
                    {i < deck.careerPath.career.length - 1 && (
                      <>
                        <div className="flex justify-center sm:hidden">
                          <ArrowDown className="h-3.5 w-3.5 text-emerald-500/70" />
                        </div>
                        <ArrowRight className="hidden h-4 w-4 text-emerald-500/70 sm:block" />
                      </>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {deck.careerPath.shuffledOptions.map((opt, idx) => {
                const isRight = opt === deck.careerPath.name;
                const isPicked = selectedChoice === opt;
                let cls = 'pixel-btn-dark text-slate-100';
                if (answered) {
                  cls = isRight
                    ? 'pixel-btn-green text-[#04130b]'
                    : isPicked
                      ? 'pixel-btn-red text-white'
                      : 'border-white/5 bg-[#0b140e] text-slate-500';
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={answered}
                    onClick={() => {
                      setSelectedChoice(opt);
                      completeRound(isRight, hintUsed ? 100 : 200);
                    }}
                    className={`pixel-btn flex items-center justify-between px-4 py-3 text-left text-sm font-bold cursor-pointer disabled:cursor-default ${cls}`}
                  >
                    <span className="flex items-center gap-3">
                      <span className="font-mono-num flex h-6 w-6 items-center justify-center rounded bg-black/25 text-xs">
                        {idx + 1}
                      </span>
                      {opt}
                    </span>
                    {answered && isRight && <CheckCircle2 className="h-4 w-4" />}
                    {answered && isPicked && !isRight && <XCircle className="h-4 w-4" />}
                  </button>
                );
              })}
            </div>
          </>
        )}

        {/* ROUND 2: HIGHER OR LOWER */}
        {roundIdx === 1 && (
          <>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-pixel text-[9px] text-amber-400 uppercase">
                  ROUND 2 · HIGHER OR LOWER
                </span>
                <h2 className="mt-1 text-xl font-extrabold text-white">
                  {deck.higherLower.left.statCategory}
                </h2>
              </div>
              <button
                type="button"
                disabled={hintUsed || answered}
                onClick={handleTriggerHint}
                className="pixel-btn pixel-btn-dark inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-amber-300 disabled:opacity-45 cursor-pointer"
              >
                <Lightbulb className="h-3.5 w-3.5" />
                {hintUsed ? 'Hint Active' : 'Hint [H]'}
              </button>
            </div>

            {hintUsed && (
              <div className="mb-4 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200">
                Scout Clue: {deck.higherLower.right.hint}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="led-box flex flex-col items-center p-5 text-center">
                <AvatarBadge
                  initials={deck.higherLower.left.initials}
                  flag={deck.higherLower.left.flag}
                  accentColor={deck.higherLower.left.accentColor}
                  type={deck.higherLower.left.type}
                />
                <h3 className="mt-3 text-lg font-extrabold text-white">{deck.higherLower.left.name}</h3>
                <p className="text-xs text-slate-400">{deck.higherLower.left.subtitle}</p>
                <div className="font-mono-num mt-4 text-4xl font-extrabold text-emerald-400">
                  {deck.higherLower.left.statValue.toLocaleString()}
                </div>
                <div className="text-xs text-slate-400 uppercase">{deck.higherLower.left.statUnit}</div>
              </div>

              <div className="led-box flex flex-col items-center p-5 text-center">
                <AvatarBadge
                  initials={deck.higherLower.right.initials}
                  flag={deck.higherLower.right.flag}
                  accentColor={deck.higherLower.right.accentColor}
                  type={deck.higherLower.right.type}
                />
                <h3 className="mt-3 text-lg font-extrabold text-white">{deck.higherLower.right.name}</h3>
                <p className="text-xs text-slate-400">{deck.higherLower.right.subtitle}</p>
                {!answered ? (
                  <div className="mt-4 grid w-full grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        const ok = deck.higherLower.right.statValue >= deck.higherLower.left.statValue;
                        completeRound(ok, hintUsed ? 100 : 200);
                      }}
                      className="pixel-btn pixel-btn-green flex items-center justify-center gap-1 py-3 text-xs font-bold cursor-pointer"
                    >
                      <ArrowUp className="h-4 w-4" />
                      Higher
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const ok = deck.higherLower.right.statValue <= deck.higherLower.left.statValue;
                        completeRound(ok, hintUsed ? 100 : 200);
                      }}
                      className="pixel-btn pixel-btn-red flex items-center justify-center gap-1 py-3 text-xs font-bold cursor-pointer"
                    >
                      <ArrowDown className="h-4 w-4" />
                      Lower
                    </button>
                  </div>
                ) : (
                  <>
                    <div
                      className={`font-mono-num mt-4 text-4xl font-extrabold ${
                        roundCorrect ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {deck.higherLower.right.statValue.toLocaleString()}
                    </div>
                    <div className="text-xs text-slate-400 uppercase">{deck.higherLower.right.statUnit}</div>
                  </>
                )}
              </div>
            </div>
          </>
        )}

        {/* ROUND 3: CLUB TRAIL */}
        {roundIdx === 2 && (
          <>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-pixel text-[9px] text-cyan-400 uppercase">
                  ROUND 3 · CLUB TRAIL
                </span>
                <h2 className="mt-1 text-xl font-extrabold text-white">
                  Name the player from progressive clubs
                </h2>
              </div>
              {!answered && (
                <button
                  type="button"
                  onClick={handleTriggerHint}
                  className="pixel-btn pixel-btn-dark inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-amber-300 cursor-pointer"
                >
                  <SkipForward className="h-3.5 w-3.5" />
                  {clubsRevealed < deck.clubTrail.career.length ? 'Next Club [H]' : 'Give Up'}
                </button>
              )}
            </div>

            <div className="mb-4 rounded-xl border border-white/10 bg-[#0b140e] p-4">
              <div className="flex flex-wrap items-center gap-2">
                {deck.clubTrail.career.map((step, i) => {
                  const visible = i < clubsRevealed || answered;
                  return (
                    <div key={`${step.club}-${i}`} className="flex items-center gap-2">
                      {visible ? (
                        <div className="flex items-center gap-2 rounded-lg border border-emerald-500/35 bg-[#111c15] px-3 py-2">
                          <span>{step.flag}</span>
                          <div>
                            <div className="text-sm font-bold text-white">{step.club}</div>
                            <div className="font-mono-num text-[11px] text-emerald-400">{step.years}</div>
                          </div>
                        </div>
                      ) : (
                        <div className="rounded-lg border border-dashed border-white/15 px-3 py-2 text-xs text-slate-500">
                          Club #{i + 1}
                        </div>
                      )}
                      {i < deck.clubTrail.career.length - 1 && (
                        <ArrowRight className="h-4 w-4 text-emerald-500/60" />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {!answered && (
              <PlayerAutocomplete
                onGuess={(g) => {
                  if (isFuzzyMatch(g, deck.clubTrail.name, deck.clubTrail.aliases ?? [])) {
                    const pts = Math.max(80, 240 - (clubsRevealed - 1) * 40);
                    completeRound(true, pts);
                  } else {
                    setWrongGuesses((prev) => [...prev, g]);
                    if (clubsRevealed < deck.clubTrail.career.length) {
                      setClubsRevealed((c) => c + 1);
                      soundEngine.playWrong();
                    } else {
                      completeRound(false, 0);
                    }
                  }
                }}
                excludeGuesses={wrongGuesses}
                placeholder="Search player name..."
              />
            )}
          </>
        )}

        {/* ROUND 4: WHO AM I? */}
        {roundIdx === 3 && (
          <>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-pixel text-[9px] text-violet-400 uppercase">
                  ROUND 4 · WHO AM I?
                </span>
                <h2 className="mt-1 text-xl font-extrabold text-white">
                  Identify the mystery player ({cluesRevealed}/6 clues)
                </h2>
              </div>
              {!answered && (
                <button
                  type="button"
                  onClick={handleTriggerHint}
                  className="pixel-btn pixel-btn-dark inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-amber-300 cursor-pointer"
                >
                  <Lightbulb className="h-3.5 w-3.5" />
                  {cluesRevealed < 6 ? 'Next Clue [H]' : 'Give Up'}
                </button>
              )}
            </div>

            <div className="mb-4 space-y-2">
              {deck.whoAmI.clues.slice(0, answered ? 6 : cluesRevealed).map((clue, idx) => (
                <div
                  key={clue.label}
                  className="flex items-start gap-3 rounded-lg border border-white/10 bg-[#0b140e] px-3.5 py-2.5 animate-card-slide"
                >
                  <span className="font-mono-num flex h-6 w-6 shrink-0 items-center justify-center rounded bg-violet-500/20 text-xs font-bold text-violet-300">
                    {idx + 1}
                  </span>
                  <div>
                    <div className="text-[10px] font-bold tracking-wider text-emerald-400 uppercase">
                      {clue.label}
                    </div>
                    <p className="text-sm text-slate-200">{clue.text}</p>
                  </div>
                </div>
              ))}
            </div>

            {!answered && (
              <PlayerAutocomplete
                onGuess={(g) => {
                  if (isFuzzyMatch(g, deck.whoAmI.name, deck.whoAmI.aliases ?? [])) {
                    const pts = Math.max(80, 260 - (cluesRevealed - 1) * 35);
                    completeRound(true, pts);
                  } else {
                    setWrongGuesses((prev) => [...prev, g]);
                    if (cluesRevealed < 6) {
                      setCluesRevealed((c) => c + 1);
                      soundEngine.playWrong();
                    } else {
                      completeRound(false, 0);
                    }
                  }
                }}
                excludeGuesses={wrongGuesses}
                placeholder="Search mystery player..."
              />
            )}
          </>
        )}

        {/* ROUND 5: RAPID TRIVIA */}
        {roundIdx === 4 && (
          <>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-pixel text-[9px] text-rose-400 uppercase">
                  ROUND 5 · TRIVIA FINALE
                </span>
                <h2 className="mt-1 text-lg font-bold text-white sm:text-xl">
                  {deck.trivia.question}
                </h2>
              </div>
              <button
                type="button"
                disabled={hintUsed || answered}
                onClick={handleTriggerHint}
                className="pixel-btn pixel-btn-dark inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-amber-300 disabled:opacity-45 cursor-pointer"
              >
                <Lightbulb className="h-3.5 w-3.5" />
                {hintUsed ? 'Hint Active' : 'Hint [H]'}
              </button>
            </div>

            {hintUsed && (
              <div className="mb-4 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200">
                Hint: {deck.trivia.hint}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {deck.trivia.options.map((opt, idx) => {
                const isRight = idx === deck.trivia.correctIndex;
                const isPicked = selectedChoice === idx;
                let cls = 'pixel-btn-dark text-slate-100';
                if (answered) {
                  cls = isRight
                    ? 'pixel-btn-green text-[#04130b]'
                    : isPicked
                      ? 'pixel-btn-red text-white'
                      : 'border-white/5 bg-[#0b140e] text-slate-500';
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={answered}
                    onClick={() => {
                      setSelectedChoice(idx);
                      completeRound(isRight, hintUsed ? 100 : 200);
                    }}
                    className={`pixel-btn flex items-center justify-between px-4 py-3 text-left text-sm font-bold cursor-pointer disabled:cursor-default ${cls}`}
                  >
                    <span className="flex items-center gap-3">
                      <span className="font-mono-num flex h-6 w-6 items-center justify-center rounded bg-black/25 text-xs">
                        {idx + 1}
                      </span>
                      {opt}
                    </span>
                    {answered && isRight && <CheckCircle2 className="h-4 w-4" />}
                    {answered && isPicked && !isRight && <XCircle className="h-4 w-4" />}
                  </button>
                );
              })}
            </div>
          </>
        )}

        {/* Post-Round "Did You Know?" Reveal Bar */}
        {answered && (
          <div className="mt-6 flex flex-col justify-between gap-4 rounded-xl border border-white/12 bg-[#0b140e] p-4 sm:flex-row sm:items-center animate-pop">
            <div>
              <div
                className={`text-sm font-bold ${
                  roundCorrect ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {roundCorrect
                  ? `Correct! +${roundPoints} pts`
                  : roundIdx === 0
                    ? `Missed — it was ${deck.careerPath.name}`
                    : roundIdx === 1
                      ? `Missed — ${deck.higherLower.right.name} has ${deck.higherLower.right.statValue}`
                      : roundIdx === 2
                        ? `Missed — it was ${deck.clubTrail.name}`
                        : roundIdx === 3
                          ? `Missed — it was ${deck.whoAmI.name}`
                          : `Missed — Answer: ${deck.trivia.options[deck.trivia.correctIndex]}`}
              </div>
              <p className="mt-1 text-xs text-slate-400">
                <strong className="text-amber-400">Did You Know?</strong>{' '}
                {roundIdx === 0
                  ? deck.careerPath.funFact
                  : roundIdx === 1
                    ? deck.higherLower.right.hint
                    : roundIdx === 2
                      ? deck.clubTrail.funFact
                      : roundIdx === 3
                        ? deck.whoAmI.clues[5].text
                        : deck.trivia.explanation}
              </p>
            </div>

            <button
              type="button"
              onClick={handleNext}
              className="pixel-btn pixel-btn-green inline-flex shrink-0 items-center justify-center gap-2 px-5 py-2.5 text-sm font-bold cursor-pointer"
            >
              {roundIdx + 1 >= 5 ? (
                <>
                  <Sparkles className="h-4 w-4" />
                  Finish Daily
                </>
              ) : (
                <>
                  Next Round [N]
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Subtle Desktop Shortcut Hint */}
      <div className="mt-3 hidden items-center justify-center gap-4 text-[11px] text-slate-500 sm:flex">
        <span><kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono-num text-slate-300">1-4</kbd> Pick Answer</span>
        <span><kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono-num text-slate-300">H</kbd> Hint</span>
        <span><kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono-num text-slate-300">N</kbd> / <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono-num text-slate-300">Enter</kbd> Next</span>
      </div>
    </main>
  );
}
