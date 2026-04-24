'use client';

import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import type { Team } from '@/lib/api-service';
import { Clock, Trophy } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';

interface TeamCardProps {
  team: Team;
}

function getRelativeTime(dateString: string): string {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime()) || date.getTime() <= 0) return 'Unknown';
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));

  if (diffHours < 1) return 'Just now';
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
  return `${Math.floor(diffDays / 30)} months ago`;
}

export function TeamCard({ team }: TeamCardProps) {
  const isTopRanked = team.worldRank <= 3;
  const winLossData = [
    { name: 'Wins', value: team.wins, color: '#10b981' },
    { name: 'Losses', value: team.losses, color: '#ef4444' },
  ];

  return (
    <Link href={`/teams/${team.id}`}>
      <Card
        className={cn(
          'group relative overflow-hidden border-border bg-card/50 backdrop-blur-sm transition-all duration-300',
          'hover:border-primary/50 hover:shadow-[0_0_25px_rgba(0,212,255,0.15)] hover:scale-[1.02]',
          isTopRanked && team.worldRank === 1 && 'border-amber-500/50 shadow-[0_0_20px_rgba(251,191,36,0.2)]',
        )}
      >
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/5 to-transparent" />

        <div className="absolute right-3 top-3 z-10">
          <Badge
            className={cn(
              'border-0 px-2.5 py-0.5 text-sm font-bold',
              team.worldRank === 1 && 'bg-amber-500/20 text-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.3)]',
              team.worldRank === 2 && 'bg-slate-400/20 text-slate-300',
              team.worldRank === 3 && 'bg-amber-700/20 text-amber-600',
              team.worldRank > 3 && 'bg-secondary text-muted-foreground',
            )}
          >
            <Trophy className="mr-1 h-3 w-3" />#{team.worldRank}
          </Badge>
        </div>

        <CardContent className="relative p-5">
          <div className="mb-4 flex items-start gap-4">
            <Avatar
              className={cn(
                'h-16 w-16 border-2 transition-all',
                isTopRanked && team.worldRank === 1
                  ? 'border-amber-400 shadow-[0_0_20px_rgba(251,191,36,0.3)]'
                  : 'border-border group-hover:border-primary/50 group-hover:shadow-[0_0_15px_rgba(0,212,255,0.2)]',
              )}
            >
              <AvatarImage src={team.logo} alt={team.name} />
              <AvatarFallback className="bg-secondary text-xl font-bold text-foreground">{team.tag}</AvatarFallback>
            </Avatar>

            <div className="min-w-0 flex-1">
              <h3 className="truncate text-lg font-bold text-foreground transition-colors group-hover:text-primary">
                {team.name}
              </h3>
              <p className="text-sm text-muted-foreground">{team.tag}</p>
              <Badge variant="outline" className="mt-2 border-primary/30 text-xs text-primary">
                {team.region}
              </Badge>
            </div>
          </div>

          <div className="mb-4 flex items-center gap-4">
            <div className="h-16 w-16">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={winLossData}
                    cx="50%"
                    cy="50%"
                    innerRadius={18}
                    outerRadius={28}
                    paddingAngle={2}
                    dataKey="value"
                    strokeWidth={0}
                  >
                    {winLossData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="grid flex-1 grid-cols-2 gap-2">
              <div>
                <span className="text-xl font-bold text-emerald-400">{team.wins}</span>
                <p className="text-xs text-muted-foreground">Wins</p>
              </div>
              <div>
                <span className="text-xl font-bold text-rose-400">{team.losses}</span>
                <p className="text-xs text-muted-foreground">Losses</p>
              </div>
            </div>

            <div className="text-right">
              <span
                className={cn(
                  'text-2xl font-bold',
                  team.winRate >= 60 && 'text-emerald-400',
                  team.winRate >= 45 && team.winRate < 60 && 'text-amber-400',
                  team.winRate < 45 && 'text-rose-400',
                )}
              >
                {team.winRate.toFixed(1)}%
              </span>
              <p className="text-xs text-muted-foreground">Win Rate</p>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-border/50 pt-3">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Clock className="h-4 w-4 text-primary" />
              <span>Last played</span>
            </div>
            <span className="text-sm font-medium text-primary">{getRelativeTime(team.lastPlayedAt)}</span>
          </div>
        </CardContent>

        <div className="absolute inset-0 -z-10 bg-gradient-to-br from-primary/5 via-transparent to-accent/5 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
      </Card>
    </Link>
  );
}
