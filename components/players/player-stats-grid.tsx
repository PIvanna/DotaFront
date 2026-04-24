'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Swords, Skull, HandHelping, Coins, Zap, Target } from 'lucide-react';
import type { PlayerDetail } from '@/lib/api-service';

interface PlayerStatsGridProps {
  player: PlayerDetail;
}

export function PlayerStatsGrid({ player }: PlayerStatsGridProps) {
  const stats = [
    { label: 'Avg Kills', value: player.avgKills.toFixed(1), icon: Swords },
    { label: 'Avg Deaths', value: player.avgDeaths.toFixed(1), icon: Skull },
    { label: 'Avg Assists', value: player.avgAssists.toFixed(1), icon: HandHelping },
    { label: 'Gold/Min', value: player.avgGpm.toFixed(0), icon: Coins },
    { label: 'XP/Min', value: player.avgXpm.toFixed(0), icon: Zap },
    { label: 'KDA Ratio', value: player.avgKda.toFixed(2), icon: Target },
  ];
  return (
    <div className="mb-8">
      <h2 className="text-xl font-bold text-foreground mb-4">Performance Statistics</h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {stats.map((stat) => (
          <Card key={stat.label} className="border border-border bg-card/50">
            <CardContent className="p-4 text-center">
              <div className="flex justify-center mb-2 text-primary">
                <stat.icon className="h-5 w-5" />
              </div>
              <div className="text-2xl font-bold text-foreground mb-1">{stat.value}</div>
              <div className="text-xs text-muted-foreground">{stat.label}</div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

