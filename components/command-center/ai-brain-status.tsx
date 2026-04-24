'use client';

import { useMemo } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { Brain, TrendingUp, Zap, Target } from 'lucide-react';

export interface AccuracyTrendPoint {
  model: string;
  accuracy: number;
}

interface AIBrainStatusProps {
  currentAccuracy: number;
  precision: number;
  f1Score: number;
  accuracyTrend: AccuracyTrendPoint[];
  isTraining?: boolean;
}

function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { value: number }[];
  label?: string;
}) {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-lg border border-primary/30 bg-card/95 px-3 py-2 shadow-lg shadow-primary/20 backdrop-blur-sm">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm font-semibold text-primary">{payload[0]!.value.toFixed(1)}%</p>
      </div>
    );
  }
  return null;
}

function AccuracyGauge({ value, size = 180 }: { value: number; size?: number }) {
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * Math.PI;
  const clamped = Math.min(100, Math.max(0, value));
  const progress = (clamped / 100) * circumference;

  const getColor = (val: number) => {
    if (val >= 75) return '#10b981';
    if (val >= 60) return '#fbbf24';
    return '#ef4444';
  };

  const color = getColor(clamped);

  return (
    <div className="relative" style={{ width: size, height: size / 2 + 40 }}>
      <svg width={size} height={size / 2 + 20} className="-rotate-0 transform">
        <path
          d={`M ${strokeWidth / 2} ${size / 2} A ${radius} ${radius} 0 0 1 ${size - strokeWidth / 2} ${size / 2}`}
          fill="none"
          stroke="#334155"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
        <path
          d={`M ${strokeWidth / 2} ${size / 2} A ${radius} ${radius} 0 0 1 ${size - strokeWidth / 2} ${size / 2}`}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={`${progress} ${circumference}`}
          style={{
            filter: `drop-shadow(0 0 8px ${color})`,
            transition: 'stroke-dasharray 1s ease-out',
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-end pb-2">
        <span
          className="text-4xl font-bold tabular-nums"
          style={{ color, textShadow: `0 0 20px ${color}` }}
        >
          {clamped.toFixed(1)}%
        </span>
        <span className="mt-1 text-xs text-muted-foreground">Active model accuracy</span>
      </div>
    </div>
  );
}

export function AIBrainStatus({
  currentAccuracy,
  precision,
  f1Score,
  accuracyTrend,
  isTraining = false,
}: AIBrainStatusProps) {
  const improvement = useMemo(() => {
    if (accuracyTrend.length < 2) return 0;
    return (
      accuracyTrend[accuracyTrend.length - 1]!.accuracy - accuracyTrend[0]!.accuracy
    );
  }, [accuracyTrend]);

  const yMin = useMemo(() => {
    if (!accuracyTrend.length) return 0;
    const vals = accuracyTrend.map((d) => d.accuracy);
    return Math.max(0, Math.floor(Math.min(...vals) - 5));
  }, [accuracyTrend]);
  const yMax = useMemo(() => {
    if (!accuracyTrend.length) return 100;
    const vals = accuracyTrend.map((d) => d.accuracy);
    return Math.min(100, Math.ceil(Math.max(...vals) + 5));
  }, [accuracyTrend]);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-primary/30 bg-gradient-to-br from-card/80 via-card/60 to-primary/5 p-6 shadow-lg shadow-primary/10 backdrop-blur-sm">
      <div
        className="absolute inset-0 opacity-5"
        style={{
          backgroundImage: `
            linear-gradient(rgba(0,212,255,0.3) 1px, transparent 1px),
            linear-gradient(90deg, rgba(0,212,255,0.3) 1px, transparent 1px)
          `,
          backgroundSize: '20px 20px',
        }}
      />
      <div className="relative mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/20 shadow-[0_0_20px_rgba(0,212,255,0.3)]">
            <Brain className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-foreground">AI Brain Status</h3>
            <p className="text-xs text-muted-foreground">Neural network performance</p>
          </div>
        </div>
        {isTraining ?
          <div className="flex items-center gap-2 rounded-full border border-accent/30 bg-accent/20 px-3 py-1.5">
            <div className="h-2 w-2 animate-pulse rounded-full bg-accent" />
            <span className="text-xs font-medium text-accent">Training</span>
          </div>
        : <div className="flex items-center gap-2 rounded-full border border-success/30 bg-success/20 px-3 py-1.5">
            <div className="h-2 w-2 rounded-full bg-success" />
            <span className="text-xs font-medium text-success">Online</span>
          </div>
        }
      </div>

      <div className="relative grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="flex flex-col items-center">
          <AccuracyGauge value={currentAccuracy} />
          <div className="mt-4 grid w-full grid-cols-2 gap-4">
            <div className="rounded-lg border border-border/50 bg-secondary/30 p-3 text-center">
              <div className="mb-1 flex items-center justify-center gap-1">
                <Target className="h-3 w-3 text-primary" />
                <span className="text-xs text-muted-foreground">Precision</span>
              </div>
              <span className="text-lg font-bold text-primary">{precision.toFixed(1)}%</span>
            </div>
            <div className="rounded-lg border border-border/50 bg-secondary/30 p-3 text-center">
              <div className="mb-1 flex items-center justify-center gap-1">
                <Zap className="h-3 w-3 text-accent" />
                <span className="text-xs text-muted-foreground">F1 score</span>
              </div>
              <span className="text-lg font-bold text-accent">{f1Score.toFixed(1)}%</span>
            </div>
          </div>
        </div>

        <div className="flex min-h-[200px] flex-col">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-medium text-foreground">Accuracy trend</span>
            {improvement !== 0 && (
              <div className="flex items-center gap-1 text-success">
                <TrendingUp className="h-3 w-3" />
                <span className="text-xs font-medium">
                  {improvement > 0 ? '+' : ''}
                  {improvement.toFixed(1)}%
                </span>
              </div>
            )}
          </div>
          <div className="min-h-[160px] flex-1">
            {accuracyTrend.length > 0 ?
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={accuracyTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="aiLineGradient" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#00d4ff" stopOpacity={0.5} />
                      <stop offset="100%" stopColor="#00d4ff" stopOpacity={1} />
                    </linearGradient>
                    <filter id="aiGlow">
                      <feGaussianBlur stdDeviation="2" result="coloredBlur" />
                      <feMerge>
                        <feMergeNode in="coloredBlur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>
                  <XAxis
                    dataKey="model"
                    tick={{ fill: '#94a3b8', fontSize: 10 }}
                    axisLine={{ stroke: '#334155' }}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[yMin, yMax]}
                    tick={{ fill: '#94a3b8', fontSize: 10 }}
                    axisLine={{ stroke: '#334155' }}
                    tickLine={false}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Line
                    type="monotone"
                    dataKey="accuracy"
                    stroke="url(#aiLineGradient)"
                    strokeWidth={3}
                    filter="url(#aiGlow)"
                    dot={{ fill: '#00d4ff', strokeWidth: 0, r: 4 }}
                    activeDot={{ r: 6, fill: '#00d4ff', stroke: '#fff', strokeWidth: 2 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            : <p className="flex h-full items-center justify-center text-sm text-muted-foreground">
                No training history yet.
              </p>
            }
          </div>
        </div>
      </div>
    </div>
  );
}
