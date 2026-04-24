'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Activity } from 'lucide-react';

export interface DurationBucket {
  range: string;
  count: number;
  percentage: number;
}

interface IntensityDistributionProps {
  data: DurationBucket[];
}

export function IntensityDistribution({ data }: IntensityDistributionProps) {
  const maxCount = Math.max(1, ...data.map((d) => d.count));

  const CustomTooltip = ({
    active,
    payload,
  }: {
    active?: boolean;
    payload?: Array<{ payload: DurationBucket }>;
  }) => {
    if (active && payload && payload.length) {
      const bucket = payload[0]!.payload;
      return (
        <div className="rounded-xl border border-cyan-500/30 bg-card/95 px-4 py-3 shadow-[0_0_30px_rgba(0,212,255,0.2)] backdrop-blur-xl">
          <p className="text-sm font-bold text-cyan-400">{bucket.range}</p>
          <p className="text-lg font-black text-foreground">{bucket.count} matches</p>
          <p className="text-xs text-muted-foreground">{bucket.percentage.toFixed(1)}% of bucket set</p>
        </div>
      );
    }
    return null;
  };

  if (!data.length) {
    return (
      <Card className="relative overflow-hidden border-border/50 bg-gradient-to-br from-cyan-500/5 via-card/50 to-card/30 backdrop-blur-xl">
        <CardHeader>
          <CardTitle className="text-lg">Intensity distribution</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="py-12 text-center text-sm text-muted-foreground">No duration buckets yet.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="relative overflow-hidden border-border/50 bg-gradient-to-br from-cyan-500/5 via-card/50 to-card/30 backdrop-blur-xl">
      <div className="absolute -bottom-20 -left-20 h-40 w-40 rounded-full bg-cyan-500/10 blur-3xl" />
      <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-cyan-500/5 blur-2xl" />
      <CardHeader className="relative pb-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-500/20 bg-cyan-500/10">
              <Activity className="h-5 w-5 text-cyan-400" />
            </div>
            <div>
              <CardTitle className="text-lg font-bold text-foreground">
                Intensity distribution
              </CardTitle>
              <p className="text-xs text-muted-foreground">Match duration (range → count)</p>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="relative pt-4">
        <div className="h-[200px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#00d4ff" stopOpacity={1} />
                  <stop offset="100%" stopColor="#00d4ff" stopOpacity={0.4} />
                </linearGradient>
                <filter id="barGlow">
                  <feGaussianBlur stdDeviation="3" result="coloredBlur" />
                  <feMerge>
                    <feMergeNode in="coloredBlur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              <XAxis
                dataKey="range"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 500 }}
                dy={10}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#64748b', fontSize: 10 }}
                width={40}
                allowDecimals={false}
              />
              <Tooltip
                content={<CustomTooltip />}
                cursor={{ fill: 'rgba(0, 212, 255, 0.1)', radius: 8 }}
              />
              <Bar dataKey="count" fill="url(#barGradient)" radius={[8, 8, 0, 0]} filter="url(#barGlow)">
                {data.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fillOpacity={0.6 + (entry.count / maxCount) * 0.4}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="mt-4 text-center text-xs text-muted-foreground">
          Count per duration bucket (X = range, Y = matches)
        </p>
      </CardContent>
    </Card>
  );
}
