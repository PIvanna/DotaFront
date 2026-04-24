'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { TrendingUp } from 'lucide-react';
import type { GoldAdvantagePoint } from '@/lib/api-service';

interface GoldGraphProps {
  data: GoldAdvantagePoint[];
  radiantTeamName: string;
  direTeamName: string;
}

export function GoldGraph({ data, radiantTeamName, direTeamName }: GoldGraphProps) {
  const formatGold = (value: number) => {
    if (Math.abs(value) >= 1000) {
      return `${(value / 1000).toFixed(1)}k`;
    }
    return value.toString();
  };

  if (!data.length) {
    return (
      <Card className="border-border/30 bg-card/50 backdrop-blur-sm">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-lg">
            <TrendingUp className="h-5 w-5 text-primary" />
            Gold Advantage Over Time
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="py-12 text-center text-sm text-muted-foreground">
            No gold timeline data for this match.
          </p>
        </CardContent>
      </Card>
    );
  }

  const maxAdvantage = Math.max(...data.map((d) => Math.abs(d.advantage)), 1);
  const yDomain = [
    -Math.ceil(maxAdvantage / 5000) * 5000,
    Math.ceil(maxAdvantage / 5000) * 5000,
  ];

  const CustomTooltip = ({
    active,
    payload,
    label,
  }: {
    active?: boolean;
    payload?: Array<{ value: number }>;
    label?: number;
  }) => {
    if (active && payload && payload.length) {
      const advantage = payload[0]!.value;
      const isRadiantAhead = advantage > 0;

      return (
        <div className="rounded-lg border border-border/50 bg-card/95 p-3 shadow-xl backdrop-blur-sm">
          <p className="mb-1 text-xs text-muted-foreground">{label} min</p>
          <p
            className={`font-bold ${isRadiantAhead ? 'text-emerald-400' : 'text-rose-400'}`}
          >
            {isRadiantAhead ? radiantTeamName : direTeamName} +
            {formatGold(Math.abs(advantage))}
          </p>
        </div>
      );
    }
    return null;
  };

  const gradientOffset = () => {
    const dataMax = Math.max(...data.map((d) => d.advantage));
    const dataMin = Math.min(...data.map((d) => d.advantage));

    if (dataMax <= 0) return 0;
    if (dataMin >= 0) return 1;

    return dataMax / (dataMax - dataMin);
  };

  const off = gradientOffset();

  return (
    <Card className="border-border/30 bg-card/50 backdrop-blur-sm">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-lg">
          <TrendingUp className="h-5 w-5 text-primary" />
          Gold Advantage Over Time
        </CardTitle>
        <div className="mt-2 flex flex-wrap items-center gap-6">
          <div className="flex items-center gap-2">
            <div className="h-3 w-3 rounded-full bg-emerald-500" />
            <span className="text-sm text-muted-foreground">{radiantTeamName} Advantage</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-3 w-3 rounded-full bg-rose-500" />
            <span className="text-sm text-muted-foreground">{direTeamName} Advantage</span>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
              <defs>
                <linearGradient id="splitColor" x1="0" y1="0" x2="0" y2="1">
                  <stop offset={0} stopColor="#10b981" stopOpacity={0.8} />
                  <stop offset={off} stopColor="#10b981" stopOpacity={0.2} />
                  <stop offset={off} stopColor="#f43f5e" stopOpacity={0.2} />
                  <stop offset={1} stopColor="#f43f5e" stopOpacity={0.8} />
                </linearGradient>
                <filter id="goldGlow" x="-50%" y="-50%" width="200%" height="200%">
                  <feGaussianBlur stdDeviation="2" result="coloredBlur" />
                  <feMerge>
                    <feMergeNode in="coloredBlur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="rgba(255,255,255,0.05)"
                vertical={false}
              />
              <XAxis
                dataKey="minute"
                stroke="#94a3b8"
                fontSize={12}
                tickLine={false}
                axisLine={false}
                tickFormatter={(value) => `${value}m`}
              />
              <YAxis
                stroke="#94a3b8"
                fontSize={12}
                tickLine={false}
                axisLine={false}
                tickFormatter={formatGold}
                domain={yDomain}
              />
              <Tooltip content={<CustomTooltip />} />
              <ReferenceLine
                y={0}
                stroke="rgba(255,255,255,0.2)"
                strokeWidth={2}
                strokeDasharray="5 5"
              />
              <Area
                type="monotone"
                dataKey="advantage"
                stroke="#00d4ff"
                strokeWidth={2}
                fill="url(#splitColor)"
                filter="url(#goldGlow)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
