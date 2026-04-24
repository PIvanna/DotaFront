'use client';

import { useEffect, useMemo, useState } from 'react';
import { Activity, Zap, AlertCircle } from 'lucide-react';
import { AIBrainStatus, type AccuracyTrendPoint } from './ai-brain-status';
import { DatabaseHealth } from './database-health';
import {
  LiveSyncStatus,
  mapSyncTypeToIcon,
  mapDashboardStatusToUi,
  formatSyncLastRun,
  type LiveSyncItem,
} from './live-sync-status';
import { ProInsights } from './pro-insights';
import { RecentMatchesFeed, type RecentMatchRow } from './recent-matches-feed';
import {
  getDashboardSummary,
  getMlHistory,
  type DashboardSummaryData,
  type MlHistoryItem,
} from '@/lib/api-service';
import { Spinner } from '@/components/ui/spinner';

function pct(n: number) {
  if (!Number.isFinite(n) || n < 0) return 0;
  if (n <= 1) return Math.round(n * 10000) / 100;
  return Math.round(n * 10) / 10;
}

function buildSyncItems(summary: DashboardSummaryData): LiveSyncItem[] {
  return summary.sync.map((s, i) => ({
    id: `${s.syncType}-${i}`,
    name: s.syncType,
    icon: mapSyncTypeToIcon(s.syncType),
    status: mapDashboardStatusToUi(s.status),
    lastRun: formatSyncLastRun(s.lastRunAt),
  }));
}

export function CommandCenterDashboard() {
  const [data, setData] = useState<DashboardSummaryData | null>(null);
  const [mlItems, setMlItems] = useState<MlHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastRefresh, setLastRefresh] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      const [sumRes, histRes] = await Promise.all([getDashboardSummary(), getMlHistory()]);
      if (cancelled) return;
      if (sumRes.success && sumRes.data) {
        setData(sumRes.data);
      } else {
        setData(null);
        setError(sumRes.error ?? 'Failed to load dashboard summary.');
      }
      if (histRes.success && histRes.data) {
        const raw = histRes.data as unknown;
        const arr = Array.isArray(raw)
          ? raw
          : raw && typeof raw === 'object' && Array.isArray((raw as { items?: unknown[] }).items)
            ? (raw as { items: MlHistoryItem[] }).items
            : [];
        const rows = (arr as MlHistoryItem[]).sort(
          (a, b) => new Date(b.trainedAt).getTime() - new Date(a.trainedAt).getTime(),
        );
        setMlItems(rows);
      } else {
        setMlItems([]);
      }
      setLastRefresh(new Date().toLocaleTimeString());
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const accuracyTrend = useMemo((): AccuracyTrendPoint[] => {
    const chronological = [...mlItems].slice(0, 8).reverse();
    return chronological.map((x) => ({
      model: `#${x.sessionId}`,
      accuracy: pct(x.accuracy),
    }));
  }, [mlItems]);

  const latestMl = mlItems[0];
  const precisionFromMl = latestMl ? pct(latestMl.precisionScore) : 0;

  const currentAccuracy = data?.ai.activeModel?.accuracy ?? 0;
  const f1FromSummary = data?.ai.activeModel?.f1Score ?? (latestMl ? pct(latestMl.f1Score) : 0);
  const precisionDisplay = precisionFromMl || currentAccuracy;

  const recentRows: RecentMatchRow[] = useMemo(() => {
    if (!data) return [];
    return data.highlights.recentMatches.map((m) => ({
      id: m.id,
      teamA: { name: m.radiantName },
      teamB: { name: m.direName },
      winnerName: m.winnerName,
      matchDate: m.matchDate,
    }));
  }, [data]);

  const matchesTrending = useMemo(() => {
    if (!data) return false;
    const total = data.database.totalMatches;
    const week = data.database.newMatchesWeek;
    return week >= Math.max(20, Math.ceil(total * 0.02));
  }, [data]);

  const syncItems = useMemo(() => (data ? buildSyncItems(data) : []), [data]);

  if (loading && !data) {
    return (
      <div className="flex min-h-[320px] items-center justify-center rounded-2xl border border-border/50 bg-card/30">
        <Spinner className="h-10 w-10 text-primary" />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-6 text-destructive">
        <AlertCircle className="h-5 w-5 shrink-0" />
        <p className="text-sm">{error}</p>
      </div>
    );
  }

  if (!data) {
    return null;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <div className="relative">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/30 bg-gradient-to-br from-primary/20 to-accent/20 shadow-[0_0_30px_rgba(0,212,255,0.2)]">
              <Activity className="h-7 w-7 text-primary" />
            </div>
            <div className="absolute inset-0 animate-ping rounded-2xl bg-primary/20 opacity-20" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-foreground">
              System <span className="text-primary">overview</span>
            </h2>
            <p className="text-sm text-muted-foreground">AI, sync, database & recent activity</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-4 py-2 shadow-[0_0_15px_rgba(0,212,255,0.2)]">
            <div className="relative h-2 w-2 rounded-full bg-primary">
              <div className="absolute inset-0 h-2 w-2 animate-ping rounded-full bg-primary" />
            </div>
            <span className="text-sm font-medium text-primary">Systems online</span>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3 py-2">
            <Zap className="h-4 w-4 text-accent" />
            <span className="text-sm font-medium text-accent">
              Confidence {data.ai.overallSystemConfidence.toFixed(1)}%
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-12 lg:col-span-8">
          <AIBrainStatus
            currentAccuracy={currentAccuracy}
            precision={precisionDisplay}
            f1Score={f1FromSummary}
            accuracyTrend={accuracyTrend}
          />
        </div>
        <div className="col-span-12 md:col-span-6 lg:col-span-4">
          <LiveSyncStatus syncItems={syncItems.length ? syncItems : []} />
        </div>
        <div className="col-span-12 md:col-span-6 lg:col-span-5">
          <DatabaseHealth
            totalMatches={data.database.totalMatches}
            totalTeams={data.database.totalTeams}
            totalPlayers={data.database.totalPlayers}
            newMatchesWeek={data.database.newMatchesWeek}
            matchInflow={data.database.matchesTrend.map((d) => ({
              day: d.day,
              matches: d.count,
            }))}
            matchesTrending={matchesTrending}
          />
        </div>
        <div className="col-span-12 md:col-span-6 lg:col-span-4">
          <ProInsights teamOfWeek={data.highlights.trendingTeam} metaHero={data.highlights.topHero} />
        </div>
        <div className="col-span-12 md:col-span-6 lg:col-span-3">
          <RecentMatchesFeed matches={recentRows} />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/50 bg-secondary/20 p-4 text-xs text-muted-foreground">
        <span>
          Last refresh: <span className="text-foreground">{lastRefresh || '—'}</span>
        </span>
        <span>API: /dashboard/summary</span>
      </div>
    </div>
  );
}
