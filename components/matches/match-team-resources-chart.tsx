'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3 } from 'lucide-react';
import type { MatchPlayerStats } from '@/lib/api-service';

interface MatchTeamResourcesChartProps {
  radiantTeamName: string;
  direTeamName: string;
  radiantPlayers: MatchPlayerStats[];
  direPlayers: MatchPlayerStats[];
  /** Тривалість матчу, секунди (для оцінки сумарного XP). */
  durationSeconds: number;
}

function sumNetWorth(players: MatchPlayerStats[]) {
  return players.reduce((acc, p) => acc + (Number(p.netWorth) || 0), 0);
}

/** Оцінка сумарного досвіду команди за матч: Σ (XPM × хвилини). */
function sumEstimatedTeamXp(players: MatchPlayerStats[], durationSeconds: number) {
  const minutes = Math.max(durationSeconds / 60, 0);
  return players.reduce((acc, p) => acc + (Number(p.xpm) || 0) * minutes, 0);
}

export function MatchTeamResourcesChart({
  radiantTeamName,
  direTeamName,
  radiantPlayers,
  direPlayers,
  durationSeconds,
}: MatchTeamResourcesChartProps) {
  const radiantGold = sumNetWorth(radiantPlayers);
  const direGold = sumNetWorth(direPlayers);
  const radiantXp = sumEstimatedTeamXp(radiantPlayers, durationSeconds);
  const direXp = sumEstimatedTeamXp(direPlayers, durationSeconds);

  const data = [
    {
      metric: 'Сумарний net worth',
      radiant: radiantGold,
      dire: direGold,
    },
    {
      metric: 'Оцінка сумарного XP',
      radiant: Math.round(radiantXp),
      dire: Math.round(direXp),
    },
  ];

  const formatTick = (v: number) => {
    if (Math.abs(v) >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
    if (Math.abs(v) >= 1000) return `${(v / 1000).toFixed(1)}k`;
    return String(Math.round(v));
  };

  return (
    <Card className="border-border/30 bg-card/50 backdrop-blur-sm">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-lg">
          <BarChart3 className="h-5 w-5 text-primary" />
          Порівняння золота та досвіду команд
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Золото: сума net worth гравців. Досвід: сума (XPM × тривалість матчу в хвилинах) — у API
          немає похвилинних даних.
        </p>
      </CardHeader>
      <CardContent>
        <div className="h-[320px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 16, right: 16, left: 8, bottom: 8 }}
              barCategoryGap="28%"
            >
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
              <XAxis
                dataKey="metric"
                tick={{ fill: '#94a3b8', fontSize: 12 }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                tick={{ fill: '#94a3b8', fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                tickFormatter={formatTick}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '8px',
                }}
                formatter={(value: number) => formatTick(value)}
              />
              <Legend />
              <Bar dataKey="radiant" name={radiantTeamName} fill="#10b981" radius={[4, 4, 0, 0]} />
              <Bar dataKey="dire" name={direTeamName} fill="#f43f5e" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
