'use client';

import { useMemo } from 'react';
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Legend,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Target } from 'lucide-react';
import type { RoleBenchmarkRow } from '@/lib/api-service';

const PALETTE = ['#00d4ff', '#fbbf24', '#10b981', '#a855f7', '#f472b6', '#a78bfa', '#f97316', '#22d3ee'];

interface RoleBenchmarksChartProps {
  data: RoleBenchmarkRow[];
}

type NormalizedRole = RoleBenchmarkRow & { nGpm: number; nXpm: number; nEff: number; color: string };

function transformForRadar(roles: NormalizedRole[]) {
  const metrics = ['GPM', 'XPM', 'Eff.'] as const;
  return metrics.map((metric) => {
    const point: Record<string, string | number> = { metric };
    for (const r of roles) {
      if (metric === 'GPM') point[r.role] = r.nGpm;
      else if (metric === 'XPM') point[r.role] = r.nXpm;
      else point[r.role] = r.nEff;
    }
    return point;
  });
}

function CustomTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ name: string; value: number; color: string }>;
}) {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-lg border border-border/50 bg-card/95 px-4 py-3 shadow-lg backdrop-blur-sm">
        <div className="space-y-1.5">
          {payload.map((entry) => (
            <div key={entry.name} className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
                <span className="text-xs text-muted-foreground">{entry.name}:</span>
              </div>
              <span className="text-xs font-semibold text-foreground">
                {typeof entry.value === 'number' && entry.value % 1 !== 0
                  ? entry.value.toFixed(1)
                  : entry.value}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return null;
}

export function RoleBenchmarksChart({ data }: RoleBenchmarksChartProps) {
  const { radarData, normalized } = useMemo(() => {
    if (data.length === 0) {
      return { radarData: [], normalized: [] as NormalizedRole[] };
    }
    const maxG = Math.max(...data.map((r) => r.avgGpm), 1);
    const maxX = Math.max(...data.map((r) => r.avgXpm), 1);
    const nRoles: NormalizedRole[] = data.map((r, i) => {
      const nG = (r.avgGpm / maxG) * 100;
      const nX = (r.avgXpm / maxX) * 100;
      return {
        ...r,
        nGpm: nG,
        nXpm: nX,
        nEff: (nG + nX) / 2,
        color: PALETTE[i % PALETTE.length],
      };
    });
    return { radarData: transformForRadar(nRoles), normalized: nRoles };
  }, [data]);

  return (
    <Card className="border-border/50 bg-card/30 shadow-lg shadow-primary/5 backdrop-blur-sm">
      <CardHeader className="flex flex-row items-center gap-2 pb-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 shadow-[0_0_10px_rgba(0,212,255,0.2)]">
          <Target className="h-4 w-4 text-primary" />
        </div>
        <div>
          <CardTitle className="text-sm font-medium text-foreground">Role Benchmarks</CardTitle>
          <p className="text-xs text-muted-foreground">GPM & XPM by hero role (normalized 0–100)</p>
        </div>
      </CardHeader>
      <CardContent className="pb-4">
        {data.length === 0 ? (
          <div className="flex h-[350px] items-center justify-center text-sm text-muted-foreground">
            No role benchmark data.
          </div>
        ) : (
          <>
            <div className="h-[350px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                  <defs>
                    {normalized.map((r) => (
                      <linearGradient
                        key={r.role}
                        id={`radar-${r.role.replace(/[^a-zA-Z0-9]/g, '')}`}
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop offset="0%" stopColor={r.color} stopOpacity={0.8} />
                        <stop offset="100%" stopColor={r.color} stopOpacity={0.2} />
                      </linearGradient>
                    ))}
                  </defs>
                  <PolarGrid stroke="#334155" strokeOpacity={0.5} />
                  <PolarAngleAxis
                    dataKey="metric"
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                    tickLine={{ stroke: '#334155' }}
                  />
                  <PolarRadiusAxis
                    angle={90}
                    domain={[0, 100]}
                    tick={{ fill: '#64748b', fontSize: 9 }}
                    axisLine={{ stroke: '#334155' }}
                    tickCount={5}
                  />
                  {normalized.map((r, index) => (
                    <Radar
                      key={r.role}
                      name={r.role}
                      dataKey={r.role}
                      stroke={r.color}
                      fill={`url(#radar-${r.role.replace(/[^a-zA-Z0-9]/g, '')})`}
                      fillOpacity={0.3}
                      strokeWidth={2}
                      dot={{
                        r: 3,
                        fill: r.color,
                        stroke: '#0f172a',
                        strokeWidth: 1,
                      }}
                      style={{
                        filter: index < 2 ? `drop-shadow(0 0 4px ${r.color})` : undefined,
                      }}
                    />
                  ))}
                  <Tooltip content={<CustomTooltip />} />
                  <Legend
                    wrapperStyle={{ paddingTop: 20 }}
                    formatter={(value) => <span className="text-xs text-muted-foreground">{value}</span>}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
              {normalized.map((r) => (
                <div
                  key={r.role}
                  className="rounded-lg border px-2 py-2 text-center"
                  style={{
                    backgroundColor: `${r.color}10`,
                    borderColor: `${r.color}30`,
                  }}
                >
                  <p
                    className="truncate text-xs font-semibold"
                    style={{ color: r.color }}
                    title={r.role}
                  >
                    {r.role}
                  </p>
                  <p className="text-lg font-bold text-foreground">{Math.round(r.avgGpm)}</p>
                  <p className="text-[10px] text-muted-foreground">avg GPM</p>
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
