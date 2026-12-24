import { ArrowLeft, Flame, Trophy, Volume2, VolumeX } from 'lucide-react';
import { GameMode } from '../types/game';

interface NavbarProps {
  activeMode: GameMode | null;
  muted: boolean;
  onToggleMute: () => void;
  onGoHome: () => void;
  onOpenTrophies: () => void;
  unlockedCount: number;
  totalAchievements: number;
  bestStreak: number;
  totalGamesPlayed: number;
}

const MODE_LABELS: Record<GameMode, string> = {
  'career-path': 'CAREER PATH',
  'higher-lower': 'HIGHER OR LOWER',
  'sudden-death': 'SUDDEN DEATH',
  'top-10': 'TOP 10 LISTS',
  'starting-xi': 'STARTING XI',
  playerdle: 'PLAYERDLE',
  'club-trail': 'CLUB TRAIL',
  'who-am-i': 'WHO AM I?',
  daily: 'PITCH IQ DAILY',
};

export function Navbar({
  activeMode,
  muted,
  onToggleMute,
  onGoHome,
  onOpenTrophies,
  unlockedCount,
  totalAchievements,
  bestStreak,
  totalGamesPlayed,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0a1810]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          {activeMode && (
            <button
              type="button"
              onClick={onGoHome}
              className="pixel-btn pixel-btn-dark flex shrink-0 items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-200 cursor-pointer"
              aria-label="Back to Home"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Modes</span>
            </button>
          )}

          <button
            type="button"
            onClick={onGoHome}
            className="flex min-w-0 items-center gap-2.5 text-left cursor-pointer group"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-emerald-400/40 bg-emerald-500/15 text-emerald-400 transition group-hover:bg-emerald-500/25">
              <svg
                viewBox="0 0 16 16"
                className="h-5 w-5"
                fill="currentColor"
                shapeRendering="crispEdges"
              >
                <rect x="1" y="2" width="14" height="1" />
                <rect x="1" y="13" width="14" height="1" />
                <rect x="1" y="2" width="1" height="12" />
                <rect x="14" y="2" width="1" height="12" />
                <rect x="7.5" y="2" width="1" height="12" />
                <rect x="6" y="6" width="4" height="4" fill="#f59e0b" />
              </svg>
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <span className="font-pixel text-xs text-white sm:text-sm">
                  PITCH <span className="text-emerald-400">IQ</span>
                </span>
                {activeMode ? (
                  <span className="hidden rounded-md border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 font-mono-num text-[11px] font-semibold text-emerald-300 sm:inline-block">
                    {MODE_LABELS[activeMode]}
                  </span>
                ) : (
                  <span className="hidden text-xs font-medium text-slate-400 sm:inline">
                    Football Quiz
                  </span>
                )}
              </div>
              {activeMode && (
                <p className="text-[11px] font-medium text-emerald-400 sm:hidden">
                  {MODE_LABELS[activeMode]}
                </p>
              )}
            </div>
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          {!activeMode && totalGamesPlayed > 0 && (
            <div className="led-box hidden items-center gap-3 px-3 py-1.5 text-xs sm:flex">
              <div className="flex items-center gap-1.5 text-amber-400">
                <Flame className="h-3.5 w-3.5" />
                <span className="font-mono-num font-bold">{bestStreak}</span>
                <span className="text-slate-400">Best</span>
              </div>
              <div className="h-3.5 w-px bg-white/10" />
              <div className="flex items-center gap-1.5 text-emerald-400">
                <Trophy className="h-3.5 w-3.5" />
                <span className="font-mono-num font-bold">{totalGamesPlayed}</span>
                <span className="text-slate-400">Played</span>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={onOpenTrophies}
            className="pixel-btn pixel-btn-dark flex h-9 items-center gap-1.5 px-2.5 text-xs font-bold text-amber-400 hover:border-amber-500/50 cursor-pointer"
            title="Stats & Trophy Cabinet"
            aria-label="Open Stats and Trophy Cabinet"
          >
            <Trophy className="h-4 w-4" />
            <span className="font-mono-num text-[11px] text-slate-200">
              {unlockedCount}/{totalAchievements}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className={`pixel-btn flex h-9 w-9 items-center justify-center cursor-pointer ${
              muted
                ? 'pixel-btn-dark text-slate-400'
                : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25'
            }`}
            title={muted ? 'Unmute sound effects' : 'Mute sound effects'}
            aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
