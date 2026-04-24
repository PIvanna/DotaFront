'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  Activity,
  BarChart3,
  ChevronDown,
  Clock,
  Flame,
  Search,
  Star,
  Swords,
  TrendingUp,
  Trophy,
  Users,
} from 'lucide-react';
import {
  apiService,
  getTeams,
  type Team,
} from '@/lib/api-service';
import { Spinner } from '@/components/ui/spinner';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const PAGE_SIZE = 12;
const SEARCH_DEBOUNCE_MS = 300;

function useDebouncedValue<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

type SortBy = 'rating' | 'wins' | 'recent';

type TeamDashboardSummary = {
  totalTeams: number;
  recentlyActiveCount: number;
  globalAvgWinRate: number;
  totalRecordedGames: number;
};

type TeamDashboardRow = {
  teamId: number;
  teamName: string;
  acronym: string;
  logoPath?: string;
  currentRank: number;
  wins: number;
  losses: number;
  totalGames: number;
  winRate: number;
};

type TeamDashboardData = {
  summary: TeamDashboardSummary;
  top10: TeamDashboardRow[];
  winRateDistribution: Array<{ range: string; count: number }>;
  tierBreakdown: Array<{ name: string; value: number; color: string }>;
  mostActiveTeams: Array<{ name: string; logo?: string; games: number }>;
};

const tooltipStyle = {
  contentStyle: {
    background: 'rgba(15, 23, 42, 0.95)',
    border: '1px solid #334155',
    borderRadius: '8px',
    color: '#f1f5f9',
    backdropFilter: 'blur(8px)',
    fontSize: '13px',
  },
  labelStyle: { color: '#f1f5f9', fontWeight: 500 },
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

const rankColor = (idx: number) => {
  if (idx === 0) return '#fbbf24';
  if (idx === 1) return '#94a3b8';
  if (idx === 2) return '#cd7f32';
  return '#64748b';
};

const wrBucketColors = ['#ef4444', '#f97316', '#fbbf24', '#10b981', '#059669', '#fbbf24'];

function parseDashboardTeam(row: Record<string, unknown>): TeamDashboardRow {
  return {
    teamId: Number(row.teamId ?? row.TeamId ?? 0) || 0,
    teamName: String(row.teamName ?? row.TeamName ?? 'Unknown'),
    acronym: String(row.acronym ?? row.Acronym ?? '—'),
    logoPath: String(row.logoPath ?? row.LogoPath ?? row.logoPpath ?? row.LogoPpath ?? '').trim() || undefined,
    currentRank: Number(row.currentRank ?? row.CurrentRank ?? 0) || 0,
    wins: Number(row.wins ?? row.Wins ?? 0) || 0,
    losses: Number(row.losses ?? row.Losses ?? 0) || 0,
    totalGames: Number(row.totalGames ?? row.TotalGames ?? 0) || 0,
    winRate: Number(row.winRate ?? row.WinRate ?? 0) || 0,
  };
}

function parseTeamDashboard(raw: unknown): TeamDashboardData {
  const root = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const summaryRaw = ((root.summary ?? root.Summary ?? {}) as Record<string, unknown>);
  const top10Raw = Array.isArray(root.top10) ? root.top10 : Array.isArray(root.Top10) ? root.Top10 : [];
  const distRaw = Array.isArray(root.winRateDistribution)
    ? root.winRateDistribution
    : Array.isArray(root.WinRateDistribution)
      ? root.WinRateDistribution
      : [];
  const tierRaw = Array.isArray(root.tierBreakdown)
    ? root.tierBreakdown
    : Array.isArray(root.TierBreakdown)
      ? root.TierBreakdown
      : [];
  const activeRaw = Array.isArray(root.mostActiveTeams)
    ? root.mostActiveTeams
    : Array.isArray(root.MostActiveTeams)
      ? root.MostActiveTeams
      : [];

  return {
    summary: {
      totalTeams: Number(summaryRaw.totalTeams ?? summaryRaw.TotalTeams ?? 0) || 0,
      recentlyActiveCount:
        Number(summaryRaw.recentlyActiveCount ?? summaryRaw.RecentlyActiveCount ?? 0) || 0,
      globalAvgWinRate: Number(summaryRaw.globalAvgWinRate ?? summaryRaw.GlobalAvgWinRate ?? 0) || 0,
      totalRecordedGames:
        Number(summaryRaw.totalRecordedGames ?? summaryRaw.TotalRecordedGames ?? 0) || 0,
    },
    top10: (top10Raw as Record<string, unknown>[]).map(parseDashboardTeam),
    winRateDistribution: (distRaw as Record<string, unknown>[]).map((r) => ({
      range: String(r.range ?? r.Range ?? 'N/A'),
      count: Number(r.count ?? r.Count ?? 0) || 0,
    })),
    tierBreakdown: (tierRaw as Record<string, unknown>[]).map((r) => ({
      name: String(r.name ?? r.Name ?? 'Unknown'),
      value: Number(r.value ?? r.Value ?? 0) || 0,
      color: String(r.color ?? r.Color ?? '#00d4ff'),
    })),
    mostActiveTeams: (activeRaw as Record<string, unknown>[]).map((r) => ({
      name: String(r.name ?? r.Name ?? 'Unknown'),
      logo: String(r.logo ?? r.Logo ?? '').trim() || undefined,
      games: Number(r.games ?? r.Games ?? 0) || 0,
    })),
  };
}

const TeamAvatar = ({ logo, name, size = 32 }: { logo?: string; name?: string; size?: number }) => {
  const [imgError, setImgError] = useState(false);
  const initials = (name ?? '??')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const colors = ['bg-cyan-500/20', 'bg-purple-500/20', 'bg-emerald-500/20', 'bg-amber-500/20'];
  const bg = colors[(name?.charCodeAt(0) ?? 0) % colors.length];

  if (logo && !imgError) {
    return (
      <img
        src={logo}
        alt={name}
        width={size}
        height={size}
        className="rounded-full object-cover border border-slate-600/50 flex-shrink-0"
        onError={() => setImgError(true)}
      />
    );
  }
  return (
    <div
      className={`rounded-full ${bg} border border-slate-600/50 flex items-center justify-center text-white font-bold flex-shrink-0`}
      style={{ width: size, height: size, fontSize: size * 0.35 }}
    >
      {initials}
    </div>
  );
};

const MiniDonut = ({ value, size = 48 }: { value: number; size?: number }) => {
  const r = size / 2 - 4;
  const circ = 2 * Math.PI * r;
  const fill = (Math.max(0, Math.min(100, value)) / 100) * circ;
  const color = value >= 60 ? '#10b981' : value >= 50 ? '#00d4ff' : value >= 40 ? '#fbbf24' : '#ef4444';

  return (
    <svg width={size} height={size} className="flex-shrink-0 -rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#334155" strokeWidth={4} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={4}
        strokeDasharray={`${fill} ${circ}`}
        strokeLinecap="round"
        style={{ transition: 'stroke-dasharray 0.7s ease' }}
      />
    </svg>
  );
};

const formatRelativeTime = (dateStr: string | null | undefined): string => {
  if (!dateStr) return 'Never';
  const diff = Date.now() - new Date(dateStr).getTime();
  const h = Math.floor(diff / 3_600_000);
  if (h < 1) return 'Just now';
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d} day${d > 1 ? 's' : ''} ago`;
  if (d < 30) {
    const w = Math.floor(d / 7);
    return `${w} week${w > 1 ? 's' : ''} ago`;
  }
  return new Date(dateStr).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};

function TeamsExplorerContent() {
  const router = useRouter();

  const [page, setPage] = useState<number>(1);
  const [sortBy, setSortBy] = useState<SortBy>('rating');
  const [minRank, setMinRank] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search.trim(), SEARCH_DEBOUNCE_MS);

  const [items, setItems] = useState<Team[]>([]);
  const [total, setTotal] = useState(0);
  const [dashboard, setDashboard] = useState<TeamDashboardData | null>(null);
  const [isLoadingList, setIsLoadingList] = useState(true);
  const [isLoadingDashboard, setIsLoadingDashboard] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [dashError, setDashError] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setPage(1), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    let disposed = false;
    setIsLoadingDashboard(true);
    setDashError(null);
    void (async () => {
      const res = await apiService.request('/team/dashboard', { method: 'GET' });
      if (disposed) return;
      setIsLoadingDashboard(false);
      if (!res.success) {
        setDashError(res.error ?? 'Failed to load dashboard analytics.');
        return;
      }
      setDashboard(parseTeamDashboard(res.data));
    })();
    return () => {
      disposed = true;
    };
  }, []);

  useEffect(() => {
    let disposed = false;
    setIsLoadingList(true);
    setListError(null);
    void (async () => {
      const res = await getTeams({
        page,
        search: debouncedSearch || undefined,
        minRating: minRank ?? undefined,
        sortBy,
      });
      if (disposed) return;
      setIsLoadingList(false);
      if (!res.success || !res.data) {
        setListError(res.error ?? 'Failed to load teams.');
        setItems([]);
        setTotal(0);
        return;
      }
      setItems(res.data.items);
      setTotal(res.data.total);
    })();
    return () => {
      disposed = true;
    };
  }, [page, debouncedSearch, minRank, sortBy]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const visiblePages = useMemo(() => {
    const start = Math.max(1, page - 2);
    const end = Math.min(totalPages, start + 4);
    const adjustedStart = Math.max(1, end - 4);
    return Array.from({ length: end - adjustedStart + 1 }, (_, i) => adjustedStart + i);
  }, [page, totalPages]);

  return (
    <div className="bg-[#0f172a] min-h-screen pb-8">
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-[#00d4ff]/10 border border-[#00d4ff]/20 flex items-center justify-center shadow-[0_0_15px_rgba(0,212,255,0.15)]">
            <Users className="w-5 h-5 text-[#00d4ff]" />
          </div>
          <h1 className="text-3xl font-bold text-white">
            Teams <span className="text-[#00d4ff]">Explorer</span>
          </h1>
        </div>
        <p className="text-slate-400 text-sm ml-[52px]">
          Discover and analyze professional Dota 2 teams
        </p>
      </div>

      {isLoadingDashboard ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-[88px] animate-pulse bg-slate-700/50 rounded-xl" />
          ))}
        </div>
      ) : dashboard ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-4 flex items-center gap-4 backdrop-blur-sm hover:border-[#00d4ff]/30 transition-all duration-300">
            <div className="w-10 h-10 rounded-lg bg-[#00d4ff]/10 border border-[#00d4ff]/20 flex items-center justify-center flex-shrink-0">
              <Users className="w-5 h-5 text-[#00d4ff]" />
            </div>
            <div>
              <div className="text-2xl font-mono font-bold text-white">{dashboard.summary.totalTeams}</div>
              <div className="text-slate-400 text-xs mt-0.5">Total Teams</div>
            </div>
          </div>
          <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-4 flex items-center gap-4 backdrop-blur-sm hover:border-[#10b981]/30 transition-all duration-300">
            <div className="w-10 h-10 rounded-lg bg-[#10b981]/10 border border-[#10b981]/20 flex items-center justify-center flex-shrink-0">
              <Activity className="w-5 h-5 text-[#10b981]" />
            </div>
            <div>
              <div className="text-2xl font-mono font-bold text-white">{dashboard.summary.recentlyActiveCount}</div>
              <div className="text-slate-400 text-xs mt-0.5">Active (last 30 days)</div>
            </div>
          </div>
          <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-4 flex items-center gap-4 backdrop-blur-sm hover:border-[#fbbf24]/30 transition-all duration-300">
            <div className="w-10 h-10 rounded-lg bg-[#fbbf24]/10 border border-[#fbbf24]/20 flex items-center justify-center flex-shrink-0">
              <TrendingUp className="w-5 h-5 text-[#fbbf24]" />
            </div>
            <div>
              <div className="text-2xl font-mono font-bold text-white">{dashboard.summary.globalAvgWinRate.toFixed(1)}%</div>
              <div className="text-slate-400 text-xs mt-0.5">Avg Win Rate (global)</div>
            </div>
          </div>
          <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-4 flex items-center gap-4 backdrop-blur-sm hover:border-[#00d4ff]/30 transition-all duration-300">
            <div className="w-10 h-10 rounded-lg bg-[#00d4ff]/10 border border-[#00d4ff]/20 flex items-center justify-center flex-shrink-0">
              <Swords className="w-5 h-5 text-[#00d4ff]" />
            </div>
            <div>
              <div className="text-2xl font-mono font-bold text-white">{dashboard.summary.totalRecordedGames.toLocaleString()}</div>
              <div className="text-slate-400 text-xs mt-0.5">Recorded W+L</div>
            </div>
          </div>
        </div>
      ) : null}
      {dashError ? (
        <div className="rounded-lg border border-[#ef4444]/40 bg-[#ef4444]/10 px-4 py-3 text-sm text-[#ef4444] mb-6">
          {dashError}
        </div>
      ) : null}

      {dashboard ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-8">
          <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-5 backdrop-blur-sm transition-all duration-300">
            <div className="flex items-center gap-2 text-white font-bold text-lg mb-4">
              <Trophy className="w-5 h-5 text-[#00d4ff]" />
              Team Tiers
            </div>
            <div className="flex justify-center">
              <PieChart width={220} height={220}>
                <Pie
                  data={dashboard.tierBreakdown}
                  cx={110}
                  cy={110}
                  innerRadius={58}
                  outerRadius={86}
                  dataKey="value"
                  paddingAngle={3}
                >
                  {dashboard.tierBreakdown.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip {...tooltipStyle} formatter={(v, n) => [`${v} teams`, n]} />
              </PieChart>
            </div>
            <div className="-mt-28 text-center mb-16 pointer-events-none">
              <div className="text-3xl font-mono font-bold text-white">{dashboard.summary.totalTeams}</div>
              <div className="text-slate-400 text-xs">teams</div>
            </div>
            <div className="space-y-2">
              {dashboard.tierBreakdown.map((tier) => (
                <div key={tier.name} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ background: tier.color }} />
                    <span className="text-slate-300">{tier.name}</span>
                  </div>
                  <span className="font-mono text-slate-300">{tier.value}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-2 bg-slate-800/50 border border-slate-700 rounded-xl p-5 backdrop-blur-sm transition-all duration-300">
            <div className="flex items-center gap-2 text-white font-bold text-lg mb-4">
              <BarChart3 className="w-5 h-5 text-[#00d4ff]" />
              Win Rate Distribution
            </div>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart layout="vertical" data={dashboard.winRateDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis
                  type="number"
                  stroke="#334155"
                  tick={{ fill: '#94a3b8', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="range"
                  width={70}
                  stroke="#334155"
                  tick={{ fill: '#94a3b8', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                  {dashboard.winRateDistribution.map((entry, i) => (
                    <Cell key={`${entry.range}-${i}`} fill={wrBucketColors[i] ?? '#00d4ff'} />
                  ))}
                </Bar>
                <Tooltip {...tooltipStyle} formatter={(v) => [`${v} teams`, 'Count']} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="lg:col-span-2 bg-slate-800/50 border border-slate-700 rounded-xl p-5 backdrop-blur-sm transition-all duration-300">
            <div className="flex items-center gap-2 text-white font-bold text-lg mb-1">
              <Trophy className="w-5 h-5 text-[#fbbf24]" />
              Global Leaderboard
            </div>
            <p className="text-slate-500 text-xs mb-3">Top 10 by rating score</p>
            {dashboard.top10.map((team, i) => (
              <div
                key={team.teamId}
                onClick={() => router.push(`/teams/${team.teamId}`)}
                className="flex items-center gap-3 py-2.5 border-b border-slate-700/30 last:border-0 cursor-pointer group hover:bg-slate-700/20 rounded-lg px-2 -mx-2 transition-all"
              >
                <div
                  className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 border"
                  style={{ color: rankColor(i), borderColor: `${rankColor(i)}55`, background: `${rankColor(i)}22` }}
                >
                  {i + 1}
                </div>
                <TeamAvatar logo={team.logoPath} name={team.teamName} size={28} />
                <span className="text-slate-200 text-sm font-medium flex-1 group-hover:text-white transition-colors truncate">
                  {team.teamName}
                </span>
                <span className="font-mono text-sm font-bold" style={{ color: i === 0 ? '#fbbf24' : '#cbd5e1' }}>
                  {team.currentRank}
                </span>
                <span
                  className={`text-xs px-2 py-0.5 rounded-full font-mono border ${
                    team.winRate >= 60
                      ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/20'
                      : team.winRate >= 50
                        ? 'bg-[#00d4ff]/10 text-[#00d4ff] border-[#00d4ff]/20'
                        : 'bg-slate-700/50 text-slate-400 border-slate-600/30'
                  }`}
                >
                  {team.winRate.toFixed(1)}%
                </span>
              </div>
            ))}
          </div>

          <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-5 backdrop-blur-sm transition-all duration-300">
            <div className="flex items-center gap-2 text-white font-bold text-lg mb-4">
              <Flame className="w-5 h-5 text-[#f97316]" />
              Most Active
            </div>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={dashboard.mostActiveTeams} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <YAxis type="category" dataKey="name" width={90} tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                <XAxis type="number" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Bar dataKey="games" fill="#00d4ff" radius={[0, 4, 4, 0]} background={{ fill: '#1e293b', radius: 4 }} />
                <Tooltip {...tooltipStyle} formatter={(v) => [`${v} games`, 'Total']} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-3 mb-6 items-center">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by team name or tag..."
            className="w-full bg-slate-800/50 border border-slate-700 rounded-lg pl-10 pr-4 py-2.5 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-[#00d4ff]/50 focus:shadow-[0_0_0_1px_rgba(0,212,255,0.2)] transition-all"
          />
        </div>

        <div className="flex gap-1.5">
          {[
            { label: 'All', value: null },
            { label: '500+', value: 500 },
            { label: '1000+', value: 1000 },
            { label: '1500+', value: 1500 },
            { label: '2000+', value: 2000 },
          ].map((opt) => (
            <button
              key={opt.label}
              onClick={() => {
                setMinRank(opt.value);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                minRank === opt.value
                  ? 'bg-[#00d4ff]/20 border-[#00d4ff]/50 text-[#00d4ff] shadow-[0_0_10px_rgba(0,212,255,0.2)]'
                  : 'bg-slate-800/50 border-slate-700 text-slate-400 hover:border-slate-500'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <select
            value={sortBy}
            onChange={(e) => {
              const map: Record<string, SortBy> = {
                rank: 'rating',
                winrate: 'rating',
                wins: 'wins',
                activity: 'recent',
              };
              setSortBy(map[e.target.value] ?? 'rating');
              setPage(1);
            }}
            className="appearance-none bg-slate-800/50 border border-slate-700 rounded-lg pl-3 pr-8 py-2.5 text-slate-300 text-sm outline-none focus:border-[#00d4ff]/50 cursor-pointer"
          >
            <option value="rank">Sort: Rank</option>
            <option value="wins">Sort: Wins</option>
            <option value="activity">Sort: Last Active</option>
          </select>
          <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
        </div>

        <span className="text-slate-500 text-sm font-mono ml-auto">{total} teams</span>
      </div>

      {isLoadingList && items.length === 0 ? (
        <div className="flex justify-center py-20">
          <Spinner className="h-10 w-10 text-[#00d4ff]" />
        </div>
      ) : listError ? (
        <div className="rounded-lg border border-[#ef4444]/40 bg-[#ef4444]/10 px-4 py-3 text-sm text-[#ef4444]">
          {listError}
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center bg-slate-800/50 border border-slate-700 rounded-xl backdrop-blur-sm">
          <Users className="mb-4 h-16 w-16 text-slate-500/40" />
          <h3 className="mb-2 text-lg font-semibold text-white">No teams found</h3>
          <p className="text-slate-400">Try adjusting filters or search.</p>
        </div>
      ) : (
        <motion.div variants={containerVariants} initial="hidden" animate="visible" className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {items.map((team) => (
            <motion.div
              key={team.id}
              variants={cardVariants}
              onClick={() => router.push(`/teams/${team.id}`)}
              className="bg-slate-800/50 border border-slate-700 rounded-xl p-5 cursor-pointer group backdrop-blur-sm relative overflow-hidden hover:border-[#00d4ff]/30 hover:shadow-[0_0_20px_rgba(0,212,255,0.08)] hover:-translate-y-0.5 transition-all duration-300"
            >
              <div className="absolute top-3 right-3 flex items-center gap-1 bg-slate-700/50 border border-slate-600/50 rounded-full px-2 py-0.5">
                <Star className="w-3 h-3 text-slate-400" />
                <span className="text-slate-400 text-xs font-mono">#{team.rating}</span>
              </div>

              <div className="flex items-center gap-3 mb-4">
                <TeamAvatar logo={team.logo} name={team.name} size={40} />
                <div>
                  <h3 className="text-white font-semibold text-base group-hover:text-[#00d4ff] transition-colors">
                    {team.name}
                  </h3>
                  <span className="text-slate-500 text-xs">{team.tag}</span>
                </div>
              </div>

              <div className="flex items-center gap-4 mb-4">
                <MiniDonut value={team.winRate} size={48} />
                <div className="grid grid-cols-2 gap-x-4 gap-y-1 flex-1">
                  <div>
                    <div className="text-emerald-400 font-mono font-bold text-lg leading-none">{team.wins}</div>
                    <div className="text-slate-500 text-xs">Wins</div>
                  </div>
                  <div>
                    <div className="text-rose-400 font-mono font-bold text-lg leading-none">{team.losses}</div>
                    <div className="text-slate-500 text-xs">Losses</div>
                  </div>
                </div>
              </div>

              <div className="mb-3">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-500">Win Rate</span>
                  <span className={`font-mono font-semibold ${
                    team.winRate >= 60 ? 'text-emerald-400' :
                    team.winRate >= 50 ? 'text-[#00d4ff]' :
                    team.winRate >= 40 ? 'text-amber-400' : 'text-rose-400'
                  }`}>{team.winRate.toFixed(1)}%</span>
                </div>
                <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${
                      team.winRate >= 60 ? 'bg-gradient-to-r from-[#10b981] to-[#059669]' :
                      team.winRate >= 50 ? 'bg-gradient-to-r from-[#00d4ff] to-[#0ea5e9]' :
                      team.winRate >= 40 ? 'bg-gradient-to-r from-[#fbbf24] to-[#f59e0b]' :
                                           'bg-gradient-to-r from-[#ef4444] to-[#dc2626]'
                    }`}
                    style={{ width: `${Math.max(0, Math.min(100, team.winRate))}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center gap-1.5 text-slate-500 text-xs">
                <Clock className="w-3.5 h-3.5" />
                <span>Last played: {formatRelativeTime(team.lastPlayedAt)}</span>
              </div>
            </motion.div>
          ))}
        </motion.div>
      )}

      <div className="flex items-center justify-between mt-8">
        <span className="text-slate-500 text-sm">
          Page {page} of {totalPages}
          <span className="text-slate-600 mx-2">·</span>
          {total} total teams
        </span>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-4 py-2 bg-slate-800/50 border border-slate-700 rounded-lg text-slate-300 text-sm hover:border-[#00d4ff]/50 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
          >
            ← Prev
          </button>
          {visiblePages.map((pageNum) => (
            <button
              key={pageNum}
              onClick={() => setPage(pageNum)}
              className={`w-9 h-9 rounded-lg text-sm font-mono transition-all ${
                pageNum === page
                  ? 'bg-[#00d4ff]/20 border border-[#00d4ff]/40 text-[#00d4ff]'
                  : 'bg-slate-800/50 border border-slate-700 text-slate-400 hover:border-slate-500'
              }`}
            >
              {pageNum}
            </button>
          ))}
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages}
            className="px-4 py-2 bg-slate-800/50 border border-slate-700 rounded-lg text-slate-300 text-sm hover:border-[#00d4ff]/50 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
          >
            Next →
          </button>
        </div>
      </div>
    </div>
  );
}

export default function TeamsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-24">
          <Spinner className="h-10 w-10 text-[#00d4ff]" />
        </div>
      }
    >
      <TeamsExplorerContent />
    </Suspense>
  );
}
