'use client';

import { useEffect, useMemo, useState } from 'react';
import type { DateRange } from 'react-day-picker';
import {
  Activity,
  Calendar,
  Clock,
  Gamepad2,
  Search,
  Shield,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { Button } from '@/components/ui/button';
import { Calendar as DateCalendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { TournamentCard } from '@/components/tournaments/tournament-card';
import { getTournamentDashboard, getTournaments, type Tournament, type TournamentDashboardData } from '@/lib/api-service';

const PAGE_SIZE = 12;
type SortOrder = 'asc' | 'desc';

const tierPills = [
  { id: null, label: 'All Tiers' },
  { id: 1, label: 'Tier 1 (Premium)' },
  { id: 2, label: 'Tier 2 (Professional)' },
  { id: 3, label: 'Tier 3 (Amateur)' },
];

export default function TournamentsPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTier, setSelectedTier] = useState<number | null>(null);
  const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [page, setPage] = useState(1);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [isFetching, setIsFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dashboard, setDashboard] = useState<TournamentDashboardData | null>(null);
  const [dashboardLoading, setDashboardLoading] = useState(true);

  const fromDate = dateRange?.from ? dateRange.from.toISOString() : undefined;
  const toDate = dateRange?.to ? dateRange.to.toISOString() : undefined;

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setDashboardLoading(true);
      const res = await getTournamentDashboard();
      if (cancelled) return;
      setDashboardLoading(false);
      if (res.success && res.data) setDashboard(res.data);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    setPage(1);
  }, [searchQuery, selectedTier, fromDate, toDate, sortOrder]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setIsFetching(true);
      setError(null);
      const res = await getTournaments({
        page,
        pageSize: PAGE_SIZE,
        search: searchQuery.trim() || undefined,
        tier: selectedTier,
        fromDate: fromDate ?? null,
        toDate: toDate ?? null,
        sortOrder,
      });
      if (cancelled) return;
      setIsFetching(false);
      if (!res.success || !res.data) {
        setError(res.error ?? 'Failed to load tournaments.');
        setTournaments([]);
        setTotalCount(0);
        return;
      }
      setTournaments(res.data.items);
      setTotalCount(res.data.totalCount);
    })();
    return () => {
      cancelled = true;
    };
  }, [page, searchQuery, selectedTier, fromDate, toDate, sortOrder]);

  const summary = useMemo(() => {
    const s = dashboard?.summary;
    return {
      totalTournaments: s?.totalTournaments ?? totalCount,
      totalMatches: s?.totalMatches ?? dashboard?.totalMatches ?? 0,
      avgDurationMin: s?.avgDurationMin ?? 0,
      radiantWinRate: s?.radiantWinRate ?? dashboard?.sideStats?.radiantWinRate ?? 0,
      direWinRate: s?.direWinRate ?? dashboard?.sideStats?.direWinRate ?? 0,
      recentTournamentsCount: s?.recentTournamentsCount ?? tournaments.filter((t) => !!t.lastMatchDate).length,
    };
  }, [dashboard, totalCount, tournaments]);

  const hasPrev = page > 1;
  const hasNext = page * PAGE_SIZE < totalCount;
  const tierDistributionData = useMemo(
    () => (dashboard?.tierDistribution ?? []).filter((x) => Number(x.value) > 0),
    [dashboard]
  );

  return (
    <div className="space-y-8">
      <div>
        <div className="mb-2 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/20 shadow-[0_0_15px_rgba(251,191,36,0.2)]">
            <Trophy className="h-5 w-5 text-amber-400" />
          </div>
          <h1 className="text-3xl font-bold text-white">
            Tournaments <span className="text-[#00d4ff]">Hub</span>
          </h1>
        </div>
        <p className="text-sm text-slate-400">Browse and analyze professional Dota 2 tournaments</p>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        {[
          { label: 'Total Tournaments', value: summary.totalTournaments, icon: Trophy, color: 'text-amber-400' },
          { label: 'Total Matches', value: summary.totalMatches, icon: Swords, color: 'text-[#00d4ff]' },
          { label: 'Avg Duration', value: `${summary.avgDurationMin.toFixed(1)} min`, icon: Clock, color: 'text-[#00d4ff]' },
          { label: 'Radiant Win Rate', value: `${summary.radiantWinRate.toFixed(1)}%`, icon: Shield, color: 'text-emerald-400' },
          { label: 'Dire Win Rate', value: `${summary.direWinRate.toFixed(1)}%`, icon: Shield, color: 'text-rose-400' },
          { label: 'Active (30d)', value: summary.recentTournamentsCount, icon: Activity, color: 'text-[#00d4ff]' },
        ].map((card) => (
          <div key={card.label} className="rounded-xl border border-slate-700 bg-slate-800/50 p-4 backdrop-blur-sm">
            <div className="mb-2 flex items-center gap-2">
              <card.icon className={`h-4 w-4 ${card.color}`} />
              <span className="font-mono text-xl font-bold text-white">{card.value}</span>
            </div>
            <p className="text-xs text-slate-400">{card.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-700 bg-slate-800/50 p-4 backdrop-blur-sm">
          <p className="mb-3 text-sm font-semibold text-white">Tier Distribution</p>
          <div className="h-64">
            {dashboardLoading ? <CenteredSpinner /> : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={tierDistributionData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={82}>
                    {tierDistributionData.map((_, i) => (
                      <Cell key={i} fill={['#fbbf24', '#00d4ff', '#64748b', '#a855f7'][i % 4]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value, name) => [`${value}`, String(name)]}
                    contentStyle={tooltipStyle}
                    itemStyle={{ color: '#f1f5f9' }}
                    labelStyle={{ color: '#94a3b8' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
          <p className="mt-2 text-center text-xs text-slate-400">
            {tierDistributionData.reduce((s, x) => s + x.value, 0)} tournaments
          </p>
        </div>
        <div className="rounded-xl border border-slate-700 bg-slate-800/50 p-4 backdrop-blur-sm lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm font-semibold text-white">Match Activity (14 days)</p>
            <span className="font-mono text-xs text-slate-400">{(dashboard?.activityTrend ?? []).reduce((s, x) => s + x.count, 0)} matches</span>
          </div>
          <div className="h-64">
            {dashboardLoading ? <CenteredSpinner /> : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dashboard?.activityTrend ?? []}>
                  <defs>
                    <linearGradient id="cyanGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#00d4ff" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#00d4ff" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    itemStyle={{ color: '#f1f5f9' }}
                    labelStyle={{ color: '#94a3b8' }}
                  />
                  <Area type="monotone" dataKey="count" stroke="#00d4ff" strokeWidth={2} fill="url(#cyanGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-1">
        <div className="rounded-xl border border-slate-700 bg-slate-800/50 p-4 backdrop-blur-sm">
          <p className="mb-3 text-sm font-semibold text-white">Top Tournaments by Matches</p>
          <div className="h-72">
            {dashboardLoading ? <CenteredSpinner /> : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={dashboard?.topTournamentsByMatches ?? []}
                  layout="vertical"
                  margin={{ top: 8, right: 8, bottom: 8, left: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
                  <XAxis type="number" tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis dataKey="name" type="category" width={160} tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    itemStyle={{ color: '#f1f5f9' }}
                    labelStyle={{ color: '#94a3b8' }}
                  />
                  <Bar dataKey="matchCount" radius={[0, 6, 6, 0]}>
                    {(dashboard?.topTournamentsByMatches ?? []).map((row, i) => (
                      <Cell
                        key={i}
                        fill={row.tierId === 1 ? '#fbbf24' : row.tierId === 2 ? '#00d4ff' : '#64748b'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search tournaments..." className="border-slate-700 bg-slate-800/50 pl-10 text-white placeholder:text-slate-500" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="border-slate-700 bg-slate-800/50 text-slate-300">
                <Calendar className="mr-2 h-4 w-4" />
                Activity Period
              </Button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-auto p-0">
              <DateCalendar mode="range" selected={dateRange} onSelect={setDateRange} numberOfMonths={2} />
            </PopoverContent>
          </Popover>
          {tierPills.map((pill) => (
            <Button
              key={pill.label}
              type="button"
              onClick={() => setSelectedTier(pill.id)}
              className={selectedTier === pill.id ? 'bg-[#00d4ff]/20 text-[#00d4ff]' : 'bg-slate-800/50 text-slate-300'}
              variant="outline"
            >
              {pill.label}
            </Button>
          ))}
          <Button variant="outline" onClick={() => setSortOrder((s) => (s === 'asc' ? 'desc' : 'asc'))} className="border-slate-700 bg-slate-800/50 text-slate-300">
            {sortOrder === 'desc' ? 'Matches: High to Low' : 'Matches: Low to High'}
          </Button>
        </div>
      </div>

      {isFetching ? (
        <div className="flex justify-center py-16"><Spinner className="h-8 w-8 text-[#00d4ff]" /></div>
      ) : tournaments.length === 0 ? (
        <div className="rounded-xl border border-slate-700 bg-slate-800/40 p-10 text-center text-slate-400">
          <Gamepad2 className="mx-auto mb-3 h-8 w-8" />
          No tournaments found
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {tournaments.map((t) => <TournamentCard key={t.tournamentId} tournament={t} />)}
          </div>
          <div className="flex items-center justify-between pt-2">
            <span className="text-sm text-slate-400">
              Showing {(page - 1) * PAGE_SIZE + 1}-{Math.min(page * PAGE_SIZE, totalCount)} of {totalCount}
            </span>
            <div className="flex gap-2">
              <Button variant="outline" disabled={!hasPrev} onClick={() => setPage((p) => Math.max(1, p - 1))}>Previous</Button>
              <Button variant="outline" disabled={!hasNext} onClick={() => setPage((p) => p + 1)}>Next</Button>
            </div>
          </div>
        </>
      )}
      {error ? <p className="text-sm text-rose-400">{error}</p> : null}
    </div>
  );
}

function CenteredSpinner() {
  return (
    <div className="flex h-full items-center justify-center">
      <Spinner className="h-6 w-6 text-[#00d4ff]" />
    </div>
  );
}

const tooltipStyle = {
  background: 'rgba(15, 23, 42, 0.95)',
  border: '1px solid #334155',
  borderRadius: '8px',
  color: '#f1f5f9',
} as const;
