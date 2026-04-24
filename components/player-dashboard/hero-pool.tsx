'use client';

import { motion } from 'framer-motion';
import { Card } from '@/components/ui/card';
import {
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell,
} from 'recharts';

const ATTR_COLORS: Record<string, string> = {
  agi: '#10b981',
  str: '#ef4444',
  int: '#3b82f6',
  uni: '#a78bfa',
  agility: '#10b981',
  strength: '#ef4444',
  intelligence: '#3b82f6',
  universal: '#a78bfa',
};

function roleColor(role: string): string {
  let hash = 0;
  for (let i = 0; i < role.length; i += 1) {
    hash = (hash << 5) - hash + role.charCodeAt(i);
    hash |= 0;
  }
  const hue = Math.abs(hash) % 360;
  return `hsl(${hue}, 78%, 56%)`;
}

export interface HeroStat {
  name: string;
  attr: string;
  winrate: number;
  games: number;
  avgKda: number;
}

export interface RoleDistribution {
  role: string;
  games: number;
  percentage: number;
}

interface HeroPoolProps {
  heroes: HeroStat[];
  roleDistribution: RoleDistribution[];
  totalGames: number;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const HeroTooltip = ({ active, payload }: any) => {
  if (!active || !payload?.[0]) return null;
  const data = payload[0].payload as HeroStat;
  return (
    <div className="bg-slate-900/90 border border-slate-700 rounded-lg px-3 py-2 shadow-xl">
      <p className="text-white font-medium">{data.name}</p>
      <p className="text-slate-400 text-xs">Games: {data.games}</p>
      <p className="text-slate-400 text-xs">Winrate: {data.winrate}%</p>
      <p className="text-slate-400 text-xs">Avg KDA: {data.avgKda}</p>
    </div>
  );
};

function HeroPill({ hero }: { hero: HeroStat }) {
  const wrColor = hero.winrate > 60 ? 'text-emerald-400' : hero.winrate >= 50 ? 'text-amber-400' : 'text-rose-400';
  const color = ATTR_COLORS[hero.attr.toLowerCase()] ?? '#94a3b8';

  return (
    <div className="flex items-center gap-2 bg-slate-900/60 rounded-full px-3 py-1.5 border border-slate-700 hover:border-cyan-500/50 transition-all">
      <span className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: color }} />
      <span className="text-white text-sm">{hero.name}</span>
      <span className={`text-xs font-medium ${wrColor}`}>{hero.winrate}%</span>
    </div>
  );
}

export function HeroPool({ heroes, roleDistribution, totalGames }: HeroPoolProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.3 }}
    >
      <h2 className="text-xl font-bold text-white mb-4">
        Hero <span className="text-cyan-400">Pool</span>
      </h2>

      <div className="flex flex-wrap gap-2 mb-4">
        {heroes.map((hero) => (
          <HeroPill key={hero.name} hero={hero} />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Scatter chart */}
        <Card className="rounded-xl border border-slate-700 bg-slate-800/50 backdrop-blur-sm p-5 hover:border-cyan-500/50 transition-all">
          <h3 className="font-semibold text-white mb-1">Heroes: Games vs Winrate</h3>
          <ResponsiveContainer width="100%" height={220}>
            <ScatterChart margin={{ top: 10, right: 10, bottom: 10, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis
                type="number"
                dataKey="games"
                name="Games"
                tick={{ fill: '#94a3b8', fontSize: 10 }}
                axisLine={{ stroke: '#334155' }}
                label={{ value: 'Games', position: 'bottom', fill: '#64748b', fontSize: 10 }}
              />
              <YAxis
                type="number"
                dataKey="winrate"
                name="Winrate"
                tick={{ fill: '#94a3b8', fontSize: 10 }}
                axisLine={{ stroke: '#334155' }}
                domain={[40, 80]}
                label={{ value: 'WR%', angle: -90, position: 'insideLeft', fill: '#64748b', fontSize: 10 }}
              />
              <Tooltip content={<HeroTooltip />} />
              <Scatter data={heroes}>
                {heroes.map((hero, index) => (
                  <Cell
                    key={index}
                    fill={ATTR_COLORS[hero.attr.toLowerCase()] ?? '#94a3b8'}
                    r={Math.max(hero.avgKda * 3, 8)}
                  />
                ))}
              </Scatter>
            </ScatterChart>
          </ResponsiveContainer>
        </Card>

        {/* Donut chart */}
        <Card className="relative rounded-xl border border-slate-700 bg-slate-800/50 backdrop-blur-sm p-5 hover:border-cyan-500/50 transition-all">
          <h3 className="font-semibold text-white mb-4">Role Distribution</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie
                data={roleDistribution}
                cx="50%"
                cy="45%"
                innerRadius={50}
                outerRadius={75}
                dataKey="games"
                nameKey="role"
                paddingAngle={2}
              >
                {roleDistribution.map((entry, index) => (
                  <Cell
                    key={index}
                    fill={roleColor(entry.role)}
                  />
                ))}
              </Pie>
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.[0]) return null;
                  const data = payload[0].payload as RoleDistribution;
                  return (
                    <div className="bg-slate-900/90 border border-slate-700 rounded-lg px-3 py-2">
                      <p className="text-white font-medium">{data.role}</p>
                      <p className="text-slate-400 text-xs">{data.games} games ({data.percentage}%)</p>
                    </div>
                  );
                }}
              />
            </PieChart>
          </ResponsiveContainer>

          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none mt-[-10px]">
            <p className="text-2xl font-bold text-white font-mono">{totalGames}</p>
            <p className="text-slate-400 text-xs">Total</p>
          </div>

          <div className="flex flex-wrap justify-center gap-3 mt-2">
            {roleDistribution.map((entry) => (
              <div key={entry.role} className="flex items-center gap-1.5 text-xs">
                <span className="w-2.5 h-2.5 rounded" style={{ backgroundColor: roleColor(entry.role) }} />
                <span className="text-slate-400">{entry.role}</span>
                <span className="text-slate-500">{entry.percentage}%</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </motion.div>
  );
}
