'use client';

import { motion } from 'framer-motion';
import { Card } from '@/components/ui/card';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, Cell,
} from 'recharts';

export interface KDADataPoint {
  match: number;
  kda: number;
  movingAvg: number;
}

export interface GPMXPMDataPoint {
  match: number;
  gpm: number;
  xpm: number;
}

export interface WeeklyWinratePoint {
  week: string;
  winrate: number;
}

export interface DurationBucket {
  bucket: string;
  count: number;
}

interface AnalyticsTrendsProps {
  kdaData: KDADataPoint[];
  gpmXpmData: GPMXPMDataPoint[];
  weeklyWinrate: WeeklyWinratePoint[];
  durationData: DurationBucket[];
  medianDuration: number;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload) return null;
  return (
    <div className="bg-slate-900/90 border border-slate-700 rounded-lg px-3 py-2 shadow-xl">
      <p className="text-slate-400 text-xs mb-1">{label}</p>
      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
      {payload.map((entry: any, index: number) => (
        <p key={index} className="text-sm font-mono" style={{ color: entry.color }}>
          {entry.name}: {typeof entry.value === 'number' ? entry.value.toFixed(1) : entry.value}
        </p>
      ))}
    </div>
  );
};

export function AnalyticsTrends({ kdaData, gpmXpmData, weeklyWinrate, durationData, medianDuration }: AnalyticsTrendsProps) {
  const weeklyLabel = `Last ${weeklyWinrate.length} week${weeklyWinrate.length === 1 ? '' : 's'}`;
  const durationMatchesCount = durationData.reduce((sum, bucket) => sum + bucket.count, 0);
  const durationLabel = `Distribution (minutes) • ${durationMatchesCount} match${durationMatchesCount === 1 ? '' : 'es'}`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.2 }}
    >
      <h2 className="text-xl font-bold text-white mb-4">
        Performance <span className="text-cyan-400">Trends</span>
      </h2>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* KDA Over Matches */}
        <Card className="rounded-xl border border-slate-700 bg-slate-800/50 backdrop-blur-sm p-5 hover:border-cyan-500/50 transition-all">
          <h3 className="font-semibold text-white mb-1">KDA per Match</h3>
          <p className="text-slate-400 text-xs mb-4">Last 30 games</p>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={kdaData}>
              <defs>
                <filter id="glow-kda">
                  <feGaussianBlur stdDeviation="3" result="coloredBlur" />
                  <feMerge>
                    <feMergeNode in="coloredBlur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="match" tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={{ stroke: '#334155' }} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={{ stroke: '#334155' }} domain={[0, 'auto']} />
              <Tooltip content={<CustomTooltip />} />
              <Line type="monotone" dataKey="kda" stroke="#00d4ff" strokeWidth={2} dot={{ fill: '#00d4ff', r: 2 }} filter="url(#glow-kda)" name="KDA" />
              <Line type="monotone" dataKey="movingAvg" stroke="#fbbf24" strokeWidth={2} strokeDasharray="5 5" dot={false} name="7-game avg" />
            </LineChart>
          </ResponsiveContainer>
        </Card>

        {/* GPM / XPM */}
        <Card className="rounded-xl border border-slate-700 bg-slate-800/50 backdrop-blur-sm p-5 hover:border-cyan-500/50 transition-all">
          <div className="flex items-center justify-between mb-1">
            <h3 className="font-semibold text-white">GPM / XPM</h3>
            <div className="flex items-center gap-3 text-xs text-slate-400">
              <span className="flex items-center gap-1">
                <span className="w-3 h-0.5 bg-cyan-400 rounded inline-block" /> GPM
              </span>
              <span className="flex items-center gap-1">
                <span className="w-3 h-0.5 bg-purple-400 rounded inline-block" /> XPM
              </span>
            </div>
          </div>
          <p className="text-slate-400 text-xs mb-4">Last 30 games</p>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={gpmXpmData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="match" tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={{ stroke: '#334155' }} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={{ stroke: '#334155' }} />
              <Tooltip content={<CustomTooltip />} />
              <Line type="monotone" dataKey="gpm" stroke="#00d4ff" strokeWidth={2} dot={false} name="GPM" />
              <Line type="monotone" dataKey="xpm" stroke="#a78bfa" strokeWidth={2} strokeDasharray="5 5" dot={false} name="XPM" />
            </LineChart>
          </ResponsiveContainer>
        </Card>

        {/* Weekly Winrate */}
        <Card className="rounded-xl border border-slate-700 bg-slate-800/50 backdrop-blur-sm p-5 hover:border-cyan-500/50 transition-all">
          <h3 className="font-semibold text-white mb-1">Weekly Winrate</h3>
          <p className="text-slate-400 text-xs mb-4">{weeklyLabel}</p>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={weeklyWinrate}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="week" tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={{ stroke: '#334155' }} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={{ stroke: '#334155' }} domain={[0, 100]} />
              <Tooltip content={<CustomTooltip />} />
              <ReferenceLine y={50} stroke="#94a3b8" strokeDasharray="5 5" />
              <Bar dataKey="winrate" name="Winrate" radius={[4, 4, 0, 0]}>
                {weeklyWinrate.map((entry, index) => (
                  <Cell key={index} fill={entry.winrate >= 50 ? '#10b981' : '#ef4444'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>

        {/* Match Duration Distribution */}
        <Card className="rounded-xl border border-slate-700 bg-slate-800/50 backdrop-blur-sm p-5 hover:border-cyan-500/50 transition-all">
          <h3 className="font-semibold text-white mb-1">Match Duration</h3>
          <p className="text-slate-400 text-xs mb-4">{durationLabel}</p>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={durationData}>
              <defs>
                <linearGradient id="durationGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#00d4ff" stopOpacity={0.8} />
                  <stop offset="100%" stopColor="#00d4ff" stopOpacity={0.3} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="bucket" tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={{ stroke: '#334155' }} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={{ stroke: '#334155' }} />
              <Tooltip content={<CustomTooltip />} />
              <ReferenceLine
                x={durationData.find((d) => {
                  const [low] = d.bucket.split('-').map(Number);
                  return low != null && low <= medianDuration && low + 10 > medianDuration;
                })?.bucket}
                stroke="#fbbf24"
                strokeDasharray="5 5"
                label={{ value: 'Your median', fill: '#fbbf24', fontSize: 10, position: 'top' }}
              />
              <Bar dataKey="count" fill="url(#durationGradient)" name="Matches" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>
    </motion.div>
  );
}
