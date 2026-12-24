import { useEffect, useState } from 'react';
import { AchievementToast } from './components/AchievementToast';
import { CareerPathGame } from './components/CareerPathGame';
import { ClubTrailGame } from './components/ClubTrailGame';
import { DailyChallengeGame } from './components/DailyChallengeGame';
import { GameSummary } from './components/GameSummary';
import { HigherLowerGame } from './components/HigherLowerGame';
import { HomeScreen } from './components/HomeScreen';
import { Navbar } from './components/Navbar';
import { PlayerdleGame } from './components/PlayerdleGame';
import { StartingXIGame } from './components/StartingXIGame';
import { SuddenDeathGame } from './components/SuddenDeathGame';
import { Top10Game } from './components/Top10Game';
import { TrophyModal } from './components/TrophyModal';
import { WhoAmIGame } from './components/WhoAmIGame';
import { Difficulty, GameMode, GameResult, LeagueFilter, StoredStats } from './types/game';
import { ACHIEVEMENTS, AchievementDef } from './utils/achievements';
import { soundEngine } from './utils/sound';
import { loadStats, recordGameOutcome, saveStats } from './utils/storage';

export function App() {
  const [stats, setStats] = useState<StoredStats>(() => loadStats());
  const [difficulty, setDifficulty] = useState<Difficulty>(() => loadStats().preferredDifficulty);
  const [league, setLeague] = useState<LeagueFilter>(() => loadStats().preferredLeague);
  const [activeMode, setActiveMode] = useState<GameMode | null>(null);
  const [gameKey, setGameKey] = useState(0);
  const [summary, setSummary] = useState<GameResult | null>(null);
  const [trophyOpen, setTrophyOpen] = useState(false);
  const [toastQueue, setToastQueue] = useState<AchievementDef[]>([]);

  useEffect(() => {
    soundEngine.setMuted(stats.muted);
  }, [stats.muted]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [activeMode, summary, gameKey]);

  const handleSelectDifficulty = (d: Difficulty) => {
    setDifficulty(d);
    setStats((prev) => {
      const next = { ...prev, preferredDifficulty: d };
      saveStats(next);
      return next;
    });
  };

  const handleSelectLeague = (l: LeagueFilter) => {
    setLeague(l);
    setStats((prev) => {
      const next = { ...prev, preferredLeague: l };
      saveStats(next);
      return next;
    });
  };

  const handleCycleLeague = () => {
    const order: LeagueFilter[] = ['all', 'world', 'egypt'];
    const next = order[(order.indexOf(league) + 1) % order.length];
    handleSelectLeague(next);
  };

  const handleToggleMute = () => {
    setStats((prev) => {
      const next = { ...prev, muted: !prev.muted };
      saveStats(next);
      soundEngine.setMuted(next.muted);
      return next;
    });
  };

  const handleSelectMode = (mode: GameMode) => {
    soundEngine.playCoinInsert();
    setSummary(null);
    setActiveMode(mode);
    setGameKey((k) => k + 1);
  };

  const handleGoHome = () => {
    setSummary(null);
    setActiveMode(null);
  };

  const handleGameFinish = (
    raw: Omit<GameResult, 'isNewHighScore' | 'previousHighScore'>
  ) => {
    const { updated, isNewHighScore, previousHighScore, newlyUnlocked } =
      recordGameOutcome(stats, raw, league);

    setStats(updated);
    if (newlyUnlocked.length > 0) {
      setToastQueue(newlyUnlocked);
    }
    setSummary({
      ...raw,
      isNewHighScore,
      previousHighScore,
    });
  };

  const handlePlayAgain = () => {
    if (!summary) return;
    soundEngine.playCoinInsert();
    const mode = summary.mode;
    setSummary(null);
    setActiveMode(mode);
    setGameKey((k) => k + 1);
  };

  return (
    <div className="stadium-bg relative flex min-h-screen flex-col text-slate-100">
      {/* Subtle radial floodlight glow behind hero / active game card */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-14 z-0 mx-auto h-[420px] max-w-4xl rounded-full bg-[radial-gradient(ellipse_at_center,rgba(16,185,129,0.12)_0%,rgba(245,158,11,0.04)_42%,transparent_72%)] blur-2xl"
      />

      <Navbar
        activeMode={activeMode}
        league={league}
        onCycleLeague={handleCycleLeague}
        muted={stats.muted}
        onToggleMute={handleToggleMute}
        onGoHome={handleGoHome}
        onOpenTrophies={() => setTrophyOpen(true)}
        unlockedCount={stats.unlockedAchievements.length}
        totalAchievements={ACHIEVEMENTS.length}
      />

      <div className="relative z-20 flex-1">
        {!activeMode && (
          <HomeScreen
            difficulty={difficulty}
            onSelectDifficulty={handleSelectDifficulty}
            league={league}
            onSelectLeague={handleSelectLeague}
            onSelectMode={handleSelectMode}
            stats={stats}
          />
        )}

        {activeMode && summary && (
          <GameSummary
            result={summary}
            dailyStreak={stats.daily.currentDailyStreak}
            onPlayAgain={handlePlayAgain}
            onSwitchMode={handleGoHome}
          />
        )}

        {activeMode === 'daily' && !summary && (
          <DailyChallengeGame key={gameKey} onFinish={handleGameFinish} />
        )}

        {activeMode === 'career-path' && !summary && (
          <CareerPathGame
            key={gameKey}
            difficulty={difficulty}
            league={league}
            onFinish={handleGameFinish}
          />
        )}

        {activeMode === 'higher-lower' && !summary && (
          <HigherLowerGame
            key={gameKey}
            difficulty={difficulty}
            league={league}
            onFinish={handleGameFinish}
          />
        )}

        {activeMode === 'sudden-death' && !summary && (
          <SuddenDeathGame
            key={gameKey}
            difficulty={difficulty}
            league={league}
            onFinish={handleGameFinish}
          />
        )}

        {activeMode === 'top-10' && !summary && (
          <Top10Game
            key={gameKey}
            difficulty={difficulty}
            league={league}
            onFinish={handleGameFinish}
          />
        )}

        {activeMode === 'starting-xi' && !summary && (
          <StartingXIGame
            key={gameKey}
            difficulty={difficulty}
            league={league}
            onFinish={handleGameFinish}
          />
        )}

        {activeMode === 'playerdle' && !summary && (
          <PlayerdleGame
            key={gameKey}
            difficulty={difficulty}
            league={league}
            onFinish={handleGameFinish}
          />
        )}

        {activeMode === 'club-trail' && !summary && (
          <ClubTrailGame
            key={gameKey}
            difficulty={difficulty}
            league={league}
            onFinish={handleGameFinish}
          />
        )}

        {activeMode === 'who-am-i' && !summary && (
          <WhoAmIGame
            key={gameKey}
            difficulty={difficulty}
            league={league}
            onFinish={handleGameFinish}
          />
        )}
      </div>

      <TrophyModal
        open={trophyOpen}
        onClose={() => setTrophyOpen(false)}
        stats={stats}
      />

      <AchievementToast
        achievements={toastQueue}
        onDismiss={() => setToastQueue([])}
      />

      <footer className="relative z-10 border-t border-white/[0.08] bg-[#0a1810]/90 py-4 text-center text-xs text-slate-500">
        PITCH IQ · Modern-Retro Football Quiz · 8 Modes + Daily Challenge · Global &amp; Egyptian Premier League
      </footer>
    </div>
  );
}

export default App;
