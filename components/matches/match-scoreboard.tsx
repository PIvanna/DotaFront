'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Clock, Trophy, Zap, Target } from 'lucide-react';
import type { MatchDetail } from '@/lib/api-service';

interface MatchScoreboardProps {
  match: MatchDetail;
}

function tagInitials(tag: string) {
  const t = tag.trim();
  if (t.length >= 2) return t.slice(0, 2).toUpperCase();
  return t.slice(0, 1).toUpperCase() || '—';
}

export function MatchScoreboard({ match }: MatchScoreboardProps) {
  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const isRadiantWinner = match.winner === 'radiant';
  const showHighlights = Boolean(match.firstBlood && match.firstTower);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-border/30 bg-gradient-to-b from-card/80 to-card/40 backdrop-blur-sm">
      <div className="absolute inset-0 overflow-hidden">
        <div
          className={`absolute -left-40 -top-40 h-80 w-80 rounded-full ${isRadiantWinner ? 'bg-emerald-500/10' : 'bg-emerald-500/5'} blur-3xl`}
        />
        <div
          className={`absolute -right-40 -top-40 h-80 w-80 rounded-full ${!isRadiantWinner ? 'bg-rose-500/10' : 'bg-rose-500/5'} blur-3xl`}
        />
      </div>

      <div className="relative p-8">
        {match.tournamentName && (
          <div className="mb-6 flex flex-wrap items-center justify-center gap-2">
            {match.tournamentTier != null && (
              <Badge
                variant="outline"
                className="border-amber-500/30 bg-amber-500/10 text-amber-400"
              >
                <Trophy className="mr-1 h-3 w-3" />
                Tier {match.tournamentTier}
              </Badge>
            )}
            <span className="text-muted-foreground">{match.tournamentName}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-8 md:gap-16">
          <div
            className={`flex flex-col items-center gap-4 ${isRadiantWinner ? 'opacity-100' : 'opacity-70'}`}
          >
            <Avatar
              className={`h-24 w-24 border-4 md:h-32 md:w-32 ${isRadiantWinner ? 'border-emerald-500 shadow-[0_0_30px_rgba(16,185,129,0.4)]' : 'border-border/50'}`}
            >
              <AvatarImage src={match.radiantTeam.logo} alt={match.radiantTeam.name} />
              <AvatarFallback className="bg-emerald-500/10 text-2xl font-bold text-emerald-400">
                {tagInitials(match.radiantTeam.tag)}
              </AvatarFallback>
            </Avatar>
            <div className="text-center">
              <p
                className={`text-xl font-bold ${isRadiantWinner ? 'text-emerald-400' : 'text-foreground'}`}
              >
                {match.radiantTeam.name}
              </p>
              <Badge
                variant="outline"
                className="mt-1 border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
              >
                Radiant
              </Badge>
              {isRadiantWinner && (
                <Badge className="ml-2 animate-pulse bg-emerald-500 text-white">VICTORY</Badge>
              )}
            </div>
          </div>

          <div className="flex flex-col items-center gap-4">
            <div className="flex items-center gap-4">
              <span
                className={`text-6xl font-bold tabular-nums md:text-8xl ${isRadiantWinner ? 'text-emerald-400 drop-shadow-[0_0_20px_rgba(16,185,129,0.6)]' : 'text-muted-foreground'}`}
              >
                {match.radiantScore}
              </span>
              <span className="text-4xl font-light text-muted-foreground md:text-6xl">:</span>
              <span
                className={`text-6xl font-bold tabular-nums md:text-8xl ${!isRadiantWinner ? 'text-rose-400 drop-shadow-[0_0_20px_rgba(244,63,94,0.6)]' : 'text-muted-foreground'}`}
              >
                {match.direScore}
              </span>
            </div>
            <div className="flex items-center gap-2 text-muted-foreground">
              <Clock className="h-4 w-4" />
              <span className="text-lg">{formatDuration(match.duration)}</span>
            </div>
          </div>

          <div
            className={`flex flex-col items-center gap-4 ${!isRadiantWinner ? 'opacity-100' : 'opacity-70'}`}
          >
            <Avatar
              className={`h-24 w-24 border-4 md:h-32 md:w-32 ${!isRadiantWinner ? 'border-rose-500 shadow-[0_0_30px_rgba(244,63,94,0.4)]' : 'border-border/50'}`}
            >
              <AvatarImage src={match.direTeam.logo} alt={match.direTeam.name} />
              <AvatarFallback className="bg-rose-500/10 text-2xl font-bold text-rose-400">
                {tagInitials(match.direTeam.tag)}
              </AvatarFallback>
            </Avatar>
            <div className="text-center">
              <p
                className={`text-xl font-bold ${!isRadiantWinner ? 'text-rose-400' : 'text-foreground'}`}
              >
                {match.direTeam.name}
              </p>
              <Badge
                variant="outline"
                className="mt-1 border-rose-500/30 bg-rose-500/10 text-rose-400"
              >
                Dire
              </Badge>
              {!isRadiantWinner && (
                <Badge className="ml-2 animate-pulse bg-rose-500 text-white">VICTORY</Badge>
              )}
            </div>
          </div>
        </div>

        {showHighlights && match.firstBlood && match.firstTower && (
          <div className="mt-8 flex flex-wrap items-center justify-center gap-6">
            <div className="flex items-center gap-2 rounded-lg bg-secondary/30 px-4 py-2">
              <Zap
                className={`h-4 w-4 ${match.firstBlood.team === 'radiant' ? 'text-emerald-400' : 'text-rose-400'}`}
              />
              <span className="text-sm text-muted-foreground">First Blood:</span>
              <span
                className={`font-semibold ${match.firstBlood.team === 'radiant' ? 'text-emerald-400' : 'text-rose-400'}`}
              >
                {match.firstBlood.team === 'radiant'
                  ? match.radiantTeam.tag
                  : match.direTeam.tag}
              </span>
              <span className="text-xs text-muted-foreground">
                @ {formatTime(match.firstBlood.time)}
              </span>
            </div>
            <div className="flex items-center gap-2 rounded-lg bg-secondary/30 px-4 py-2">
              <Target
                className={`h-4 w-4 ${match.firstTower.team === 'radiant' ? 'text-emerald-400' : 'text-rose-400'}`}
              />
              <span className="text-sm text-muted-foreground">First Tower:</span>
              <span
                className={`font-semibold ${match.firstTower.team === 'radiant' ? 'text-emerald-400' : 'text-rose-400'}`}
              >
                {match.firstTower.team === 'radiant'
                  ? match.radiantTeam.tag
                  : match.direTeam.tag}
              </span>
              <span className="text-xs text-muted-foreground">
                @ {formatTime(match.firstTower.time)}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
