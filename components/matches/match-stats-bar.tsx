'use client';

import { Card, CardContent } from '@/components/ui/card';
import { TrendingUp, Clock, Skull } from 'lucide-react';
import type { MatchFeedStats } from '@/lib/api-service';

interface MatchStatsBarProps {
  stats: MatchFeedStats;
}

export function MatchStatsBar({ stats }: MatchStatsBarProps) {
  const formatDuration = (minutes: number) => {
    const hrs = Math.floor(minutes / 60);
    const mins = Math.round(minutes % 60);
    return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
  };

  const statCards = [
    {
      title: 'Global Radiant Win Rate',
      value: `${stats.globalRadiantWinRate.toFixed(1)}%`,
      subValue: `${(100 - stats.globalRadiantWinRate).toFixed(1)}% Dire`,
      icon: TrendingUp,
      gradient: 'from-emerald-500/20 to-emerald-500/5',
      iconBg: 'bg-emerald-500/20',
      iconColor: 'text-emerald-400',
      valueColor: 'text-emerald-400',
      glow: 'bg-emerald-500/10',
    },
    {
      title: 'Average Match Length',
      value: formatDuration(stats.avgMatchLength),
      subValue: 'across all games',
      icon: Clock,
      gradient: 'from-cyan-500/20 to-cyan-500/5',
      iconBg: 'bg-cyan-500/20',
      iconColor: 'text-cyan-400',
      valueColor: 'text-cyan-400',
      glow: 'bg-cyan-500/10',
    },
    {
      title: 'Record Kills Game',
      value: stats.recordKillsGame.totalKills.toString(),
      subValue: stats.recordKillsGame.teams,
      icon: Skull,
      gradient: 'from-rose-500/20 to-rose-500/5',
      iconBg: 'bg-rose-500/20',
      iconColor: 'text-rose-400',
      valueColor: 'text-rose-400',
      glow: 'bg-rose-500/10',
    },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-3">
      {statCards.map((stat) => (
        <Card
          key={stat.title}
          className={`relative overflow-hidden border-border/50 bg-gradient-to-br ${stat.gradient} backdrop-blur-sm transition-all duration-300 hover:border-primary/30 hover:shadow-[0_0_30px_rgba(0,0,0,0.3)]`}
        >
          <div className={`absolute -top-20 -right-20 h-40 w-40 rounded-full ${stat.glow} blur-3xl`} />
          <CardContent className="relative p-6">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {stat.title}
                </p>
                <p
                  className={`mt-2 text-4xl font-bold ${stat.valueColor} drop-shadow-[0_0_10px_currentColor]`}
                >
                  {stat.value}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">{stat.subValue}</p>
              </div>
              <div
                className={`flex h-12 w-12 items-center justify-center rounded-xl ${stat.iconBg}`}
              >
                <stat.icon className={`h-6 w-6 ${stat.iconColor}`} />
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
