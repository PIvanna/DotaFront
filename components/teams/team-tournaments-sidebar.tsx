'use client';

import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { TeamActiveTournament } from '@/lib/api-service';
import { Trophy } from 'lucide-react';

interface TeamTournamentsSidebarProps {
  tournaments: TeamActiveTournament[];
}

export function TeamTournamentsSidebar({ tournaments }: TeamTournamentsSidebarProps) {
  if (tournaments.length === 0) {
    return (
      <Card className="h-fit border-border bg-card/50 backdrop-blur-sm">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base text-foreground">
            <Trophy className="h-4 w-4 text-amber-400" />
            Events
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">No tournament history linked yet.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-fit border-border bg-card/50 backdrop-blur-sm lg:sticky lg:top-24">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base text-foreground">
          <Trophy className="h-4 w-4 text-amber-400" />
          Recent events
        </CardTitle>
        <p className="text-xs text-muted-foreground">Tournaments this team appeared in</p>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        {tournaments.map((t, i) => {
          const band = t.tier === 1 ? 1 : t.tier >= 3 ? 3 : 2;
          const size =
            band === 1 ? 'text-sm px-3 py-1.5' : band === 2 ? 'text-xs px-2.5 py-1' : 'text-[11px] px-2 py-0.5';
          return (
            <Link key={t.id} href={`/tournaments/${encodeURIComponent(t.id)}`}>
              <span
                className={cn(
                  'inline-flex cursor-pointer rounded-full border font-medium transition-all hover:border-primary/50 hover:shadow-[0_0_12px_rgba(0,212,255,0.12)]',
                  band === 1 && 'border-amber-500/40 bg-amber-500/15 text-amber-200',
                  band === 2 && 'border-slate-500/40 bg-slate-500/10 text-slate-200',
                  band >= 3 && 'border-border bg-secondary/60 text-muted-foreground',
                  size,
                  i % 4 === 0 && 'translate-y-0',
                  i % 4 === 1 && '-translate-y-0.5',
                  i % 4 === 2 && 'translate-y-0.5',
                )}
                title={t.tierLabel ? `${t.name} (${t.tierLabel})` : t.name}
              >
                {t.name.length > 28 ? `${t.name.slice(0, 26)}…` : t.name}
              </span>
            </Link>
          );
        })}
      </CardContent>
    </Card>
  );
}
