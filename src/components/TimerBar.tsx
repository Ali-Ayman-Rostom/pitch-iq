import { Clock } from 'lucide-react';

interface TimerBarProps {
  timeLeft: number;
  totalTime: number;
}

const SEGMENTS = 20;

export function TimerBar({ timeLeft, totalTime }: TimerBarProps) {
  const ratio = Math.max(0, Math.min(1, timeLeft / totalTime));
  const litCount = Math.ceil(ratio * SEGMENTS);
  const isDanger = timeLeft <= 5;
  const isWarning = timeLeft <= Math.ceil(totalTime * 0.45) && !isDanger;

  const segColor = isDanger
    ? 'bg-gradient-to-r from-amber-500 to-red-500 shadow-[0_0_8px_rgba(239,68,68,0.65)]'
    : isWarning
      ? 'bg-amber-400'
      : 'bg-emerald-500';

  const textColor = isDanger
    ? 'text-red-400'
    : isWarning
      ? 'text-amber-400'
      : 'text-emerald-400';

  const boxGlow = isDanger
    ? 'border-red-500/45 shadow-[0_0_22px_-6px_rgba(239,68,68,0.5)]'
    : isWarning
      ? 'border-amber-500/30'
      : '';

  return (
    <div className={`led-box px-3.5 py-2.5 transition-all duration-300 ${boxGlow}`}>
      <div className="mb-2 flex items-center justify-between text-xs">
        <span className="flex items-center gap-1.5 font-semibold tracking-wider text-slate-400 uppercase">
          <Clock className={`h-3.5 w-3.5 ${isDanger ? 'text-red-400 animate-pulse' : 'text-slate-400'}`} />
          Match Clock
        </span>
        <span className={`font-mono-num text-sm font-bold ${textColor} ${isDanger ? 'animate-pulse' : ''}`}>
          {timeLeft.toFixed(1)}s
        </span>
      </div>

      <div className="grid grid-cols-20 gap-1">
        {Array.from({ length: SEGMENTS }).map((_, i) => (
          <div
            key={i}
            className={`h-2 rounded-[2px] transition-all duration-150 ${
              i < litCount ? segColor : 'bg-white/[0.06]'
            }`}
          />
        ))}
      </div>
    </div>
  );
}
