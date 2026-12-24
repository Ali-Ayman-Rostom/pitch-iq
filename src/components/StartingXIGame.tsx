import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Eye,
  Flame,
  Lightbulb,
  Shield,
  Sparkles,
  X,
} from 'lucide-react';
import {
  DIFFICULTY_CONFIGS,
  SEARCHABLE_PLAYERS,
  STARTING_XI_SQUADS,
} from '../data/footballData';
import { Difficulty, GameResult, LeagueFilter, SquadPlayer } from '../types/game';
import { drawFromDeck } from '../utils/deckTracker';
import { isFuzzyMatch } from '../utils/fuzzyMatch';
import { filterByLeague } from '../utils/gameHelpers';
import { soundEngine } from '../utils/sound';
import { PlayerAutocomplete } from './PlayerAutocomplete';
import { TimerBar } from './TimerBar';

interface StartingXIGameProps {
  difficulty: Difficulty;
  league: LeagueFilter;
  onFinish: (result: Omit<GameResult, 'isNewHighScore' | 'previousHighScore'>) => void;
}

function getShortSurname(fullName: string): string {
  const parts = fullName.split(' ');
  if (parts.length === 1) return fullName;
  const last = parts[parts.length - 1];
  if (last === 'Jr' || last === 'Alves' || last === 'Silva') {
    return fullName;
  }
  if (
    parts.length >= 3 &&
    ['de', 'van', 'ter', 'mac', 'el', 'abdel'].includes(parts[parts.length - 2].toLowerCase())
  ) {
    return `${parts[parts.length - 2]} ${last}`;
  }
  return last;
}

export function StartingXIGame({ difficulty, league, onFinish }: StartingXIGameProps) {
  const config = DIFFICULTY_CONFIGS[difficulty];
  const squad = useMemo(
    () =>
      drawFromDeck(
        `starting-xi:${league}`,
        filterByLeague(STARTING_XI_SQUADS, league),
        1,
        difficulty
      )[0],
    [difficulty, league]
  );

  const [foundSlots, setFoundSlots] = useState<string[]>([]);
  const [hintedSlots, setHintedSlots] = useState<string[]>([]);
  const [modalSlotId, setModalSlotId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err' | 'dup'; text: string } | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [timeLeft, setTimeLeft] = useState(config.startingXITimer);
  const [ended, setEnded] = useState(false);

  const lastTickSecRef = useRef<number>(config.startingXITimer);
  const expiredRef = useRef(false);

  const foundSet = useMemo(() => new Set(foundSlots), [foundSlots]);
  const hintedSet = useMemo(() => new Set(hintedSlots), [hintedSlots]);
  const foundNames = useMemo(
    () => squad.players.filter((p) => foundSet.has(p.slotId)).map((p) => p.name),
    [squad.players, foundSet]
  );

  const modalPlayer: SquadPlayer | undefined = squad.players.find(
    (p) => p.slotId === modalSlotId
  );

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
    if (!modalSlotId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalSlotId(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalSlotId]);

  useEffect(() => {
    if (timeLeft <= 0 && !ended && !expiredRef.current) {
      expiredRef.current = true;
      setEnded(true);
      setModalSlotId(null);
      soundEngine.playWhistle();
    }
  }, [timeLeft, ended]);

  const handleSelectSlot = (slotId: string) => {
    if (ended || foundSet.has(slotId)) return;
    setModalSlotId(slotId);
    setModalError(null);
  };

  const handleHintSlot = (slotId: string) => {
    if (ended || foundSet.has(slotId) || hintedSet.has(slotId)) return;
    setHintedSlots((prev) => [...prev, slotId]);
    soundEngine.playHint();
  };

  const applyCorrectMatch = (matched: SquadPlayer) => {
    const nextFound = [...foundSlots, matched.slotId];
    const nextStreak = streak + 1;
    const basePts = 90 + Math.min(streak * 12, 60);
    const scaled = Math.round(basePts * config.pointsMultiplier);
    const earned = hintedSet.has(matched.slotId) ? Math.round(scaled / 2) : scaled;

    setFoundSlots(nextFound);
    setScore((s) => s + earned);
    setStreak(nextStreak);
    setMaxStreak((m) => Math.max(m, nextStreak));
    setFeedback({
      type: 'ok',
      text: `#${matched.number} ${matched.name} (${matched.position}) unlocked! +${earned} pts`,
    });
    setModalError(null);
    setModalSlotId(null);
    soundEngine.playCorrect(nextStreak);

    if (nextFound.length >= squad.players.length) {
      const timeBonus = Math.round(timeLeft * 1.5 * config.pointsMultiplier);
      setScore((s) => s + timeBonus);
      setEnded(true);
      soundEngine.playWhistle();
    }
  };

  const handleGuess = (guess: string, targetSlot?: SquadPlayer) => {
    if (ended) return;
    const trimmed = guess.trim();
    if (!trimmed) return;

    // If modal is targeting a specific slot, check that slot first, then allow matching any unfound starter
    let matched: SquadPlayer | undefined;
    if (
      targetSlot &&
      !foundSet.has(targetSlot.slotId) &&
      isFuzzyMatch(trimmed, targetSlot.name, targetSlot.aliases)
    ) {
      matched = targetSlot;
    } else {
      matched = squad.players.find(
        (p) => !foundSet.has(p.slotId) && isFuzzyMatch(trimmed, p.name, p.aliases)
      );
    }

    if (!matched) {
      const alreadyFound = squad.players.find(
        (p) => foundSet.has(p.slotId) && isFuzzyMatch(trimmed, p.name, p.aliases)
      );
      const msg = alreadyFound
        ? `${alreadyFound.name} (#${alreadyFound.number}) is already on the pitch.`
        : targetSlot
          ? `"${trimmed}" isn't #${targetSlot.number} ${targetSlot.position} (or in this XI).`
          : `"${trimmed}" didn't start in this XI.`;

      if (!alreadyFound) {
        setStreak(0);
        soundEngine.playWrong();
      }
      if (targetSlot) {
        setModalError(msg);
      } else {
        setFeedback({ type: alreadyFound ? 'dup' : 'err', text: msg });
      }
      return;
    }

    applyCorrectMatch(matched);
  };

  const handleGiveUp = () => {
    if (ended) return;
    setEnded(true);
    setModalSlotId(null);
    soundEngine.playWhistle();
  };

  const handleFinish = () => {
    onFinish({
      mode: 'starting-xi',
      difficulty,
      score,
      correctCount: foundSlots.length,
      totalAnswered: squad.players.length,
      maxStreak,
    });
  };

  return (
    <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Top HUD */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300">
            <Shield className="h-3.5 w-3.5" />
            {squad.formation}
          </span>
          <span className="led-box px-3 py-1.5 text-xs font-semibold text-slate-300">
            XI <span className="font-mono-num font-bold text-emerald-400">{foundSlots.length}</span> / 11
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
        <TimerBar timeLeft={timeLeft} totalTime={config.startingXITimer} />
      </div>

      <div className="pixel-card p-5 sm:p-6 animate-card-slide">
        {/* Squad Header */}
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="font-pixel text-[9px] text-emerald-400 uppercase">
              NAME THE STARTING XI
            </span>
            <h2 className="mt-1.5 text-xl font-extrabold text-white sm:text-2xl">
              {squad.title}
            </h2>
            <p className="text-sm text-slate-400">{squad.subtitle}</p>
          </div>

          {!ended && (
            <button
              type="button"
              onClick={handleGiveUp}
              className="pixel-btn pixel-btn-dark inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-rose-300 hover:border-rose-500/50 cursor-pointer"
            >
              <Eye className="h-3.5 w-3.5" />
              Reveal XI
            </button>
          )}
        </div>

        {/* Quick Autocomplete Bar (or click any jersey below) */}
        {!ended && (
          <div className="mb-4">
            <PlayerAutocomplete
              onGuess={(val) => handleGuess(val)}
              options={SEARCHABLE_PLAYERS}
              excludeGuesses={foundNames}
              placeholder="Search any starter, or tap a numbered jersey on the pitch..."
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

        {/* Spacious Tactical Pitch Formation */}
        <div className="relative mx-auto aspect-[3/4] w-full max-w-[540px] overflow-hidden rounded-xl border border-white/15 bg-[#0e2618] sm:aspect-[4/4.6]">
          <svg
            viewBox="0 0 400 500"
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            {/* Subtle flat alternating stadium turf stripes */}
            {Array.from({ length: 10 }).map((_, i) => (
              <rect
                key={i}
                x="0"
                y={i * 50}
                width="400"
                height="50"
                fill={i % 2 === 0 ? '#102c1b' : '#0d2416'}
              />
            ))}
            {/* Clean chalk pitch markings */}
            <rect
              x="16"
              y="16"
              width="368"
              height="468"
              fill="none"
              stroke="rgba(255, 255, 255, 0.24)"
              strokeWidth="2"
            />
            <line x1="16" y1="250" x2="384" y2="250" stroke="rgba(255, 255, 255, 0.22)" strokeWidth="2" />
            <circle cx="200" cy="250" r="46" fill="none" stroke="rgba(255, 255, 255, 0.22)" strokeWidth="2" />
            <circle cx="200" cy="250" r="3" fill="rgba(255, 255, 255, 0.35)" />
            <rect x="102" y="16" width="196" height="74" fill="none" stroke="rgba(255, 255, 255, 0.22)" strokeWidth="2" />
            <rect x="148" y="16" width="104" height="28" fill="none" stroke="rgba(255, 255, 255, 0.18)" strokeWidth="1.5" />
            <rect x="102" y="410" width="196" height="74" fill="none" stroke="rgba(255, 255, 255, 0.22)" strokeWidth="2" />
            <rect x="148" y="456" width="104" height="28" fill="none" stroke="rgba(255, 255, 255, 0.18)" strokeWidth="1.5" />
          </svg>

          {/* 11 Interactive Jersey Circles */}
          {squad.players.map((player) => {
            const isFound = foundSet.has(player.slotId);
            const isHinted = hintedSet.has(player.slotId);
            const isSelected = modalSlotId === player.slotId;
            const isMissed = ended && !isFound;

            return (
              <button
                key={player.slotId}
                type="button"
                onClick={() => handleSelectSlot(player.slotId)}
                style={{ left: `${player.x}%`, top: `${player.y}%` }}
                className="group absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center cursor-pointer focus:outline-none"
              >
                <div
                  className={`relative flex h-11 w-11 items-center justify-center rounded-full border-2 font-mono-num text-sm font-bold shadow-md transition-transform sm:h-12 sm:w-12 ${
                    isFound
                      ? 'border-emerald-300 bg-emerald-500 text-[#04130b] scale-105'
                      : isMissed
                        ? 'border-rose-400 bg-rose-500/25 text-rose-200'
                        : isSelected
                          ? 'border-amber-400 bg-[#111c15] text-amber-300 scale-110'
                          : 'border-white/35 bg-[#111c15]/95 text-white hover:border-emerald-400 hover:scale-105'
                  }`}
                >
                  <span>{player.number}</span>
                  <span
                    className="absolute -right-1 -top-1 flex h-4.5 w-4.5 items-center justify-center rounded-full border border-white/20 bg-[#0a1810] text-[10px]"
                    aria-hidden="true"
                  >
                    {player.flag}
                  </span>
                </div>

                <span
                  className={`mt-1 max-w-[84px] truncate rounded px-1.5 py-0.5 text-[10px] font-semibold sm:max-w-[104px] sm:text-[11px] ${
                    isFound
                      ? 'bg-emerald-950/90 text-emerald-200 border border-emerald-500/40'
                      : isMissed
                        ? 'bg-rose-950/90 text-rose-200 border border-rose-500/40'
                        : isHinted
                          ? 'bg-amber-950/90 text-amber-300 border border-amber-500/40'
                          : 'bg-[#0a1810]/90 text-slate-300 border border-white/10'
                  }`}
                >
                  {isFound || isMissed
                    ? getShortSurname(player.name)
                    : isHinted
                      ? `${player.position} · ${player.initials}`
                      : player.position}
                </span>
              </button>
            );
          })}
        </div>

        {/* End Footer */}
        {ended && (
          <div className="mt-5 flex flex-col items-center justify-between gap-4 rounded-lg border border-white/12 bg-[#0b140e] p-4 sm:flex-row animate-pop">
            <div>
              <p
                className={`text-sm font-bold ${
                  foundSlots.length === 11 ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                {foundSlots.length === 11
                  ? 'Full Starting XI Unlocked! Tactical masterpiece.'
                  : `Full Time! You named ${foundSlots.length} of 11 starters.`}
              </p>
              <p className="text-xs text-slate-400">
                Missed starters are revealed in crimson on the pitch above.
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

      {/* Focused Position Guess Modal with Instant Autocomplete */}
      {modalPlayer && !ended && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => setModalSlotId(null)}
        >
          <div
            className="pixel-card w-full max-w-md rounded-b-none p-5 sm:rounded-xl sm:p-6 animate-modal-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <span className="font-pixel text-[9px] text-amber-400 uppercase">
                  FILL POSITION
                </span>
                <h3 className="mt-1 text-base font-bold text-white">
                  {squad.title} — #{modalPlayer.number} {modalPlayer.position}
                </h3>
                <p className="mt-0.5 text-xs text-slate-400">
                  Nationality: {modalPlayer.flag}{' '}
                  {hintedSet.has(modalPlayer.slotId)
                    ? `· Initials: ${modalPlayer.initials}`
                    : '· Tap Initials Hint if stuck'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalSlotId(null)}
                className="rounded-lg border border-white/10 bg-white/[0.04] p-1.5 text-slate-400 hover:text-white cursor-pointer"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <PlayerAutocomplete
              onGuess={(val) => handleGuess(val, modalPlayer)}
              options={SEARCHABLE_PLAYERS}
              excludeGuesses={foundNames}
              autoFocus
              placeholder={`Search player for #${modalPlayer.number} ${modalPlayer.position}...`}
            />

            {modalError && (
              <p className="mt-2 text-xs font-semibold text-rose-400">{modalError}</p>
            )}

            <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
              <button
                type="button"
                disabled={hintedSet.has(modalPlayer.slotId)}
                onClick={() => handleHintSlot(modalPlayer.slotId)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-300 transition hover:bg-amber-500/20 disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
              >
                <Lightbulb className="h-3.5 w-3.5" />
                {hintedSet.has(modalPlayer.slotId)
                  ? `Initials: ${modalPlayer.initials}`
                  : 'Initials Hint (-50% pts)'}
              </button>

              <button
                type="button"
                onClick={() => setModalSlotId(null)}
                className="text-xs font-semibold text-slate-400 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
