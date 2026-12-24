import { Shield } from 'lucide-react';

interface AvatarBadgeProps {
  initials: string;
  flag: string;
  accentColor: string;
  type?: 'player' | 'club';
  size?: 'sm' | 'md' | 'lg';
}

export function AvatarBadge({
  initials,
  flag,
  accentColor,
  type = 'player',
  size = 'md',
}: AvatarBadgeProps) {
  const sizeClasses = {
    sm: 'h-11 w-11 text-sm',
    md: 'h-15 w-15 text-lg',
    lg: 'h-18 w-18 text-xl',
  }[size];

  return (
    <div className="relative inline-flex shrink-0">
      <div
        className={`relative flex items-center justify-center rounded-xl border bg-[#0b140e] font-mono-num font-bold text-white ${sizeClasses}`}
        style={{
          borderColor: `${accentColor}88`,
          background: `linear-gradient(145deg, ${accentColor}22 0%, #0b140e 100%)`,
        }}
      >
        {type === 'club' && (
          <Shield
            className="absolute inset-0 m-auto h-4/5 w-4/5 opacity-15"
            style={{ color: accentColor }}
          />
        )}
        <span className="relative z-10">{initials}</span>
      </div>
      <span
        className="absolute -right-1.5 -bottom-1.5 flex h-6 w-6 items-center justify-center rounded-full border border-white/15 bg-[#0a1810] text-xs"
        aria-hidden="true"
      >
        {flag}
      </span>
    </div>
  );
}
