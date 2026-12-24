import { useEffect } from 'react';
import { Award, X } from 'lucide-react';
import { AchievementDef } from '../utils/achievements';

interface AchievementToastProps {
  achievements: AchievementDef[];
  onDismiss: () => void;
}

export function AchievementToast({ achievements, onDismiss }: AchievementToastProps) {
  useEffect(() => {
    if (achievements.length === 0) return;
    const t = window.setTimeout(onDismiss, 5000);
    return () => window.clearTimeout(t);
  }, [achievements, onDismiss]);

  if (achievements.length === 0) return null;

  return (
    <div className="fixed right-4 bottom-4 z-50 flex max-w-sm flex-col gap-2 sm:right-6 sm:bottom-6">
      {achievements.map((ach) => (
        <div
          key={ach.id}
          className="pixel-card flex items-start gap-3 border-amber-500/50 bg-[#111c15] p-3.5 shadow-2xl animate-pop"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-amber-500/40 bg-amber-500/15 text-lg">
            {ach.icon}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-wider text-amber-400 uppercase">
              <Award className="h-3 w-3" />
              Badge Unlocked · +{ach.xpReward} XP
            </div>
            <div className="text-sm font-bold text-white">{ach.title}</div>
            <p className="text-xs text-slate-400">{ach.description}</p>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            className="text-slate-500 hover:text-white cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
