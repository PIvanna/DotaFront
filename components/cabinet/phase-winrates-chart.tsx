'use client';

import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Clock } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { PlayerMyStatsGamePhase } from '@/lib/api-service';

interface PhaseWinratesChartProps {
  data: PlayerMyStatsGamePhase[];
}

const COLORS: Record<string, string> = {
  Early: '#00d4ff',
  Mid: '#a855f7',
  Late: '#fbbf24',
};

export function PhaseWinratesChart({ data }: PhaseWinratesChartProps) {
  const base: Record<'Early' | 'Mid' | 'Late', number> = { Early: 0, Mid: 0, Late: 0 };
  for (const row of data) base[row.phase] = row.winRate;
  const chartData = [
    { phase: 'Early', winRate: Number(base.Early.toFixed(1)) },
    { phase: 'Mid', winRate: Number(base.Mid.toFixed(1)) },
    { phase: 'Late', winRate: Number(base.Late.toFixed(1)) },
  ];

  return (
    <Card className="border-[#1e293b] bg-[#0f172a]/80 backdrop-blur-xl overflow-hidden relative">
      <CardHeader className="pb-2">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-500/10 border border-purple-500/20">
            <Clock className="h-5 w-5 text-purple-400" />
          </div>
          <CardTitle className="text-lg text-slate-100">Game Phases Winrate</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-[240px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <XAxis dataKey="phase" tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={{ stroke: '#334155' }} tickLine={false} />
              <YAxis
                domain={[0, 100]}
                tickFormatter={(v) => `${v}%`}
                tick={{ fill: '#94a3b8', fontSize: 12 }}
                axisLine={{ stroke: '#334155' }}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                formatter={(value: number) => [`${value.toFixed(1)}%`, 'Winrate']}
              />
              <Bar dataKey="winRate" radius={[6, 6, 0, 0]}>
                {chartData.map((x) => (
                  <Cell key={x.phase} fill={COLORS[x.phase] ?? '#64748b'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
