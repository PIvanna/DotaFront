'use client';

import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import type { Team } from '@/lib/api-service';
import { Crown, Medal, Trophy } from 'lucide-react';

interface TopTeamsLeaderboardProps {
  teams: Team[];
}

export function TopTeamsLeaderboard({ teams }: TopTeamsLeaderboardProps) {
  const topTeams = teams.slice(0, 5);

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Crown className="h-6 w-6 text-amber-400" />;
      case 2:
        return <Medal className="h-5 w-5 text-slate-300" />;
      case 3:
        return <Medal className="h-5 w-5 text-amber-600" />;
      default:
        return null;
    }
  };

  const getRankStyles = (rank: number) => {
    switch (rank) {
      case 1:
        return {
          card: 'border-amber-500/50 bg-gradient-to-br from-amber-500/10 to-transparent shadow-[0_0_30px_rgba(251,191,36,0.2)]',
          glow: 'shadow-[0_0_40px_rgba(251,191,36,0.4)]',
          text: 'text-amber-400',
          rank: 'text-4xl text-amber-400',
        };
      case 2:
        return {
          card: 'border-slate-400/30 bg-gradient-to-br from-slate-400/5 to-transparent',
          glow: 'shadow-[0_0_20px_rgba(148,163,184,0.2)]',
          text: 'text-slate-300',
          rank: 'text-3xl text-slate-300',
        };
      case 3:
        return {
          card: 'border-amber-700/30 bg-gradient-to-br from-amber-700/5 to-transparent',
          glow: 'shadow-[0_0_20px_rgba(180,83,9,0.2)]',
          text: 'text-amber-600',
          rank: 'text-3xl text-amber-600',
        };
      default:
        return {
          card: 'border-border bg-card/50',
          glow: '',
          text: 'text-muted-foreground',
          rank: 'text-2xl text-muted-foreground',
        };
    }
  };

  if (topTeams.length === 0) {
    return null;
  }

  return (
    <Card className="overflow-hidden border-border bg-card/50 backdrop-blur-sm">
      <CardHeader className="border-b border-border/50 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500/10">
            <Trophy className="h-5 w-5 text-amber-400" />
          </div>
          <div>
            <CardTitle className="text-foreground">Top 5 teams</CardTitle>
            <p className="text-sm text-muted-foreground">Global top 5 by rank — unchanged while you filter or search</p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-4">
        <div className="grid gap-3">
          {topTeams.map((team, index) => {
            const rank = index + 1;
            const styles = getRankStyles(rank);

            return (
              <Link key={team.id} href={`/teams/${encodeURIComponent(team.id)}`}>
                <div
                  className={cn(
                    'group relative flex cursor-pointer items-center gap-4 rounded-xl border p-4 transition-all duration-300',
                    'hover:scale-[1.02] hover:border-primary/50',
                    styles.card,
                  )}
                >
                  <div className="flex w-12 items-center justify-center">
                    <span className={cn('font-bold', styles.rank)}>{rank}</span>
                  </div>

                  <Avatar
                    className={cn(
                      'h-14 w-14 border-2 transition-all',
                      rank === 1 ? 'border-amber-400 ' + styles.glow : 'border-border group-hover:border-primary/50',
                    )}
                  >
                    <AvatarImage src={team.logo} alt={team.name} />
                    <AvatarFallback className="bg-secondary text-lg font-bold text-foreground">{team.tag}</AvatarFallback>
                  </Avatar>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className={cn('truncate text-lg font-bold', rank <= 3 ? styles.text : 'text-foreground')}>
                        {team.name}
                      </h3>
                      {getRankIcon(rank)}
                    </div>
                    <div className="mt-1 flex items-center gap-3">
                      <span className="text-sm text-muted-foreground">{team.tag}</span>
                      <span className="text-sm text-muted-foreground">•</span>
                      <span className="text-sm text-muted-foreground">{team.region}</span>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className={cn('text-2xl font-bold', styles.text)}>{team.rating.toLocaleString()}</span>
                    <p className="text-xs text-muted-foreground">Rank</p>
                  </div>

                  <div className="absolute inset-0 -z-10 rounded-xl bg-gradient-to-r from-primary/5 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
                </div>
              </Link>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
