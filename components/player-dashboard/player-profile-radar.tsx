'use client';

import { motion } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  ResponsiveContainer,
} from 'recharts';
import { AlertTriangle, TrendingUp, AlertCircle } from 'lucide-react';

export interface SkillData {
  skill: string;
  player: number;
  teamAvg: number;
}

export interface Insight {
  skill: string;
  percentile: number;
  status: 'danger' | 'warning' | 'success';
  tip: string;
}

interface PlayerProfileRadarProps {
  skills: SkillData[];
  insights: Insight[];
}

export function PlayerProfileRadar({ skills, insights }: PlayerProfileRadarProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.4 }}
    >
      <h2 className="text-xl font-bold text-white mb-4">
        Player <span className="text-cyan-400">Profile</span>
      </h2>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Radar — 2 колонки */}
        <Card className="lg:col-span-2 rounded-xl border border-slate-700 bg-slate-800/50 backdrop-blur-sm p-6 hover:border-cyan-500/50 transition-all">
          <ResponsiveContainer width="100%" height={300}>
            <RadarChart data={skills} cx="50%" cy="50%" outerRadius="70%">
              <PolarGrid stroke="#334155" />
              <PolarAngleAxis dataKey="skill" tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 9 }} axisLine={false} />
              <Radar
                name="Player"
                dataKey="player"
                stroke="#00d4ff"
                fill="rgba(0,212,255,0.15)"
                strokeWidth={2}
              />
            </RadarChart>
          </ResponsiveContainer>
        </Card>

        {/* Insights — 1 колонка */}
        <Card className="rounded-xl border border-slate-700 bg-slate-800/50 backdrop-blur-sm p-5 hover:border-cyan-500/50 transition-all">
          <h3 className="font-semibold text-white mb-4">Improvement Areas</h3>
          <div className="space-y-4">
            {insights.map((insight, index) => (
              <motion.div
                key={insight.skill}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.5 + index * 0.1 }}
                className="space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-white text-sm font-medium capitalize">{insight.skill}</span>
                  <Badge
                    className={`text-xs ${
                      insight.status === 'danger'
                        ? 'bg-rose-500/20 text-rose-400 border-rose-500/30'
                        : insight.status === 'warning'
                          ? 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                          : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                    }`}
                  >
                    {insight.status === 'danger' && <AlertTriangle className="w-3 h-3 mr-1" />}
                    {insight.status === 'warning' && <AlertCircle className="w-3 h-3 mr-1" />}
                    {insight.status === 'success' && <TrendingUp className="w-3 h-3 mr-1" />}
                    {insight.percentile}%
                  </Badge>
                </div>

                <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${insight.percentile}%` }}
                    transition={{ delay: 0.6 + index * 0.1, duration: 0.5 }}
                    className={`h-full rounded-full ${
                      insight.status === 'danger'
                        ? 'bg-rose-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]'
                        : insight.status === 'warning'
                          ? 'bg-amber-500 shadow-[0_0_10px_rgba(251,191,36,0.5)]'
                          : 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]'
                    }`}
                  />
                </div>

                <p className="text-slate-400 text-xs">{insight.tip}</p>
              </motion.div>
            ))}
          </div>
        </Card>
      </div>
    </motion.div>
  );
}
