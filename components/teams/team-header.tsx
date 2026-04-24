'use client';

import Link from 'next/link';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { TeamDetail } from '@/lib/api-service';
import { Trophy, Globe, Gamepad2, Clock } from 'lucide-react';

interface TeamHeaderProps {
  team: TeamDetail;
  /** When tournaments are shown in the sidebar, hide the duplicate badge row here. */
  hideActiveTournaments?: boolean;
}

export function TeamHeader({ team, hideActiveTournaments = false }: TeamHeaderProps) {
  const isTopRanked = team.worldRank <= 3;
  const avgDur = team.avgMatchDuration > 0 ? `${team.avgMatchDuration}m` : '—';

  return (
    <div className="relative overflow-hidden rounded-2xl border border-border bg-card/50 backdrop-blur-sm">
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5" />

      <div className="pointer-events-none absolute -right-4 -top-4 text-[180px] font-black leading-none text-foreground/[0.02]">
        #{team.worldRank}
      </div>

      <div className="relative p-8">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
          <div className="shrink-0">
            <Avatar
              className={cn(
                'h-32 w-32 border-4 transition-all',
                isTopRanked && team.worldRank === 1
                  ? 'border-amber-400 shadow-[0_0_40px_rgba(251,191,36,0.4)]'
                  : isTopRanked
                    ? 'border-slate-400 shadow-[0_0_30px_rgba(148,163,184,0.3)]'
                    : 'border-primary shadow-[0_0_30px_rgba(0,212,255,0.3)]',
              )}
            >
              <AvatarImage src={team.logo} alt={team.name} />
              <AvatarFallback className="bg-secondary text-4xl font-black text-foreground">{team.tag}</AvatarFallback>
            </Avatar>
          </div>

          <div className="flex-1">
            <div className="mb-3 flex flex-wrap items-center gap-4">
              <h1 className="text-4xl font-black text-foreground">{team.name}</h1>
              <Badge
                className={cn(
                  'border-0 px-4 py-1 text-lg font-bold',
                  team.worldRank === 1 && 'bg-amber-500/20 text-amber-400 shadow-[0_0_15px_rgba(251,191,36,0.3)]',
                  team.worldRank === 2 && 'bg-slate-400/20 text-slate-300',
                  team.worldRank === 3 && 'bg-amber-700/20 text-amber-600',
                  team.worldRank > 3 && 'bg-primary/20 text-primary',
                )}
              >
                <Trophy className="mr-1 h-4 w-4" />
                Rank #{team.worldRank}
              </Badge>
            </div>

            <div className="mb-6 flex flex-wrap items-center gap-4">
              <span className="text-2xl font-bold text-muted-foreground">{team.tag}</span>
              <span className="text-muted-foreground">•</span>
              <div className="flex items-center gap-2">
                <Globe className="h-5 w-5 text-primary" />
                <span className="text-lg text-muted-foreground">{team.region}</span>
              </div>
            </div>

            {!hideActiveTournaments && team.activeTournaments.length > 0 ? (
              <div className="mb-6">
                <p className="mb-2 text-sm text-muted-foreground">Tournaments</p>
                <div className="flex flex-wrap gap-2">
                  {team.activeTournaments.map((tournament) => (
                    <Link key={tournament.id} href={`/tournaments/${encodeURIComponent(tournament.id)}`}>
                      <Badge
                        className={cn(
                          'cursor-pointer border-0 px-3 py-1 transition-opacity hover:opacity-90',
                          tournament.tier === 1 && 'bg-amber-500/20 text-amber-400',
                          tournament.tier === 2 && 'bg-slate-400/20 text-slate-300',
                          tournament.tier >= 3 && 'bg-secondary text-muted-foreground',
                        )}
                      >
                        {tournament.name}
                        {tournament.placement != null ? (
                          <span className="ml-1 opacity-70">#{tournament.placement}</span>
                        ) : null}
                      </Badge>
                    </Link>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="rounded-xl border border-border/50 bg-secondary/30 p-4 text-center">
                <div className="mb-1 flex items-center justify-center gap-2">
                  <Trophy className="h-4 w-4 text-amber-400" />
                  <span className="text-2xl font-bold text-foreground">{team.rating.toLocaleString()}</span>
                </div>
                <p className="text-xs text-muted-foreground">Rank</p>
              </div>

              <div className="rounded-xl border border-border/50 bg-secondary/30 p-4 text-center">
                <div className="mb-1 flex items-center justify-center gap-2">
                  <Gamepad2 className="h-4 w-4 text-primary" />
                  <span className="text-2xl font-bold text-foreground">{team.totalGames}</span>
                </div>
                <p className="text-xs text-muted-foreground">Total games</p>
              </div>

              <div className="rounded-xl border border-border/50 bg-secondary/30 p-4 text-center">
                <span className="text-2xl font-bold">
                  <span className="text-emerald-400">{team.wins}</span>
                  <span className="mx-1 text-muted-foreground">/</span>
                  <span className="text-rose-400">{team.losses}</span>
                </span>
                <p className="text-xs text-muted-foreground">Win / loss</p>
              </div>

              <div className="rounded-xl border border-border/50 bg-secondary/30 p-4 text-center">
                <div className="mb-1 flex items-center justify-center gap-2">
                  <Clock className="h-4 w-4 text-primary" />
                  <span className="text-2xl font-bold text-foreground">{avgDur}</span>
                </div>
                <p className="text-xs text-muted-foreground">Avg duration</p>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-col items-center">
            <div
              className={cn(
                'relative flex h-32 w-32 items-center justify-center rounded-full border-4',
                team.winRate >= 60 && 'border-emerald-400 shadow-[0_0_25px_rgba(16,185,129,0.3)]',
                team.winRate >= 45 && team.winRate < 60 && 'border-amber-400 shadow-[0_0_25px_rgba(251,191,36,0.3)]',
                team.winRate < 45 && 'border-rose-400 shadow-[0_0_25px_rgba(239,68,68,0.3)]',
              )}
            >
              <div className="text-center">
                <span
                  className={cn(
                    'text-3xl font-black',
                    team.winRate >= 60 && 'text-emerald-400',
                    team.winRate >= 45 && team.winRate < 60 && 'text-amber-400',
                    team.winRate < 45 && 'text-rose-400',
                  )}
                >
                  {team.winRate.toFixed(1)}%
                </span>
              </div>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">Win rate</p>
          </div>
        </div>
      </div>
    </div>
  );
}
