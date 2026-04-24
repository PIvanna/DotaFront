'use client';

import { Swords } from 'lucide-react';
import Link from 'next/link';
import type { OracleTeam, PredictionH2HRow } from '@/lib/api-service';

function normName(s: string) {
  return s.trim().toLowerCase().replace(/\s+/g, ' ');
}

function winnerSlot(row: PredictionH2HRow, t1: OracleTeam, t2: OracleTeam): 1 | 2 | null {
  if (row.radiantTeamId != null && row.direTeamId != null) {
    const t1R = row.radiantTeamId === t1.externalId;
    const t1D = row.direTeamId === t1.externalId;
    if (!t1R && !t1D) return null;
    if (t1R) return row.radiantWin === 1 ? 1 : 2;
    if (t1D) return row.radiantWin === 0 ? 1 : 2;
  }
  const winName = row.winner === 'Radiant' ? row.radiantName : row.direName;
  const n = normName(winName);
  if (n === normName(t1.name)) return 1;
  if (n === normName(t2.name)) return 2;
  return null;
}

type OracleH2HBlockProps = {
  team1: OracleTeam;
  team2: OracleTeam;
  matches: PredictionH2HRow[];
};

export function OracleH2HBlock({ team1, team2, matches }: OracleH2HBlockProps) {
  if (!matches.length) return null;

  const t1Wins = matches.filter((m) => winnerSlot(m, team1, team2) === 1).length;
  const t1Losses = matches.length - t1Wins;

  return (
    <div
      className="mt-4 rounded-xl border border-slate-700 bg-slate-800/50 p-5
                 shadow-[0_0_20px_rgba(0,0,0,0.2)]"
    >
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Swords className="h-4 w-4 text-[#00d4ff]" />
        <span className="font-bold text-white">Head-to-Head History</span>
        <span className="text-xs text-slate-500">last {matches.length} matches</span>
      </div>

      <div className="space-y-0 divide-y divide-slate-700/30">
        {matches.map((match) => {
          const slot = winnerSlot(match, team1, team2);
          const t1Won = slot === 1;
          return (
            <div
              key={`${match.matchId}-${match.radiantName}`}
              className="flex items-center gap-3 py-3 first:pt-0"
            >
              <div className="min-w-0 flex-1 text-right">
                <span
                  className={`text-sm font-semibold ${
                    slot === 1 ? 'text-emerald-400' : slot != null ? 'text-slate-500' : 'text-slate-300'
                  }`}
                >
                  {team1.name}
                </span>
              </div>
              {slot != null && (
                <div
                  className={`shrink-0 rounded-full border px-3 py-1 text-xs font-bold ${
                    t1Won
                      ? 'border-emerald-500/30 bg-emerald-500/20 text-emerald-400'
                      : 'border-rose-500/30 bg-rose-500/20 text-rose-400'
                  }`}
                >
                  {t1Won ? 'WIN' : 'LOSS'}
                </div>
              )}
              {slot == null && (
                <div className="shrink-0 rounded-full border border-slate-600 px-2 py-0.5 text-[10px] text-slate-500">
                  ?
                </div>
              )}
              <div className="min-w-0 flex-1">
                <span
                  className={`text-sm font-semibold ${
                    slot === 2 ? 'text-emerald-400' : slot != null ? 'text-slate-500' : 'text-slate-300'
                  }`}
                >
                  {team2.name}
                </span>
              </div>
              <Link
                href={`/matches/${encodeURIComponent(String(match.matchId))}`}
                className="shrink-0 font-mono text-xs text-slate-600 hover:text-[#a855f7]"
              >
                #{match.matchId}
              </Link>
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex items-center gap-3">
        <div className="flex h-2 flex-1 overflow-hidden rounded-full bg-slate-700">
          <div
            className="h-full rounded-l-full bg-emerald-500 transition-all duration-700"
            style={{
              width: matches.length > 0 ? `${(t1Wins / matches.length) * 100}%` : '0%',
            }}
          />
          <div className="h-full flex-1 bg-rose-500" />
        </div>
        <div className="flex shrink-0 gap-3 font-mono text-xs">
          <span className="text-emerald-400">{t1Wins}W</span>
          <span className="text-rose-400">{t1Losses}L</span>
        </div>
      </div>
    </div>
  );
}
