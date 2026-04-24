'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { UserNavbar } from '@/components/layout/user-navbar';
import { useAuth } from '@/lib/auth-context';
import {
  PlayerHeroHeader,
  KeyMetricsGrid,
  AnalyticsTrends,
  HeroPool,
  PlayerProfileRadar,
  MatchHistoryTable,
  TeamComparison,
  type Metric,
  type KDADataPoint,
  type GPMXPMDataPoint,
  type WeeklyWinratePoint,
  type DurationBucket,
  type HeroStat,
  type RoleDistribution,
  type SkillData,
  type Insight,
  type MatchData,
  type TeamMember,
} from '@/components/player-dashboard';
import {
  apiService,
  type PlayerProfileResponse,
  type StatsSummaryResponse,
  type PlayerTrendsResponse,
  type MatchTimelineItem,
  type HeroPoolResponse,
  type RadarResponse,
  type PaginatedMatchesResponse,
  type TeamCompareResponse,
  type WeeklyWinrateItem,
} from '@/lib/api-service';

// ── helpers ──────────────────────────────────────────────────────────────────

const FORBIDDEN_DASHBOARD_MSG =
  'Access denied (403). Your .NET `PlayerDashboardController` uses `User.FindFirstValue("player_id")`, but your `GenerateJwtToken` never adds that claim. Add: `claims.Add(new Claim("player_id", user.PlayerId?.ToString() ?? "0"));` (or skip when null). Return a new `token` from `link-player` after linking, or log in again so the new JWT is issued.';

function readNum(r: Record<string, unknown>, ...keys: string[]): number {
  for (const k of keys) {
    const v = r[k];
    if (v != null && v !== '') {
      const n = Number(v);
      if (Number.isFinite(n)) return n;
    }
  }
  return 0;
}

/** Handles camelCase and PascalCase from System.Text.Json. */
function normalizeMatchTimeline(data: unknown): MatchTimelineItem[] {
  if (!data) return [];
  const arr: unknown = Array.isArray(data)
    ? data
    : typeof data === 'object'
      ? (data as Record<string, unknown>).matchTimeline ?? (data as Record<string, unknown>).MatchTimeline
      : null;
  if (!Array.isArray(arr)) return [];
  return arr.map((row): MatchTimelineItem => {
    const r = row as Record<string, unknown>;
    return {
      matchId: readNum(r, 'matchId', 'MatchId'),
      matchDate: String(r.matchDate ?? r.MatchDate ?? ''),
      durationMinutes: readNum(r, 'durationMinutes', 'DurationMinutes'),
      heroName: String(r.heroName ?? r.HeroName ?? ''),
      primaryAttr: (r.primaryAttr ?? r.PrimaryAttr) as string | undefined,
      kills: readNum(r, 'kills', 'Kills'),
      deaths: readNum(r, 'deaths', 'Deaths'),
      assists: readNum(r, 'assists', 'Assists'),
      kda: readNum(r, 'kda', 'Kda'),
      gpm: readNum(r, 'gpm', 'Gpm'),
      xpm: readNum(r, 'xpm', 'Xpm'),
      netWorth: readNum(r, 'netWorth', 'NetWorth'),
      lastHits: readNum(r, 'lastHits', 'LastHits'),
      heroDamage: readNum(r, 'heroDamage', 'HeroDamage'),
      towerDamage: readNum(r, 'towerDamage', 'TowerDamage'),
      isWinner: Boolean(r.isWinner ?? r.IsWinner),
      side: (r.side ?? r.Side) as string | undefined,
      tournamentName: (r.tournamentName ?? r.TournamentName) as string | undefined,
      tournamentTier: (r.tournamentTier ?? r.TournamentTier) as string | undefined,
    };
  });
}

function normalizeWeeklyWinrateList(data: unknown): WeeklyWinrateItem[] {
  if (!data || typeof data !== 'object') return [];
  const raw = (data as Record<string, unknown>).weeklyWinrate ?? (data as Record<string, unknown>).WeeklyWinrate;
  if (!Array.isArray(raw)) return [];
  return raw.map((w) => {
    const r = w as Record<string, unknown>;
    return {
      weekStart: String(r.weekStart ?? r.WeekStart ?? ''),
      totalMatches: readNum(r, 'totalMatches', 'TotalMatches'),
      wins: readNum(r, 'wins', 'Wins'),
      winratePct: readNum(r, 'winratePct', 'WinratePct'),
    };
  });
}

function normalizePlayerProfileRes(data: unknown): PlayerProfileResponse | null {
  if (!data || typeof data !== 'object') return null;
  const p = data as Record<string, unknown>;
  const teamRaw = p.team ?? p.Team;
  let team: PlayerProfileResponse['team'] = null;
  if (teamRaw && typeof teamRaw === 'object') {
    const t = teamRaw as Record<string, unknown>;
    team = {
      teamId: readNum(t, 'teamId', 'TeamId'),
      teamName: String(t.teamName ?? t.TeamName ?? ''),
      acronym: (t.acronym ?? t.Acronym) as string | undefined,
      teamRank:
        t.teamRank != null || t.TeamRank != null
          ? readNum(t, 'teamRank', 'TeamRank')
          : undefined,
      teamLogoPath: (t.teamLogoPath ?? t.TeamLogoPath) as string | undefined,
      teamWins: readNum(t, 'teamWins', 'TeamWins'),
      teamLosses: readNum(t, 'teamLosses', 'TeamLosses'),
    };
  } else {
    team = null;
  }
  return {
    playerId: readNum(p, 'playerId', 'PlayerId'),
    nickname: String(p.nickname ?? p.Nickname ?? ''),
    country: (p.country ?? p.Country) as string | undefined,
    photoPath: (p.photoPath ?? p.PhotoPath) as string | undefined,
    steamId:
      p.steamId != null || p.SteamId != null
        ? String(p.steamId ?? p.SteamId)
        : undefined,
    lastMatchTime: (p.lastMatchTime ?? p.LastMatchTime) as string | undefined,
    team,
    totalMatches: readNum(p, 'totalMatches', 'TotalMatches'),
    totalWins: readNum(p, 'totalWins', 'TotalWins'),
    winratePct: readNum(p, 'winratePct', 'WinratePct'),
  };
}

function computeMovingAvg(values: number[], window = 7): number[] {
  return values.map((_, i) => {
    const slice = values.slice(Math.max(0, i - window + 1), i + 1);
    return slice.reduce((a, b) => a + b, 0) / slice.length;
  });
}

function buildKdaData(timeline: PlayerTrendsResponse['matchTimeline']): KDADataPoint[] {
  const reversed = [...timeline].reverse();
  const kdaVals = reversed.map((m) => m.kda ?? 0);
  const avgs = computeMovingAvg(kdaVals, 7);
  return reversed.map((m, i) => ({
    match: i + 1,
    kda: m.kda ?? 0,
    movingAvg: parseFloat(avgs[i].toFixed(2)),
  }));
}

function buildGpmXpmData(timeline: PlayerTrendsResponse['matchTimeline']): GPMXPMDataPoint[] {
  return [...timeline].reverse().map((m, i) => ({
    match: i + 1,
    gpm: m.gpm,
    xpm: m.xpm,
  }));
}

function buildWeeklyWinrate(weekly: PlayerTrendsResponse['weeklyWinrate']): WeeklyWinratePoint[] {
  return weekly.map((w, i) => ({
    week: `W${i + 1}`,
    winrate: parseFloat(String(w.winratePct ?? 0)),
  }));
}

function buildDurationData(timeline: PlayerTrendsResponse['matchTimeline']): { buckets: DurationBucket[]; median: number } {
  const bucketMap: Record<string, number> = { '20-30': 0, '30-40': 0, '40-50': 0, '50-60': 0, '60+': 0 };
  const durations: number[] = [];

  for (const m of timeline) {
    const d = m.durationMinutes ?? 0;
    durations.push(d);
    if (d < 20) { /* skip */ }
    else if (d < 30) bucketMap['20-30']++;
    else if (d < 40) bucketMap['30-40']++;
    else if (d < 50) bucketMap['40-50']++;
    else if (d < 60) bucketMap['50-60']++;
    else bucketMap['60+']++;
  }

  const sorted = [...durations].sort((a, b) => a - b);
  const median = sorted.length > 0 ? sorted[Math.floor(sorted.length / 2)] : 38;

  return {
    buckets: Object.entries(bucketMap).map(([bucket, count]) => ({ bucket, count })),
    median,
  };
}

function buildMetrics(summary: StatsSummaryResponse): Metric[] {
  const { current, delta } = summary;
  return [
    { label: 'KDA', value: parseFloat(String(current.avgKda)), delta: parseFloat(String(delta['AvgKda'] ?? 0)) },
    { label: 'GPM', value: current.avgGpm, delta: parseFloat(String(delta['AvgGpm'] ?? 0)) },
    { label: 'XPM', value: current.avgXpm, delta: parseFloat(String(delta['AvgXpm'] ?? 0)) },
    { label: 'Net Worth', value: current.avgNetWorth, suffix: 'k', delta: parseFloat(((delta['AvgNetWorth'] ?? 0) / 1000).toFixed(1)), deltaSuffix: 'k' },
    { label: 'Last Hits', value: current.avgLastHits, delta: parseFloat(String(delta['AvgLastHits'] ?? 0)) },
    { label: 'Hero Dmg', value: current.avgHeroDamage, delta: parseFloat(String(delta['AvgHeroDamage'] ?? 0)) },
  ];
}

function buildHeroes(pool: HeroPoolResponse['heroPool']): HeroStat[] {
  return pool.slice(0, 6).map((h) => ({
    name: h.heroName,
    attr: h.primaryAttr ?? 'uni',
    winrate: parseFloat(String(h.winratePct ?? 0)),
    games: h.gamesPlayed,
    avgKda: parseFloat(String(h.avgKda ?? 0)),
  }));
}

function buildRoles(roles: HeroPoolResponse['roleDistribution']): RoleDistribution[] {
  const total = roles.reduce((s, r) => s + r.gamesInRole, 0);
  return roles.map((r) => ({
    role: r.roleName,
    games: r.gamesInRole,
    percentage: total > 0 ? Math.round((r.gamesInRole / total) * 100) : 0,
  }));
}

function buildSkills(radar: RadarResponse['radar']): SkillData[] {
  const AXIS_LABELS: Record<string, string> = {
    farming: 'Farming',
    fighting: 'Fighting',
    supporting: 'Supporting',
    pushing: 'Pushing',
    surviving: 'Surviving',
    vision: 'Vision',
  };
  return Object.entries(radar).map(([key, val]) => ({
    skill: AXIS_LABELS[key] ?? key,
    player: val,
    teamAvg: 50,
  }));
}

function buildInsights(insights: RadarResponse['insights']): Insight[] {
  const AXIS_LABELS: Record<string, string> = {
    farming: 'Farming',
    fighting: 'Fighting',
    supporting: 'Supporting',
    pushing: 'Pushing',
    surviving: 'Surviving',
    vision: 'Vision',
  };
  return insights.map((ins) => ({
    skill: AXIS_LABELS[ins.axis] ?? ins.axis,
    percentile: ins.pct,
    status: ins.severity as 'danger' | 'warning' | 'success',
    tip: ins.tip,
  }));
}

function buildMatches(matches: PaginatedMatchesResponse['matches']): MatchData[] {
  return matches.map((m) => ({
    id: m.matchId,
    result: m.isWinner ? 'win' : 'loss',
    hero: m.heroName,
    heroAttr: m.primaryAttr ?? 'uni',
    kills: m.kills,
    deaths: m.deaths,
    assists: m.assists,
    gpm: m.gpm,
    netWorth: m.netWorth,
    tournament: m.tournamentName,
    tournamentTier: m.tournamentTier,
    duration: Math.round(m.durationMinutes),
    date: new Date(m.matchDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
  }));
}

function buildTeamMembers(compare: TeamCompareResponse, currentPlayerId: number): TeamMember[] {
  return compare.comparison.map((p) => ({
    nickname: p.nickname,
    gpm: p.avgGpm,
    isCurrent: p.isCurrentPlayer || p.playerId === currentPlayerId,
  }));
}

function formatLastMatch(isoDate?: string): string {
  if (!isoDate) return 'Unknown';
  const d = new Date(isoDate);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffDays = Math.floor(diffMs / 86400000);
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return '1 day ago';
  if (diffDays < 7) return `${diffDays} days ago`;
  const diffWeeks = Math.floor(diffDays / 7);
  if (diffWeeks === 1) return '1 week ago';
  return `${diffWeeks} weeks ago`;
}

// ── component ─────────────────────────────────────────────────────────────────

interface DashboardData {
  profile: PlayerProfileResponse;
  metrics: Metric[];
  kdaData: KDADataPoint[];
  gpmXpmData: GPMXPMDataPoint[];
  weeklyWinrate: WeeklyWinratePoint[];
  durationData: DurationBucket[];
  medianDuration: number;
  heroes: HeroStat[];
  roleDistribution: RoleDistribution[];
  totalGames: number;
  skills: SkillData[];
  insights: Insight[];
  matches: MatchData[];
  heroNames: string[];
  tournamentNames: string[];
  teamName: string;
  teamId?: number;
  teamMembers: TeamMember[];
  teamAverage: number;
}

export default function PlayerDashboardPage() {
  const { user, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const playerId = user?.playerId;

  const load = useCallback(async (pid: number) => {
    setLoading(true);
    setError(null);
    try {
      const [
        profileRes,
        summaryRes,
        trendsRes,
        heroPoolRes,
        radarRes,
        matchesRes,
        teamCompareRes,
      ] = await Promise.all([
        apiService.getPlayerProfile(pid),
        apiService.getPlayerStatsSummary(pid),
        apiService.getPlayerTrends(pid, 30),
        apiService.getPlayerHeroPool(pid),
        apiService.getPlayerRadar(pid),
        apiService.getPlayerMatches(pid, 1, 50),
        apiService.getPlayerTeamCompare(pid),
      ]);

      if (!profileRes.success) {
        setError(
          profileRes.httpStatus === 403
            ? FORBIDDEN_DASHBOARD_MSG
            : (profileRes.error || 'Failed to load player profile.')
        );
        return;
      }

      const profile =
        normalizePlayerProfileRes(profileRes.data) ?? (profileRes.data as PlayerProfileResponse | null);
      if (!profile || !profile.nickname) {
        setError('Player profile not found.');
        return;
      }

      const trends: PlayerTrendsResponse = {
        matchTimeline: trendsRes.success && trendsRes.data
          ? normalizeMatchTimeline(trendsRes.data)
          : [],
        weeklyWinrate: trendsRes.success && trendsRes.data
          ? normalizeWeeklyWinrateList(trendsRes.data)
          : [],
      };

      const kdaData = buildKdaData(trends.matchTimeline);
      const gpmXpmData = buildGpmXpmData(trends.matchTimeline);
      const weeklyWinrate = buildWeeklyWinrate(trends.weeklyWinrate);
      const { buckets: durationData, median: medianDuration } = buildDurationData(trends.matchTimeline);

      const summary =
        summaryRes.success && summaryRes.data ? (summaryRes.data as StatsSummaryResponse) : null;
      const metrics = summary ? buildMetrics(summary) : [];
      const heroPool =
        heroPoolRes.success && heroPoolRes.data ? (heroPoolRes.data as HeroPoolResponse) : null;
      const heroes = heroPool ? buildHeroes(heroPool.heroPool) : [];
      const roleDistribution = heroPool ? buildRoles(heroPool.roleDistribution) : [];
      const totalGames = heroPool ? heroPool.heroPool.reduce((s, h) => s + h.gamesPlayed, 0) : 0;
      const radar = radarRes.success && radarRes.data ? (radarRes.data as RadarResponse) : null;
      const skills = radar ? buildSkills(radar.radar) : [];
      const insights = radar ? buildInsights(radar.insights) : [];
      const paged = matchesRes.success && matchesRes.data ? (matchesRes.data as PaginatedMatchesResponse) : null;
      const matchRows = paged?.matches ? normalizeMatchTimeline(paged.matches) : [];
      const matches = buildMatches(matchRows);
      const heroNames = [...new Set(matches.map((m) => m.hero))];
      const tournamentNames = [...new Set(matches.filter((m) => m.tournament).map((m) => m.tournament as string))];

      const teamCompare =
        teamCompareRes.success && teamCompareRes.data
          ? (teamCompareRes.data as TeamCompareResponse)
          : null;
      const teamMembers = teamCompare ? buildTeamMembers(teamCompare, pid) : [];
      const teamName = teamCompare?.teamName ?? profile.team?.teamName ?? '';
      const teamId = profile.team?.teamId && profile.team.teamId > 0 ? profile.team.teamId : undefined;
      const teamAverage =
        teamMembers.length > 0
          ? Math.round(teamMembers.reduce((s, m) => s + m.gpm, 0) / teamMembers.length)
          : 0;

      setData({
        profile,
        metrics,
        kdaData,
        gpmXpmData,
        weeklyWinrate,
        durationData,
        medianDuration,
        heroes,
        roleDistribution,
        totalGames,
        skills,
        insights,
        matches,
        heroNames,
        tournamentNames,
        teamName,
        teamId,
        teamMembers,
        teamAverage,
      });
    } catch (e) {
      setError('Failed to load dashboard data.');
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.push('/login');
      return;
    }
    if (!playerId) {
      setLoading(false);
      return;
    }
    void load(playerId);
  }, [authLoading, user, playerId, load, router]);

  // ── render states ────────────────────────────────────────────────────────

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-[#0f172a]">
        <UserNavbar />
        <div className="flex items-center justify-center min-h-[70vh]">
          <div className="text-center space-y-4">
            <div className="w-12 h-12 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-slate-400">Loading your dashboard…</p>
          </div>
        </div>
      </div>
    );
  }

  if (!playerId) {
    return (
      <div className="min-h-screen bg-[#0f172a]">
        <UserNavbar />
        <div className="flex items-center justify-center min-h-[70vh]">
          <div className="text-center max-w-md space-y-4 px-4">
            <div className="text-6xl">🎮</div>
            <h2 className="text-2xl font-bold text-white">No Player Linked</h2>
            <p className="text-slate-400">
              You haven&apos;t linked a Dota 2 player account yet. Go to your profile and link your
              player to access the personal dashboard.
            </p>
            <button
              onClick={() => router.push('/profile')}
              className="mt-4 px-6 py-2 bg-cyan-500/20 border border-cyan-500/50 text-cyan-400 rounded-lg hover:bg-cyan-500/30 transition-colors"
            >
              Go to Profile
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-[#0f172a]">
        <UserNavbar />
        <div className="flex items-center justify-center min-h-[70vh]">
          <div className="text-center space-y-4 px-4">
            <p className="text-rose-400 text-lg">{error ?? 'Something went wrong.'}</p>
            <button
              onClick={() => void load(playerId)}
              className="px-6 py-2 bg-slate-800 border border-slate-700 text-slate-300 rounded-lg hover:bg-slate-700 transition-colors"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  const { profile } = data;

  const playerProps = {
    nickname: profile.nickname,
    avatar: profile.photoPath,
    country: profile.country,
    countryCode: profile.country,
    steamId: profile.steamId,
    lastMatch: formatLastMatch(profile.lastMatchTime),
    isActive: true,
    winrate: parseFloat(String(profile.winratePct ?? 0)),
  };

  const teamProps = profile.team
    ? {
        id: profile.team.teamId,
        name: profile.team.teamName,
        tag: profile.team.acronym,
        logo: profile.team.teamLogoPath,
        rank: profile.team.teamRank,
        wins: profile.team.teamWins,
        losses: profile.team.teamLosses,
      }
    : null;

  const handleOpenMatch = (matchId: string | number) => {
    router.push(`/matches/${encodeURIComponent(String(matchId))}`);
  };

  const handleOpenTeam = (id: number) => {
    router.push(`/teams/${encodeURIComponent(String(id))}`);
  };

  return (
    <div className="min-h-screen bg-[#0f172a]">
      <UserNavbar />

      <main className="max-w-7xl mx-auto px-4 pt-24 pb-8">
        <div className="mb-8">
          <PlayerHeroHeader player={playerProps} team={teamProps} onTeamClick={handleOpenTeam} />
        </div>

        {data.metrics.length > 0 && (
          <div className="mb-8">
            <KeyMetricsGrid metrics={data.metrics} />
          </div>
        )}

        {(data.kdaData.length > 0 || data.weeklyWinrate.length > 0) && (
          <div className="mb-8">
            <AnalyticsTrends
              kdaData={data.kdaData}
              gpmXpmData={data.gpmXpmData}
              weeklyWinrate={data.weeklyWinrate}
              durationData={data.durationData}
              medianDuration={data.medianDuration}
            />
          </div>
        )}

        {data.heroes.length > 0 && (
          <div className="mb-8">
            <HeroPool
              heroes={data.heroes}
              roleDistribution={data.roleDistribution}
              totalGames={data.totalGames}
            />
          </div>
        )}

        {data.skills.length > 0 && (
          <div className="mb-8">
            <PlayerProfileRadar skills={data.skills} insights={data.insights} />
          </div>
        )}

        {data.matches.length > 0 && (
          <div className="mb-8">
            <MatchHistoryTable
              matches={data.matches}
              heroes={data.heroNames}
              tournaments={data.tournamentNames}
              onMatchClick={handleOpenMatch}
            />
          </div>
        )}

        {data.teamMembers.length > 0 && (
          <div className="mb-8">
            <TeamComparison
              teamName={data.teamName}
              members={data.teamMembers}
              teamAverage={data.teamAverage}
              teamId={data.teamId}
              onTeamClick={handleOpenTeam}
            />
          </div>
        )}

        {data.matches.length === 0 && data.metrics.length === 0 && (
          <div className="text-center py-24">
            <p className="text-slate-400 text-lg">No match data available yet.</p>
          </div>
        )}
      </main>

    </div>
  );
}
