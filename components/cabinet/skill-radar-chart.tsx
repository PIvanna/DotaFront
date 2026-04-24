'use client';

import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { Target } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { PlayerMyStatsRadar } from '@/lib/api-service';

interface SkillRadarChartProps {
  data: PlayerMyStatsRadar;
}

export function SkillRadarChart({ data }: SkillRadarChartProps) {
  const chartData = [
    { axis: 'GPM', value: Number(data.gpm.toFixed(1)), fullMark: 100 },
    { axis: 'KDA', value: Number(data.kda.toFixed(1)), fullMark: 100 },
    { axis: 'Tower', value: Number(data.tower.toFixed(1)), fullMark: 100 },
    { axis: 'HeroDmg', value: Number(data.heroDmg.toFixed(1)), fullMark: 100 },
  ];

  return (
    <Card className="border-[#1e293b] bg-[#0f172a]/80 backdrop-blur-xl overflow-hidden relative">
      <CardHeader className="pb-2">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-cyan-500/10 border border-cyan-500/20">
            <Target className="h-5 w-5 text-cyan-400" />
          </div>
          <CardTitle className="text-lg text-slate-100">Skill Radar</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-[280px]">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={chartData} cx="50%" cy="50%" outerRadius="75%">
              <PolarGrid stroke="#334155" strokeOpacity={0.5} />
              <PolarAngleAxis dataKey="axis" tick={{ fill: '#94a3b8', fontSize: 12 }} tickLine={false} />
              <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 10 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1e293b',
                  border: '1px solid #334155',
                  borderRadius: '8px',
                }}
                formatter={(value: number) => [`${value.toFixed(1)}%`, 'Score']}
              />
              <Radar
                dataKey="value"
                stroke="#00d4ff"
                fill="#00d4ff"
                fillOpacity={0.28}
                strokeWidth={2}
                dot={{ r: 4, fill: '#00d4ff' }}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
