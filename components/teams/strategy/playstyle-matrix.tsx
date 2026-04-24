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
  ReferenceLine,
  ReferenceArea,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Crosshair } from 'lucide-react';
import type { TeamAnalyticsMatrixPoint } from '@/lib/api-service';

const X_DOMAIN: [number, number] = [25, 50];
const Y_DOMAIN: [number, number] = [0.2, 1.2];
const MID_X = (X_DOMAIN[0] + X_DOMAIN[1]) / 2;
const MID_Y = (Y_DOMAIN[0] + Y_DOMAIN[1]) / 2;

interface PlaystyleMatrixProps {
  matrix: TeamAnalyticsMatrixPoint[];
}

function MatrixTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: TeamAnalyticsMatrixPoint }>;
}) {
  if (active && payload?.length) {
    const d = payload[0]!.payload;
    return (
      <div className="rounded-lg border border-border bg-card/95 p-3 shadow-xl backdrop-blur-sm">
        <p className={`text-sm font-bold ${d.isTarget ? 'text-amber-400' : 'text-primary'}`}>{d.name}</p>
        {d.isTarget ? (
          <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-400/90">This team</p>
        ) : null}
        <div className="mt-2 space-y-1 text-xs">
          <p className="text-muted-foreground">
            Duration:{' '}
            <span className="font-medium text-foreground">{d.duration.toFixed(1)} min</span>
          </p>
          <p className="text-muted-foreground">
            KPM: <span className="font-medium text-foreground">{d.kpm.toFixed(3)}</span>
          </p>
        </div>
      </div>
    );
  }
  return null;
}

function MatrixDot({
  cx,
  cy,
  payload,
}: {
  cx?: number;
  cy?: number;
  payload?: TeamAnalyticsMatrixPoint;
}) {
  if (cx == null || cy == null || !payload) return null;
  const target = payload.isTarget;
  const r = target ? 14 : 7;
  const fill = target ? '#fbbf24' : '#00d4ff';
  return (
    <g>
      {target ? <circle cx={cx} cy={cy} r={r + 6} fill={fill} opacity={0.2} /> : null}
      {target ? <circle cx={cx} cy={cy} r={r + 3} fill={fill} opacity={0.35} /> : null}
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill={fill}
        stroke="#0f172a"
        strokeWidth={target ? 2 : 1}
        style={{ filter: target ? `drop-shadow(0 0 12px ${fill})` : `drop-shadow(0 0 4px ${fill})` }}
      />
    </g>
  );
}

export function PlaystyleMatrix({ matrix }: PlaystyleMatrixProps) {
  const data = useMemo(
    () =>
      matrix.map((p) => ({
        ...p,
        avgMatchDuration: p.duration,
      })),
    [matrix],
  );

  if (data.length === 0) {
    return (
      <Card className="overflow-hidden border-border bg-card/50 backdrop-blur-sm">
        <CardHeader className="pb-4">
          <CardTitle className="text-foreground">Playstyle matrix</CardTitle>
          <p className="text-xs text-muted-foreground">No matrix data from the API.</p>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden border-border bg-card/50 backdrop-blur-sm">
      <CardHeader className="pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-primary/20 bg-primary/10">
            <Crosshair className="h-5 w-5 text-primary" />
          </div>
          <div>
            <CardTitle className="text-foreground">Playstyle matrix</CardTitle>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Avg duration (min) vs KPM · gold = this team
            </p>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-[400px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 16, right: 24, bottom: 52, left: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.35} />

              <ReferenceArea
                x1={MID_X}
                x2={X_DOMAIN[1]}
                y1={MID_Y}
                y2={Y_DOMAIN[1]}
                fill="#ef4444"
                fillOpacity={0.06}
              />
              <ReferenceArea
                x1={X_DOMAIN[0]}
                x2={MID_X}
                y1={MID_Y}
                y2={Y_DOMAIN[1]}
                fill="#a855f7"
                fillOpacity={0.06}
              />
              <ReferenceArea
                x1={MID_X}
                x2={X_DOMAIN[1]}
                y1={Y_DOMAIN[0]}
                y2={MID_Y}
                fill="#10b981"
                fillOpacity={0.06}
              />
              <ReferenceArea
                x1={X_DOMAIN[0]}
                x2={MID_X}
                y1={Y_DOMAIN[0]}
                y2={MID_Y}
                fill="#00d4ff"
                fillOpacity={0.06}
              />

              <ReferenceLine x={MID_X} stroke="#475569" strokeDasharray="5 5" strokeOpacity={0.7} />
              <ReferenceLine y={MID_Y} stroke="#475569" strokeDasharray="5 5" strokeOpacity={0.7} />

              <XAxis
                type="number"
                dataKey="avgMatchDuration"
                domain={X_DOMAIN}
                allowDataOverflow
                tick={{ fill: '#94a3b8', fontSize: 11 }}
                axisLine={{ stroke: '#475569' }}
                tickLine={{ stroke: '#475569' }}
                label={{
                  value: 'Avg match duration (min)',
                  position: 'bottom',
                  offset: 36,
                  style: { fill: '#94a3b8', fontSize: 12 },
                }}
              />
              <YAxis
                type="number"
                dataKey="kpm"
                domain={Y_DOMAIN}
                allowDataOverflow
                tick={{ fill: '#94a3b8', fontSize: 11 }}
                axisLine={{ stroke: '#475569' }}
                tickLine={{ stroke: '#475569' }}
                label={{
                  value: 'Kills per minute',
                  angle: -90,
                  position: 'insideLeft',
                  style: { fill: '#94a3b8', fontSize: 12 },
                }}
              />
              <Tooltip content={<MatrixTooltip />} cursor={{ strokeDasharray: '3 3', stroke: '#64748b' }} />
              <Scatter
                name="Teams"
                data={data}
                shape={(props: { cx?: number; cy?: number; payload?: TeamAnalyticsMatrixPoint }) => (
                  <MatrixDot {...props} />
                )}
              />
            </ScatterChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          <div className="flex items-center gap-2 rounded-lg border border-red-500/20 bg-red-500/5 px-3 py-2">
            <div className="h-3 w-3 rounded-full bg-red-500" />
            <span className="text-xs text-muted-foreground">Slow · high KPM</span>
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-purple-500/20 bg-purple-500/5 px-3 py-2">
            <div className="h-3 w-3 rounded-full bg-purple-500" />
            <span className="text-xs text-muted-foreground">Slow · low KPM</span>
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3 py-2">
            <div className="h-3 w-3 rounded-full bg-emerald-500" />
            <span className="text-xs text-muted-foreground">Fast · high KPM</span>
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-cyan-500/20 bg-cyan-500/5 px-3 py-2">
            <div className="h-3 w-3 rounded-full bg-cyan-400" />
            <span className="text-xs text-muted-foreground">Fast · low KPM</span>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-6 text-xs">
          <div className="flex items-center gap-2">
            <div className="h-4 w-4 rounded-full bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.5)]" />
            <span className="text-muted-foreground">Highlighted = this roster</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-3 w-3 rounded-full bg-primary" />
            <span className="text-muted-foreground">Other teams in pool</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
