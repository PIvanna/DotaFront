'use client';

import { Card, CardContent } from '@/components/ui/card';
import { MetabolicPulse } from './metabolic-pulse';
import { IntensityDistribution } from './intensity-distribution';
import { HallOfRecords } from './hall-of-records';
import { SideComparison } from './side-comparison';
import { MetaPulseSkeleton } from './meta-pulse-skeleton';
import { Activity, Radio, AlertCircle } from 'lucide-react';
import type { MatchAnalyticsData } from '@/lib/api-service';

interface MetaPulseDashboardProps {
  data: MatchAnalyticsData | null;
  /** Поки true і ще немає `data` — показуємо скелетон (бекенд рахує аналітику). */
  loading: boolean;
  error?: string | null;
}

export function MetaPulseDashboard({ data, loading, error }: MetaPulseDashboardProps) {
  if (loading && !data) {
    return <MetaPulseSkeleton />;
  }

  if (error && !data) {
    return (
      <Card className="border-destructive/40 bg-destructive/5">
        <CardContent className="flex items-center gap-3 py-6 text-destructive">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <p className="text-sm">{error}</p>
        </CardContent>
      </Card>
    );
  }

  if (!data) {
    return <MetaPulseSkeleton />;
  }

  const d = data;
  const toRecord = (r: MatchAnalyticsData['records']['marathon']) => ({
    matchId: r.matchId,
    displayValue: r.displayValue,
    teams: r.teams,
    playedAt: r.playedAt,
  });

  return (
    <div className="space-y-6">
      <Card className="relative overflow-hidden border-border/50 bg-gradient-to-r from-primary/5 via-card/50 to-amber-500/5 backdrop-blur-xl">
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute left-1/4 top-0 h-px w-1/2 animate-pulse bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
        </div>
        <CardContent className="relative py-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="relative">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10">
                  <Activity className="h-7 w-7 text-primary" />
                </div>
                <div className="absolute inset-0 animate-ping rounded-2xl border border-primary/50 opacity-30" />
              </div>
              <div>
                <h2 className="text-2xl font-black tracking-tight text-foreground">
                  META <span className="text-primary">PULSE</span>
                </h2>
                <p className="text-sm text-muted-foreground">
                  Match analytics
                  {d.totalMatches > 0 ?
                    ` · ${d.totalMatches.toLocaleString()} matches`
                  : null}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-2">
              <Radio className="h-4 w-4 animate-pulse text-emerald-400" />
              <span className="text-sm font-bold text-emerald-400">Live from API</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <MetabolicPulse
        avgDuration={d.metaPulse.avgDuration}
        bloodinessIndex={d.metaPulse.kpm}
        radiantWinRate={d.metaPulse.radiantWinRate}
        direWinRate={d.metaPulse.direWinRate}
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <IntensityDistribution data={d.distribution} />
        <SideComparison data={d.sideComparison} />
      </div>
      <HallOfRecords
        marathon={toRecord(d.records.marathon)}
        stomp={toRecord(d.records.stomp)}
        bloodbath={toRecord(d.records.bloodbath)}
      />
    </div>
  );
}
