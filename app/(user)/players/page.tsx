'use client';

import { useCallback, useEffect, useMemo, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  Activity,
  BarChart3,
  Clock,
  Flame,
  Globe,
  Search,
  Shield,
  Swords,
  TrendingUp,
  Trophy,
  UserX,
  Users,
  Zap,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  getAdvancedPlayerAnalytics,
  getPlayerDashboard,
  getPlayers,
  type Player,
  type PlayerDashboard,
} from '@/lib/api-service';
import { Spinner } from '@/components/ui/spinner';
import type { AdvancedPlayerAnalytics, ScatterDataPoint } from '@/lib/api-service';

const PAGE_SIZE = 12;
const SEARCH_DEBOUNCE_MS = 180;

const tooltipStyle = {
  contentStyle: {
    background: 'rgba(15, 23, 42, 0.95)',
    border: '1px solid #334155',
    borderRadius: '8px',
    color: '#f1f5f9',
    backdropFilter: 'blur(8px)' as const,
    fontSize: '13px',
  },
  labelStyle: { color: '#f1f5f9' },
  itemStyle: { color: '#f1f5f9' },
  cursor: { fill: 'rgba(0, 212, 255, 0.05)' },
};

const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.06 } },
};

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3 } },
};

function useDebouncedValue<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

function flag(code: string): string {
  if (!code || code.length !== 2) return '🏴';
  return String.fromCodePoint(
    ...[...code.toUpperCase()].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65)
  );
}

function linkForLeaderName(name: string) {
  return `/players?search=${encodeURIComponent(name)}`;
}

function hrefForScatterPoint(d: ScatterDataPoint): string {
  return d.playerId && d.playerId > 0 ? `/players/${d.playerId}` : linkForLeaderName(d.name);
}

const formatRelativeTime = (dateStr: string | null | undefined): string => {
  if (!dateStr) return 'Never';
  const diff = Date.now() - new Date(dateStr).getTime();
  const h = Math.floor(diff / 3_600_000);
  if (h < 1) return 'Just now';
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d ago`;
  return new Date(dateStr).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
};

const PlayerAvatar = ({ photo, name, size = 32 }: { photo?: string; name?: string; size?: number }) => {
  const [err, setErr] = useState(false);
  const initials = (name ?? '??')
    .split(/[\s_-]/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  if (photo && !err) {
    return (
      <img
        src={photo}
        alt={name}
        width={size}
        height={size}
        className="flex-shrink-0 rounded-full border border-slate-600/50 object-cover"
        onError={() => setErr(true)}
      />
    );
  }
  return (
    <div
      className="flex flex-shrink-0 items-center justify-center rounded-full border border-[#a855f7]/30 bg-gradient-to-br from-[#a855f7]/30 to-[#3b82f6]/30 font-bold text-white"
      style={{ width: size, height: size, fontSize: size * 0.33 }}
    >
      {initials}
    </div>
  );
};

type SortBy = 'nickname' | 'gpm' | 'kda' | 'wins' | 'activity';

export default function PlayersPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, SEARCH_DEBOUNCE_MS);
  const [country, setCountry] = useState('');
  const [sortBy, setSortBy] = useState<SortBy>('nickname');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [players, setPlayers] = useState<Player[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [hubLoading, setHubLoading] = useState(true);
  const [dashboard, setDashboard] = useState<PlayerDashboard | null>(null);
  const [globalAnalytics, setGlobalAnalytics] = useState<AdvancedPlayerAnalytics | null>(null);
  const [hubError, setHubError] = useState<string | null>(null);

  useEffect(() => {
    const s = searchParams.get('search');
    if (s) setSearch(s);
    const co = searchParams.get('country');
    if (co) setCountry(co);
  }, [searchParams]);

  useEffect(() => {
    let c = false;
    setHubLoading(true);
    void Promise.all([getPlayerDashboard(), getAdvancedPlayerAnalytics()]).then(([d, g]) => {
      if (c) return;
      if (d.success && d.data) setDashboard(d.data);
      if (!d.success) setHubError((e) => e ?? d.error ?? 'Dashboard failed to load');
      if (g.success && g.data) {
        setGlobalAnalytics(g.data);
        setHubError(null);
      } else if (!g.success) {
        setHubError(g.error ?? 'Global analytics failed to load');
      }
      setHubLoading(false);
    });
    return () => {
      c = true;
    };
  }, []);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, country, sortBy]);

  useEffect(() => {
    let c = false;
    (async () => {
      setIsLoading(true);
      setListError(null);
      const sortParam =
        sortBy === 'nickname'
          ? 'nickname'
          : sortBy === 'gpm'
            ? 'gpm'
            : sortBy === 'kda'
              ? 'kda'
              : sortBy === 'wins'
                ? 'wins'
                : 'activity';
      const res = await getPlayers({
        page,
        pageSize: PAGE_SIZE,
        search: debouncedSearch.trim() || undefined,
        country: country || undefined,
        sortBy: sortParam,
      });
      if (c) return;
      setIsLoading(false);
      if (!res.success || !res.data) {
        setListError(res.error ?? 'Failed to load players');
        setPlayers([]);
        setTotal(0);
        return;
      }
      setPlayers(res.data.items);
      setTotal(res.data.totalCount);
    })();
    return () => {
      c = true;
    };
  }, [page, debouncedSearch, country, sortBy]);

  const topGpm = dashboard?.topGpm ?? [];
  const topKda = dashboard?.topKda ?? [];
  const countryDistribution = dashboard?.countryDistribution ?? [];
  const roleDistribution = dashboard?.roleDistribution ?? [];
  const activityTrend = dashboard?.activityTrend ?? [];
  const scatter = globalAnalytics?.scatterData ?? [];
  const summary = dashboard?.summary;

  const totalPlayers = summary?.totalPlayers ?? dashboard?.totalPlayers ?? 0;
  const withTeam = summary?.withTeam ?? 0;
  const withoutTeam = summary?.withoutTeam ?? 0;
  const countriesCount = summary?.countriesCount ?? 0;

  const outliers = globalAnalytics?.outliers;
  const outlierCards = useMemo(
    () => [
      {
        icon: Zap,
        color: '#00d4ff',
        label: 'GPM King',
        name: outliers?.greediest?.name,
        value: `${Number(outliers?.greediest?.value ?? 0).toFixed(0)} GPM`,
        sub: `${outliers?.greediest?.count ?? outliers?.greediest?.matches ?? 0} games`,
        playerId: outliers?.greediest?.playerId,
      },
      {
        icon: Swords,
        color: '#fbbf24',
        label: 'KDA Legend',
        name: (outliers?.highestKda ?? outliers?.survivor)?.name,
        value: `${Number((outliers?.highestKda ?? outliers?.survivor)?.value ?? 0).toFixed(1)} KDA`,
        sub: `${(outliers?.highestKda ?? outliers?.survivor)?.count ?? (outliers?.highestKda ?? outliers?.survivor)?.matches ?? 0} games`,
        playerId: (outliers?.highestKda ?? outliers?.survivor)?.playerId,
      },
      {
        icon: Flame,
        color: '#f97316',
        label: 'Most Active',
        name: outliers?.mostMatches?.name,
        value: `${Number(outliers?.mostMatches?.value ?? 0).toFixed(0)} games`,
        sub: 'total matches',
        playerId: outliers?.mostMatches?.playerId,
      },
    ],
    [outliers]
  );

  const bestDay = useMemo(() => {
    if (activityTrend.length === 0) return null;
    return activityTrend.reduce(
      (best, p) => (p.uniquePlayers > (best?.uniquePlayers ?? 0) ? p : best),
      activityTrend[0]
    );
  }, [activityTrend]);

  const onCardClick = useCallback(
    (playerId: number) => {
      router.push(`/players/${playerId}`, { scroll: false });
    },
    [router]
  );

  const onScatterPointClick = useCallback(
    (point: { payload?: ScatterDataPoint } & Partial<ScatterDataPoint>) => {
      const d = point.payload ?? (point as ScatterDataPoint);
      if (!d?.name) return;
      router.push(hrefForScatterPoint(d), { scroll: false });
    },
    [router]
  );

  if (hubLoading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center text-slate-500">
        <div className="text-center">
          <Spinner className="mx-auto h-10 w-10 text-[#00d4ff]" />
          <p className="mt-2 text-sm">Loading hub analytics…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen text-slate-100" style={{ background: '#0f172a' }}>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-8">
          <div className="mb-2 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#a855f7]/20 bg-[#a855f7]/10 shadow-[0_0_15px_rgba(168,85,247,0.15)]">
              <Users className="h-5 w-5 text-[#a855f7]" />
            </div>
            <h1 className="text-3xl font-bold text-white">
              Players <span className="text-[#00d4ff]">Hub</span>
            </h1>
          </div>
          <p className="text-sm text-slate-400">Discover and analyze professional Dota 2 players</p>
        </div>

        <nav
          className="mb-6 flex flex-wrap gap-2 text-sm"
          aria-label="Quick links"
        >
          {(
            [
              { href: '/tournaments', label: 'Tournaments' },
              { href: '/teams', label: 'Teams' },
              { href: '/matches', label: 'Matches' },
            ] as const
          ).map((item) => (
            <Link
              key={item.href}
              href={item.href}
              scroll={false}
              className="rounded-lg border border-slate-700 bg-slate-800/50 px-3 py-1.5 text-slate-300 transition-colors hover:border-[#00d4ff]/40 hover:text-[#00d4ff]"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {hubError ? (
          <p className="mb-4 text-sm text-amber-400" role="status">
            {hubError}
          </p>
        ) : null}

        <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            { icon: Users, color: '#a855f7', value: totalPlayers, label: 'Total Players' },
            { icon: Shield, color: '#10b981', value: withTeam, label: 'In a Team' },
            { icon: UserX, color: '#94a3b8', value: withoutTeam, label: 'Free Agents' },
            { icon: Globe, color: '#00d4ff', value: countriesCount, label: 'Countries' },
          ].map((row) => {
            const Icon = row.icon;
            return (
              <div
                key={row.label}
                className="flex items-center gap-4 rounded-xl border border-slate-700 bg-slate-800/50 p-4 backdrop-blur-sm transition-all duration-300"
                style={{ boxShadow: `inset 0 0 0 1px transparent` }}
              >
                <div
                  className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg border"
                  style={{
                    backgroundColor: `${row.color}10`,
                    borderColor: `${row.color}30`,
                  }}
                >
                  <Icon className="h-5 w-5" style={{ color: row.color }} />
                </div>
                <div>
                  <div className="font-mono text-2xl font-bold text-white">{row.value}</div>
                  <div className="mt-0.5 text-xs text-slate-400">{row.label}</div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mb-8 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <div className="rounded-xl border border-slate-700 bg-slate-800/50 p-4 backdrop-blur-sm">
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-white">
                  <Activity className="h-4 w-4 text-[#00d4ff]" />
                  <span className="font-semibold">Daily Active Players</span>
                </div>
                {bestDay && (
                  <span className="rounded-full border border-[#00d4ff]/20 bg-[#00d4ff]/10 px-2 py-0.5 text-xs text-[#00d4ff]">
                    Max: {bestDay.date} — {bestDay.uniquePlayers} players
                  </span>
                )}
              </div>
              <p className="mb-3 text-xs text-slate-500">Unique players in matches — last 14 days</p>
              <div className="h-[220px] w-full">
                {activityTrend.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-sm text-slate-500">No data</div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={activityTrend} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                      <defs>
                        <filter id="glowCyan">
                          <feGaussianBlur stdDeviation="3" result="coloredBlur" />
                          <feMerge>
                            <feMergeNode in="coloredBlur" />
                            <feMergeNode in="SourceGraphic" />
                          </feMerge>
                        </filter>
                        <linearGradient id="gradCyan" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#00d4ff" stopOpacity={0.25} />
                          <stop offset="95%" stopColor="#00d4ff" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                      <XAxis
                        dataKey="date"
                        stroke="#334155"
                        tick={{ fill: '#94a3b8', fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        stroke="#334155"
                        tick={{ fill: '#94a3b8', fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        {...tooltipStyle}
                        formatter={(v) => [`${v} players`, 'Active']}
                        labelStyle={{ color: '#f1f5f9' }}
                      />
                      <Area
                        type="monotone"
                        dataKey="uniquePlayers"
                        stroke="#00d4ff"
                        strokeWidth={2}
                        fill="url(#gradCyan)"
                        dot={{ fill: '#00d4ff', r: 3 }}
                        isAnimationActive
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-1">
            <div className="h-full rounded-xl border border-slate-700 bg-slate-800/50 p-4 backdrop-blur-sm">
              <div className="mb-2 flex items-center gap-2 text-sm text-white">
                <Globe className="h-4 w-4 text-[#00d4ff]" />
                <span className="font-semibold">Player Origins</span>
              </div>
              <div className="relative h-[200px]">
                {countryDistribution.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-sm text-slate-500">No data</div>
                ) : (
                  <div className="relative h-full w-full">
                    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center">
                      <div className="text-2xl font-mono font-bold text-white">{totalPlayers}</div>
                      <div className="text-xs text-slate-500">players</div>
                    </div>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Tooltip
                          {...tooltipStyle}
                          labelStyle={{ color: '#f1f5f9' }}
                          itemStyle={{ color: '#f1f5f9' }}
                        />
                        <Pie
                          data={countryDistribution.map((c) => ({
                            name: c.countryCode,
                            value: c.count,
                          }))}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={50}
                          outerRadius={80}
                          paddingAngle={2}
                        >
                          {countryDistribution.map((_, i) => {
                            const colors = [
                              '#00d4ff',
                              '#a855f7',
                              '#10b981',
                              '#fbbf24',
                              '#ef4444',
                              '#f97316',
                              '#3b82f6',
                              '#22c55e',
                            ];
                            return <Cell key={i} fill={colors[i % colors.length]} />;
                          })}
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
              <div className="mt-3 space-y-1">
                {countryDistribution.slice(0, 5).map((c, i) => (
                  <Link
                    key={c.countryCode + i}
                    href={`/players?country=${encodeURIComponent(c.countryCode)}`}
                    className="flex items-center gap-2 rounded py-0.5 text-xs text-slate-400 transition-colors hover:bg-slate-700/30 hover:text-slate-200"
                    scroll={false}
                  >
                    <span>{flag(c.countryCode)}</span>
                    <span className="text-slate-300">{c.countryCode}</span>
                    <span className="ml-auto font-mono text-slate-400">{c.count}</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="mb-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="rounded-xl border border-slate-700 bg-slate-800/50 p-4 backdrop-blur-sm">
            <div className="mb-2 flex items-center gap-2 text-sm text-white">
              <TrendingUp className="h-4 w-4 text-[#00d4ff]" />
              <span className="font-semibold">GPM Kings</span>
            </div>
            <p className="mb-3 text-xs text-slate-500">Avg gold per minute · min 5 games</p>
            {topGpm.slice(0, 5).map((gpmEntry, i) => (
              <div
                key={`gpm-${gpmEntry.name}`}
                className="flex items-center gap-3 border-b border-slate-700/30 py-2 last:border-0"
              >
                <div
                  className={`flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    i === 0
                      ? 'border border-amber-500/30 bg-amber-500/20 text-amber-400'
                      : i === 1
                        ? 'border border-slate-500/30 bg-slate-500/20 text-slate-300'
                        : i === 2
                          ? 'border border-orange-800/30 bg-orange-900/20 text-orange-400'
                          : 'border border-slate-600/30 bg-slate-700/50 text-slate-500'
                  }`}
                >
                  {i + 1}
                </div>
                {gpmEntry.playerId && gpmEntry.playerId > 0 ? (
                  <Link
                    href={`/players/${gpmEntry.playerId}`}
                    className="min-w-0 flex-1 truncate text-sm text-slate-200 transition-colors hover:text-[#00d4ff]"
                    scroll={false}
                  >
                    {gpmEntry.name}
                  </Link>
                ) : (
                  <Link
                    href={linkForLeaderName(gpmEntry.name)}
                    className="min-w-0 flex-1 truncate text-sm text-slate-200 transition-colors hover:text-[#00d4ff]"
                    scroll={false}
                  >
                    {gpmEntry.name}
                  </Link>
                )}
                <span className="font-mono text-sm font-bold text-[#00d4ff]">{gpmEntry.avgGpm.toFixed(0)}</span>
                <span className="text-xs text-slate-600">GPM</span>
                <span className="text-xs text-slate-600">{gpmEntry.matches}g</span>
              </div>
            ))}
            {topGpm.length === 0 && <p className="py-6 text-center text-sm text-slate-500">No data</p>}
          </div>

          <div className="rounded-xl border border-slate-700 bg-slate-800/50 p-4 backdrop-blur-sm">
            <div className="mb-2 flex items-center gap-2 text-sm text-white">
              <Swords className="h-4 w-4 text-[#fbbf24]" />
              <span className="font-semibold">KDA Elite</span>
            </div>
            <p className="mb-3 text-xs text-slate-500">KDA leaders</p>
            {topKda.slice(0, 5).map((kdaEntry, i) => (
              <div
                key={`kda-${kdaEntry.name}`}
                className="flex items-center gap-3 border-b border-slate-700/30 py-2 last:border-0"
              >
                <div
                  className={`flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    i === 0
                      ? 'border border-amber-500/30 bg-amber-500/20 text-amber-400'
                      : i === 1
                        ? 'border border-slate-500/30 bg-slate-500/20 text-slate-300'
                        : i === 2
                          ? 'border border-orange-800/30 bg-orange-900/20 text-orange-400'
                          : 'border border-slate-600/30 bg-slate-700/50 text-slate-500'
                  }`}
                >
                  {i + 1}
                </div>
                {kdaEntry.playerId && kdaEntry.playerId > 0 ? (
                  <Link
                    href={`/players/${kdaEntry.playerId}`}
                    className="min-w-0 flex-1 truncate text-sm text-slate-200 transition-colors hover:text-[#fbbf24]"
                    scroll={false}
                  >
                    {kdaEntry.name}
                  </Link>
                ) : (
                  <Link
                    href={linkForLeaderName(kdaEntry.name)}
                    className="min-w-0 flex-1 truncate text-sm text-slate-200 transition-colors hover:text-[#fbbf24]"
                    scroll={false}
                  >
                    {kdaEntry.name}
                  </Link>
                )}
                <span
                  className={`font-mono text-sm font-bold ${
                    kdaEntry.kda >= 5 ? 'text-[#fbbf24]' : kdaEntry.kda >= 3 ? 'text-[#10b981]' : 'text-slate-300'
                  }`}
                >
                  {kdaEntry.kda.toFixed(2)} KDA
                </span>
                <span className="text-xs text-slate-600">{kdaEntry.matches}g</span>
              </div>
            ))}
            {topKda.length === 0 && <p className="py-6 text-center text-sm text-slate-500">No data</p>}
          </div>

          <div className="rounded-xl border border-slate-700 bg-slate-800/50 p-4 backdrop-blur-sm">
            <div className="mb-3 flex items-center gap-2 text-sm text-white">
              <Trophy className="h-4 w-4 text-amber-400" />
              <span className="font-semibold">Record Holders</span>
            </div>
            {outlierCards.map((card) => {
              const CIcon = card.icon;
              const to =
                card.playerId && card.playerId > 0
                  ? `/players/${card.playerId}`
                  : card.name
                    ? linkForLeaderName(card.name)
                    : '/players';
              return (
                <Link
                  key={card.label}
                  href={to}
                  className="mb-2 block last:mb-0 rounded-lg border border-slate-700/50 bg-slate-900/50 p-3 transition-all hover:border-[#00d4ff]/25 hover:opacity-100"
                  style={{ borderColor: `${card.color}25` } as CSSProperties}
                  scroll={false}
                >
                  <div className="mb-1 flex items-center gap-2">
                    <CIcon className="h-3.5 w-3.5" style={{ color: card.color }} />
                    <span className="text-xs text-slate-500">{card.label}</span>
                  </div>
                  <div className="truncate text-sm font-semibold text-white">{card.name ?? '—'}</div>
                  <div className="font-mono text-sm font-bold" style={{ color: card.color }}>
                    {card.value}
                  </div>
                  <div className="text-xs text-slate-600">{card.sub}</div>
                </Link>
              );
            })}
          </div>
        </div>

        <div className="mb-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="lg:col-span-1">
            <div className="rounded-xl border border-slate-700 bg-slate-800/50 p-4 backdrop-blur-sm">
              <div className="mb-2 flex items-center gap-2 text-sm text-white">
                <Shield className="h-4 w-4 text-[#00d4ff]" />
                <span className="font-semibold">Hero Role Distribution</span>
              </div>
              <div className="h-[220px]">
                {roleDistribution.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-sm text-slate-500">No data</div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart layout="vertical" data={roleDistribution} margin={{ top: 4, right: 8, left: 4, bottom: 0 }}>
                      <XAxis
                        type="number"
                        tick={{ fill: '#94a3b8', fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                        stroke="#334155"
                      />
                      <YAxis
                        type="category"
                        dataKey="name"
                        width={88}
                        tick={{ fill: '#94a3b8', fontSize: 10 }}
                        axisLine={false}
                        tickLine={false}
                        stroke="#334155"
                      />
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={true} />
                      <Tooltip
                        {...tooltipStyle}
                        formatter={(v) => [`${v} picks`, 'Count']}
                        labelStyle={{ color: '#f1f5f9' }}
                        itemStyle={{ color: '#f1f5f9' }}
                      />
                      <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                        {roleDistribution.map((entry, i) => {
                          const roleColors: Record<string, string> = {
                            Carry: '#f97316',
                            Mid: '#a855f7',
                            Offlane: '#22c55e',
                            Support: '#00d4ff',
                            'Hard Support': '#3b82f6',
                            Jungler: '#fbbf24',
                            Pusher: '#ef4444',
                            Initiator: '#94a3b8',
                          };
                          return (
                            <Cell key={i} fill={roleColors[entry.name] ?? '#334155'} />
                          );
                        })}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>
          <div className="lg:col-span-2">
            <div className="h-full rounded-xl border border-slate-700 bg-slate-800/50 p-4 backdrop-blur-sm">
              <div className="mb-2 flex items-center gap-2 text-sm text-white">
                <BarChart3 className="h-4 w-4 text-[#00d4ff]" />
                <span className="font-semibold">Player Performance Map</span>
              </div>
              <p className="mb-3 text-xs text-slate-500">
                Click a dot to open the player. List search below is the full database, separate from this map
                sample.
              </p>
              {scatter.length === 0 ? (
                <div className="flex min-h-[200px] items-center justify-center text-sm text-slate-500">No data</div>
              ) : (
                <div className="h-[280px] w-full min-h-0">
                  <ResponsiveContainer width="100%" height="100%">
                      <ScatterChart margin={{ top: 8, right: 12, bottom: 8, left: 4 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                        <XAxis
                          dataKey="gpm"
                          name="Avg GPM"
                          type="number"
                          domain={['auto', 'auto']}
                          label={{
                            value: 'Avg GPM',
                            position: 'insideBottom',
                            offset: -10,
                            fill: '#64748b',
                            fontSize: 10,
                          }}
                          tick={{ fill: '#94a3b8', fontSize: 10 }}
                          axisLine={false}
                          tickLine={false}
                          stroke="#334155"
                        />
                        <YAxis
                          dataKey="kda"
                          name="KDA"
                          type="number"
                          domain={['auto', 'auto']}
                          label={{
                            value: 'KDA',
                            angle: -90,
                            position: 'insideLeft',
                            fill: '#64748b',
                            fontSize: 10,
                          }}
                          tick={{ fill: '#94a3b8', fontSize: 10 }}
                          axisLine={false}
                          tickLine={false}
                          stroke="#334155"
                        />
                        <Tooltip
                          {...tooltipStyle}
                          content={({ payload }) => {
                            if (!payload?.length) return null;
                            const d = payload[0].payload as ScatterDataPoint;
                            const href = hrefForScatterPoint(d);
                            return (
                              <div
                                className="rounded-lg border p-2 text-xs"
                                style={tooltipStyle.contentStyle}
                              >
                                <div className="mb-1 font-semibold text-white">{d.name}</div>
                                <div className="text-[#00d4ff]">GPM: {d.gpm}</div>
                                <div className="text-[#fbbf24]">KDA: {d.kda}</div>
                                <div className="text-slate-500">{d.matches} games</div>
                                <Link
                                  href={href}
                                  scroll={false}
                                  className="mt-2 block text-center text-xs font-medium text-[#00d4ff] underline decoration-[#00d4ff]/40 hover:decoration-[#00d4ff]"
                                >
                                  Open profile
                                </Link>
                              </div>
                            );
                          }}
                          labelStyle={{ color: '#f1f5f9' }}
                          itemStyle={{ color: '#f1f5f9' }}
                          cursor={tooltipStyle.cursor}
                        />
                        <Scatter
                          name="Players"
                          data={scatter}
                          fill="#00d4ff"
                          fillOpacity={0.55}
                          r={5}
                          isAnimationActive={false}
                          className="cursor-pointer [&_.recharts-scatter-symbol]:cursor-pointer"
                          onClick={onScatterPointClick}
                        />
                      </ScatterChart>
                    </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="mb-6 flex flex-wrap items-center gap-3">
          <div className="relative min-w-[200px] flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search player nickname…"
              className="w-full rounded-lg border border-slate-700 bg-slate-800/50 py-2.5 pl-10 pr-4 text-sm text-white transition-all placeholder-slate-500 focus:border-[#00d4ff]/50 focus:shadow-[0_0_0_1px_rgba(0,212,255,0.2)] focus:outline-none"
            />
          </div>
          <select
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            className="cursor-pointer rounded-lg border border-slate-700 bg-slate-800/50 px-3 py-2.5 text-sm text-slate-300 outline-none focus:border-[#00d4ff]/50"
          >
            <option value="">All Countries</option>
            {countryDistribution.map((c) => (
              <option key={c.countryCode} value={c.countryCode}>
                {flag(c.countryCode)} {c.countryCode}
              </option>
            ))}
          </select>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { label: 'Name', value: 'nickname' },
                { label: 'Top GPM', value: 'gpm' },
                { label: 'Top KDA', value: 'kda' },
                { label: 'Win Rate', value: 'wins' },
                { label: 'Activity', value: 'activity' },
              ] as { label: string; value: SortBy }[]
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setSortBy(opt.value)}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-all ${
                  sortBy === opt.value
                    ? 'border-[#00d4ff]/50 bg-[#00d4ff]/20 text-[#00d4ff] shadow-[0_0_10px_rgba(0,212,255,0.2)]'
                    : 'border-slate-700 bg-slate-800/50 text-slate-400 hover:border-slate-500'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <span className="ml-auto font-mono text-sm text-slate-500">{total} players</span>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-48 animate-pulse rounded-xl border border-slate-700/50 bg-slate-700/30"
              />
            ))}
          </div>
        ) : listError ? (
          <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
            {listError}
          </div>
        ) : (
          <motion.div
            className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            {players.map((player) => {
              const wr = player.winRate != null && !Number.isNaN(player.winRate) ? player.winRate : 0;
              return (
                <motion.div
                  key={player.id}
                  role="button"
                  tabIndex={0}
                  variants={cardVariants}
                  onClick={() => onCardClick(player.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onCardClick(player.id);
                    }
                  }}
                  className="group relative cursor-pointer overflow-hidden rounded-xl border border-slate-700 bg-slate-800/50 p-5 backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-[#00d4ff]/30 hover:shadow-[0_0_20px_rgba(0,212,255,0.08)]"
                >
                  <div
                    className={`absolute right-3 top-3 rounded-full border px-2 py-0.5 text-xs font-mono font-bold ${
                      wr >= 60
                        ? 'border-emerald-500/30 bg-emerald-500/20 text-emerald-400'
                        : wr >= 50
                          ? 'border-[#00d4ff]/20 bg-[#00d4ff]/10 text-[#00d4ff]'
                          : wr >= 40
                            ? 'border-amber-500/30 bg-amber-500/20 text-amber-400'
                            : 'border-rose-500/30 bg-rose-500/20 text-rose-400'
                    }`}
                  >
                    {wr > 0 ? wr.toFixed(0) : '0'}% WR
                  </div>
                  <div className="mb-4 flex items-center gap-3">
                    <PlayerAvatar photo={player.avatar} name={player.nickname} size={44} />
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-semibold text-white transition-colors group-hover:text-[#00d4ff]">
                          {player.nickname}
                        </h3>
                        {player.countryCode ? (
                          <span className="text-base">{flag(player.countryCode)}</span>
                        ) : null}
                      </div>
                      {player.teamName ? (
                        <span className="text-xs text-slate-400">{player.teamName}</span>
                      ) : (
                        <span className="text-xs italic text-slate-600">Free Agent</span>
                      )}
                    </div>
                  </div>
                  <div className="mb-4 grid grid-cols-3 gap-2">
                    {(
                      [
                        { label: 'Avg GPM', value: player.avgGpm, color: '#00d4ff' },
                        { label: 'KDA', value: player.avgKda, color: '#fbbf24' },
                        { label: 'Games', value: player.totalMatches, color: '#94a3b8' },
                      ] as const
                    ).map((stat) => (
                      <div
                        key={stat.label}
                        className="rounded-lg border border-slate-700/50 bg-slate-900/50 p-2.5 text-center"
                      >
                        <div className="font-mono text-sm font-bold" style={{ color: stat.color }}>
                          {typeof stat.value === 'number' && stat.label === 'KDA'
                            ? stat.value.toFixed(2)
                            : stat.value}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-600">{stat.label}</div>
                      </div>
                    ))}
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="text-slate-600">Win Rate</span>
                    </div>
                    <div className="h-1 overflow-hidden rounded-full bg-slate-700">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ${
                          wr >= 60
                            ? 'bg-gradient-to-r from-[#10b981] to-[#059669]'
                            : wr >= 50
                              ? 'bg-gradient-to-r from-[#00d4ff] to-[#0ea5e9]'
                              : wr >= 40
                                ? 'bg-gradient-to-r from-[#fbbf24] to-[#f59e0b]'
                                : 'bg-gradient-to-r from-[#ef4444] to-[#dc2626]'
                        }`}
                        style={{ width: `${Math.min(100, wr)}%` }}
                      />
                    </div>
                  </div>
                  <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-600">
                    <Clock className="h-3 w-3" />
                    <span>{formatRelativeTime(player.lastMatchDate)}</span>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        )}

        <div className="mt-8 flex items-center justify-between">
          <span className="text-sm text-slate-500">
            Page {page} of {Math.max(1, Math.ceil(total / PAGE_SIZE))} · {total} players
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1 || isLoading}
              className="rounded-lg border border-slate-700 bg-slate-800/50 px-4 py-2 text-sm text-slate-300 transition-all hover:border-[#00d4ff]/50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              ← Prev
            </button>
            <button
              type="button"
              onClick={() => setPage((p) => p + 1)}
              disabled={isLoading || page * PAGE_SIZE >= total}
              className="rounded-lg border border-slate-700 bg-slate-800/50 px-4 py-2 text-sm text-slate-300 transition-all hover:border-[#00d4ff]/50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
