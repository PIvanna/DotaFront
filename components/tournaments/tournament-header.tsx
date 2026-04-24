'use client';

import { Trophy, Gamepad2, Clock, Users, MapPin, Calendar } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import type { TournamentHeaderModel } from '@/lib/api-service';

interface TournamentHeaderProps {
  tournament: TournamentHeaderModel;
}

const tierColors: Record<number, { bg: string; text: string; glow: string; label: string }> = {
  1: {
    bg: 'bg-amber-500/20',
    text: 'text-amber-400',
    glow: 'shadow-[0_0_20px_rgba(251,191,36,0.4)]',
    label: 'Premium',
  },
  2: {
    bg: 'bg-slate-400/20',
    text: 'text-slate-300',
    glow: 'shadow-[0_0_15px_rgba(148,163,184,0.3)]',
    label: 'Professional',
  },
  3: {
    bg: 'bg-amber-700/20',
    text: 'text-amber-600',
    glow: '',
    label: 'Amateur',
  },
  4: {
    bg: 'bg-zinc-600/20',
    text: 'text-zinc-400',
    glow: '',
    label: 'Open',
  },
};

export function TournamentHeader({ tournament }: TournamentHeaderProps) {
  const tierStyle = tierColors[tournament.tier] || tierColors[4];
  const tierText = tournament.tierLabel?.trim() || tierStyle.label;

  const formatDuration = (minutes: number) => {
    const h = Math.floor(minutes / 60);
    const m = Math.round(minutes % 60);
    return h > 0 ? `${h}h ${m}m` : `${m} min`;
  };

  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex-1">
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <Badge
              className={cn(tierStyle.bg, tierStyle.text, tierStyle.glow, 'border-0 px-3 py-1 text-sm font-semibold')}
            >
              <Trophy className="mr-1.5 h-4 w-4" />
              {tierText}
            </Badge>
            {tournament.prizePool && (
              <Badge className="border-0 bg-accent/20 font-semibold text-accent">{tournament.prizePool}</Badge>
            )}
          </div>
          <h1 className="mb-2 text-2xl font-bold text-foreground sm:text-3xl">{tournament.name}</h1>
          <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
            {tournament.location && (
              <span className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4" />
                {tournament.location}
              </span>
            )}
            {tournament.startDate && tournament.endDate && (
              <span className="flex items-center gap-1.5">
                <Calendar className="h-4 w-4" />
                {new Date(tournament.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} —{' '}
                {new Date(tournament.endDate).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </span>
            )}
          </div>
        </div>

        {tournament.mostSuccessfulTeam && (
          <div className="flex items-center gap-3 rounded-lg border border-accent/30 bg-accent/10 px-4 py-3">
            <Avatar className="h-12 w-12 border-2 border-accent/50 shadow-[0_0_15px_rgba(251,191,36,0.2)]">
              <AvatarImage src={tournament.mostSuccessfulTeam.logo} />
              <AvatarFallback className="font-bold text-accent">
                {tournament.mostSuccessfulTeam.name.substring(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="text-xs text-muted-foreground">Most Successful</p>
              <p className="font-semibold text-foreground">{tournament.mostSuccessfulTeam.name}</p>
              <p className="text-xs text-accent">{tournament.mostSuccessfulTeam.winRate.toFixed(1)}% Win Rate</p>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-lg bg-secondary/30 p-4 text-center">
          <div className="mb-1 flex items-center justify-center gap-2">
            <Gamepad2 className="h-4 w-4 text-primary" />
            <span className="text-2xl font-bold text-foreground">{tournament.totalGames}</span>
          </div>
          <p className="text-xs text-muted-foreground">Total Games</p>
        </div>
        <div className="rounded-lg bg-secondary/30 p-4 text-center">
          <div className="mb-1 flex items-center justify-center gap-2">
            <Clock className="h-4 w-4 text-accent" />
            <span className="text-2xl font-bold text-foreground">
              {formatDuration(tournament.avgDurationMinutes)}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">Avg Duration</p>
        </div>
        <div className="rounded-lg bg-secondary/30 p-4 text-center">
          <div className="mb-1 flex items-center justify-center gap-2">
            <Users className="h-4 w-4 text-primary" />
            <span className="text-2xl font-bold text-foreground">{tournament.teamsCount}</span>
          </div>
          <p className="text-xs text-muted-foreground">Teams</p>
        </div>
        <div className="rounded-lg bg-secondary/30 p-4 text-center">
          <div className="mb-1 flex items-center justify-center gap-2">
            <Trophy className="h-4 w-4 text-accent" />
            <span className="text-2xl font-bold text-foreground">{tournament.matchesTracked}</span>
          </div>
          <p className="text-xs text-muted-foreground">Matches Tracked</p>
        </div>
      </div>
    </div>
  );
}
