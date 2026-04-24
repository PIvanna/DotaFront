'use client';

import { useMemo } from 'react';
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ZAxis,
  ReferenceLine,
  ReferenceArea,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Crosshair } from 'lucide-react';
import type { ScatterDataPoint } from '@/lib/api-service';

interface EfficiencyScatterChartProps {
  data?: ScatterDataPoint[];
  isLoading?: boolean;
}

function CustomTooltip({ active, payload }: { active?: boolean; payload?: Array<{ payload: ScatterDataPoint }> }) {
  if (active && payload && payload.length) {
    const d = payload[0].payload;
    return (
      <div className="rounded-lg border border-primary/30 bg-card/95 px-4 py-3 shadow-lg shadow-primary/20 backdrop-blur-sm">
        <p className="mb-1 text-sm font-bold text-primary">{d.name}</p>
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs text-muted-foreground">GPM:</span>
            <span className="text-xs font-semibold">{Math.round(d.gpm)}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs text-muted-foreground">KDA:</span>
            <span className="text-xs font-semibold">{d.kda.toFixed(2)}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs text-muted-foreground">Matches:</span>
            <span className="text-xs font-semibold">{d.matches}</span>
          </div>
        </div>
      </div>
    );
  }
  return null;
}

function GlowingDot(props: { cx?: number; cy?: number; payload?: ScatterDataPoint }) {
  const { cx, cy, payload } = props;
  if (cx == null || cy == null || !payload) return null;

  const isGodTier = payload.gpm > 600 && payload.kda > 6;
  const isSpaceMaker = payload.gpm <= 500 && payload.kda > 5;
  const isFarmer = payload.gpm > 650 && payload.kda <= 5;

  let color = '#00d4ff';
  if (isGodTier) color = '#fbbf24';
  else if (isSpaceMaker) color = '#a855f7';
  else if (isFarmer) color = '#10b981';

  return (
    <g>
      <circle cx={cx} cy={cy} r={12} fill={color} opacity={0.12} />
      <circle cx={cx} cy={cy} r={7} fill={color} opacity={0.28} />
      <circle
        cx={cx}
        cy={cy}
        r={4.5}
        fill={color}
        stroke="#0f172a"
        strokeWidth={1}
        style={{ filter: `drop-shadow(0 0 5px ${color})` }}
      />
    </g>
  );
}

export function EfficiencyScatterChart({ data = [], isLoading }: EfficiencyScatterChartProps) {
  const { avgGpm, avgKda } = useMemo(() => {
    if (!data.length) return { avgGpm: 500, avgKda: 5 };
    return {
      avgGpm: data.reduce((s, p) => s + p.gpm, 0) / data.length,
      avgKda: data.reduce((s, p) => s + p.kda, 0) / data.length,
    };
  }, [data]);

  const gpmMin = useMemo(() => Math.max(0, Math.floor(Math.min(...data.map((d) => d.gpm), 250) / 50) * 50), [data]);
  const gpmMax = useMemo(() => Math.ceil(Math.max(...data.map((d) => d.gpm), 800) / 50) * 50, [data]);
  const kdaMax = useMemo(() => Math.ceil(Math.max(...data.map((d) => d.kda), 10)), [data]);

  return (
    <Card className="border-border/50 bg-card/30 shadow-lg shadow-primary/5 backdrop-blur-sm">
      <CardHeader className="flex flex-row items-start justify-between pb-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 shadow-[0_0_10px_rgba(0,212,255,0.2)]">
            <Crosshair className="h-4 w-4 text-primary" />
          </div>
          <div>
            <CardTitle className="text-sm font-medium">Efficiency vs Aggression</CardTitle>
            <p className="text-xs text-muted-foreground">GPM (X) vs KDA (Y) — players with ≥5 matches</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {[
            { color: '#fbbf24', label: 'God Tier' },
            { color: '#a855f7', label: 'Space Makers' },
            { color: '#10b981', label: 'Farmers' },
            { color: '#00d4ff', label: 'Standard' },
          ].map(({ color, label }) => (
            <div key={label} className="flex items-center gap-1.5">
              <span className="block h-2.5 w-2.5 rounded-full" style={{ background: color, boxShadow: `0 0 6px ${color}` }} />
              <span className="text-[10px] text-muted-foreground">{label}</span>
            </div>
          ))}
        </div>
      </CardHeader>
      <CardContent className="pb-4">
        {isLoading ? (
          <div className="flex h-[350px] items-center justify-center text-sm text-muted-foreground">Loading…</div>
        ) : data.length === 0 ? (
          <div className="flex h-[350px] items-center justify-center text-sm text-muted-foreground">No data</div>
        ) : (
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 20, right: 20, bottom: 30, left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />

                {/* Quadrant shading */}
                <ReferenceArea x1={avgGpm} x2={gpmMax} y1={avgKda} y2={kdaMax} fill="#fbbf24" fillOpacity={0.05} />
                <ReferenceArea x1={gpmMin} x2={avgGpm} y1={avgKda} y2={kdaMax} fill="#a855f7" fillOpacity={0.05} />
                <ReferenceArea x1={avgGpm} x2={gpmMax} y1={0} y2={avgKda} fill="#10b981" fillOpacity={0.05} />
                <ReferenceArea x1={gpmMin} x2={avgGpm} y1={0} y2={avgKda} fill="#ef4444" fillOpacity={0.04} />

                <XAxis
                  type="number"
                  dataKey="gpm"
                  domain={[gpmMin, gpmMax]}
                  name="GPM"
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                  axisLine={{ stroke: '#334155' }}
                  tickLine={{ stroke: '#334155' }}
                  label={{ value: 'Gold Per Minute', position: 'bottom', fill: '#64748b', fontSize: 11, offset: 10 }}
                />
                <YAxis
                  type="number"
                  dataKey="kda"
                  domain={[0, kdaMax]}
                  name="KDA"
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                  axisLine={{ stroke: '#334155' }}
                  tickLine={{ stroke: '#334155' }}
                  label={{ value: 'KDA Ratio', angle: -90, position: 'insideLeft', fill: '#64748b', fontSize: 11 }}
                />
                <ZAxis type="number" dataKey="matches" range={[40, 160]} />
                <ReferenceLine x={avgGpm} stroke="#64748b" strokeDasharray="5 5" strokeOpacity={0.5} />
                <ReferenceLine y={avgKda} stroke="#64748b" strokeDasharray="5 5" strokeOpacity={0.5} />
                <Tooltip content={<CustomTooltip />} cursor={{ strokeDasharray: '3 3', stroke: '#64748b' }} />
                <Scatter name="Players" data={data} shape={<GlowingDot />} />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        )}

        <div className="mt-4 grid grid-cols-4 gap-2 text-center">
          {[
            { label: 'God Tier', sub: 'High GPM · High KDA', color: '#fbbf24' },
            { label: 'Space Makers', sub: 'Low GPM · High KDA', color: '#a855f7' },
            { label: 'Farmers', sub: 'High GPM · Low KDA', color: '#10b981' },
            { label: 'Struggling', sub: 'Low GPM · Low KDA', color: '#ef4444' },
          ].map(({ label, sub, color }) => (
            <div key={label} className="rounded-lg border px-3 py-2" style={{ background: `${color}10`, borderColor: `${color}30` }}>
              <p className="text-xs font-semibold" style={{ color }}>{label}</p>
              <p className="text-[10px] text-muted-foreground">{sub}</p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
