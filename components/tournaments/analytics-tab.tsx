'use client';

import type { ComponentType } from 'react';
import Link from 'next/link';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BarChart3, Clock, ExternalLink, Flame, Shield, Swords, TrendingUp, Users, Zap, Star } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { TournamentAnalytics } from '@/lib/api-service';

interface AnalyticsTabProps {
  analytics: TournamentAnalytics;
  loading?: boolean;
}

type RecordCard = {
  key: string;
  title: string;
  value: string;
  matchId?: string | number;
  player?: string;
  hero?: string;
  icon: ComponentType<{ className?: string }>;
};

export function AnalyticsTab({ analytics, loading = false }: AnalyticsTabProps) {
  if (loading) {
    return (
      <div className="rounded-xl border border-slate-700 bg-slate-800/40 p-10 text-center text-slate-400">
        Loading analytics...
      </div>
    );
  }

  const avgDurationMinutes =
    typeof analytics.avgDuration === 'number' ? analytics.avgDuration : analytics.avgGameDuration;
  const formatSecondsToMinSec = (seconds: number | undefined) => {
    const total = Math.max(0, Math.round(seconds ?? 0));
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatDuration = (minutes: number) => {
    const h = Math.floor(minutes / 60);
    const m = Math.round(minutes % 60);
    return h > 0 ? `${h}h ${m}m` : `${m} min`;
  };

  const recordCards: RecordCard[] = analytics.records
    ? ([
        {
          key: 'longest',
          title: 'Longest Game',
          value: formatSecondsToMinSec(analytics.records.longestGame?.value),
          matchId: analytics.records.longestGame.matchId,
          icon: Clock,
        },
        {
          key: 'shortest',
          title: 'Shortest Game',
          value: formatSecondsToMinSec(analytics.records.shortestGame?.value),
          matchId: analytics.records.shortestGame.matchId,
          icon: Zap,
        },
        {
          key: 'kills',
          title: 'Max Kills',
          value: (analytics.records.maxKills?.value ?? 0).toFixed(0),
          matchId: analytics.records.maxKills?.matchId,
          player: analytics.records.maxKills?.player,
          hero: analytics.records.maxKills?.hero,
          icon: Swords,
        },
        {
          key: 'gpm',
          title: 'Highest GPM',
          value: (analytics.records.highestGpm?.value ?? 0).toFixed(0),
          matchId: analytics.records.highestGpm?.matchId,
          player: analytics.records.highestGpm?.player,
          hero: analytics.records.highestGpm?.hero,
          icon: TrendingUp,
        },
        {
          key: 'tower',
          title: 'Max Tower Damage',
          value: (analytics.records.maxTowerDamage?.value ?? 0).toLocaleString(),
          matchId: analytics.records.maxTowerDamage.matchId,
          player: analytics.records.maxTowerDamage?.player,
          hero: analytics.records.maxTowerDamage?.hero,
          icon: Shield,
        },
        {
          key: 'blood',
          title: 'Bloodiest Match (Kills)',
          value: (analytics.records.bloodiestMatch?.value ?? 0).toFixed(0),
          matchId: analytics.records.bloodiestMatch?.matchId,
          icon: Flame,
        },
        {
          key: 'assists',
          title: 'Max Assists',
          value: (analytics.records.maxAssists?.value ?? 0).toFixed(0),
          matchId: analytics.records.maxAssists?.matchId,
          player: analytics.records.maxAssists?.player,
          hero: analytics.records.maxAssists?.hero,
          icon: Users,
        },
        {
          key: 'xpm',
          title: 'Highest XPM',
          value: (analytics.records.highestXpm?.value ?? 0).toFixed(0),
          matchId: analytics.records.highestXpm?.matchId,
          player: analytics.records.highestXpm?.player,
          hero: analytics.records.highestXpm?.hero,
          icon: Star,
        },
      ] as RecordCard[])
    : [];

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Avg Duration', value: formatDuration(avgDurationMinutes) },
          { label: 'Avg Kills/Game', value: (analytics.avgKillsPerGame ?? 0).toFixed(1) },
          { label: 'Radiant Win %', value: `${analytics.radiantWinRate.toFixed(1)}%` },
          { label: 'Dire Win %', value: `${analytics.direWinRate.toFixed(1)}%` },
        ].map((x) => (
          <Card key={x.label} className="border-slate-700 bg-slate-800/40">
            <CardContent className="p-4">
              <p className="text-xs text-slate-400">{x.label}</p>
              <p className="mt-1 font-mono text-2xl font-bold text-white">{x.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {recordCards.length > 0 ? (
        <section className="space-y-4">
          <h3 className="text-lg font-semibold text-foreground">Hall of Fame</h3>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {recordCards.map((record) => (
              <Card
                key={record.key}
                className={cn(
                  'border-border bg-card transition-all duration-200',
                  record.matchId
                    ? 'group hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-[0_0_20px_rgba(0,212,255,0.15)]'
                    : ''
                )}
              >
                <CardContent className="p-4">
                  <div className="mb-2 flex items-center gap-2">
                    <record.icon className="h-4 w-4 text-[#00d4ff]" />
                    <p className="text-xs text-muted-foreground">{record.title}</p>
                  </div>
                  <p className="mt-1 font-mono text-2xl font-bold text-foreground">{record.value}</p>
                  {record.player || record.hero ? (
                    <p className="mt-1 text-xs text-muted-foreground">
                      {record.player ?? 'Unknown player'} {record.hero ? `· ${record.hero}` : ''}
                    </p>
                  ) : null}
                  {record.matchId ? (
                    <Link
                      href={`/matches/${encodeURIComponent(String(record.matchId))}`}
                      className="mt-3 inline-flex text-xs font-medium text-primary underline-offset-4 transition-colors hover:text-primary/80 hover:underline"
                    >
                      <ExternalLink className="mr-1 h-3 w-3" />
                      View Match
                    </Link>
                  ) : (
                    <p className="mt-3 text-xs text-muted-foreground/80">Match unavailable</p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      ) : null}

      {analytics.teamPlaystyles && analytics.teamPlaystyles.length > 0 ? (
        <section className="space-y-4">
          <h3 className="text-lg font-semibold text-foreground">Team Playstyle DNA</h3>
          <div className="grid gap-3 md:grid-cols-2">
            {analytics.teamPlaystyles.map((team) => (
              <Card key={team.teamName} className="border-slate-700 bg-slate-800/40">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-medium text-foreground">{team.teamName}</p>
                    <span className={cn(
                      'rounded-full px-2 py-1 text-xs',
                      team.tag.toLowerCase().includes('agg') && 'bg-rose-500/20 text-rose-400',
                      team.tag.toLowerCase().includes('farm') && 'bg-emerald-500/20 text-emerald-400',
                      team.tag.toLowerCase().includes('fast') && 'bg-amber-500/20 text-amber-400',
                      !team.tag.toLowerCase().includes('agg') && !team.tag.toLowerCase().includes('farm') && !team.tag.toLowerCase().includes('fast') && 'bg-cyan-500/20 text-cyan-300'
                    )}>{team.tag}</span>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-muted-foreground">KPM</p>
                      <p className="font-mono text-foreground">{team.kpm.toFixed(1)}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">GPM</p>
                      <p className="font-mono text-foreground">{team.avgGpm.toFixed(1)}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Duration</p>
                      <p className="font-mono text-foreground">{(team.avgDurMin ?? 0).toFixed(1)} min</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Win Rate</p>
                      <p className="font-mono text-foreground">{(team.winRate ?? 0).toFixed(1)}%</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      ) : null}

      <div className="grid gap-6 md:grid-cols-2">
      <Card className="border-slate-700 bg-slate-800/40">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-lg">
            <BarChart3 className="h-5 w-5 text-primary" />
            Most Picked Heroes
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {analytics.mostPickedHeroes.length === 0 ? (
            <div className="rounded-lg border border-border/60 bg-secondary/30 px-4 py-6 text-center text-sm text-muted-foreground">
              No data available
            </div>
          ) : (
            analytics.mostPickedHeroes.map((hero, index) => (
              <div key={hero.name} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded bg-primary/20 text-xs font-bold text-primary">
                      {index + 1}
                    </span>
                    <span className="text-foreground">{hero.name}</span>
                  </span>
                  <span className="font-mono text-primary">{hero.pickRate.toFixed(1)}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-700">
                  <div className="h-1.5 rounded-full bg-gradient-to-r from-[#00d4ff] to-[#0ea5e9]" style={{ width: `${Math.min(100, hero.pickRate)}%` }} />
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card className="border-slate-700 bg-slate-800/40">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Shield className="h-5 w-5 text-red-400" />
            Most Successful Heroes
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {analytics.mostSuccessfulHeroes.length === 0 ? (
            <div className="rounded-lg border border-border/60 bg-secondary/30 px-4 py-6 text-center text-sm text-muted-foreground">
              No data available
            </div>
          ) : (
            analytics.mostSuccessfulHeroes.map((hero, index) => (
              <div key={hero.name} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded bg-red-500/20 text-xs font-bold text-red-400">
                      {index + 1}
                    </span>
                    <span className="text-foreground">{hero.name}</span>
                  </span>
                  <span className="font-mono text-red-400">{hero.winRate.toFixed(1)}% WR</span>
                </div>
                <div className="relative h-1.5 overflow-hidden rounded-full bg-secondary">
                  <div
                    className="absolute inset-y-0 left-0 rounded-full bg-red-500"
                    style={{
                      width: `${Math.min(100, Math.max(0, hero.winRate))}%`,
                    }}
                  />
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="border-slate-700 bg-slate-800/40">
          <CardHeader><CardTitle className="text-base">Duration Distribution</CardTitle></CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.durationDistribution ?? []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="range" tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" fill="#00d4ff" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card className="border-slate-700 bg-slate-800/40">
          <CardHeader><CardTitle className="text-base">Kills Distribution</CardTitle></CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.killsDistribution ?? []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="range" tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" fill="#ef4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card className="border-slate-700 bg-slate-800/40">
          <CardHeader><CardTitle className="text-base">Top Head to Head</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {(analytics.topHeadToHead ?? []).slice(0, 5).map((h) => (
              <div key={`${h.team1}-${h.team2}`} className="rounded-lg border border-slate-700/50 bg-slate-900/40 p-3">
                <div className="mb-2 flex items-center gap-2 text-sm">
                  <span className="flex-1 truncate text-right text-slate-300">{h.team1}</span>
                  <span className="font-mono text-emerald-400">{h.team1Wins}</span>
                  <span className="text-slate-500">:</span>
                  <span className="font-mono text-rose-400">{h.team2Wins}</span>
                  <span className="flex-1 truncate text-slate-300">{h.team2}</span>
                </div>
                <div className="h-1 overflow-hidden rounded-full bg-rose-500/30">
                  <div className="h-full rounded-full bg-emerald-500" style={{ width: `${h.total > 0 ? (h.team1Wins / h.total) * 100 : 0}%` }} />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

const tooltipStyle = {
  background: 'rgba(15, 23, 42, 0.95)',
  border: '1px solid #334155',
  borderRadius: '8px',
  color: '#f1f5f9',
} as const;
