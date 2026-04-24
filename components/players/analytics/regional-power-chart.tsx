'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Globe } from 'lucide-react';
import { CountryFlag } from '@/components/players/country-flag';
import { countryNameToCode } from '@/lib/country-name-to-code';
import type { RegionalIndexRow } from '@/lib/api-service';

interface RegionalPowerChartProps {
  data: Array<RegionalIndexRow & { countryCode: string }>;
}

const EMERALD = '#10b981';

function CustomTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: RegionalIndexRow & { countryCode: string } }>;
}) {
  if (active && payload && payload.length) {
    const d = payload[0].payload;
    return (
      <div className="rounded-lg border border-emerald-500/30 bg-card/95 px-4 py-3 shadow-lg shadow-emerald-500/20 backdrop-blur-sm">
        <div className="mb-2 flex items-center gap-2">
          <CountryFlag countryCode={d.countryCode} className="text-lg leading-none" />
          <p className="text-sm font-bold text-emerald-400">{d.country}</p>
        </div>
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs text-muted-foreground">Avg KDA:</span>
            <span className="text-xs font-semibold text-foreground">{d.avgKda.toFixed(2)}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs text-muted-foreground">Win Rate:</span>
            <span className="text-xs font-semibold text-foreground">{d.winRate.toFixed(1)}%</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs text-muted-foreground">Pro Players:</span>
            <span className="text-xs font-semibold text-foreground">{d.playerCount}</span>
          </div>
        </div>
      </div>
    );
  }
  return null;
}

function makeYAxisTick() {
  return function CustomYAxisTick({ x, y, payload }: { x?: number; y?: number; payload?: { value: string } }) {
    if (x == null || y == null || !payload) return null;
    return (
      <g transform={`translate(${x},${y})`}>
        <text x={-8} y={0} dy={4} textAnchor="end" fill="#94a3b8" fontSize={11}>
          {payload.value}
        </text>
      </g>
    );
  };
}

export function RegionalPowerChart({ data }: RegionalPowerChartProps) {
  const maxKda = data.length > 0 ? Math.max(...data.map((d) => d.avgKda), 0.01) : 1;
  const Tick = makeYAxisTick();

  return (
    <Card className="border-border/50 bg-card/30 shadow-lg shadow-emerald-500/5 backdrop-blur-sm">
      <CardHeader className="flex flex-row items-center gap-2 pb-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 shadow-[0_0_10px_rgba(16,185,129,0.2)]">
          <Globe className="h-4 w-4 text-emerald-500" />
        </div>
        <div>
          <CardTitle className="text-sm font-medium text-foreground">Regional Power Index</CardTitle>
          <p className="text-xs text-muted-foreground">Top countries; bar width = avg KDA</p>
        </div>
      </CardHeader>
      <CardContent className="pb-4">
        {data.length === 0 ? (
          <div className="flex h-[320px] items-center justify-center text-sm text-muted-foreground">
            No regional data available.
          </div>
        ) : (
          <>
            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data}
                  layout="vertical"
                  margin={{ top: 5, right: 30, left: 100, bottom: 5 }}
                >
                  <defs>
                    <linearGradient id="emeraldGradient" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor={EMERALD} stopOpacity={0.6} />
                      <stop offset="100%" stopColor={EMERALD} stopOpacity={1} />
                    </linearGradient>
                    <filter id="emeraldGlow">
                      <feGaussianBlur stdDeviation="2" result="coloredBlur" />
                      <feMerge>
                        <feMergeNode in="coloredBlur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} horizontal={false} />
                  <XAxis
                    type="number"
                    domain={[0, Math.ceil(maxKda * 1.1 * 10) / 10]}
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                    axisLine={{ stroke: '#334155' }}
                    tickLine={{ stroke: '#334155' }}
                  />
                  <YAxis
                    dataKey="country"
                    type="category"
                    tick={<Tick />}
                    axisLine={{ stroke: '#334155' }}
                    tickLine={{ stroke: '#334155' }}
                    width={95}
                  />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(16, 185, 129, 0.1)' }} />
                  <Bar dataKey="avgKda" radius={[0, 4, 4, 0]} filter="url(#emeraldGlow)">
                    {data.map((_, index) => (
                      <Cell
                        key={data[index].country}
                        fill={index === 0 ? '#fbbf24' : 'url(#emeraldGradient)'}
                        style={{
                          filter: index === 0 ? 'drop-shadow(0 0 8px #fbbf24)' : undefined,
                        }}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {data.slice(0, 4).map((region, index) => (
                <div
                  key={region.country}
                  className={
                    index === 0
                      ? 'rounded-lg border border-amber-500/20 bg-amber-500/10 px-2 py-1.5 text-center'
                      : 'rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-2 py-1.5 text-center'
                  }
                >
                  <div className="flex justify-center">
                    <CountryFlag countryCode={region.countryCode} className="text-lg leading-none" />
                  </div>
                  <p
                    className={`text-xs font-semibold ${
                      index === 0 ? 'text-amber-300' : 'text-emerald-400'
                    }`}
                  >
                    {region.winRate.toFixed(1)}%
                  </p>
                  <p className="text-[10px] text-muted-foreground">Win rate</p>
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export function buildRegionalRows(rows: RegionalIndexRow[]): RegionalPowerChartProps['data'] {
  return rows.map((r) => ({
    ...r,
    countryCode: countryNameToCode(r.country),
  }));
}
