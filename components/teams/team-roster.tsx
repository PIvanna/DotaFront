'use client';

import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import type { TeamRosterPlayer } from '@/lib/api-service';
import { Users, Coins, TrendingUp } from 'lucide-react';

interface TeamRosterProps {
  players: TeamRosterPlayer[];
}

function getCountryFlag(countryCode: string): string {
  const code = countryCode.toUpperCase();
  if (code.length !== 2) return '🏳️';
  const codePoints = code.split('').map((char) => 127397 + char.charCodeAt(0));
  return String.fromCodePoint(...codePoints);
}

const roleColors: Record<string, { bg: string; text: string }> = {
  Carry: { bg: 'bg-amber-500/20', text: 'text-amber-400' },
  Mid: { bg: 'bg-rose-500/20', text: 'text-rose-400' },
  Offlane: { bg: 'bg-emerald-500/20', text: 'text-emerald-400' },
  Support: { bg: 'bg-primary/20', text: 'text-primary' },
  'Hard Support': { bg: 'bg-purple-500/20', text: 'text-purple-400' },
};

export function TeamRoster({ players }: TeamRosterProps) {
  const maxContribution = Math.max(...players.map((p) => p.teamContribution), 1);

  return (
    <Card className="border-border bg-card/50 backdrop-blur-sm">
      <CardHeader className="border-b border-border/50 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
            <Users className="h-5 w-5 text-primary" />
          </div>
          <div>
            <CardTitle className="text-foreground">Active roster</CardTitle>
            <p className="text-sm text-muted-foreground">{players.length} players</p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {players.map((player) => {
            const roleStyle = roleColors[player.role] ?? {
              bg: 'bg-secondary',
              text: 'text-foreground',
            };

            return (
              <Link key={player.id} href={`/players/${encodeURIComponent(player.id)}`}>
                <div
                  className={cn(
                    'group relative rounded-xl border border-border bg-card/80 p-4 transition-all duration-300',
                    'hover:scale-[1.02] hover:border-primary/50 hover:shadow-[0_0_20px_rgba(0,212,255,0.15)]',
                  )}
                >
                  <div className="pointer-events-none absolute inset-0 rounded-xl bg-gradient-to-br from-white/5 to-transparent" />

                  <div className="relative flex flex-col items-center text-center">
                    <Avatar className="mb-3 h-20 w-20 border-2 border-border transition-all group-hover:border-primary/50">
                      <AvatarImage src={player.avatar} alt={player.nickname} />
                      <AvatarFallback className="bg-secondary text-lg font-bold text-foreground">
                        {player.nickname.substring(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>

                    <div className="mb-1 flex items-center gap-2">
                      <span className="text-lg" title={player.country}>
                        {getCountryFlag(player.countryCode)}
                      </span>
                      <h3 className="font-bold text-foreground transition-colors group-hover:text-primary">
                        {player.nickname}
                      </h3>
                    </div>

                    {player.realName ? (
                      <p className="mb-2 text-xs text-muted-foreground">{player.realName}</p>
                    ) : null}

                    <Badge className={cn('mb-3 border-0 font-medium', roleStyle.bg, roleStyle.text)}>
                      {player.role}
                    </Badge>

                    <div className="mb-3 grid w-full grid-cols-2 gap-2">
                      <div className="rounded-lg bg-secondary/50 p-2">
                        <div className="flex items-center justify-center gap-1">
                          <TrendingUp className="h-3 w-3 text-primary" />
                          <span className="text-sm font-bold text-primary">{player.avgKda.toFixed(2)}</span>
                        </div>
                        <p className="text-[10px] text-muted-foreground">KDA</p>
                      </div>
                      <div className="rounded-lg bg-secondary/50 p-2">
                        <div className="flex items-center justify-center gap-1">
                          <Coins className="h-3 w-3 text-amber-400" />
                          <span className="text-sm font-bold text-amber-400">
                            {player.avgGpm > 0 ? player.avgGpm : '—'}
                          </span>
                        </div>
                        <p className="text-[10px] text-muted-foreground">GPM</p>
                      </div>
                    </div>

                    <div className="w-full">
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">Team impact</span>
                        <span className="font-bold text-primary">{player.teamContribution}%</span>
                      </div>
                      <Progress
                        value={(player.teamContribution / maxContribution) * 100}
                        className="h-1.5 bg-secondary"
                      />
                    </div>
                  </div>

                  <div className="absolute inset-0 -z-10 rounded-xl bg-gradient-to-br from-primary/5 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
                </div>
              </Link>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
