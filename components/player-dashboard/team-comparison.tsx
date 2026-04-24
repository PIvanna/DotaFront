'use client';

import { motion } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, Cell, LabelList,
} from 'recharts';

export interface TeamMember {
  nickname: string;
  gpm: number;
  isCurrent: boolean;
}

interface TeamComparisonProps {
  teamName: string;
  members: TeamMember[];
  teamAverage: number;
  teamId?: number;
  onTeamClick?: (teamId: number) => void;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const CustomTooltip = ({ active, payload }: any) => {
  if (!active || !payload?.[0]) return null;
  const data = payload[0].payload as TeamMember;
  return (
    <div className="bg-slate-900/90 border border-slate-700 rounded-lg px-3 py-2 shadow-xl">
      <p className="text-white font-medium">{data.nickname}</p>
      <p className="text-cyan-400 font-mono">GPM: {data.gpm}</p>
    </div>
  );
};

export function TeamComparison({ teamName, members, teamAverage, teamId, onTeamClick }: TeamComparisonProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.6 }}
    >
      <h2 className="text-xl font-bold text-white mb-4">
        Team <span className="text-cyan-400">Comparison</span>
      </h2>

      <Card className="rounded-xl border border-slate-700 bg-slate-800/50 backdrop-blur-sm p-5 hover:border-cyan-500/50 transition-all">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h3 className="font-semibold text-white mb-1">GPM Comparison — {teamName}</h3>
            <p className="text-slate-400 text-xs">Last 3 months</p>
          </div>
          {teamId ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="border-cyan-500/40 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20"
              onClick={() => onTeamClick?.(teamId)}
            >
              Open Team
            </Button>
          ) : null}
        </div>

        <ResponsiveContainer width="100%" height={Math.max(200, members.length * 56)}>
          <BarChart
            data={members}
            layout="vertical"
            margin={{ top: 10, right: 60, bottom: 10, left: 80 }}
          >
            <defs>
              <linearGradient id="currentPlayerGradient" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#00d4ff" stopOpacity={0.8} />
                <stop offset="100%" stopColor="#00d4ff" stopOpacity={1} />
              </linearGradient>
              <filter id="barGlow">
                <feGaussianBlur stdDeviation="4" result="coloredBlur" />
                <feMerge>
                  <feMergeNode in="coloredBlur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" horizontal={false} />
            <XAxis
              type="number"
              domain={[0, 'auto']}
              tick={{ fill: '#94a3b8', fontSize: 10 }}
              axisLine={{ stroke: '#334155' }}
            />
            <YAxis
              type="category"
              dataKey="nickname"
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              tick={({ x, y, payload }: any) => {
                const member = members.find((m) => m.nickname === payload.value);
                return (
                  <text
                    x={x}
                    y={y}
                    dy={4}
                    textAnchor="end"
                    fill={member?.isCurrent ? '#00d4ff' : '#94a3b8'}
                    fontSize={12}
                    fontWeight={member?.isCurrent ? 'bold' : 'normal'}
                  >
                    {payload.value}
                  </text>
                );
              }}
              axisLine={{ stroke: '#334155' }}
              width={70}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.05)' }} />
            {teamAverage > 0 && (
              <ReferenceLine
                x={teamAverage}
                stroke="#fbbf24"
                strokeDasharray="5 5"
                label={{ value: `Team avg: ${teamAverage}`, fill: '#fbbf24', fontSize: 10, position: 'top' }}
              />
            )}
            <Bar dataKey="gpm" radius={[0, 4, 4, 0]} barSize={24}>
              {members.map((member, index) => (
                <Cell
                  key={index}
                  fill={member.isCurrent ? 'url(#currentPlayerGradient)' : '#334155'}
                  filter={member.isCurrent ? 'url(#barGlow)' : undefined}
                />
              ))}
              <LabelList dataKey="gpm" position="right" fill="#94a3b8" fontSize={11} fontFamily="monospace" />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </Card>
    </motion.div>
  );
}
