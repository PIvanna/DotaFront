'use client';

import { useState, useEffect, useMemo } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import type { DateRange } from 'react-day-picker';
import { ArrowLeft, Swords, Users, BarChart3 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Spinner } from '@/components/ui/spinner';
import { TournamentHeader } from '@/components/tournaments/tournament-header';
import { MatchesTab } from '@/components/tournaments/matches-tab';
import { TeamsTab } from '@/components/tournaments/teams-tab';
import { AnalyticsTab } from '@/components/tournaments/analytics-tab';
import {
  getTournamentDetails,
  getTournamentAnalytics,
  getTournamentTeams,
  getTournamentMatches,
  type TournamentAnalytics,
  type TournamentMatch,
  type TournamentTeam,
} from '@/lib/api-service';
import { buildAnalyticsFromMatches, buildHeaderModel, buildTeamRows } from '@/lib/tournament-map';

export default function TournamentDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const [activeTab, setActiveTab] = useState('matches');
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [headerModel, setHeaderModel] = useState<ReturnType<typeof buildHeaderModel> | null>(null);
  const [teamRows, setTeamRows] = useState<ReturnType<typeof buildTeamRows>>([]);
  const [matches, setMatches] = useState<TournamentMatch[]>([]);
  const [analytics, setAnalytics] = useState<TournamentAnalytics | null>(null);
  const [analyticsLoaded, setAnalyticsLoaded] = useState(false);
  const [isAnalyticsLoading, setIsAnalyticsLoading] = useState(false);
  const [teamPage, setTeamPage] = useState(1);
  const [teamTotal, setTeamTotal] = useState(0);
  const [teamSearch, setTeamSearch] = useState('');
  const [teamSortOrder, setTeamSortOrder] = useState<'asc' | 'desc'>('desc');
  const [isTeamsLoading, setIsTeamsLoading] = useState(false);
  const [matchPage, setMatchPage] = useState(1);
  const [matchTotal, setMatchTotal] = useState(0);
  const [matchDateRange, setMatchDateRange] = useState<DateRange | undefined>(undefined);
  const [matchSortOrder, setMatchSortOrder] = useState<'asc' | 'desc'>('desc');
  const [isMatchesLoading, setIsMatchesLoading] = useState(false);
  const tabPageSize = 10;

  useEffect(() => {
    setTeamPage(1);
    setMatchPage(1);
    setMatches([]);
    setTeamRows([]);
    setAnalytics(null);
    setAnalyticsLoaded(false);
  }, [id]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setIsLoading(true);
      setError(null);
      setNotFound(false);

      const res = await getTournamentDetails(id);
      if (cancelled) return;
      setIsLoading(false);

      if (!res.success) {
        setNotFound(res.httpStatus === 404);
        setError(res.error ?? 'Failed to load tournament.');
        setHeaderModel(null);
        setTeamRows([]);
        setMatches([]);
        setAnalytics(null);
        setTeamTotal(0);
        setMatchTotal(0);
        return;
      }

      if (!res.data) {
        setNotFound(true);
        setError(null);
        setHeaderModel(null);
        setTeamRows([]);
        setMatches([]);
        setAnalytics(null);
        setTeamTotal(0);
        setMatchTotal(0);
        return;
      }

      const detail = res.data;
      const analyticsBuilt = detail.analytics ?? buildAnalyticsFromMatches(detail.matches);
      const avgDurationMinutesFromAnalytics =
        typeof analyticsBuilt.avgDuration === 'number' ? analyticsBuilt.avgDuration : analyticsBuilt.avgGameDuration;
      const avgDurationMinutes =
        avgDurationMinutesFromAnalytics > 0
          ? avgDurationMinutesFromAnalytics
          : (detail.avgDurationMinutes ?? 0);
      const header = buildHeaderModel(detail, avgDurationMinutes);

      setHeaderModel(header);
      setAnalytics(null);
      setAnalyticsLoaded(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    if (activeTab !== 'teams') return;
    let cancelled = false;
    (async () => {
      setIsTeamsLoading(true);
      const res = await getTournamentTeams(id, {
        search: teamSearch,
        sortOrder: teamSortOrder,
        page: teamPage,
        pageSize: tabPageSize,
      });
      if (cancelled) return;
      setIsTeamsLoading(false);
      if (!res.success || !res.data) return;
      const rows = buildTeamRows(res.data.items as TournamentTeam[]);
      setTeamRows(rows);
      setTeamTotal(res.data.totalCount ?? rows.length);
    })();
    return () => {
      cancelled = true;
    };
  }, [activeTab, id, teamSearch, teamSortOrder, teamPage]);

  useEffect(() => {
    if (activeTab !== 'matches') return;
    let cancelled = false;
    (async () => {
      setIsMatchesLoading(true);
      const res = await getTournamentMatches(id, {
        from: matchDateRange?.from ? matchDateRange.from.toISOString() : undefined,
        to: matchDateRange?.to ? matchDateRange.to.toISOString() : undefined,
        sortOrder: matchSortOrder,
        page: matchPage,
        pageSize: tabPageSize,
      });
      if (cancelled) return;
      setIsMatchesLoading(false);
      if (!res.success || !res.data) return;
      setMatches(res.data.items);
      setMatchTotal(res.data.totalCount ?? res.data.items.length);
    })();
    return () => {
      cancelled = true;
    };
  }, [activeTab, id, matchDateRange, matchSortOrder, matchPage]);

  useEffect(() => {
    if (!headerModel) return;
    if (headerModel.avgDurationMinutes > 0) return;
    if (matches.length === 0) return;
    const nonZeroDurations = matches.map((m) => m.duration).filter((d) => d > 0);
    if (nonZeroDurations.length === 0) return;
    const avgSec =
      nonZeroDurations.reduce((sum, d) => sum + d, 0) / nonZeroDurations.length;
    const avgMin = avgSec / 60;
    if (avgMin <= 0) return;
    setHeaderModel((prev) =>
      prev
        ? {
            ...prev,
            avgDurationMinutes: Math.round(avgMin * 10) / 10,
          }
        : prev
    );
  }, [matches, headerModel]);

  useEffect(() => {
    if (activeTab !== 'analytics' || analyticsLoaded) return;
    let cancelled = false;
    (async () => {
      setIsAnalyticsLoading(true);
      const res = await getTournamentAnalytics(id);
      if (cancelled) return;
      setIsAnalyticsLoading(false);
      if (res.success && res.data) {
        setAnalytics(res.data);
      } else {
        setAnalytics(buildAnalyticsFromMatches(matches));
      }
      setAnalyticsLoaded(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [activeTab, analyticsLoaded, id, matches]);

  const analyticsSafe = useMemo(
    () =>
      analytics ?? {
        radiantWinRate: 0,
        direWinRate: 0,
        avgGameDuration: 0,
        avgDuration: 0,
        mostPickedHeroes: [],
        mostSuccessfulHeroes: [],
      },
    [analytics]
  );

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Spinner className="mb-4 h-8 w-8 text-primary" />
        <p className="text-muted-foreground">Loading tournament...</p>
      </div>
    );
  }

  if (notFound || !headerModel) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <h2 className="mb-2 text-2xl font-bold text-foreground">
          {notFound ? 'Tournament not found' : 'Unable to load'}
        </h2>
        <p className="mb-6 text-muted-foreground">
          {error ??
            (notFound
              ? "The tournament you're looking for doesn't exist."
              : 'Something went wrong while loading this tournament.')}
        </p>
        <Button variant="outline" asChild className="border-primary text-primary hover:bg-primary/10">
          <Link href="/tournaments">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Tournaments
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <div>
        <Button variant="ghost" size="sm" asChild className="text-muted-foreground hover:text-foreground">
          <Link href="/tournaments">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Tournaments
          </Link>
        </Button>
      </div>

      <TournamentHeader tournament={headerModel} />

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3 rounded-lg bg-secondary/30 p-1">
          <TabsTrigger
            value="matches"
            className="flex items-center gap-2 data-[state=active]:bg-primary/20 data-[state=active]:text-primary data-[state=active]:shadow-[0_0_10px_rgba(0,212,255,0.2)]"
          >
            <Swords className="h-4 w-4" />
            <span className="hidden sm:inline">Matches</span>
          </TabsTrigger>
          <TabsTrigger
            value="teams"
            className="flex items-center gap-2 data-[state=active]:bg-primary/20 data-[state=active]:text-primary data-[state=active]:shadow-[0_0_10px_rgba(0,212,255,0.2)]"
          >
            <Users className="h-4 w-4" />
            <span className="hidden sm:inline">Teams</span>
          </TabsTrigger>
          <TabsTrigger
            value="analytics"
            className="flex items-center gap-2 data-[state=active]:bg-primary/20 data-[state=active]:text-primary data-[state=active]:shadow-[0_0_10px_rgba(0,212,255,0.2)]"
          >
            <BarChart3 className="h-4 w-4" />
            <span className="hidden sm:inline">Analytics</span>
          </TabsTrigger>
        </TabsList>

        <div className="mt-6">
          <TabsContent value="matches" className="mt-0">
            <MatchesTab
              matches={matches}
              dateRange={matchDateRange}
              onDateRangeChange={(v) => {
                setMatchDateRange(v);
                setMatchPage(1);
              }}
              sortOrder={matchSortOrder}
              onSortOrderChange={(v) => {
                setMatchSortOrder(v);
                setMatchPage(1);
              }}
              page={matchPage}
              totalCount={matchTotal}
              pageSize={tabPageSize}
              isLoading={isMatchesLoading}
              onPageChange={setMatchPage}
            />
          </TabsContent>
          <TabsContent value="teams" className="mt-0">
            <TeamsTab
              teams={teamRows}
              search={teamSearch}
              onSearchChange={(v) => {
                setTeamSearch(v);
                setTeamPage(1);
              }}
              sortOrder={teamSortOrder}
              onSortOrderChange={(v) => {
                setTeamSortOrder(v);
                setTeamPage(1);
              }}
              page={teamPage}
              totalCount={teamTotal}
              pageSize={tabPageSize}
              isLoading={isTeamsLoading}
              onPageChange={setTeamPage}
            />
          </TabsContent>
          <TabsContent value="analytics" className="mt-0">
            <AnalyticsTab analytics={analyticsSafe} loading={isAnalyticsLoading && !analyticsLoaded} />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
