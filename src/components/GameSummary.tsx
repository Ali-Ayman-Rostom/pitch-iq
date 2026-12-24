import { useEffect, useState } from 'react';
import {
  Award,
  Check,
  Flame,
  LayoutGrid,
  RotateCcw,
  Share2,
  Target,
  Trophy,
} from 'lucide-react';
import { DIFFICULTY_CONFIGS } from '../data/footballData';
import { GameMode, GameResult } from '../types/game';
import { formatDailyShareText } from '../utils/dailyChallenge';
import { soundEngine } from '../utils/sound';
import { getBadgeRank } from '../utils/storage';
import { AnimatedScore } from './AnimatedScore';
import { ConfettiBurst } from './ConfettiBurst';

interface GameSummaryProps {
  result: GameResult;
  dailyStreak: number;
  onPlayAgain: () => void;
  onSwitchMode: () => void;
}

const MODE_TITLES: Record<GameMode, string> = {
  'career-path': 'Career Path',
  'higher-lower': 'Higher or Lower',
  'sudden-death': 'Sudden Death',
  'top-10': 'Top 10 Lists',
  'starting-xi': 'Starting XI',
  playerdle: 'Playerdle',
  'club-trail': 'Club Trail',
  'who-am-i': 'Who Am I?',
  daily: 'Pitch IQ Daily',
};

export function GameSummary({
  result,
  dailyStreak,
  onPlayAgain,
  onSwitchMode,
}: GameSummaryProps) {
  const [copied, setCopied] = useState(false);
  const accuracy =
    result.totalAnswered > 0
      ? Math.round((result.correctCount / result.totalAnswered) * 100)
      : 0;
  const rank = getBadgeRank(accuracy, result.score);
  const diffLabel = DIFFICULTY_CONFIGS[result.difficulty].label;

  useEffect(() => {
    if (result.isNewHighScore) {
      const t = window.setTimeout(() => soundEngine.playHighScore(), 350);
      return () => window.clearTimeout(t);
    }
  }, [result.isNewHighScore]);

  const handleShare = async () => {
    const text =
      result.mode === 'daily' && result.dailyOutcomes && result.dailyChallengeNumber
        ? formatDailyShareText(
            result.dailyChallengeNumber,
            result.dailyOutcomes,
            dailyStreak,
            result.score
          )
        : `PITCH IQ — ${MODE_TITLES[result.mode]} (${diffLabel})\nScore: ${result.score.toLocaleString()} | Accuracy: ${accuracy}% (${result.correctCount}/${result.totalAnswered}) | Max Streak: ${result.maxStreak}`;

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
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  };

  return (
    <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
      <ConfettiBurst active={result.isNewHighScore} />

      <div className="pixel-card p-6 text-center sm:p-8 animate-card-slide">
        <div className="mb-3 flex flex-wrap items-center justify-center gap-2">
          <span className="rounded-md border border-white/10 bg-[#0b140e] px-2.5 py-1 text-xs font-semibold text-slate-300">
            {MODE_TITLES[result.mode]} · {diffLabel}
          </span>
          {result.isNewHighScore && (
            <span className="rounded-md border border-amber-400/50 bg-amber-500/15 px-2.5 py-1 font-pixel text-[9px] text-amber-300 animate-streak-pulse">
              ★ NEW HIGH SCORE ★
            </span>
          )}
        </div>

        <h1 className="font-pixel text-2xl text-white sm:text-3xl">
          FULL TIME
        </h1>

        <div className="led-box my-6 py-5 px-4">
          <div className="text-xs font-semibold tracking-widest text-slate-400 uppercase">
            Final Score
          </div>
          <div className="font-mono-num mt-1 text-5xl font-extrabold text-emerald-400">
            <AnimatedScore value={result.score} />
          </div>
          {result.mode === 'daily' && result.dailyOutcomes && (
            <div className="mt-3 text-xl tracking-widest">
              {result.dailyOutcomes.map((o) => (o ? '🟩' : '🟥')).join(' ')}
            </div>
          )}
          {result.previousHighScore > 0 && !result.isNewHighScore && (
            <div className="mt-1.5 text-xs text-slate-400">
              Mode Best:{' '}
              <span className="font-mono-num font-bold text-amber-400">
                {result.previousHighScore.toLocaleString()}
              </span>
            </div>
          )}
        </div>

        {/* Badge Rank */}
        <div
          className={`mb-6 flex flex-col items-center rounded-xl border p-4 sm:flex-row sm:gap-4 sm:text-left ${rank.border} ${rank.bg}`}
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-[#0a1810]">
            {rank.tier === 'legendary' ? (
              <Trophy className={`h-6 w-6 ${rank.color}`} />
            ) : (
              <Award className={`h-6 w-6 ${rank.color}`} />
            )}
          </div>
          <div className="mt-2 sm:mt-0">
            <div className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              Rank Earned
            </div>
            <div className={`text-lg font-extrabold ${rank.color}`}>
              {rank.title}
            </div>
            <p className="text-xs text-slate-300">{rank.description}</p>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="mb-7 grid grid-cols-3 gap-3">
          <div className="led-box flex flex-col justify-between px-2.5 py-3.5">
            <div className="flex items-center justify-center gap-1 text-[11px] font-semibold text-slate-400 uppercase whitespace-nowrap">
              <Target className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
              Accuracy
            </div>
            <div className="font-mono-num mt-1 text-2xl font-bold text-white">
              {accuracy}%
            </div>
            <div className="text-[11px] text-slate-500">
              {result.correctCount}/{result.totalAnswered} right
            </div>
          </div>

          <div className="led-box flex flex-col justify-between px-2.5 py-3.5">
            <div className="flex items-center justify-center gap-1 text-[11px] font-semibold text-slate-400 uppercase whitespace-nowrap">
              <Flame className="h-3.5 w-3.5 shrink-0 text-amber-400" />
              Streak
            </div>
            <div className="font-mono-num mt-1 text-2xl font-bold text-amber-400">
              {result.maxStreak}
            </div>
            <div className="text-[11px] text-slate-500">in a row</div>
          </div>

          <div className="led-box flex flex-col justify-between px-2.5 py-3.5">
            <div className="flex items-center justify-center gap-1 text-[11px] font-semibold text-slate-400 uppercase whitespace-nowrap">
              <Trophy className="h-3.5 w-3.5 shrink-0 text-sky-400" />
              Bonus
            </div>
            <div className="font-mono-num mt-1 text-2xl font-bold text-sky-400">
              {DIFFICULTY_CONFIGS[result.difficulty].pointsMultiplier}x
            </div>
            <div className="text-[11px] text-slate-500">{diffLabel}</div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {result.mode === 'daily' ? (
            <button
              type="button"
              onClick={handleShare}
              className="pixel-btn pixel-btn-amber inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold cursor-pointer"
            >
              {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
              {copied ? 'Copied to Clipboard!' : 'Share Daily Score'}
            </button>
          ) : (
            <button
              type="button"
              onClick={onPlayAgain}
              className="pixel-btn pixel-btn-green inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              Play Again
            </button>
          )}
          <button
            type="button"
            onClick={onSwitchMode}
            className="pixel-btn pixel-btn-dark inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold cursor-pointer"
          >
            <LayoutGrid className="h-4 w-4" />
            Switch Mode
          </button>
        </div>

        {result.mode !== 'daily' && (
          <button
            type="button"
            onClick={handleShare}
            className="mt-3 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-amber-400 cursor-pointer"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Share2 className="h-3.5 w-3.5" />}
            {copied ? 'Result copied!' : 'Copy shareable score summary'}
          </button>
        )}
      </div>
    </main>
  );
}
