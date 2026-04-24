'use client';

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  XAxis,
} from 'recharts';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { TournamentDashboardData } from '@/lib/api-service';

const PIE_COLORS = ['#f59e0b', '#00d4ff', '#10b981', '#f43f5e', '#64748b'];

const areaConfig = {
  count: { label: 'Matches', color: '#00d4ff' },
};
const pieConfig = {
  value: { label: 'Tournaments', color: '#f59e0b' },
};
const barConfig = {
  wins: { label: 'Wins', color: '#10b981' },
};

export function TournamentTiersChart({ data }: { data: TournamentDashboardData['tierDistribution'] }) {
  return (
    <Card className="border-border bg-card">
      <CardHeader>
        <CardTitle className="text-base">Tournament Tier Distribution</CardTitle>
      </CardHeader>
      <CardContent>
        <ChartContainer config={pieConfig} className="h-[260px] w-full">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={85} label>
              {data.map((entry, idx) => (
                <Cell key={`${entry.name}-${idx}`} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
              ))}
            </Pie>
            <ChartTooltip content={<ChartTooltipContent />} />
          </PieChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}

export function MatchActivityChart({ data }: { data: TournamentDashboardData['activityTrend'] }) {
  return (
    <Card className="border-border bg-card">
      <CardHeader>
        <CardTitle className="text-base">Activity Trend (14 days)</CardTitle>
      </CardHeader>
      <CardContent>
        <ChartContainer config={areaConfig} className="h-[260px] w-full">
          <AreaChart data={data}>
            <defs>
              <linearGradient id="activityFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#00d4ff" stopOpacity={0.5} />
                <stop offset="95%" stopColor="#00d4ff" stopOpacity={0.05} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="date" tickLine={false} axisLine={false} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Area
              type="monotone"
              dataKey="count"
              stroke="#00d4ff"
              fillOpacity={1}
              fill="url(#activityFill)"
              strokeWidth={2}
            />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}

export function TopTeamsChart({ data }: { data: TournamentDashboardData['topTeams'] }) {
  return (
    <Card className="border-border bg-card">
      <CardHeader>
        <CardTitle className="text-base">Top Teams by Wins</CardTitle>
      </CardHeader>
      <CardContent>
        <ChartContainer config={barConfig} className="h-[260px] w-full">
          <BarChart data={data}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="name" tickLine={false} axisLine={false} interval={0} angle={-20} textAnchor="end" height={60} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Bar dataKey="wins" fill="#10b981" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}

export function RadiantDireProgress({
  sideStats,
}: {
  sideStats: TournamentDashboardData['sideStats'];
}) {
  return (
    <Card className="border-border bg-card">
      <CardHeader>
        <CardTitle className="text-base">Radiant vs Dire Dominance</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center justify-between text-sm">
          <span className="text-emerald-400">Radiant</span>
          <span className="font-mono">{sideStats.radiantWinRate.toFixed(1)}%</span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-secondary">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400"
            style={{ width: `${sideStats.radiantWinRate}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="text-rose-400">Dire</span>
          <span className="font-mono">{sideStats.direWinRate.toFixed(1)}%</span>
        </div>
      </CardContent>
    </Card>
  );
}

export function DashboardCharts({ data }: { data: TournamentDashboardData }) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <TournamentTiersChart data={data.tierDistribution} />
      <MatchActivityChart data={data.activityTrend} />
      <TopTeamsChart data={data.topTeams} />
      <RadiantDireProgress sideStats={data.sideStats} />
    </div>
  );
}

