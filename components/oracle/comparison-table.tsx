'use client';

import { motion } from 'framer-motion';
import { Trophy, Swords, History, Shield } from 'lucide-react';
import type { OracleTeam, TeamsComparisonSnapshot } from '@/lib/api-service';

interface ComparisonTableProps {
  team1: OracleTeam;
  team2: OracleTeam;
  comparison: TeamsComparisonSnapshot | null;
  isLoading?: boolean;
}

export function ComparisonTable({ team1, team2, comparison, isLoading }: ComparisonTableProps) {
  const t1 = comparison?.team1;
  const t2 = comparison?.team2;

  const rank1 =
    t1 && t1.rank > 0 ? t1.rank : team1.worldRank > 0 ? team1.worldRank : 0;
  const rank2 =
    t2 && t2.rank > 0 ? t2.rank : team2.worldRank > 0 ? team2.worldRank : 0;

  const comparisons = [
    {
      label: 'World rank',
      icon: Trophy,
      team1Value: rank1 > 0 ? `#${rank1}` : '—',
      team2Value: rank2 > 0 ? `#${rank2}` : '—',
      team1Better: !!(rank1 > 0 && rank2 > 0 && rank1 < rank2),
      team2Better: !!(rank1 > 0 && rank2 > 0 && rank2 < rank1),
    },
    {
      label: 'Wins (record)',
      icon: Swords,
      team1Value:
        t1 != null
          ? String(t1.wins)
          : team1.wins != null
            ? String(team1.wins)
            : '—',
      team2Value:
        t2 != null
          ? String(t2.wins)
          : team2.wins != null
            ? String(team2.wins)
            : '—',
      team1Better: !!(t1 && t2 && t1.wins > t2.wins),
      team2Better: !!(t1 && t2 && t2.wins > t1.wins),
    },
    {
      label: 'Losses',
      icon: History,
      team1Value:
        t1 != null
          ? String(t1.losses)
          : team1.losses != null
            ? String(team1.losses)
            : '—',
      team2Value:
        t2 != null
          ? String(t2.losses)
          : team2.losses != null
            ? String(team2.losses)
            : '—',
      team1Better: !!(t1 && t2 && t1.losses < t2.losses),
      team2Better: !!(t1 && t2 && t2.losses < t1.losses),
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15, duration: 0.45 }}
      className="bg-card/30 backdrop-blur-xl border border-border rounded-xl overflow-hidden"
    >
      <div className="p-4 border-b border-border bg-secondary/20">
        <h3 className="text-sm font-semibold text-foreground uppercase tracking-wider text-center">
          Team comparison
        </h3>
        {isLoading && (
          <p className="text-xs text-center text-muted-foreground mt-1">Loading stats…</p>
        )}
        {!isLoading && !comparison && (
          <p className="text-xs text-center text-muted-foreground mt-1">
            Select two teams to load ranks and records from the API.
          </p>
        )}
      </div>

      <div className="grid grid-cols-3 gap-4 p-4 border-b border-border bg-secondary/10">
        <div className="flex items-center gap-2 justify-center">
          <div className="w-8 h-8 rounded-full bg-secondary/50 flex items-center justify-center overflow-hidden border border-primary/50">
            {team1.logo ? (
              <img src={team1.logo} alt={team1.name} className="w-full h-full object-cover" />
            ) : (
              <Shield className="w-4 h-4 text-primary" />
            )}
          </div>
          <span className="text-sm font-medium text-primary">{team1.tag}</span>
        </div>
        <div className="text-center text-xs text-muted-foreground uppercase tracking-wider flex items-center justify-center">
          Metric
        </div>
        <div className="flex items-center gap-2 justify-center">
          <span className="text-sm font-medium text-accent">{team2.tag}</span>
          <div className="w-8 h-8 rounded-full bg-secondary/50 flex items-center justify-center overflow-hidden border border-accent/50">
            {team2.logo ? (
              <img src={team2.logo} alt={team2.name} className="w-full h-full object-cover" />
            ) : (
              <Shield className="w-4 h-4 text-accent" />
            )}
          </div>
        </div>
      </div>

      <div className="divide-y divide-border">
        {comparisons.map((comp, index) => (
          <motion.div
            key={comp.label}
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 + index * 0.06 }}
            className="grid grid-cols-3 gap-4 p-4 hover:bg-secondary/10 transition-colors"
          >
            <div className="flex items-center justify-center">
              <span
                className={`
                text-lg font-bold
                ${comp.team1Better ? 'text-emerald-400' : comp.team2Better ? 'text-muted-foreground' : 'text-foreground'}
              `}
              >
                {comp.team1Value}
              </span>
              {comp.team1Better && (
                <span className="ml-2 w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              )}
            </div>

            <div className="flex flex-col items-center justify-center">
              <comp.icon className="w-4 h-4 text-muted-foreground mb-1" />
              <span className="text-xs text-muted-foreground text-center">{comp.label}</span>
            </div>

            <div className="flex items-center justify-center">
              {comp.team2Better && (
                <span className="mr-2 w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              )}
              <span
                className={`
                text-lg font-bold
                ${comp.team2Better ? 'text-emerald-400' : comp.team1Better ? 'text-muted-foreground' : 'text-foreground'}
              `}
              >
                {comp.team2Value}
              </span>
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}
