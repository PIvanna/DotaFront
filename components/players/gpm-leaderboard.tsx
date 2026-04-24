'use client';

import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Coins } from 'lucide-react';
import type { Player } from '@/lib/api-service';
import { CountryFlag } from '@/components/players/country-flag';

interface GPMLeaderboardProps {
  players: Player[];
}

export function GPMLeaderboard({ players }: GPMLeaderboardProps) {
  const topPlayers = [...players].sort((a, b) => b.avgGpm - a.avgGpm).slice(0, 3);
  return (
    <Card className="border-border bg-card/50 backdrop-blur-sm overflow-hidden">
      <CardHeader className="border-b border-border/50 pb-4">
        <CardTitle className="flex items-center gap-3 text-lg">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500/10">
            <Coins className="h-5 w-5 text-amber-400" />
          </div>
          <span className="text-foreground">GPM Kings</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0 divide-y divide-border/30">
        {topPlayers.map((player, index) => (
          <Link key={player.id} href={`/players/${player.id}`} className="flex items-center justify-between p-4 hover:bg-secondary/30 transition-colors">
            <div>
              <p className="font-semibold text-foreground">
                #{index + 1} {player.nickname}
              </p>
              <p className="text-sm text-muted-foreground">
                {(player.teamName ?? 'No Team')} •{' '}
                <CountryFlag countryCode={player.countryCode} className="inline text-muted-foreground" />
              </p>
            </div>
            <p className="text-2xl font-bold text-amber-400">{player.avgGpm.toFixed(0)}</p>
          </Link>
        ))}
      </CardContent>
    </Card>
  );
}

