'use client';

import { Pie, PieChart, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { Crosshair } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { PlayerMyStatsRole } from '@/lib/api-service';

interface RoleIdentityChartProps {
  data: PlayerMyStatsRole[];
}

const ROLE_COLORS = ['#fbbf24', '#f472b6', '#a855f7', '#00d4ff', '#10b981', '#fb7185', '#38bdf8'];

export function RoleIdentityChart({ data }: RoleIdentityChartProps) {
  const chartData =
    data.length > 0
      ? data.map((r, i) => ({ ...r, color: ROLE_COLORS[i % ROLE_COLORS.length] }))
      : [{ name: 'No data', value: 100, color: '#475569' }];

  const primary = chartData.reduce((a, b) => (a.value > b.value ? a : b));

  return (
    <Card className="border-[#1e293b] bg-[#0f172a]/80 backdrop-blur-xl overflow-hidden relative">
      <CardHeader className="pb-2">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500/10 border border-amber-500/20">
            <Crosshair className="h-5 w-5 text-amber-400" />
          </div>
          <CardTitle className="text-lg text-slate-100">Role Distribution</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-[240px] relative">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1e293b',
                  border: '1px solid #334155',
                  borderRadius: '8px',
                }}
                formatter={(value: number) => [Number(value).toFixed(1), 'Games']}
              />
              <Pie data={chartData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={58} outerRadius={92} paddingAngle={2}>
                {chartData.map((entry, index) => (
                  <Cell key={entry.name + index} fill={entry.color} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            <div className="text-center">
              <p className="text-2xl font-bold text-slate-100">{primary.value}</p>
              <p className="text-xs text-slate-400">{primary.name}</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
