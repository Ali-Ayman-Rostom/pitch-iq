import { useEffect } from 'react';
import {
  Calendar,
  Flame,
  Gauge,
  Lock,
  Star,
  Trophy,
  X,
} from 'lucide-react';
import { GameMode, StoredStats } from '../types/game';
import { ACHIEVEMENTS, getManagerRank } from '../utils/achievements';
import { getFavoriteMode } from '../utils/storage';

interface TrophyModalProps {
  open: boolean;
  onClose: () => void;
  stats: StoredStats;
}

const MODE_NAMES: Record<GameMode, string> = {
  'career-path': 'Career Path',
  'higher-lower': 'Higher or Lower',
  'sudden-death': 'Sudden Death',
  'top-10': 'Top 10',
  'starting-xi': 'Starting XI',
  playerdle: 'Playerdle',
  'club-trail': 'Club Trail',
  'who-am-i': 'Who Am I?',
  daily: 'Daily Challenge',
};

export function TrophyModal({ open, onClose, stats }: TrophyModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const accuracy =
    stats.totalAnswered > 0
      ? Math.round((stats.totalCorrect / stats.totalAnswered) * 100)
      : 0;
  const favorite = getFavoriteMode(stats);
  const rankInfo = getManagerRank(stats.xp);
  const unlockedSet = new Set(stats.unlockedAchievements);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Player Profile and Trophy Cabinet"
    >
      <div
        className="pixel-card max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-b-none p-5 sm:rounded-xl sm:p-6 animate-modal-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="mb-5 flex items-start justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <span className="font-pixel text-[9px] text-amber-400 uppercase">
              MANAGER PROFILE
            </span>
            <h2 className="mt-1 text-xl font-extrabold text-white">
              Stats &amp; Trophy Cabinet
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/10 bg-white/[0.04] p-1.5 text-slate-400 hover:text-white cursor-pointer"
            aria-label="Close Trophy Cabinet"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* XP / Manager Rank Bar */}
        <div className="led-box mb-5 p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                Manager Rank
              </div>
              <div className={`text-lg font-extrabold ${rankInfo.current.color}`}>
                {rankInfo.current.title}
              </div>
            </div>
            <div className="text-right">
              <div className="font-mono-num text-sm font-bold text-amber-400">
                {stats.xp.toLocaleString()} XP
              </div>
              <div className="text-[11px] text-slate-400">
                {rankInfo.current.nextXp
                  ? `${rankInfo.xpToNext.toLocaleString()} XP to next rank`
                  : 'Max Rank Achieved'}
              </div>
            </div>
          </div>

          <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-amber-400 transition-all duration-300"
              style={{ width: `${rankInfo.progressPct}%` }}
            />
          </div>
        </div>

        {/* Career Stats Grid */}
        <div className="mb-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="led-box p-3 text-center">
            <div className="flex items-center justify-center gap-1 text-[10px] font-semibold text-slate-400 uppercase">
              <Gauge className="h-3 w-3 text-sky-400" />
              Accuracy
            </div>
            <div className="font-mono-num mt-1 text-lg font-bold text-white">
              {stats.totalAnswered > 0 ? `${accuracy}%` : '—'}
            </div>
          </div>
          <div className="led-box p-3 text-center">
            <div className="flex items-center justify-center gap-1 text-[10px] font-semibold text-slate-400 uppercase">
              <Trophy className="h-3 w-3 text-emerald-400" />
              Games
            </div>
            <div className="font-mono-num mt-1 text-lg font-bold text-emerald-400">
              {stats.totalGamesPlayed}
            </div>
          </div>
          <div className="led-box p-3 text-center">
            <div className="flex items-center justify-center gap-1 text-[10px] font-semibold text-slate-400 uppercase">
              <Calendar className="h-3 w-3 text-amber-400" />
              Daily Streak
            </div>
            <div className="font-mono-num mt-1 text-lg font-bold text-amber-400">
              {stats.daily.currentDailyStreak}{' '}
              <span className="text-xs font-normal text-slate-500">
                (max {stats.daily.bestDailyStreak})
              </span>
            </div>
          </div>
          <div className="led-box p-3 text-center">
            <div className="flex items-center justify-center gap-1 text-[10px] font-semibold text-slate-400 uppercase">
              <Flame className="h-3 w-3 text-rose-400" />
              Best Run
            </div>
            <div className="font-mono-num mt-1 text-lg font-bold text-rose-400">
              {stats.bestStreak}
            </div>
          </div>
        </div>

        {favorite && (
          <div className="mb-5 flex items-center justify-between rounded-lg border border-white/10 bg-[#0b140e] px-3.5 py-2.5 text-xs">
            <span className="flex items-center gap-1.5 text-slate-400">
              <Star className="h-3.5 w-3.5 text-amber-400" />
              Favorite Mode
            </span>
            <span className="font-bold text-white">
              {MODE_NAMES[favorite]} ({stats.modePlayCounts[favorite]} played)
            </span>
          </div>
        )}

        {/* Achievements / Badges */}
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-pixel text-[9px] text-slate-300 uppercase">
              ACHIEVEMENTS ({stats.unlockedAchievements.length}/{ACHIEVEMENTS.length})
            </h3>
            <span className="text-[11px] text-slate-500">Press Esc to close</span>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {ACHIEVEMENTS.map((ach) => {
              const unlocked = unlockedSet.has(ach.id);
              return (
                <div
                  key={ach.id}
                  className={`flex items-start gap-3 rounded-lg border p-3 transition ${
                    unlocked
                      ? 'border-emerald-500/40 bg-emerald-500/10'
                      : 'border-white/[0.07] bg-[#0b140e]/70 opacity-65'
                  }`}
                >
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border text-base ${
                      unlocked
                        ? 'border-amber-400/40 bg-amber-500/15'
                        : 'border-white/10 bg-white/[0.03] text-slate-500'
                    }`}
                  >
                    {unlocked ? ach.icon : <Lock className="h-4 w-4" />}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-xs font-bold ${
                          unlocked ? 'text-white' : 'text-slate-400'
                        }`}
                      >
                        {ach.title}
                      </span>
                      <span className="font-mono-num text-[10px] text-amber-400">
                        +{ach.xpReward} XP
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] leading-snug text-slate-400">
                      {ach.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
