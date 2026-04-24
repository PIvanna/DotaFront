'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Swords } from 'lucide-react';

export interface SideStats {
  metric: string;
  radiant: number;
  dire: number;
}

interface SideComparisonProps {
  data: SideStats[];
}

export function SideComparison({ data }: SideComparisonProps) {
  const CustomTooltip = ({
    active,
    payload,
    label,
  }: {
    active?: boolean;
    payload?: Array<{ name: string; value: number; color: string }>;
    label?: string;
  }) => {
    if (active && payload && payload.length) {
      return (
        <div className="rounded-xl border border-border/50 bg-card/95 px-4 py-3 shadow-[0_0_30px_rgba(0,0,0,0.3)] backdrop-blur-xl">
          <p className="mb-2 text-sm font-bold text-foreground">{label}</p>
          {payload.map((entry, index) => (
            <div key={index} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
                <span className="text-xs text-muted-foreground">{entry.name}</span>
              </span>
              <span className="text-sm font-bold" style={{ color: entry.color }}>
                {entry.value.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  const CustomLegend = () => (
    <div className="mt-4 flex flex-wrap items-center justify-center gap-8">
      <div className="flex items-center gap-2">
        <div className="h-3 w-3 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
        <span className="text-sm font-medium text-emerald-400">Radiant</span>
      </div>
      <div className="flex items-center gap-2">
        <div className="h-3 w-3 rounded-full bg-rose-400 shadow-[0_0_10px_rgba(244,63,94,0.5)]" />
        <span className="text-sm font-medium text-rose-400">Dire</span>
      </div>
    </div>
  );

  if (!data.length) {
    return (
      <Card className="border-border/50 bg-card/50">
        <CardHeader>
          <CardTitle>Side comparison</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="py-8 text-center text-sm text-muted-foreground">No faction stats.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="relative overflow-hidden border-border/50 bg-gradient-to-br from-violet-500/5 via-card/50 to-card/30 backdrop-blur-xl">
      <div className="absolute -bottom-20 -right-20 h-40 w-40 rounded-full bg-violet-500/10 blur-3xl" />
      <div className="absolute -left-10 -top-10 h-32 w-32 rounded-full bg-emerald-500/5 blur-2xl" />
      <CardHeader className="relative pb-2">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-violet-500/20 bg-violet-500/10">
            <Swords className="h-5 w-5 text-violet-400" />
          </div>
          <div>
            <CardTitle className="text-lg font-bold text-foreground">Side comparison</CardTitle>
            <p className="text-xs text-muted-foreground">Radiant vs Dire (API averages)</p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="relative pt-4">
        <div className="h-[220px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              layout="vertical"
              margin={{ top: 10, right: 30, left: 10, bottom: 0 }}
              barGap={4}
            >
              <defs>
                <linearGradient id="radiantGradient" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#10b981" stopOpacity={0.8} />
                  <stop offset="100%" stopColor="#10b981" stopOpacity={1} />
                </linearGradient>
                <linearGradient id="direGradient" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#f43f5e" stopOpacity={0.8} />
                  <stop offset="100%" stopColor="#f43f5e" stopOpacity={1} />
                </linearGradient>
                <filter id="radiantGlow">
                  <feGaussianBlur stdDeviation="2" result="coloredBlur" />
                  <feMerge>
                    <feMergeNode in="coloredBlur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
                <filter id="direGlow">
                  <feGaussianBlur stdDeviation="2" result="coloredBlur" />
                  <feMerge>
                    <feMergeNode in="coloredBlur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              <XAxis
                type="number"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#64748b', fontSize: 10 }}
                tickFormatter={(value) => (value >= 1000 ? `${(value / 1000).toFixed(0)}k` : `${value}`)}
              />
              <YAxis
                type="category"
                dataKey="metric"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#94a3b8', fontSize: 12, fontWeight: 500 }}
                width={120}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(148, 163, 184, 0.1)' }} />
              <Bar
                dataKey="radiant"
                name="Radiant"
                fill="url(#radiantGradient)"
                radius={[0, 6, 6, 0]}
                filter="url(#radiantGlow)"
                barSize={16}
              />
              <Bar
                dataKey="dire"
                name="Dire"
                fill="url(#direGradient)"
                radius={[0, 6, 6, 0]}
                filter="url(#direGlow)"
                barSize={16}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <CustomLegend />
      </CardContent>
    </Card>
  );
}
