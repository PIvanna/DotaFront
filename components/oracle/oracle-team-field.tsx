'use client';

import { useState, useRef, useEffect } from 'react';
import { Search, X } from 'lucide-react';
import type { OracleTeam } from '@/lib/api-service';
import { OracleTeamAvatar } from './oracle-team-avatar';
import { cn } from '@/lib/utils';

type OracleTeamFieldProps = {
  label: string;
  teams: OracleTeam[];
  selected: OracleTeam | null;
  onSelect: (t: OracleTeam | null) => void;
  disabledExternalId?: number;
  className?: string;
};

export function OracleTeamField({
  label,
  teams,
  selected,
  onSelect,
  disabledExternalId,
  className,
}: OracleTeamFieldProps) {
  const [search, setSearch] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);

  const filtered = teams
    .filter(
      (t) =>
        t.externalId !== disabledExternalId &&
        (t.name.toLowerCase().includes(search.toLowerCase()) ||
          t.tag.toLowerCase().includes(search.toLowerCase())),
    )
    .slice(0, 8);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setSearch('');
      }
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  return (
    <div ref={rootRef} className={cn('rounded-xl border border-slate-700 bg-slate-800/50 p-4', className)}>
      <div className="mb-3 text-xs font-medium uppercase tracking-wider text-slate-400">{label}</div>

      {selected ?
        <div
          className="flex items-center gap-3 rounded-lg border border-[#a855f7]/30 bg-slate-900/50 p-3
                     shadow-[0_0_16px_rgba(168,85,247,0.08)]"
        >
          <OracleTeamAvatar logo={selected.logo} name={selected.name} size={40} />
          <div className="min-w-0 flex-1">
            <div className="truncate font-semibold text-white">{selected.name}</div>
            <div className="text-xs text-slate-500">ext.{selected.externalId}</div>
          </div>
          <button
            type="button"
            onClick={() => onSelect(null)}
            className="shrink-0 text-slate-500 transition-colors hover:text-white"
            aria-label="Clear"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      : <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search team…"
            className="w-full rounded-lg border border-slate-700 bg-slate-900/50 py-2.5 pl-10 pr-4
                       text-sm text-white placeholder-slate-500
                       transition-all focus:border-[#a855f7]/50 focus:outline-none"
          />
          {search && filtered.length > 0 && (
            <div
              className="absolute left-0 right-0 top-full z-50 mt-1 overflow-hidden rounded-lg border
                         border-slate-700 bg-slate-800 shadow-xl"
            >
              {filtered.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    onSelect(t);
                    setSearch('');
                  }}
                  className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors
                             hover:bg-slate-700/50"
                >
                  <OracleTeamAvatar logo={t.logo} name={t.name} size={28} />
                  <span className="truncate text-sm text-slate-200">{t.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      }
    </div>
  );
}
