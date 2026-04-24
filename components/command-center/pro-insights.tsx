'use client';

import { Trophy, TrendingUp, Crown } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

interface TeamOfWeek {
  name: string;
  logo?: string;
  winRate: number;
  matches: number;
}

interface MetaHero {
  name: string;
  winRate: number;
  picks: number;
}

interface ProInsightsProps {
  teamOfWeek: TeamOfWeek | null;
  metaHero: MetaHero | null;
}

export function ProInsights({ teamOfWeek, metaHero }: ProInsightsProps) {
  const winsApprox = Math.max(0, Math.round((teamOfWeek?.winRate ?? 0) / 100 * (teamOfWeek?.matches ?? 0)));
  const lossesApprox = Math.max(0, (teamOfWeek?.matches ?? 0) - winsApprox);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-accent/30 bg-gradient-to-br from-card/80 via-card/60 to-accent/5 p-5 shadow-lg shadow-accent/10 backdrop-blur-sm">
      <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-accent/10 blur-2xl" />
      <div className="relative mb-5 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/20 shadow-[0_0_15px_rgba(251,191,36,0.3)]">
          <Trophy className="h-5 w-5 text-accent" />
        </div>
        <div>
          <h3 className="text-base font-bold text-foreground">Pro insights</h3>
          <p className="text-xs text-muted-foreground">Weekly highlights</p>
        </div>
      </div>

      <div className="relative space-y-4">
        {teamOfWeek ?
          <div className="group relative overflow-hidden rounded-xl border border-accent/20 bg-gradient-to-r from-accent/10 to-transparent p-4">
            <div className="absolute -bottom-4 -right-4 opacity-5 transition-opacity group-hover:opacity-10">
              <Crown className="h-24 w-24 text-accent" />
            </div>
            <div className="relative flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-3">
                <Avatar className="h-12 w-12 shrink-0 border-2 border-accent/50 shadow-[0_0_15px_rgba(251,191,36,0.3)]">
                  <AvatarImage src={teamOfWeek.logo} alt={teamOfWeek.name} />
                  <AvatarFallback className="bg-accent/20 font-bold text-accent">
                    {teamOfWeek.name.slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="mb-0.5 text-xs font-medium text-accent">Trending team</p>
                  <p className="truncate text-lg font-bold text-foreground">{teamOfWeek.name}</p>
                  <p className="text-xs text-muted-foreground">
                    ~{winsApprox}W · ~{lossesApprox}L · {teamOfWeek.matches} games
                  </p>
                </div>
              </div>
              <div className="shrink-0 text-right">
                <p
                  className="text-3xl font-bold text-accent"
                  style={{ textShadow: '0 0 20px rgba(251,191,36,0.4)' }}
                >
                  {teamOfWeek.winRate.toFixed(1)}%
                </p>
                <p className="text-xs text-muted-foreground">Win rate</p>
              </div>
            </div>
          </div>
        : <p className="rounded-xl border border-border/50 bg-secondary/20 p-4 text-sm text-muted-foreground">
            No trending team this week (need ≥3 games).
          </p>
        }

        {metaHero ?
          <div className="relative overflow-hidden rounded-xl border border-border/50 bg-secondary/30 p-4 transition-colors hover:border-primary/30">
            <div className="absolute -bottom-2 -right-2 opacity-5">
              <Crown className="h-16 w-16 text-primary" />
            </div>
            <div className="relative">
              <div className="mb-2 flex items-center gap-1.5">
                <TrendingUp className="h-3.5 w-3.5 text-primary" />
                <p className="text-xs font-medium text-primary">Meta hero</p>
              </div>
              <p className="mb-1 text-base font-bold text-foreground">{metaHero.name}</p>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-lg font-bold text-primary">{metaHero.winRate.toFixed(1)}%</span>
                <span className="text-xs text-muted-foreground">WR</span>
                <span className="text-xs text-muted-foreground">·</span>
                <span className="text-xs text-muted-foreground">{metaHero.picks} picks</span>
              </div>
            </div>
          </div>
        : <p className="rounded-xl border border-border/50 bg-secondary/20 p-4 text-sm text-muted-foreground">
            No hero stats for the week.
          </p>
        }
      </div>
    </div>
  );
}
