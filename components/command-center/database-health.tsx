'use client';

import { useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
  Cell,
} from 'recharts';
import { Database, Swords, Shield, Users, TrendingUp } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export interface MatchInflowData {
  day: string;
  matches: number;
}

interface DatabaseHealthProps {
  totalMatches: number;
  totalTeams: number;
  totalPlayers: number;
  newMatchesWeek: number;
  matchInflow: MatchInflowData[];
  /** Підсвітка «Trending», коли за тиждень додалося багато матчів. */
  matchesTrending?: boolean;
}

function AnimatedCounter({ value, duration = 2000 }: { value: number; duration?: number }) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    let startTime: number;
    let animationFrame: number;
    const animate = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      const easeOutQuart = 1 - (1 - progress) ** 4;
      setDisplayValue(Math.floor(easeOutQuart * value));
      if (progress < 1) animationFrame = requestAnimationFrame(animate);
    };
    animationFrame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationFrame);
  }, [value, duration]);

  return <span className="tabular-nums">{displayValue.toLocaleString()}</span>;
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
        <p className="text-sm font-semibold text-primary">+{payload[0]!.value} matches</p>
      </div>
    );
  }
  return null;
}

export function DatabaseHealth({
  totalMatches,
  totalTeams,
  totalPlayers,
  newMatchesWeek,
  matchInflow,
  matchesTrending = false,
}: DatabaseHealthProps) {
  const maxMatches = matchInflow.length ? Math.max(...matchInflow.map((d) => d.matches), 1) : 1;
  const weekTotal = matchInflow.reduce((sum, d) => sum + d.matches, 0);
  const lastDay = matchInflow[matchInflow.length - 1]?.matches ?? 0;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-border/50 bg-gradient-to-br from-card/80 via-card/60 to-card/40 p-5 shadow-lg backdrop-blur-sm">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 shadow-[0_0_15px_rgba(16,185,129,0.3)]">
          <Database className="h-5 w-5 text-emerald-500" />
        </div>
        <div>
          <h3 className="text-base font-bold text-foreground">Database health</h3>
          <p className="text-xs text-muted-foreground">Matches trend & totals</p>
        </div>
        <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
          {matchesTrending ?
            <Badge className="border-amber-500/40 bg-amber-500/15 text-amber-300">
              <TrendingUp className="mr-1 h-3 w-3" />
              Trending
            </Badge>
          : null}
          <div className="flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/20 px-2.5 py-1">
            <div className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
            <span className="text-xs font-medium text-emerald-500">Healthy</span>
          </div>
        </div>
      </div>

      <div className="mb-5 grid grid-cols-3 gap-3">
        <div className="group relative overflow-hidden rounded-xl border border-border/50 bg-secondary/40 p-3 transition-colors hover:border-primary/30">
          <div className="absolute right-2 top-2 opacity-10 transition-opacity group-hover:opacity-20">
            <Swords className="h-8 w-8 text-primary" />
          </div>
          <p className="mb-1 text-xs text-muted-foreground">Total matches</p>
          <p className="text-2xl font-bold text-primary" style={{ textShadow: '0 0 20px rgba(0,212,255,0.3)' }}>
            <AnimatedCounter value={totalMatches} />
          </p>
        </div>
        <div className="group relative overflow-hidden rounded-xl border border-border/50 bg-secondary/40 p-3 transition-colors hover:border-accent/30">
          <div className="absolute right-2 top-2 opacity-10 transition-opacity group-hover:opacity-20">
            <Shield className="h-8 w-8 text-accent" />
          </div>
          <p className="mb-1 text-xs text-muted-foreground">Teams</p>
          <p className="text-2xl font-bold text-accent" style={{ textShadow: '0 0 20px rgba(251,191,36,0.3)' }}>
            <AnimatedCounter value={totalTeams} />
          </p>
        </div>
        <div className="group relative overflow-hidden rounded-xl border border-border/50 bg-secondary/40 p-3 transition-colors hover:border-emerald-500/30">
          <div className="absolute right-2 top-2 opacity-10 transition-opacity group-hover:opacity-20">
            <Users className="h-8 w-8 text-emerald-500" />
          </div>
          <p className="mb-1 text-xs text-muted-foreground">Players</p>
          <p className="text-2xl font-bold text-emerald-500" style={{ textShadow: '0 0 20px rgba(16,185,129,0.3)' }}>
            <AnimatedCounter value={totalPlayers} />
          </p>
        </div>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-sm font-medium text-foreground">Match inflow (week)</span>
          <div className="flex items-center gap-3 text-xs">
            <span className="text-muted-foreground">
              Last day: <span className="font-medium text-primary">+{lastDay}</span>
            </span>
            <span className="text-muted-foreground">
              Week bar sum: <span className="font-medium text-accent">+{weekTotal}</span>
            </span>
            <span className="text-muted-foreground">
              New (7d): <span className="font-medium text-foreground">{newMatchesWeek}</span>
            </span>
          </div>
        </div>
        <div className="h-[100px]">
          {matchInflow.length > 0 ?
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={matchInflow} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="dbBarGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#00d4ff" stopOpacity={1} />
                    <stop offset="100%" stopColor="#00d4ff" stopOpacity={0.4} />
                  </linearGradient>
                  <filter id="dbBarGlow">
                    <feGaussianBlur stdDeviation="2" result="coloredBlur" />
                    <feMerge>
                      <feMergeNode in="coloredBlur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>
                <XAxis
                  dataKey="day"
                  tick={{ fill: '#94a3b8', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis hide />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(0, 212, 255, 0.1)' }} />
                <Bar dataKey="matches" radius={[4, 4, 0, 0]}>
                  {matchInflow.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.matches === maxMatches ? '#fbbf24' : 'url(#dbBarGradient)'}
                      filter={entry.matches === maxMatches ? 'url(#dbBarGlow)' : undefined}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          : <p className="flex h-full items-center justify-center text-xs text-muted-foreground">
              No trend data for this week.
            </p>
          }
        </div>
      </div>
    </div>
  );
}
