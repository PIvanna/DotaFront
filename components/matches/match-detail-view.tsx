'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Calendar,
  Clock,
  Skull,
  Swords,
  Trophy,
  User,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { MatchDetail, MatchPlayerStats, MatchTeamInfo } from '@/lib/api-service';

function playerProfileHref(p: MatchPlayerStats): string | null {
  if (!p.playerId?.trim() || p.playerId === '0') return null;
  return `/players/${p.playerId}`;
}

function teamPageHref(t: MatchTeamInfo): string {
  if (t.id && t.id !== '0') return `/teams/${t.id}`;
  return `/teams?search=${encodeURIComponent(t.name)}`;
}

function tournamentPageHref(m: MatchDetail): string {
  if (m.tournamentId) return `/tournaments/${m.tournamentId}`;
  if (m.tournamentName) return `/tournaments?search=${encodeURIComponent(m.tournamentName)}`;
  return '/tournaments';
}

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

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function playerKda(p: MatchPlayerStats): number {
  const d = Math.max(1, p.deaths);
  return (p.kills + p.assists) / d;
}

function PlayerBlock({
  players,
  side,
  totalNw,
  team,
}: {
  players: MatchPlayerStats[];
  side: 'Radiant' | 'Dire';
  totalNw: number;
  team: MatchTeamInfo;
}) {
  const isRadiant = side === 'Radiant';
  const headerBg = isRadiant ? 'bg-emerald-500/5 border-b border-emerald-500/20' : 'bg-rose-500/5 border-b border-rose-500/20';
  const mvpIdx = useMemo(() => {
    if (players.length === 0) return 0;
    return players.reduce((best, p, i, arr) => (playerKda(p) > playerKda(arr[best]!) ? i : best), 0);
  }, [players]);

  return (
    <div className="mb-4 overflow-hidden rounded-xl border border-slate-700 bg-slate-800/50">
      <div className={`flex items-center justify-between px-5 py-3 ${headerBg}`}>
        <div className="flex items-center gap-3">
          <span
            className={`rounded-full border px-2 py-0.5 text-xs font-bold
              ${isRadiant ? 'border-emerald-500/30 bg-emerald-500/20 text-emerald-400' : 'border-rose-500/30 bg-rose-500/20 text-rose-400'}`}
          >
            {side}
          </span>
          <span className="text-sm text-slate-400">{players.length} Players</span>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <span className="text-amber-400/60">$</span>
          <span className="font-mono font-bold text-amber-400">{(totalNw / 1000).toFixed(1)}k Gold</span>
          <Link
            href={teamPageHref(team)}
            scroll={false}
            className="whitespace-nowrap text-xs font-medium text-[#00d4ff] hover:underline"
          >
            Team page →
          </Link>
        </div>
      </div>
      <div
        className="grid grid-cols-[2fr_1fr_1fr_1fr_1fr_1fr_1.5fr_1.5fr] gap-2 border-b border-slate-700/50
          px-5 py-2 text-xs font-medium text-slate-500"
      >
        <div className="flex items-center gap-1">
          <User className="h-3 w-3" /> Player
        </div>
        <div className="flex items-center justify-center gap-0.5 text-center">
          <Swords className="h-3 w-3" /> K
        </div>
        <div className="flex items-center justify-center gap-0.5 text-center">
          <Skull className="h-3 w-3" /> D
        </div>
        <div className="text-center">A</div>
        <div className="text-center">KDA</div>
        <div className="text-center">GPM</div>
        <div className="rounded bg-slate-700/50 px-1 text-center">Net Worth</div>
        <div className="text-center">Hero DMG</div>
      </div>
      {players.map((p, i) => {
        const kda = playerKda(p);
        const isMvp = i === mvpIdx;
        return (
          <div
            key={p.playerId || i}
            className={`grid grid-cols-[2fr_1fr_1fr_1fr_1fr_1fr_1.5fr_1.5fr] gap-2 border-b
              border-slate-700/20 px-5 py-3 last:border-0 hover:bg-slate-700/20
              ${isMvp ? (isRadiant ? 'bg-emerald-500/[0.05]' : 'bg-rose-500/[0.05]') : ''}`}
          >
            <div className="flex min-w-0 items-center gap-2">
              <div
                className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg
                  border border-[#a855f7]/30 bg-[#a855f7]/20 text-xs font-bold text-[#a855f7]"
              >
                {p.heroName
                  .split(' ')
                  .map((w) => w[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  {isMvp ?
                    <span
                      className="rounded border border-amber-500/20 bg-amber-500/10 px-1
                        text-xs font-bold text-amber-400"
                    >
                      MVP
                    </span>
                  : null}
                  {playerProfileHref(p) ?
                    <Link
                      href={playerProfileHref(p)!}
                      scroll={false}
                      className="truncate text-sm font-medium text-slate-200
                        hover:text-[#00d4ff] hover:underline"
                    >
                      {p.playerName}
                    </Link>
                  : <span className="truncate text-sm font-medium text-slate-200">
                      {p.playerName}
                    </span>}
                </div>
                <div className="truncate text-xs text-slate-500">{p.heroName}</div>
              </div>
            </div>
            <div className="text-center font-mono text-sm font-bold text-emerald-400">
              {p.kills}
            </div>
            <div className="text-center font-mono text-sm font-bold text-rose-400">{p.deaths}</div>
            <div className="text-center font-mono text-sm text-[#00d4ff]">{p.assists}</div>
            <div
              className={`text-center font-mono text-sm font-bold
                ${kda >= 5 ? 'text-amber-400' : kda >= 3 ? 'text-[#00d4ff]' : 'text-slate-400'}`}
            >
              {kda.toFixed(2)}
            </div>
            <div className="text-center font-mono text-sm text-[#00d4ff]">{p.gpm}</div>
            <div className="text-center">
              <div
                className="inline-block rounded border border-amber-500/15 bg-amber-500/10 px-2
                  py-0.5 font-mono text-sm font-bold text-amber-400"
              >
                {(p.netWorth / 1000).toFixed(1)}k
              </div>
            </div>
            <div className="text-center font-mono text-sm text-orange-400">
              {(p.heroDamage / 1000).toFixed(1)}k
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function MatchDetailView({ match }: { match: MatchDetail }) {
  const rWin = match.winner === 'radiant';
  const dWin = match.winner === 'dire';
  const radNw =
    match.netWorthComparison?.radiantTotal ??
    match.radiantTotalGold ??
    match.radiantPlayers.reduce((a, p) => a + p.netWorth, 0);
  const direNw =
    match.netWorthComparison?.direTotal ??
    match.direTotalGold ??
    match.direPlayers.reduce((a, p) => a + p.netWorth, 0);
  const nwc = match.netWorthComparison;
  const gxc = match.goldXpComparison;
  const chartData =
    gxc ?
      [
        {
          name: 'Total net worth',
          Radiant: gxc.radiantNetWorth,
          Dire: gxc.direNetWorth,
        },
        {
          name: 'Total XP (est.)',
          Radiant: gxc.radiantTotalXp,
          Dire: gxc.direTotalXp,
        },
      ]
    : [
        { name: 'Total net worth', Radiant: radNw, Dire: direNw },
        {
          name: 'Total XP (est.)',
          Radiant: match.radiantPlayers.reduce((a, p) => a + p.xpm * (match.duration / 60), 0),
          Dire: match.direPlayers.reduce((a, p) => a + p.xpm * (match.duration / 60), 0),
        },
      ];

  return (
    <div className="min-h-screen text-slate-100" style={{ background: '#0f172a' }}>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Link
          href="/matches"
          scroll={false}
          className="group mb-4 inline-flex items-center gap-2 text-sm text-slate-400
            transition-colors hover:text-white"
        >
          <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
          Back to Matches
        </Link>

        <nav
          className="mb-6 flex flex-wrap gap-2 text-sm"
          aria-label="Browse players, teams, tournaments"
        >
          <Link
            href="/players"
            scroll={false}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700
              bg-slate-800/50 px-3 py-1.5 text-slate-300 transition-colors
              hover:border-[#00d4ff]/40 hover:text-[#00d4ff]"
          >
            <User className="h-3.5 w-3.5" />
            Players
          </Link>
          <Link
            href="/teams"
            scroll={false}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700
              bg-slate-800/50 px-3 py-1.5 text-slate-300 transition-colors
              hover:border-[#00d4ff]/40 hover:text-[#00d4ff]"
          >
            <Users className="h-3.5 w-3.5" />
            Teams
          </Link>
          <Link
            href="/tournaments"
            scroll={false}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700
              bg-slate-800/50 px-3 py-1.5 text-slate-300 transition-colors
              hover:border-[#00d4ff]/40 hover:text-[#00d4ff]"
          >
            <Trophy className="h-3.5 w-3.5" />
            Tournaments
          </Link>
          <Link
            href={tournamentPageHref(match)}
            scroll={false}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700
              bg-slate-800/50 px-3 py-1.5 text-slate-300 transition-colors
              hover:border-[#a855f7]/40 hover:text-[#a855f7]"
          >
            This tournament
          </Link>
        </nav>

        <div className="mb-6 overflow-hidden rounded-xl border border-slate-700 bg-slate-800/50">
          <div
            className="relative p-8"
            style={{
              background:
                'linear-gradient(135deg, rgba(16,185,129,0.08) 0%, rgba(15,23,42,0) 40%, rgba(15,23,42,0) 60%, rgba(239,68,68,0.08) 100%)',
            }}
          >
            <div className="mb-6 text-center">
              <Link
                href={tournamentPageHref(match)}
                scroll={false}
                className="text-sm text-slate-400 transition-colors
                  hover:text-[#00d4ff] hover:underline"
              >
                {match.tournamentName ?? 'Open tournaments'}
              </Link>
            </div>
            <div className="flex flex-col items-center justify-center gap-8 md:flex-row">
              <Link
                href={teamPageHref(match.radiantTeam)}
                scroll={false}
                className="group flex flex-1 flex-col items-center gap-3"
              >
                <TeamAvatar
                  logo={match.radiantTeam.logo}
                  name={match.radiantTeam.name}
                  size={64}
                />
                <div className="text-center">
                  <div
                    className={`text-lg font-bold transition-colors
                      group-hover:text-[#00d4ff] ${rWin ? 'text-emerald-400' : 'text-slate-300'}`}
                  >
                    {match.radiantTeam.name}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
                    <span className="rounded border border-emerald-500/20 px-2 py-0.5 text-xs text-emerald-500/80">
                      Radiant
                    </span>
                    {rWin ?
                      <span
                        className="rounded-full border border-emerald-500/30 bg-emerald-500/20
                          px-2 py-0.5 text-xs font-bold text-emerald-400"
                      >
                        VICTORY
                      </span>
                    : null}
                  </div>
                </div>
              </Link>
              <div className="flex flex-shrink-0 items-center gap-4">
                <span
                  className={`text-5xl font-mono font-bold md:text-6xl
                    ${rWin ? 'text-emerald-400' : 'text-slate-500'}`}
                >
                  {match.radiantScore}
                </span>
                <span className="text-3xl text-slate-600">:</span>
                <span
                  className={`text-5xl font-mono font-bold md:text-6xl
                    ${dWin ? 'text-rose-400' : 'text-slate-500'}`}
                >
                  {match.direScore}
                </span>
              </div>
              <Link
                href={teamPageHref(match.direTeam)}
                scroll={false}
                className="group flex flex-1 flex-col items-center gap-3"
              >
                <TeamAvatar
                  logo={match.direTeam.logo}
                  name={match.direTeam.name}
                  size={64}
                />
                <div className="text-center">
                  <div
                    className={`text-lg font-bold transition-colors
                      group-hover:text-[#00d4ff] ${dWin ? 'text-rose-400' : 'text-slate-300'}`}
                  >
                    {match.direTeam.name}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
                    {dWin ?
                      <span
                        className="rounded-full border border-rose-500/30 bg-rose-500/20
                          px-2 py-0.5 text-xs font-bold text-rose-400"
                      >
                        VICTORY
                      </span>
                    : null}
                    <span className="rounded border border-rose-500/20 px-2 py-0.5 text-xs text-rose-500/80">
                      Dire
                    </span>
                  </div>
                </div>
              </Link>
            </div>
            <div className="mt-6 flex flex-wrap justify-center gap-1.5 text-sm text-slate-400">
              <Clock className="h-4 w-4" />
              {formatDuration(match.duration)}
            </div>
            <div
              className="mt-6 flex flex-wrap justify-center gap-6 text-xs
                text-slate-500"
            >
              <span className="flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                {formatDate(match.playedAt)}
              </span>
              <span className="flex items-center gap-1">
                <Trophy className="h-3.5 w-3.5 text-amber-400/60" />
                {match.tournamentName ?? '—'}
              </span>
              <span className="font-mono text-slate-600">#{match.id}</span>
            </div>
          </div>
        </div>

        {nwc ?
          <div
            className="mb-4 rounded-xl border border-slate-700 bg-slate-800/50 p-5
              backdrop-blur-sm"
          >
            <div className="mb-5 text-lg font-bold text-white">Net worth advantage</div>
            <div className="mb-5 grid grid-cols-3 items-center gap-4">
              <div>
                <div className="mb-1 text-xs uppercase tracking-wider text-slate-400">
                  RADIANT
                </div>
                <div
                  className={`text-2xl font-mono font-bold
                    ${nwc.leader === 'Radiant' ? 'text-emerald-400' : 'text-slate-400'}`}
                >
                  {(nwc.radiantTotal / 1000).toFixed(1)}k
                </div>
              </div>
              <div className="text-center text-sm font-medium text-slate-600">vs</div>
              <div className="text-right">
                <div className="mb-1 text-xs uppercase tracking-wider text-slate-400">DIRE</div>
                <div
                  className={`text-2xl font-mono font-bold
                    ${nwc.leader === 'Dire' ? 'text-rose-400' : 'text-slate-400'}`}
                >
                  {(nwc.direTotal / 1000).toFixed(1)}k
                </div>
              </div>
            </div>
            <div
              className={`rounded-lg border p-4
                ${nwc.leader === 'Radiant' ? 'border-emerald-500/20 bg-emerald-500/5' : 'border-rose-500/20 bg-rose-500/5'}`}
            >
              <div
                className={`mb-1 text-xs uppercase tracking-wider
                  ${nwc.leader === 'Radiant' ? 'text-emerald-500/70' : 'text-rose-500/70'}`}
              >
                ADVANTAGE
              </div>
              <div
                className={`font-bold
                  ${nwc.leader === 'Radiant' ? 'text-emerald-400' : 'text-rose-400'}`}
              >
                {nwc.leader} +{(nwc.leaderAmount / 1000).toFixed(1)}k
              </div>
              {nwc.leadMatchesWinner ?
                <div className="mt-1 text-xs text-slate-500">Gold leader matched the winner.</div>
              : null}
            </div>
          </div>
        : null}

        <PlayerBlock
          players={match.radiantPlayers}
          side="Radiant"
          totalNw={radNw}
          team={match.radiantTeam}
        />
        <PlayerBlock
          players={match.direPlayers}
          side="Dire"
          totalNw={direNw}
          team={match.direTeam}
        />

        <div
          className="rounded-xl border border-slate-700 bg-slate-800/50 p-5
            backdrop-blur-sm"
        >
          <div className="mb-2 flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-[#00d4ff]" />
            <span className="font-bold text-white">Gold and XP comparison</span>
          </div>
          <p className="mb-5 text-xs text-slate-500">
            Gold: total net worth. XP: XPM × match duration (minutes) per player (estimate if no
            per-minute data).
          </p>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} barCategoryGap="30%" margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#94a3b8', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${(Number(v) / 1000).toFixed(0)}k`}
                />
                <Bar dataKey="Radiant" fill="#10b981" radius={[4, 4, 0, 0]} name="Radiant" />
                <Bar dataKey="Dire" fill="#ef4444" radius={[4, 4, 0, 0]} name="Dire" />
                <Tooltip
                  {...tooltipStyle}
                  formatter={(v) => {
                    const n = Number(v);
                    return [`${(n / 1000).toFixed(1)}k`, ''];
                  }}
                />
                <Legend wrapperStyle={{ color: '#94a3b8', fontSize: 12 }} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
