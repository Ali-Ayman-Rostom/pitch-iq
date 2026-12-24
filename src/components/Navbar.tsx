import { ArrowLeft, Globe, Trophy, Volume2, VolumeX } from 'lucide-react';
import { GameMode, LeagueFilter } from '../types/game';

interface NavbarProps {
  activeMode: GameMode | null;
  league: LeagueFilter;
  onCycleLeague: () => void;
  muted: boolean;
  onToggleMute: () => void;
  onGoHome: () => void;
  onOpenTrophies: () => void;
  unlockedCount: number;
  totalAchievements: number;
}

const MODE_LABELS: Record<GameMode, string> = {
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

const LEAGUE_PILL: Record<LeagueFilter, { label: string; short: string; style: string }> = {
  all: {
    label: 'All Football',
    short: 'All',
    style: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300 hover:border-emerald-400/60',
  },
  world: {
    label: 'Europe & World',
    short: 'World',
    style: 'border-sky-500/35 bg-sky-500/10 text-sky-300 hover:border-sky-400/60',
  },
  egypt: {
    label: 'Egyptian League 🇪🇬',
    short: 'Egypt 🇪🇬',
    style: 'border-amber-500/40 bg-amber-500/15 text-amber-300 hover:border-amber-400/70',
  },
};

export function Navbar({
  activeMode,
  league,
  onCycleLeague,
  muted,
  onToggleMute,
  onGoHome,
  onOpenTrophies,
  unlockedCount,
  totalAchievements,
}: NavbarProps) {
  const pill = LEAGUE_PILL[league];

  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.09] bg-[#0a1810]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6">
        {/* Left: Back + Brand Logo */}
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          {activeMode && (
            <button
              type="button"
              onClick={onGoHome}
              className="pixel-btn pixel-btn-ghost flex h-11 shrink-0 items-center gap-1.5 px-3 text-xs font-semibold cursor-pointer"
              aria-label="Back to Home"
            >
              <ArrowLeft className="h-4 w-4" />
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
              <div className="flex items-center gap-2">
                <span className="font-pixel whitespace-nowrap text-[11px] text-white sm:text-sm">
                  PITCH <span className="text-emerald-400">IQ</span>
                </span>
                {activeMode && (
                  <span className="hidden rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 text-xs font-semibold text-emerald-300 md:inline-block">
                    {MODE_LABELS[activeMode]}
                  </span>
                )}
              </div>
              {activeMode && (
                <p className="truncate text-[11px] font-medium text-emerald-400 md:hidden">
                  {MODE_LABELS[activeMode]}
                </p>
              )}
            </div>
          </button>
        </div>

        {/* Right: League Filter Pill, Trophy Icon, Sound Toggle */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          {!activeMode && (
            <button
              type="button"
              onClick={onCycleLeague}
              title="Switch league pool"
              className={`flex min-h-[44px] items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition cursor-pointer sm:px-3 ${pill.style}`}
            >
              <Globe className="hidden h-3.5 w-3.5 shrink-0 sm:block" />
              <span className="hidden sm:inline">{pill.label}</span>
              <span className="sm:hidden">{pill.short}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenTrophies}
            className="pixel-btn pixel-btn-ghost flex h-11 items-center gap-1.5 px-3 text-xs font-bold text-amber-400 hover:border-amber-500/50 cursor-pointer"
            title="Stats & Trophy Cabinet"
            aria-label="Open Stats and Trophy Cabinet"
          >
            <Trophy className="h-4 w-4" />
            <span className="font-mono-num text-xs text-slate-200">
              {unlockedCount}/{totalAchievements}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className={`pixel-btn flex h-11 w-11 items-center justify-center cursor-pointer ${
              muted
                ? 'pixel-btn-ghost text-slate-400'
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
