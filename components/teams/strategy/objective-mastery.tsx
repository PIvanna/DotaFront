'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Building2, Clock, Target } from 'lucide-react';
import type { TeamAnalyticsObjectives } from '@/lib/api-service';

interface ObjectiveMasteryProps {
  objectives: TeamAnalyticsObjectives;
}

export function ObjectiveMastery({ objectives }: ObjectiveMasteryProps) {
  const { towerDamagePerMinute, comebackRate, totalLongGames } = objectives;
  const tdmBar = Math.min((towerDamagePerMinute / 500) * 100, 100);
  const comebackBar = Math.min(Math.max(comebackRate, 0), 100);

  return (
    <Card className="overflow-hidden border-border bg-card/50 backdrop-blur-sm">
      <CardHeader className="pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-emerald-500/20 bg-emerald-500/10">
            <Target className="h-5 w-5 text-emerald-400" />
          </div>
          <div>
            <CardTitle className="text-foreground">Objective DNA</CardTitle>
            <p className="mt-0.5 text-xs text-muted-foreground">Tower pressure and late-game resilience</p>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* Tower Crusher — towerDamagePerMinute */}
          <div className="group relative overflow-hidden rounded-xl border border-primary/20 bg-gradient-to-br from-primary/5 to-transparent p-5 transition-all duration-300 hover:border-primary/40 hover:shadow-[0_0_30px_rgba(0,212,255,0.15)]">
            <Building2 className="pointer-events-none absolute -bottom-4 -right-4 h-24 w-24 text-primary/5 transition-colors group-hover:text-primary/10" />
            <div className="relative">
              <div className="mb-3 flex items-center gap-2">
                <Building2 className="h-5 w-5 text-primary" />
                <span className="text-sm font-medium text-muted-foreground">Tower crusher</span>
              </div>
              <p className="mb-1 text-[10px] uppercase tracking-wider text-primary/80">Tower damage / min</p>
              <div className="mb-4">
                <span
                  className="text-4xl font-bold text-primary [text-shadow:0_0_20px_rgba(0,212,255,0.45)]"
                >
                  {towerDamagePerMinute.toLocaleString(undefined, { maximumFractionDigits: 1 })}
                </span>
                <span className="ml-2 text-muted-foreground">dmg</span>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Pressure index</span>
                  <span>{tdmBar.toFixed(0)}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-secondary/50">
                  <div
                    className="relative h-full rounded-full bg-gradient-to-r from-primary via-primary to-cyan-300 transition-all duration-700 ease-out"
                    style={{ width: `${tdmBar}%` }}
                  >
                    <div className="absolute inset-0 bg-primary/40 blur-sm" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Endurance — comebackRate */}
          <div className="group relative overflow-hidden rounded-xl border border-accent/20 bg-gradient-to-br from-accent/5 to-transparent p-5 transition-all duration-300 hover:border-accent/40 hover:shadow-[0_0_30px_rgba(251,191,36,0.15)]">
            <Clock className="pointer-events-none absolute -bottom-4 -right-4 h-24 w-24 text-accent/5 transition-colors group-hover:text-accent/10" />
            <div className="relative">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Clock className="h-5 w-5 text-accent" />
                  <span className="text-sm font-medium text-muted-foreground">Endurance</span>
                </div>
                <span className="text-xs text-muted-foreground">{totalLongGames} games over 40 min</span>
              </div>
              <p className="mb-1 text-[10px] uppercase tracking-wider text-amber-200/80">Comeback rate</p>
              <div className="mb-4">
                <span
                  className="text-4xl font-bold text-amber-300 [text-shadow:0_0_20px_rgba(251,191,36,0.45)]"
                >
                  {comebackRate.toFixed(1)}%
                </span>
                <span className="ml-2 text-muted-foreground">wins in long games</span>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Long-game edge</span>
                  <span>{comebackRate >= 50 ? 'Strong' : 'Room to grow'}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-secondary/50">
                  <div
                    className="relative h-full rounded-full bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-300 transition-all duration-700 ease-out"
                    style={{ width: `${comebackBar}%` }}
                  >
                    <div className="absolute inset-0 bg-amber-400/40 blur-sm" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
