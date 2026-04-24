'use client';

import { useMemo } from 'react';
import { cn } from '@/lib/utils';

const initialsFromName = (name: string) => {
  const w = name.trim().split(/\s+/).filter(Boolean);
  if (w.length === 0) return '?';
  if (w.length === 1) return w[0]!.slice(0, 2).toUpperCase();
  return `${w[0]![0]!}${w[1]![0]!}`.toUpperCase();
};

type OracleTeamAvatarProps = {
  logo?: string;
  name: string;
  size?: number;
  className?: string;
};

export function OracleTeamAvatar({ logo, name, size = 40, className }: OracleTeamAvatarProps) {
  const ch = useMemo(() => initialsFromName(name), [name]);
  const s = { width: size, height: size, minWidth: size, minHeight: size } as const;

  return (
    <div
      className={cn(
        'rounded-full border border-slate-700 bg-slate-900/80 overflow-hidden flex items-center justify-center',
        'shadow-[0_0_12px_rgba(168,85,247,0.12)]',
        className,
      )}
      style={s}
    >
      {logo ?
        <img src={logo} alt={name} className="h-full w-full object-cover" />
      : <span className="text-xs font-bold text-slate-400 select-none px-0.5">{ch}</span>}
    </div>
  );
}
