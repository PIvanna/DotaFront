'use client';

import Link from 'next/link';
import { Swords, Clock, ExternalLink } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { formatDistanceToNow } from 'date-fns';

export interface RecentMatchRow {
  id: string;
  teamA: { name: string; logo?: string };
  teamB: { name: string; logo?: string };
  winnerName: string;
  matchDate: string;
}

interface RecentMatchesFeedProps {
  matches: RecentMatchRow[];
}

function playedLabel(iso: string) {
  if (!iso?.trim()) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  try {
    return formatDistanceToNow(d, { addSuffix: true });
  } catch {
    return iso;
  }
}

export function RecentMatchesFeed({ matches }: RecentMatchesFeedProps) {
  return (
    <div className="relative flex h-full flex-col overflow-hidden rounded-2xl border border-border/50 bg-gradient-to-br from-card/80 via-card/60 to-card/40 p-5 shadow-lg backdrop-blur-sm">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/20 shadow-[0_0_15px_rgba(244,63,94,0.3)]">
            <Swords className="h-5 w-5 text-rose-500" />
          </div>
          <div>
            <h3 className="text-base font-bold text-foreground">Recent matches</h3>
            <p className="text-xs text-muted-foreground">Latest in database</p>
          </div>
        </div>
        <Link
          href="/matches"
          className="flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-primary"
        >
          View all
          <ExternalLink className="h-3 w-3" />
        </Link>
      </div>

      <div className="flex flex-1 flex-col space-y-2 overflow-y-auto pr-1">
        {matches.length === 0 ?
          <p className="py-6 text-center text-sm text-muted-foreground">No recent matches.</p>
        : matches.map((match) => {
            const winA =
              match.winnerName &&
              match.teamA.name &&
              match.winnerName.trim().toLowerCase() === match.teamA.name.trim().toLowerCase();
            const winB =
              match.winnerName &&
              match.teamB.name &&
              match.winnerName.trim().toLowerCase() === match.teamB.name.trim().toLowerCase();
            const canLink = Boolean(match.id && match.id !== '0');

            const inner = (
              <div className="flex flex-col gap-2 rounded-xl border border-border/30 bg-secondary/20 p-3 transition-all group-hover:border-primary/30 group-hover:bg-secondary/30 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <Avatar className={`h-8 w-8 shrink-0 ${winA ? 'ring-2 ring-emerald-500/50' : ''}`}>
                    <AvatarImage src={match.teamA.logo} alt={match.teamA.name} />
                    <AvatarFallback className="bg-secondary text-xs font-bold text-foreground">
                      {match.teamA.name.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <span
                    className={`truncate text-sm font-medium ${winA ? 'text-emerald-500' : 'text-foreground'}`}
                  >
                    {match.teamA.name}
                  </span>
                </div>
                <div className="flex shrink-0 items-center justify-center px-2">
                  <span className="text-xs font-medium text-muted-foreground">vs</span>
                </div>
                <div className="flex min-w-0 flex-1 items-center justify-end gap-2">
                  <span
                    className={`truncate text-sm font-medium ${winB ? 'text-emerald-500' : 'text-foreground'}`}
                  >
                    {match.teamB.name}
                  </span>
                  <Avatar className={`h-8 w-8 shrink-0 ${winB ? 'ring-2 ring-emerald-500/50' : ''}`}>
                    <AvatarImage src={match.teamB.logo} alt={match.teamB.name} />
                    <AvatarFallback className="bg-secondary text-xs font-bold text-foreground">
                      {match.teamB.name.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-0.5 text-xs text-muted-foreground sm:ml-2">
                  <span className="max-w-[140px] truncate text-[10px] uppercase text-emerald-500/90">
                    {match.winnerName || '—'}
                  </span>
                  <div className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    <span>{playedLabel(match.matchDate)}</span>
                  </div>
                </div>
              </div>
            );

            return canLink ?
                <Link key={match.id} href={`/matches/${match.id}`} className="group block">
                  {inner}
                </Link>
              : <div key={match.id}>{inner}</div>;
          })
        }
      </div>
    </div>
  );
}
