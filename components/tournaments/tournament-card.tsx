'use client';

import Link from 'next/link';
import { Trophy, Gamepad2, Clock } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { Tournament } from '@/lib/api-service';

interface TournamentCardProps {
  tournament: Tournament;
  /** Опційні поля для розширеного картки, якщо бекенд додасть їх пізніше */
  startDate?: string;
  endDate?: string;
  prizePool?: string;
}

const tierColors: Record<number, { bg: string; text: string; glow: string }> = {
  1: {
    bg: 'bg-amber-500/20',
    text: 'text-amber-400',
    glow: 'shadow-[0_0_15px_rgba(251,191,36,0.3)]',
  },
  2: {
    bg: 'bg-primary/20',
    text: 'text-primary',
    glow: 'shadow-[0_0_10px_rgba(0,212,255,0.2)]',
  },
  3: {
    bg: 'bg-emerald-500/20',
    text: 'text-emerald-400',
    glow: '',
  },
};

export function TournamentCard({ tournament, startDate, endDate, prizePool }: TournamentCardProps) {
  const tierStyle = tierColors[tournament.tierId] || {
    bg: 'bg-zinc-600/20',
    text: 'text-zinc-400',
    glow: '',
  };

  const formatLastActivity = (value: string | null): string => {
    if (!value) return 'No matches recorded';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'No matches recorded';

    const diffMs = Date.now() - date.getTime();
    if (diffMs >= 0) {
      const minutes = Math.floor(diffMs / 60000);
      if (minutes < 60) return minutes <= 1 ? '1 minute ago' : `${minutes} minutes ago`;
      const hours = Math.floor(minutes / 60);
      if (hours < 24) return hours === 1 ? '1 hour ago' : `${hours} hours ago`;
      const days = Math.floor(hours / 24);
      if (days < 7) return days === 1 ? '1 day ago' : `${days} days ago`;
    }

    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <Link href={`/tournaments/${tournament.tournamentId}`}>
      <Card className="group relative overflow-hidden border-border bg-card transition-all duration-300 hover:border-primary/50 hover:shadow-[0_0_20px_rgba(0,212,255,0.15)]">
        <div className="absolute right-3 top-3">
          <Badge className={cn(tierStyle.bg, tierStyle.text, tierStyle.glow, 'border-0 font-semibold')}>
            <Trophy className="mr-1 h-3 w-3" />
            {tournament.tier}
          </Badge>
        </div>

        <CardContent className="p-5">
          <h3 className="mb-3 line-clamp-2 pr-16 text-lg font-bold text-foreground transition-colors group-hover:text-primary">
            {tournament.name}
          </h3>

          <div className="mb-4 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <Gamepad2 className="h-4 w-4 text-primary" />
              <span>
                <span className="font-semibold text-foreground">{tournament.matchCount}</span> matches
              </span>
            </div>
            {prizePool && <div className="font-medium text-accent">{prizePool}</div>}
          </div>

          {startDate && endDate && (
            <div className="text-xs text-muted-foreground">
              {new Date(startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} —{' '}
              {new Date(endDate).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
            </div>
          )}

          <div className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
            <Clock className="h-3.5 w-3.5" />
            <span>Last activity: {formatLastActivity(tournament.lastMatchDate)}</span>
          </div>
        </CardContent>

        <div className="absolute inset-0 -z-10 bg-gradient-to-br from-primary/5 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
      </Card>
    </Link>
  );
}
