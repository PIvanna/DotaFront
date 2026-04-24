'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  BarChart3,
  Brain,
  Calendar,
  Check,
  ChevronRight,
  Crown,
  LayoutDashboard,
  Loader2,
  Shield,
  Sparkles,
  Star,
  Swords,
  TrendingUp,
  Trophy,
  X,
} from 'lucide-react';
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getPlayerAnalytics, getPlayerDetails, type PlayerAnalyticsData, type PlayerDetail } from '@/lib/api-service';
import { Spinner } from '@/components/ui/spinner';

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

const sectionVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

function flag(code: string): string {
  if (!code || code.length !== 2) return '🏴';
  return String.fromCodePoint(
    ...[...code.toUpperCase()].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65)
  );
}

const formatDate = (dateStr: string): string =>
  new Date(dateStr).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

function HubQuickLinks({ current }: { current?: 'players' | 'other' }) {
  return (
    <nav
      className="mb-4 flex flex-wrap gap-2 text-sm"
      aria-label="Hub navigation"
    >
      {(
        [
          { href: '/players', label: 'Players', key: 'players' as const },
          { href: '/tournaments', label: 'Tournaments', key: 'tournaments' as const },
          { href: '/teams', label: 'Teams', key: 'teams' as const },
          { href: '/matches', label: 'Matches', key: 'matches' as const },
        ] as const
      ).map((item) => {
        const active = current === 'players' && item.key === 'players';
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`rounded-lg border px-3 py-1.5 transition-colors ${
              active
                ? 'border-[#00d4ff]/40 bg-[#00d4ff]/10 text-[#00d4ff]'
                : 'border-slate-700 bg-slate-800/50 text-slate-300 hover:border-[#00d4ff]/40 hover:text-[#00d4ff]'
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

function MatchActionLinks({
  matchId,
  tournamentId,
  tournamentName,
  opponentTeam,
  opponentTeamId,
}: {
  matchId: number;
  tournamentId?: number;
  tournamentName?: string;
  opponentTeam?: string;
  opponentTeamId?: number;
}) {
  if (
    (!matchId || matchId <= 0) &&
    !(tournamentId && tournamentId > 0) &&
    !(opponentTeamId && opponentTeamId > 0)
  ) {
    return null;
  }
  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
      {matchId > 0 ? (
        <Link href={`/matches/${matchId}`} className="text-[#00d4ff] hover:underline">
          Open match
        </Link>
      ) : null}
      {tournamentId != null && tournamentId > 0 ? (
        <Link
          href={`/tournaments/${tournamentId}`}
          className="text-[#a855f7] hover:underline"
          title={tournamentName}
        >
          {tournamentName ? `Tournament: ${tournamentName}` : 'Tournament'}
        </Link>
      ) : null}
      {opponentTeamId != null && opponentTeamId > 0 ? (
        <Link
          href={`/teams/${opponentTeamId}`}
          className="hover:text-[#00d4ff] hover:underline"
        >
          {opponentTeam ? `vs ${opponentTeam}` : 'Opponent team'}
        </Link>
      ) : null}
    </div>
  );
}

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

type TabId = 'overview' | 'heroes' | 'matches' | 'analytics';

const tabs: { id: TabId; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'heroes', label: 'Signature Heroes', icon: Sparkles },
  { id: 'matches', label: 'Recent Matches', icon: Swords },
  { id: 'analytics', label: 'Deep Analytics', icon: Brain },
];

export default function PlayerProfilePage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const [player, setPlayer] = useState<PlayerDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [analytics, setAnalytics] = useState<PlayerAnalyticsData | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsLoaded, setAnalyticsLoaded] = useState(false);

  useEffect(() => {
    let c = false;
    (async () => {
      setIsLoading(true);
      setError(null);
      const res = await getPlayerDetails(id);
      if (c) return;
      setIsLoading(false);
      if (!res.success || !res.data) {
        setError(res.error ?? 'Failed to load player profile.');
        setPlayer(null);
        return;
      }
      setPlayer(res.data);
    })();
    return () => {
      c = true;
    };
  }, [id]);

  const loadAnalytics = useCallback(async () => {
    if (analyticsLoaded) return;
    setAnalyticsLoading(true);
    const res = await getPlayerAnalytics(id);
    if (res.success && res.data) {
      setAnalytics(res.data);
      setAnalyticsLoaded(true);
    }
    setAnalyticsLoading(false);
  }, [id, analyticsLoaded]);

  const handleTabChange = (tab: TabId) => {
    setActiveTab(tab);
    if (tab === 'analytics') void loadAnalytics();
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center" style={{ background: '#0f172a' }}>
        <Spinner className="h-8 w-8 text-[#00d4ff]" />
      </div>
    );
  }

  if (error || !player) {
    return (
      <div className="space-y-4 text-slate-100" style={{ background: '#0f172a' }}>
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error ?? 'Player not found.'}
        </div>
        <Link
          href="/players"
          className="inline-block rounded-lg border border-slate-700 px-4 py-2 text-slate-300"
        >
          Back to players
        </Link>
      </div>
    );
  }

  const formStreak = player.formStreak;
  const showForm = formStreak.length > 0;
  const wr = player.winRate;

  const perfStats = [
    { label: 'Avg GPM', value: player.avgGpm, max: 1000, color: '#00d4ff' },
    { label: 'Avg XPM', value: player.avgXpm, max: 900, color: '#3b82f6' },
    { label: 'Avg Kills', value: player.avgKills, max: 20, color: '#ef4444' },
    { label: 'Avg Deaths', value: player.avgDeaths, max: 10, color: '#94a3b8' },
    { label: 'Avg Assists', value: player.avgAssists, max: 20, color: '#10b981' },
    { label: 'Avg Hero DMG', value: player.avgHeroDmg ?? 0, max: 50000, color: '#f97316' },
    { label: 'Avg Tower DMG', value: player.avgTowerDmg ?? 0, max: 10000, color: '#a855f7' },
    { label: 'Avg Net Worth', value: player.avgNetWorth ?? 0, max: 35000, color: '#fbbf24' },
    { label: 'Avg Last Hits', value: player.avgLastHits ?? 0, max: 600, color: '#22c55e' },
  ];

  const validSignatureHeroes = player.signatureHeroes.filter((h) => h.matches >= 3);
  const trend = player.performanceTrend;

  return (
    <div className="min-h-screen text-slate-100" style={{ background: '#0f172a' }}>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <button
          type="button"
          onClick={() => router.push('/players')}
          className="group mb-4 flex items-center gap-2 text-sm text-slate-400 transition-colors hover:text-white"
        >
          <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
          Back to Players
        </button>

        <HubQuickLinks current="players" />

        <div className="mb-4 rounded-xl border border-slate-700 bg-slate-800/50 p-6 backdrop-blur-sm">
          <div className="mb-6 flex flex-wrap items-start gap-5">
            <PlayerAvatar photo={player.avatar} name={player.nickname} size={80} />
            <div className="flex-1 min-w-0">
              <div className="mb-1 flex flex-wrap items-center gap-3">
                <h1 className="text-2xl font-bold text-white">{player.nickname}</h1>
                {player.countryCode ? <span className="text-2xl">{flag(player.countryCode)}</span> : null}
                {player.countryCode ? (
                  <span className="font-mono text-sm text-slate-500">{player.countryCode}</span>
                ) : null}
              </div>
              {player.teamName && player.teamId != null && player.teamId > 0 ? (
                <Link
                  href={`/teams/${player.teamId}`}
                  className="inline-flex max-w-full items-center gap-2 rounded-full border border-slate-600/50 bg-slate-700/50 px-3 py-1 transition-all hover:border-[#00d4ff]/40"
                >
                  {player.teamLogo ? (
                    <img src={player.teamLogo} alt="" className="h-4 w-4 rounded-full object-cover" />
                  ) : null}
                  <span className="text-sm text-slate-300">{player.teamName}</span>
                  <ChevronRight className="h-3 w-3 flex-shrink-0 text-slate-500" />
                </Link>
              ) : (
                <span className="text-sm italic text-slate-600">Free Agent</span>
              )}
            </div>
          </div>

          <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
            {(
              [
                { icon: TrendingUp, color: '#10b981', value: `${wr.toFixed(1)}%`, label: 'Win Rate' },
                { icon: Swords, color: '#00d4ff', value: player.avgGpm.toFixed(0), label: 'Avg GPM' },
                { icon: Star, color: '#fbbf24', value: player.avgKda.toFixed(2), label: 'KDA' },
                { icon: Check, color: '#10b981', value: player.wins, label: 'Wins' },
                { icon: X, color: '#ef4444', value: player.losses, label: 'Losses' },
                { icon: Swords, color: '#94a3b8', value: player.totalMatches, label: 'Total Games' },
              ] as const
            ).map(({ icon: Icon, color, value, label }) => (
              <div
                key={label}
                className="rounded-lg border border-slate-700/50 bg-slate-900/50 p-3 text-center"
              >
                <Icon className="mx-auto mb-1 h-4 w-4" style={{ color }} />
                <div className="font-mono text-lg font-bold text-white">{value}</div>
                <div className="text-xs text-slate-500">{label}</div>
              </div>
            ))}
          </div>

          {showForm ? (
            <div className="flex flex-wrap items-center gap-3">
              <span className="flex-shrink-0 text-xs text-slate-500">Recent form</span>
              <div className="flex flex-wrap gap-1.5">
                {formStreak.map((r, i) => (
                  <div
                    key={i}
                    className={`flex h-7 w-7 items-center justify-center rounded-full border text-xs font-bold ${
                      r === 'W'
                        ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-400 shadow-[0_0_6px_rgba(16,185,129,0.3)]'
                        : 'border-rose-500/50 bg-rose-500/20 text-rose-400 shadow-[0_0_6px_rgba(239,68,68,0.2)]'
                    }`}
                  >
                    {r}
                  </div>
                ))}
              </div>
              <div className="ml-auto flex gap-3 text-xs">
                <span className="font-mono text-emerald-400">
                  {formStreak.filter((r) => r === 'W').length}W
                </span>
                <span className="font-mono text-rose-400">
                  {formStreak.filter((r) => r === 'L').length}L
                </span>
              </div>
            </div>
          ) : null}
        </div>

        <div className="mb-6 flex flex-wrap gap-2">
          {tabs.map((t) => {
            const I = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => handleTabChange(t.id)}
                className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-all ${
                  activeTab === t.id
                    ? 'border border-[#00d4ff]/30 bg-[#00d4ff]/20 text-[#00d4ff] shadow-[0_0_15px_rgba(0,212,255,0.15)]'
                    : 'border border-transparent text-slate-400 hover:border-slate-600 hover:bg-slate-700/50 hover:text-white'
                }`}
              >
                <I className="h-4 w-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.2 }}
          >
            {activeTab === 'overview' && (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="rounded-xl border border-slate-700 bg-slate-800/50 p-5 backdrop-blur-sm">
                  <div className="mb-4 flex items-center gap-2 text-white">
                    <TrendingUp className="h-4 w-4 text-[#00d4ff]" />
                    <span className="font-bold">Core performance</span>
                  </div>
                  {perfStats.map((stat) => (
                    <div key={stat.label} className="mb-3 last:mb-0">
                      <div className="mb-1 flex justify-between text-xs">
                        <span className="text-slate-500">{stat.label}</span>
                        <span className="font-mono font-semibold" style={{ color: stat.color }}>
                          {Number(stat.value).toFixed(
                            stat.label.includes('DMG') || stat.label.includes('Worth') || stat.label.includes('Hits')
                              ? 0
                              : stat.max <= 20
                                ? 1
                                : 0
                          )}
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-slate-700">
                        <div
                          className="h-full rounded-full transition-all duration-700"
                          style={{
                            width: `${Math.min(100, (Number(stat.value) / stat.max) * 100)}%`,
                            background: `linear-gradient(to right, ${stat.color}, ${stat.color}99)`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="rounded-xl border border-slate-700 bg-slate-800/50 p-5 backdrop-blur-sm">
                  <div className="mb-4 flex items-center gap-2 text-white">
                    <TrendingUp className="h-4 w-4 text-[#00d4ff]" />
                    <span className="font-bold">Performance trend</span>
                  </div>
                  <div className="h-[260px]">
                    {trend.length === 0 ? (
                      <div className="flex h-full items-center justify-center text-slate-500">No trend data</div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <ComposedChart data={trend} margin={{ top: 8, right: 8, bottom: 8, left: 8 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                          <XAxis
                            dataKey="label"
                            stroke="#334155"
                            tick={{ fill: '#94a3b8', fontSize: 10 }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <YAxis
                            yAxisId="l"
                            stroke="#334155"
                            tick={{ fill: '#94a3b8', fontSize: 10 }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <YAxis
                            yAxisId="right"
                            orientation="right"
                            tick={{ fill: '#94a3b8', fontSize: 10 }}
                            tickFormatter={(v) => `${v}%`}
                            axisLine={false}
                            tickLine={false}
                            stroke="#334155"
                          />
                          <Tooltip
                            {...tooltipStyle}
                            formatter={(v, n) => [n === 'winRate' || n === 'Win rate' ? `${v}%` : v, String(n)]}
                            labelStyle={{ color: '#f1f5f9' }}
                            itemStyle={{ color: '#f1f5f9' }}
                          />
                          <Bar
                            yAxisId="l"
                            dataKey="games"
                            fill="#334155"
                            radius={[4, 4, 0, 0]}
                            name="Games"
                          />
                          <Line
                            yAxisId="right"
                            type="monotone"
                            dataKey="winRate"
                            name="winRate"
                            stroke="#00d4ff"
                            strokeWidth={2}
                            dot={{ fill: '#00d4ff', r: 4 }}
                          />
                        </ComposedChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                  {trend.length > 0 && (
                    <div className="mt-3 flex flex-wrap justify-between gap-2">
                      {trend.map((m) => (
                        <div key={m.label} className="min-w-0 flex-1 text-center">
                          <div className="font-mono text-xs font-bold text-[#00d4ff]">{m.avgGpm.toFixed(0)}</div>
                          <div className="font-mono text-xs text-[#fbbf24]">{m.avgKda.toFixed(1)} KDA</div>
                          <div className="text-xs text-slate-600">{m.label}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'heroes' && (
              <div>
                {validSignatureHeroes.length === 0 ? (
                  <div className="col-span-2 py-12 text-center text-slate-600">
                    <Sparkles className="mx-auto mb-2 h-8 w-8 opacity-30" />
                    <p className="text-sm">No signature heroes yet</p>
                    <p className="mt-1 text-xs">Need at least 3 games on a hero</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {validSignatureHeroes.map((hero) => (
                      <div
                        key={hero.heroId + hero.heroName}
                        className="rounded-xl border border-slate-700 bg-slate-800/50 p-4 backdrop-blur-sm transition-all hover:border-[#a855f7]/30"
                      >
                        <div className="mb-4 flex items-center gap-3">
                          <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg border border-[#a855f7]/30 bg-[#a855f7]/20 text-sm font-bold text-[#a855f7]">
                            {hero.heroName
                              .split(' ')
                              .map((w) => w[0])
                              .join('')
                              .slice(0, 2)
                              .toUpperCase()}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="font-semibold text-white">{hero.heroName}</div>
                            <div className="text-xs text-slate-500">{hero.matches} games</div>
                          </div>
                          <div
                            className={`rounded-full border px-2 py-0.5 font-mono text-sm font-bold ${
                              hero.winRate >= 70
                                ? 'border-emerald-500/30 bg-emerald-500/20 text-emerald-400'
                                : hero.winRate >= 50
                                  ? 'border-[#00d4ff]/20 bg-[#00d4ff]/10 text-[#00d4ff]'
                                  : 'border-rose-500/30 bg-rose-500/20 text-rose-400'
                            }`}
                          >
                            {hero.winRate.toFixed(0)}% WR
                          </div>
                        </div>
                        <div className="mb-4">
                          <div className="h-1.5 overflow-hidden rounded-full bg-slate-700">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#00d4ff] to-[#a855f7] shadow-[0_0_6px_rgba(168,85,247,0.4)] transition-all duration-700"
                              style={{ width: `${Math.min(100, hero.winRate)}%` }}
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-3 gap-2 text-center">
                          {(
                            [
                              { label: 'Avg GPM', value: (hero.avgGpm ?? 0).toFixed(0), color: '#00d4ff' },
                              { label: 'KDA', value: (hero.avgKda ?? 0).toFixed(2), color: '#fbbf24' },
                              {
                                label: 'K/D/A',
                                value: `${(hero.avgKills ?? 0).toFixed(0)}/${
                                  (hero.avgDeaths ?? 0).toFixed(0)}/${(hero.avgAssists ?? 0).toFixed(0)}`,
                                color: '#94a3b8',
                              },
                            ] as const
                          ).map((s) => (
                            <div key={s.label} className="rounded-lg border border-slate-700/50 bg-slate-900/50 py-2">
                              <div className="font-mono text-xs font-bold" style={{ color: s.color }}>
                                {s.value}
                              </div>
                              <div className="mt-0.5 text-xs text-slate-600">{s.label}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'matches' && (
              <div>
                {player.recentMatches.length === 0 ? (
                  <p className="text-slate-500">No recent matches</p>
                ) : (
                  player.recentMatches.map((match) => (
                    <div
                      key={match.matchId + match.playedAt}
                      className="mb-2 overflow-hidden rounded-xl border border-slate-700 bg-slate-800/50 transition-all hover:border-slate-600"
                    >
                      <div
                        className={`h-0.5 ${match.result === 'Win' ? 'bg-emerald-500' : 'bg-rose-500'}`}
                      />
                      <div className="p-4">
                        <div className="flex flex-wrap items-center gap-4">
                          <div
                            className={`w-16 flex-shrink-0 text-center text-xs font-bold ${
                              match.result === 'Win'
                                ? 'rounded-full border border-emerald-500/30 bg-emerald-500/20 px-2 py-1 text-emerald-400'
                                : 'rounded-full border border-rose-500/30 bg-rose-500/20 px-2 py-1 text-rose-400'
                            }`}
                          >
                            {match.result}
                          </div>
                          <div className="flex min-w-0 items-center gap-2">
                            <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg border border-[#a855f7]/30 bg-[#a855f7]/20 text-xs font-bold text-[#a855f7]">
                              {match.hero
                                .split(' ')
                                .map((w) => w[0])
                                .join('')
                                .slice(0, 2)
                                .toUpperCase()}
                            </div>
                            <span className="truncate text-sm font-medium text-slate-200">{match.hero}</span>
                          </div>
                          <div className="flex items-center gap-1 font-mono text-sm">
                            <span className="font-bold text-[#10b981]">{match.kills}</span>
                            <span className="text-slate-600">/</span>
                            <span className="font-bold text-[#ef4444]">{match.deaths}</span>
                            <span className="text-slate-600">/</span>
                            <span className="font-bold text-[#00d4ff]">{match.assists}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <TrendingUp className="h-3.5 w-3.5 text-[#00d4ff]" />
                            <span className="font-mono text-sm font-bold text-[#00d4ff]">{match.gpm}</span>
                            <span className="text-xs text-slate-600">GPM</span>
                          </div>
                          {match.side && (
                            <span
                              className={`rounded-full border px-2 py-0.5 text-xs ${
                                String(match.side).toLowerCase().includes('rad')
                                  ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400'
                                  : 'border-rose-500/20 bg-rose-500/10 text-rose-400'
                              }`}
                            >
                              {match.side}
                            </span>
                          )}
                          {match.opponentTeam ? (
                            <span className="ml-auto text-xs text-slate-500">vs {match.opponentTeam}</span>
                          ) : null}
                        </div>
                        <div className="mt-1 flex items-center gap-4 text-xs text-slate-600">
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {formatDate(match.matchDate ?? match.playedAt)}
                          </span>
                        </div>
                        <MatchActionLinks
                          matchId={match.matchId}
                          tournamentId={match.tournamentId}
                          tournamentName={match.tournamentName}
                          opponentTeam={match.opponentTeam}
                          opponentTeamId={match.opponentTeamId}
                        />
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeTab === 'analytics' && (
              <div>
                {analyticsLoading && !analytics ? (
                  <div className="flex min-h-[200px] items-center justify-center gap-2 text-slate-500">
                    <Loader2 className="h-6 w-6 animate-spin text-[#00d4ff]" />
                    <span>Loading deep analytics…</span>
                  </div>
                ) : analytics ? (
                  <AnalyticsTab data={analytics} />
                ) : (
                  <p className="text-slate-500">Analytics unavailable</p>
                )}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

function AnalyticsTab({ data }: { data: PlayerAnalyticsData }) {
  const winsGpm =
    data.gpmDurationScatter.filter((d) => d.result === 'Win').length > 0
      ? Math.round(
          data.gpmDurationScatter.filter((d) => d.result === 'Win').reduce((a, b) => a + b.gpm, 0) /
            data.gpmDurationScatter.filter((d) => d.result === 'Win').length
        )
      : 0;
  const lossGpm =
    data.gpmDurationScatter.filter((d) => d.result === 'Loss' || d.result === 'L').length > 0
      ? Math.round(
          data.gpmDurationScatter
            .filter((d) => d.result === 'Loss' || d.result === 'L')
            .reduce((a, b) => a + b.gpm, 0) /
            data.gpmDurationScatter.filter((d) => d.result === 'Loss' || d.result === 'L').length
        )
      : 0;
  return (
    <motion.div
      className="space-y-4"
      variants={sectionVariants}
      initial="hidden"
      animate="visible"
    >
      <div className="mb-4 rounded-xl border border-slate-700 bg-slate-800/50 p-5">
        <div className="mb-4 flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-[#00d4ff]" />
          <span className="font-bold text-white">GPM per Match Duration</span>
          <span className="ml-1 text-xs text-slate-500">each dot = one game</span>
        </div>
        <div className="h-[280px]">
          {data.gpmDurationScatter.length === 0 ? (
            <p className="pt-8 text-center text-slate-500">No data</p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis
                  dataKey="duration"
                  name="Duration (min)"
                  type="number"
                  label={{
                    value: 'Match duration (min)',
                    position: 'insideBottom',
                    offset: -10,
                    fill: '#64748b',
                    fontSize: 11,
                  }}
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  stroke="#334155"
                />
                <YAxis
                  dataKey="gpm"
                  name="GPM"
                  type="number"
                  label={{ value: 'GPM', angle: -90, position: 'insideLeft', fill: '#64748b', fontSize: 11 }}
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  stroke="#334155"
                />
                <Scatter
                  name="Win"
                  data={data.gpmDurationScatter.filter((d) => d.result === 'Win' || d.result === 'W')}
                  fill="#10b981"
                  fillOpacity={0.7}
                  r={5}
                />
                <Scatter
                  name="Loss"
                  data={data.gpmDurationScatter.filter(
                    (d) => d.result === 'Loss' || d.result === 'L' || d.result === 'l'
                  )}
                  fill="#ef4444"
                  fillOpacity={0.5}
                  r={5}
                />
                <Tooltip
                  {...tooltipStyle}
                  formatter={(v, n) => [typeof v === 'number' ? v.toFixed(1) : v, n]}
                />
                <Legend wrapperStyle={{ color: '#94a3b8', fontSize: '12px' }} />
              </ScatterChart>
            </ResponsiveContainer>
          )}
        </div>
        <div className="mt-4 grid grid-cols-3 gap-3">
          {(
            [
              { label: 'Avg GPM in Wins', value: winsGpm, color: '#10b981' },
              { label: 'Avg GPM in Losses', value: lossGpm, color: '#ef4444' },
              { label: 'Total Games', value: data.gpmDurationScatter.length, color: '#94a3b8' },
            ] as const
          ).map((s) => (
            <div key={s.label} className="rounded-lg border border-slate-700/50 bg-slate-900/50 p-3 text-center">
              <div className="text-lg font-mono font-bold" style={{ color: s.color }}>
                {s.value}
              </div>
              <div className="mt-0.5 text-xs text-slate-600">{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-700 bg-slate-800/50 p-5">
          <div className="mb-4 flex items-center gap-2">
            <Shield className="h-4 w-4 text-[#a855f7]" />
            <span className="font-bold text-white">Hero Role Breakdown</span>
          </div>
          {data.roleBreakdown.length > 0 ? (
            <>
              <div className="h-[180px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.roleBreakdown}
                      dataKey="count"
                      nameKey="role"
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={75}
                      paddingAngle={2}
                    >
                      {data.roleBreakdown.map((entry, i) => {
                        const roleColors: Record<string, string> = {
                          Carry: '#f97316',
                          Mid: '#a855f7',
                          Offlane: '#22c55e',
                          Support: '#00d4ff',
                          'Hard Support': '#3b82f6',
                        };
                        return <Cell key={i} fill={roleColors[entry.role] ?? '#334155'} />;
                      })}
                    </Pie>
                    <Tooltip {...tooltipStyle} formatter={(v) => [`${v} picks`, '']} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 space-y-1">
                {data.roleBreakdown.map((r, i) => {
                  const roleColors: Record<string, string> = {
                    Carry: '#f97316',
                    Mid: '#a855f7',
                    Offlane: '#22c55e',
                    Support: '#00d4ff',
                    'Hard Support': '#3b82f6',
                  };
                  const color = roleColors[r.role] ?? '#334155';
                  const total = data.roleBreakdown.reduce((a, b) => a + b.count, 0);
                  return (
                    <div key={i} className="flex items-center gap-2">
                      <div className="h-2.5 w-2.5 flex-shrink-0 rounded-full" style={{ background: color }} />
                      <span className="flex-1 text-xs text-slate-400">{r.role}</span>
                      <span className="font-mono text-xs" style={{ color }}>
                        {r.count}
                      </span>
                      <span className="text-xs text-slate-600">
                        {total > 0 ? Math.round((r.count / total) * 100) : 0}%
                      </span>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <p className="text-slate-500">No role data</p>
          )}
        </div>

        <div className="rounded-xl border border-slate-700 bg-slate-800/50 p-5">
          <div className="mb-5 flex items-center gap-2">
            <Swords className="h-4 w-4 text-[#00d4ff]" />
            <span className="font-bold text-white">Radiant vs Dire</span>
          </div>
          <div className="mb-4">
            <div className="mb-1.5 flex justify-between text-sm">
              <span className="font-medium text-emerald-400">🌿 Radiant</span>
              <span className="font-mono font-bold text-emerald-400">
                {data.sidePerformance.radiantWinRate}%
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-700">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#10b981] to-[#059669] transition-all duration-700"
                style={{ width: `${data.sidePerformance.radiantWinRate}%` }}
              />
            </div>
            <div className="mt-1 text-xs text-slate-600">
              {data.sidePerformance.radiantWins}W / {data.sidePerformance.radiantGames} games
            </div>
          </div>
          <div className="mb-5">
            <div className="mb-1.5 flex justify-between text-sm">
              <span className="font-medium text-rose-400">🔥 Dire</span>
              <span className="font-mono font-bold text-rose-400">{data.sidePerformance.direWinRate}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-700">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#ef4444] to-[#dc2626] transition-all duration-700"
                style={{ width: `${data.sidePerformance.direWinRate}%` }}
              />
            </div>
            <div className="mt-1 text-xs text-slate-600">
              {data.sidePerformance.direWins}W / {data.sidePerformance.direGames} games
            </div>
          </div>
          <div className="mb-4 flex items-center justify-between rounded-lg border border-slate-700/50 bg-slate-900/50 p-3">
            <span className="text-sm text-slate-400">Preferred side</span>
            <span
              className={`rounded-full border px-3 py-1 text-sm font-semibold ${
                data.sidePerformance.preferredSide === 'Radiant' ||
                String(data.sidePerformance.preferredSide).toLowerCase().includes('rad')
                  ? 'border-emerald-500/30 bg-emerald-500/20 text-emerald-400'
                  : 'border-rose-500/30 bg-rose-500/20 text-rose-400'
              }`}
            >
              {data.sidePerformance.preferredSide}
            </span>
          </div>
          <div className="mt-4 border-t border-slate-700/50 pt-4">
            <div className="mb-2 flex justify-between text-sm">
              <span className="text-slate-400">Hero pool breadth</span>
              <span className="font-mono font-bold text-[#a855f7]">
                {data.heroBreadth.uniqueHeroes} heroes
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-slate-700">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#a855f7] to-[#00d4ff]"
                style={{ width: `${Math.min(100, data.heroBreadth.diversityScore * 2)}%` }}
              />
            </div>
            <div className="mt-1 text-xs text-slate-600">
              Diversity score: {data.heroBreadth.diversityScore}%
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-700 bg-slate-800/50 p-5">
        <div className="mb-4 flex items-center gap-2 text-white">
          <Trophy className="h-4 w-4 text-amber-400" />
          <span className="font-bold">Best Performances</span>
        </div>
        {data.bestGames.length === 0 ? (
          <p className="text-slate-500">No data</p>
        ) : (
          data.bestGames.map((game, i) => (
            <div key={game.matchId + String(i)} className="border-b border-slate-700/30 py-3 last:border-0">
              <div className="flex items-center gap-3">
                <div className="w-6 text-center">
                  {i === 0 ? (
                    <Crown className="mx-auto h-4 w-4 text-amber-400" />
                  ) : (
                    <span className="font-mono text-xs text-slate-600">#{i + 1}</span>
                  )}
                </div>
                <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg border border-[#a855f7]/30 bg-[#a855f7]/20 text-xs font-bold text-[#a855f7]">
                  {game.hero
                    .split(' ')
                    .map((w) => w[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-slate-200">{game.hero}</div>
                  <div className="text-xs text-slate-600">
                    {game.kills}/{game.deaths}/{game.assists} · {game.duration}min
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono text-sm font-bold text-[#00d4ff]">{game.gpm}</div>
                  <div className="text-xs text-slate-600">GPM</div>
                </div>
                <div
                  className={`w-12 text-center text-xs font-bold ${
                    game.result === 'Win'
                      ? 'rounded-full border border-emerald-500/30 bg-emerald-500/20 text-emerald-400'
                      : 'rounded-full border border-rose-500/30 bg-rose-500/20 text-rose-400'
                  }`}
                >
                  {game.result}
                </div>
              </div>
              <MatchActionLinks
                matchId={game.matchId}
                tournamentId={game.tournamentId}
                tournamentName={game.tournamentName}
                opponentTeam={game.opponentTeam}
                opponentTeamId={game.opponentTeamId}
              />
            </div>
          ))
        )}
      </div>
    </motion.div>
  );
}
