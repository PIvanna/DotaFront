'use client';

import Link from 'next/link';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Clock, Trophy } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import type { MatchListItem as MatchListItemType } from '@/lib/api-service';

interface MatchListItemProps {
  match: MatchListItemType;
}

function tagInitials(tag: string) {
  const t = tag.trim();
  if (t.length >= 2) return t.slice(0, 2).toUpperCase();
  return t.slice(0, 1).toUpperCase() || '—';
}

export function MatchListItem({ match }: MatchListItemProps) {
  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getTierBadgeColor = (tier?: number) => {
    switch (tier) {
      case 1:
        return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
      case 2:
        return 'bg-slate-400/20 text-slate-300 border-slate-400/30';
      case 3:
        return 'bg-orange-600/20 text-orange-400 border-orange-500/30';
      default:
        return 'bg-muted/20 text-muted-foreground border-border/30';
    }
  };

  const isRadiantWinner = match.winner === 'radiant';

  return (
    <Link href={`/matches/${match.id}`}>
      <div className="group relative flex items-center gap-4 rounded-xl border border-border/30 bg-card/30 backdrop-blur-sm p-4 transition-all duration-300 hover:border-primary/30 hover:bg-card/50 hover:shadow-[0_0_30px_rgba(0,212,255,0.1)]">
        {match.tournamentName && (
          <div className="hidden min-w-[80px] flex-col items-center gap-1 sm:flex">
            {match.tournamentTier != null && (
              <Badge
                variant="outline"
                className={`text-xs ${getTierBadgeColor(match.tournamentTier)}`}
              >
                <Trophy className="mr-1 h-3 w-3" />T{match.tournamentTier}
              </Badge>
            )}
            <span className="max-w-[80px] text-center text-xs text-muted-foreground line-clamp-1">
              {match.tournamentName}
            </span>
          </div>
        )}

        <div
          className={`flex flex-1 items-center justify-end gap-3 ${isRadiantWinner ? 'opacity-100' : 'opacity-60'}`}
        >
          <div className="hidden text-right sm:block">
            <p
              className={`font-semibold ${isRadiantWinner ? 'text-emerald-400' : 'text-foreground'}`}
            >
              {match.radiantTeam.name}
            </p>
            <p className="text-xs text-muted-foreground">{match.radiantTeam.tag}</p>
          </div>
          <Avatar
            className={`h-10 w-10 border-2 ${isRadiantWinner ? 'border-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.3)]' : 'border-border/50'}`}
          >
            <AvatarImage src={match.radiantTeam.logo} alt={match.radiantTeam.name} />
            <AvatarFallback className="bg-emerald-500/10 text-xs font-bold text-emerald-400">
              {tagInitials(match.radiantTeam.tag)}
            </AvatarFallback>
          </Avatar>
        </div>

        <div className="flex items-center gap-2 px-4">
          <span
            className={`text-2xl font-bold tabular-nums ${isRadiantWinner ? 'text-emerald-400 drop-shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'text-muted-foreground'}`}
          >
            {match.radiantScore}
          </span>
          <span className="text-lg text-muted-foreground">:</span>
          <span
            className={`text-2xl font-bold tabular-nums ${!isRadiantWinner ? 'text-rose-400 drop-shadow-[0_0_8px_rgba(244,63,94,0.5)]' : 'text-muted-foreground'}`}
          >
            {match.direScore}
          </span>
        </div>

        <div
          className={`flex flex-1 items-center gap-3 ${!isRadiantWinner ? 'opacity-100' : 'opacity-60'}`}
        >
          <Avatar
            className={`h-10 w-10 border-2 ${!isRadiantWinner ? 'border-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.3)]' : 'border-border/50'}`}
          >
            <AvatarImage src={match.direTeam.logo} alt={match.direTeam.name} />
            <AvatarFallback className="bg-rose-500/10 text-xs font-bold text-rose-400">
              {tagInitials(match.direTeam.tag)}
            </AvatarFallback>
          </Avatar>
          <div className="hidden sm:block">
            <p
              className={`font-semibold ${!isRadiantWinner ? 'text-rose-400' : 'text-foreground'}`}
            >
              {match.direTeam.name}
            </p>
            <p className="text-xs text-muted-foreground">{match.direTeam.tag}</p>
          </div>
        </div>

        <div className="hidden min-w-[100px] flex-col items-end gap-1 md:flex">
          <div className="flex items-center gap-1 text-sm text-muted-foreground">
            <Clock className="h-3 w-3" />
            {formatDuration(match.duration)}
          </div>
          <span className="text-xs text-muted-foreground">
            {formatDistanceToNow(new Date(match.playedAt), { addSuffix: true })}
          </span>
        </div>

        <div className="absolute right-4 opacity-0 transition-opacity group-hover:opacity-100">
          <div className="h-8 w-1 rounded-full bg-primary shadow-[0_0_10px_rgba(0,212,255,0.5)]" />
        </div>
      </div>
    </Link>
  );
}
