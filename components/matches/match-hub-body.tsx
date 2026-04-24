'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  Activity,
  BarChart3,
  Clock,
  Flame,
  Shield,
  Swords,
  TrendingUp,
  Trophy,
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
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  MatchAnalyticsData,
  MatchHubDashboard,
  MatchListItem,
  MatchHubTournamentRow,
  MatchHubTopTeam,
} from '@/lib/api-service';

function tournamentExploreHref(t: MatchHubTournamentRow): string {
  if (t.tournamentId && t.tournamentId !== '0') return `/tournaments/${t.tournamentId}`;
  return `/tournaments?search=${encodeURIComponent(t.name)}`;
}

function teamExploreHref(t: MatchHubTopTeam): string {
  if (t.teamId && t.teamId !== '0') return `/teams/${t.teamId}`;
  return `/teams?search=${encodeURIComponent(t.name)}`;
}

function teamRowHref(
  id: string | undefined,
  name: string,
): { href: string; isExact: boolean } {
  if (id && id !== '0') return { href: `/teams/${id}`, isExact: true };
  return { href: `/teams?search=${encodeURIComponent(name)}`, isExact: false };
}
import { formatDurationHms } from '@/lib/api-service';

const tooltipStyle = {
  contentStyle: {
    background: 'rgba(15, 23, 42, 0.95)',
    border: '1px solid #334155',
    borderRadius: '8px',
    color: '#f1f5f9',
    backdropFilter: 'blur(8px)' as const,
    fontSize: '13px',
  },
  cursor: { fill: 'rgba(0, 212, 255, 0.05)' },
};

const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.04 } },
};

const rowVariants = {
  hidden: { opacity: 0, x: -8 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.2 } },
};

function TeamAvatar({ logo, name, size = 32 }: { logo?: string; name?: string; size?: number }) {
  const [err, setErr] = useState(false);
  const initials = (name ?? '??')
    .split(/[\s_-]/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  if (logo && !err) {
    return (
      <img
        src={logo}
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
      className="flex flex-shrink-0 items-center justify-center rounded-full border border-slate-600/50 bg-slate-700 text-slate-300"
      style={{ width: size, height: size, fontSize: size * 0.35 }}
    >
      {initials}
    </div>
  );
}

const formatDurationSec = (seconds: number): string => {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
};

const formatRelativeTime = (dateStr: string): string => {
  const diff = Date.now() - new Date(dateStr).getTime();
  const h = Math.floor(diff / 3_600_000);
  if (h < 1) return 'Just now';
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d} day${d > 1 ? 's' : ''} ago`;
  return new Date(dateStr).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};

type HubBodyProps = {
  hub: MatchHubDashboard | null;
  hubLoading: boolean;
  analytics: MatchAnalyticsData | null;
  analyticsLoading: boolean;
  analyticsError: string | null;
};

function GoldNwCard({ analytics, loading }: { analytics: MatchAnalyticsData | null; loading: boolean }) {
  const pct = analytics?.nwWinCorrelation;
  return (
    <div className="rounded-xl border border-slate-700 bg-slate-800/50 p-5 backdrop-blur-sm">
      <div className="mb-4 flex items-center gap-2">
        <TrendingUp className="h-4 w-4 text-[#fbbf24]" />
        <span className="font-bold text-white">Gold → Victory</span>
      </div>
      <p className="mb-4 text-xs text-slate-500">
        % of matches won by the team with higher Net Worth
      </p>
      {loading && !analytics ? (
        <div className="h-24 animate-pulse rounded-lg bg-slate-700/50" />
      ) : (
        <>
          <div className="py-4 text-center">
            <div
              className="text-5xl font-mono font-bold text-[#fbbf24] drop-shadow-[0_0_12px_rgba(251,191,36,0.4)]"
            >
              {pct != null && !Number.isNaN(pct) ? `${pct}%` : '—'}
            </div>
            <div className="mt-2 text-sm text-slate-400">matches won by gold leader</div>
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-slate-700">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#fbbf24] to-[#f59e0b] shadow-[0_0_8px_rgba(251,191,36,0.4)]"
              style={{ width: `${Math.min(100, pct ?? 0)}%` }}
            />
          </div>
          <div className="mt-2 text-center text-xs text-slate-600">
            Correlation between net worth advantage and match outcome
          </div>
        </>
      )}
    </div>
  );
}

export function MatchHubBody({
  hub,
  hubLoading: _hl,
  analytics,
  analyticsLoading,
  analyticsError: _ae,
}: HubBodyProps) {

  if (!hub && _hl) {
    return (
      <div className="mb-8 space-y-4">
        <div className="h-32 animate-pulse rounded-xl bg-slate-800/50" />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-xl bg-slate-800/50" />
          ))}
        </div>
      </div>
    );
  }

  if (!hub) return null;

  const totalM = hub.totalMatches ?? analytics?.totalMatches ?? 0;
  const mp = analytics?.metaPulse;
  const avgMin = hub.avgMatchLength > 0 ? hub.avgMatchLength : (mp?.avgDuration ?? 0);
  const kpmShow = hub.kpm > 0 ? hub.kpm : (mp?.kpm ?? 0);
  const radW = hub.globalRadiantWinRate > 0 ? hub.globalRadiantWinRate : (mp?.radiantWinRate ?? 0);
  const dirW = hub.direWinRate > 0 ? hub.direWinRate : (mp?.direWinRate ?? 0);
  const radFaction = hub.hubFaction?.radiant;
  const dirFaction = hub.hubFaction?.dire;
  const dist =
    hub.hubDistribution.length > 0
      ? hub.hubDistribution
      : (analytics?.distribution.map((d) => ({ range: d.range, count: d.count })) ?? []);
  const actData = hub.activityTrend.length > 0 ? hub.activityTrend : [];
  const maxDist = dist.length > 0 ? Math.max(...dist.map((d) => d.count), 0) : 0;

  return (
    <div className="mb-8 space-y-6">
      <div
        className="relative overflow-hidden rounded-xl border border-slate-700 bg-slate-800/50 p-6
          backdrop-blur-sm"
      >
        <div className="absolute inset-0 bg-gradient-to-r from-[#a855f7]/5 via-transparent to-[#00d4ff]/5" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div
              className="flex h-14 w-14 items-center justify-center rounded-xl border border-[#a855f7]/30
                bg-[#a855f7]/20 shadow-[0_0_20px_rgba(168,85,247,0.3)]"
            >
              <Activity className="h-7 w-7 text-[#a855f7]" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">
                META <span className="text-[#a855f7]">PULSE</span>
              </h1>
              <p className="text-sm text-slate-400">Match analytics · {totalM.toLocaleString()} matches</p>
            </div>
          </div>
          <div
            className="flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10
              px-4 py-2"
          >
            <div className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
            <span className="text-sm font-medium text-emerald-400">Live from API</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
        {[
          {
            icon: Swords,
            color: '#00d4ff',
            v: totalM.toLocaleString(),
            l: 'Total Matches',
          },
          { icon: Clock, color: '#a855f7', v: `${avgMin.toFixed(1)} min`, l: 'Avg Duration' },
          {
            icon: Flame,
            color: '#ef4444',
            v: `${kpmShow.toFixed(2)} KPM`,
            l: 'Kills / Min',
            kpm: kpmShow,
          },
          { icon: Shield, color: '#10b981', v: `${radW.toFixed(1)}%`, l: 'Radiant Win Rate' },
          { icon: Shield, color: '#ef4444', v: `${dirW.toFixed(1)}%`, l: 'Dire Win Rate' },
        ].map((row, i) => {
          const Icon = row.icon;
          return (
            <div
              key={i}
              className="flex items-center gap-4 rounded-xl border border-slate-700 bg-slate-800/50
                p-4 backdrop-blur-sm transition-all duration-300"
              style={{ borderColor: undefined }}
            >
              <div
                className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg border"
                style={{
                  backgroundColor: `${row.color}1a`,
                  borderColor: `${row.color}33`,
                }}
              >
                <Icon className="h-5 w-5" style={{ color: row.color }} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <div className="font-mono text-2xl font-bold text-white">{row.v}</div>
                  {'kpm' in row && row.kpm != null && (row.kpm > 1.5 || row.kpm < 1.0) && (
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                        row.kpm > 1.5
                          ? 'bg-rose-500/20 text-rose-400'
                          : 'bg-slate-600/30 text-slate-500'
                      }`}
                    >
                      {row.kpm > 1.5 ? 'Bloodbath' : 'Passive'}
                    </span>
                  )}
                </div>
                <div className="mt-0.5 text-xs text-slate-400">{row.l}</div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div
            className="h-full rounded-xl border border-slate-700 bg-slate-800/50 p-4
              backdrop-blur-sm"
          >
            <div className="mb-1 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Activity className="h-4 w-4 text-[#00d4ff]" />
                Match Activity
              </div>
              {actData.length > 0 ? (
                <span className="text-xs text-slate-500">
                  {actData.reduce((a, b) => a + b.count, 0).toLocaleString()} in {actData.length}d
                </span>
              ) : null}
            </div>
            <p className="mb-3 text-xs text-slate-500">Matches played per day — last 14 days</p>
            <div className="h-[220px] w-full">
              {actData.length === 0 ? (
                <div className="flex h-full items-center justify-center text-sm text-slate-500">No activity data</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={actData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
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
                      tick={{ fill: '#94a3b8', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      stroke="#334155"
                    />
                    <YAxis
                      tick={{ fill: '#94a3b8', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      stroke="#334155"
                    />
                    <Tooltip
                      {...tooltipStyle}
                      formatter={(v) => [`${v} matches`, 'Count']}
                    />
                    <Area
                      type="monotone"
                      dataKey="count"
                      stroke="#00d4ff"
                      strokeWidth={2}
                      fill="url(#gradCyan)"
                      filter="url(#glowCyan)"
                      dot={{ fill: '#00d4ff', r: 3 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>

        <div>
          <div
            className="h-full rounded-xl border border-slate-700 bg-slate-800/50 p-4
              backdrop-blur-sm"
          >
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
              <Swords className="h-4 w-4 text-[#00d4ff]" />
              Faction Balance
            </div>
            <div className="mb-4">
              <div className="mb-1.5 flex justify-between text-sm">
                <span className="font-medium text-emerald-400">🌿 Radiant</span>
                <span className="font-mono font-bold text-emerald-400">{radW.toFixed(1)}%</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-slate-700">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#10b981] to-[#059669] transition-all
                    duration-1000"
                  style={{ width: `${Math.min(100, radW)}%` }}
                />
              </div>
              <div className="mt-1 text-xs text-slate-600">
                {radFaction ?
                  `${radFaction.avgGpm.toFixed(0)} avg GPM · ${(radFaction.avgTowerDmg / 1000).toFixed(1)}k tower DMG`
                : ' '}
              </div>
            </div>
            <div className="mb-5">
              <div className="mb-1.5 flex justify-between text-sm">
                <span className="font-medium text-rose-400">🔥 Dire</span>
                <span className="font-mono font-bold text-rose-400">{dirW.toFixed(1)}%</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-slate-700">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#ef4444] to-[#dc2626] transition-all
                    duration-1000"
                  style={{ width: `${Math.min(100, dirW)}%` }}
                />
              </div>
              <div className="mt-1 text-xs text-slate-600">
                {dirFaction ?
                  `${dirFaction.avgGpm.toFixed(0)} avg GPM · ${(dirFaction.avgTowerDmg / 1000).toFixed(1)}k tower DMG`
                : ' '}
              </div>
            </div>
            <div className="mb-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-700" />
              <span className="font-mono text-xs text-slate-500">VS</span>
              <div className="h-px flex-1 bg-slate-700" />
            </div>
            <div className="flex h-3 overflow-hidden rounded-full bg-slate-700">
              <div
                className="bg-gradient-to-r from-[#10b981] to-[#059669] transition-all duration-1000"
                style={{ width: `${(radW / (radW + dirW || 1)) * 100}%` }}
              />
              <div className="flex-1 bg-gradient-to-r from-[#ef4444] to-[#dc2626]" />
            </div>
            <div className="mt-1 flex justify-between text-xs text-slate-500">
              <span>Radiant</span>
              <span>Dire</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div
            className="h-full rounded-xl border border-slate-700 bg-slate-800/50 p-4
              backdrop-blur-sm"
          >
            <div className="mb-1 flex items-center gap-2 text-sm font-semibold text-white">
              <BarChart3 className="h-4 w-4 text-[#00d4ff]" />
              Intensity Distribution
            </div>
            <p className="mb-3 text-xs text-slate-500">Match duration (range → count)</p>
            <div className="h-[200px] w-full">
              {dist.length === 0 ? (
                <div className="flex h-full items-center justify-center text-sm text-slate-500">No data</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dist} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                    <defs>
                      <filter id="glowCyanBar">
                        <feGaussianBlur stdDeviation="2" result="blur" />
                        <feMerge>
                          <feMergeNode in="blur" />
                          <feMergeNode in="SourceGraphic" />
                        </feMerge>
                      </filter>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                    <XAxis
                      dataKey="range"
                      tick={{ fill: '#94a3b8', fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: '#94a3b8', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      {...tooltipStyle}
                      formatter={(v) => [`${v} matches`, 'Count']}
                    />
                    <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                      {dist.map((entry, i) => {
                        const isMax = maxDist > 0 && entry.count === maxDist;
                        return (
                          <Cell
                            key={i}
                            fill={isMax ? '#00d4ff' : '#334155'}
                            fillOpacity={isMax ? 1 : 0.7}
                            style={isMax ? { filter: 'url(#glowCyanBar)' } : undefined}
                          />
                        );
                      })}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Count per duration bucket (X = range, Y = matches)
            </p>
          </div>
        </div>
        <HallOfRecords hub={hub} analytics={analytics} />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div
          className="rounded-xl border border-slate-700 bg-slate-800/50 p-4
            backdrop-blur-sm"
        >
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
            <Trophy className="h-4 w-4 text-amber-400" />
            Top Tournaments
          </div>
          {hub.topTournaments.length === 0 ?
            <p className="text-sm text-slate-500">No data</p>
            : hub.topTournaments.map((t, i) => {
              const maxC = Math.max(...hub.topTournaments.map((x) => x.matchCount), 1);
              return (
                <Link
                  key={i}
                  href={tournamentExploreHref(t)}
                  scroll={false}
                  className="group mb-3 block last:mb-0 rounded-md
                    transition-colors hover:bg-slate-800/50"
                >
                  <div className="mb-1 flex justify-between text-xs">
                    <span
                      className="mr-2 flex-1 truncate text-slate-300
                        transition-colors group-hover:text-[#00d4ff]"
                    >
                      {t.name}
                    </span>
                    <span className="font-mono text-[#00d4ff]">{t.matchCount}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-slate-700">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#00d4ff] to-[#0ea5e9]"
                      style={{ width: `${(t.matchCount / maxC) * 100}%` }}
                    />
                  </div>
                </Link>
              );
            })
          }
        </div>
        <div
          className="rounded-xl border border-slate-700 bg-slate-800/50 p-4
            backdrop-blur-sm"
        >
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
            <Users className="h-4 w-4 text-[#00d4ff]" />
            Top Teams
          </div>
          {hub.topTeams.length === 0 ?
            <p className="text-sm text-slate-500">No data</p>
            : hub.topTeams.map((team, i) => (
              <Link
                key={i}
                href={teamExploreHref(team)}
                scroll={false}
                className="flex items-center gap-3 border-b border-slate-700/30 py-2
                  last:border-0 transition-colors hover:bg-slate-800/40"
              >
                <div
                  className={`flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    i === 0
                      ? 'border border-amber-500/30 bg-amber-500/20 text-amber-400'
                      : i === 1
                        ? 'border border-slate-500/30 bg-slate-500/20 text-slate-300'
                        : i === 2
                          ? 'border border-orange-800/30 bg-orange-900/20 text-orange-400'
                          : 'border border-slate-600/30 bg-slate-700/50 text-slate-600'
                  }`}
                >
                  {i + 1}
                </div>
                <TeamAvatar logo={team.logo} name={team.name} size={24} />
                <span
                  className="flex-1 truncate text-sm text-slate-200
                    hover:text-[#00d4ff]"
                >
                  {team.name}
                </span>
                <span className="text-sm font-mono font-bold text-emerald-400">{team.wins}W</span>
              </Link>
            ))
          }
        </div>
        <div>
          <GoldNwCard analytics={analytics} loading={analyticsLoading} />
        </div>
      </div>
    </div>
  );
}

function HallOfRecords({
  hub,
  analytics,
}: {
  hub: MatchHubDashboard;
  analytics: MatchAnalyticsData | null;
}) {
  const long = hub.hubRecords.longest;
  const short = hub.hubRecords.shortest;
  const blood = hub.hubRecords.bloodiest;
  const mId = (s: string | undefined) => (s && s !== '0' ? s : null);
  const cards: {
    key: string;
    title: string;
    sub: string;
    color: string;
    icon: typeof Clock;
    href: string | null;
    value: string;
    subId: string;
  }[] = [
    {
      key: 'longest',
      title: 'The Marathon',
      sub: 'Longest match',
      color: '#fbbf24',
      icon: Clock,
      href:
        mId(long?.id) ? `/matches/${long!.id}` : mId(analytics?.records.marathon.matchId) ?
          `/matches/${analytics!.records.marathon.matchId}`
        : null,
      value: long && long.valueSec > 0 ? formatDurationHms(long.valueSec) : (analytics?.records.marathon.displayValue ?? '—'),
      subId: long?.id ? `Match #${long.id}` : `Match #${analytics?.records.marathon.matchId ?? '—'}`,
    },
    {
      key: 'shortest',
      title: 'The Stomp',
      sub: 'Shortest match',
      color: '#00d4ff',
      icon: Zap,
      href:
        mId(short?.id) ? `/matches/${short!.id}` : mId(analytics?.records.stomp.matchId) ?
          `/matches/${analytics!.records.stomp.matchId}`
        : null,
      value: short && short.valueSec > 0 ? formatDurationHms(short.valueSec) : (analytics?.records.stomp.displayValue ?? '—'),
      subId: short?.id ? `Match #${short.id}` : `Match #${analytics?.records.stomp.matchId ?? '—'}`,
    },
    {
      key: 'bloodiest',
      title: 'The Bloodbath',
      sub: 'Highest kills',
      color: '#ef4444',
      icon: Swords,
      href:
        mId(blood?.id) ? `/matches/${blood!.id}` : mId(analytics?.records.bloodbath.matchId) ?
          `/matches/${analytics!.records.bloodbath.matchId}`
        : null,
      value: blood && blood.value != null
        ? `${blood.value} kills`
        : (analytics?.records.bloodbath.displayValue ?? '—'),
      subId: blood?.id ? `Match #${blood.id}` : `Match #${analytics?.records.bloodbath.matchId ?? '—'}`,
    },
  ];

  return (
    <div
      className="h-full rounded-xl border border-slate-700 bg-slate-800/50 p-4
        backdrop-blur-sm"
    >
      <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
        <Trophy className="h-4 w-4 text-amber-400" />
        Hall of Records
      </div>
      <div className="space-y-2">
      {cards.map((card) => {
        const Icon = card.icon;
        const inner = (
          <div
            className={`rounded-xl border border-slate-700/80 bg-slate-900/50 p-4 transition-all
              last:mb-0 ${card.href ? 'group cursor-pointer hover:border-[#00d4ff]/40' : ''}`}
          >
            <div className="mb-2 flex items-center gap-2">
              <Icon className="h-4 w-4" style={{ color: card.color }} />
              <div>
                <div className="text-xs font-semibold" style={{ color: card.color }}>
                  {card.title}
                </div>
                <div className="text-xs text-slate-600">{card.sub}</div>
              </div>
            </div>
            <div
              className="font-mono text-2xl font-bold"
              style={{ color: card.color, filter: `drop-shadow(0 0 8px ${card.color}44)` }}
            >
              {card.value}
            </div>
            <div className="mt-1 flex items-center justify-between text-xs text-slate-600">
              <span>{card.subId}</span>
              {card.href ?
                <span className="opacity-0 transition-opacity group-hover:opacity-100">View →</span>
              : null}
            </div>
          </div>
        );
        return card.href ? (
          <Link key={card.key} href={card.href} scroll={false} className="block">
            {inner}
          </Link>
        ) : (
          <div key={card.key}>
            {inner}
          </div>
        );
      })}
      </div>
    </div>
  );
}

export { TeamAvatar, formatDurationSec, formatRelativeTime, containerVariants, rowVariants };

type MatchRowProps = { match: MatchListItem; variants: typeof rowVariants };

export function MatchFeedRow({ match, variants }: MatchRowProps) {
  const isRad = match.winner === 'radiant';
  const router = useRouter();
  return (
    <motion.div
      variants={variants}
      onClick={() => router.push(`/matches/${match.id}`, { scroll: false })}
      className="group mb-1.5 flex cursor-pointer items-center gap-4 rounded-xl border
        border-transparent bg-slate-800/30 px-5 py-4 transition-all duration-200
        hover:border-slate-700/50 hover:bg-slate-800/60"
    >
      <div className="hidden w-24 flex-shrink-0 md:block" onClick={(e) => e.stopPropagation()}>
        {match.tournamentName || match.tournamentId ?
          <Link
            href={
              match.tournamentId
                ? `/tournaments/${match.tournamentId}`
                : `/tournaments?search=${encodeURIComponent(match.tournamentName!)}`
            }
            scroll={false}
            className="block truncate text-xs text-slate-600 transition-colors hover:text-[#00d4ff]"
            onClick={(e) => e.stopPropagation()}
          >
            {match.tournamentName ?? 'Tournament'}
          </Link>
        : <span className="text-xs text-slate-600">—</span>}
      </div>
      <div className="flex min-w-0 flex-1 items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
        <Link
          href={teamRowHref(match.radiantTeam.id, match.radiantTeam.name).href}
          scroll={false}
          onClick={(e) => e.stopPropagation()}
          className={`flex min-w-0 max-w-full items-center justify-end gap-2
            ${isRad ? 'text-emerald-400' : 'text-slate-300'}`}
        >
          <span className="max-w-[120px] truncate text-sm font-semibold hover:underline">
            {match.radiantTeam.name}
          </span>
          <span className="hidden text-xs text-slate-600 sm:block">{match.radiantTeam.tag}</span>
          <TeamAvatar logo={match.radiantTeam.logo} name={match.radiantTeam.name} size={28} />
        </Link>
      </div>
      <div
        className="flex min-w-[100px] flex-shrink-0 items-center justify-center gap-2 font-mono
          text-xl font-bold"
      >
        <span className={isRad ? 'text-emerald-400' : 'text-slate-400'}>
          {match.radiantScore}
        </span>
        <span className="text-base text-slate-600">:</span>
        <span className={!isRad ? 'text-rose-400' : 'text-slate-400'}>{match.direScore}</span>
      </div>
      <div className="flex min-w-0 flex-1 items-center gap-2" onClick={(e) => e.stopPropagation()}>
        <Link
          href={teamRowHref(match.direTeam.id, match.direTeam.name).href}
          scroll={false}
          onClick={(e) => e.stopPropagation()}
          className={`flex min-w-0 max-w-full items-center gap-2
            ${!isRad ? 'text-rose-400' : 'text-slate-300'}`}
        >
          <TeamAvatar logo={match.direTeam.logo} name={match.direTeam.name} size={28} />
          <span className="hidden text-xs text-slate-600 sm:block">{match.direTeam.tag}</span>
          <span
            className="max-w-[120px] truncate text-sm font-semibold hover:underline
              text-inherit"
          >
            {match.direTeam.name}
          </span>
        </Link>
      </div>
      <div className="hidden flex-shrink-0 text-right sm:block">
        <div className="flex items-center justify-end gap-1 font-mono text-sm text-slate-400">
          <Clock className="h-3.5 w-3.5" />
          {formatDurationSec(match.duration)}
        </div>
        <div className="mt-0.5 text-xs text-slate-600">
          {formatRelativeTime(match.playedAt)}
        </div>
      </div>
    </motion.div>
  );
}
