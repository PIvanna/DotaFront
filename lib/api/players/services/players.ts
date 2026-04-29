import type {
  AdvancedPlayerAnalytics,
  GetPlayersParams,
  HeroPoolResponse,
  OutlierStat,
  PaginatedMatchesResponse,
  PlayerAnalyticsData,
  PlayerDashboard,
  PlayerDetail,
  PlayerLookupItem,
  PlayerMyStatsData,
  PlayerMyStatsGamePhase,
  PlayerMyStatsRadar,
  PlayerMyStatsRole,
  PlayerProfileResponse,
  PlayerRecentMatch,
  PlayersPageResponse,
  PlayerTrendsResponse,
  RadarResponse,
  RegionalIndexRow,
  RoleBenchmarkRow,
  ScatterDataPoint,
  StatsSummaryResponse,
  TeamCompareResponse,
} from '@/lib/api/models/players';

type ApiResponseLike<T> = { success: boolean; data?: T; error?: string; httpStatus?: number };
type RequestLike = <T>(endpoint: string, options?: RequestInit) => Promise<ApiResponseLike<T>>;

const PLAYERS_SORT_MAP: Record<string, string> = {
  nickname: 'nickname',
  gpm: 'gpm',
  kills: 'kills',
  kda: 'kda',
  wins: 'wins',
  winrate: 'wins',
  winRate: 'wins',
  activity: 'activity',
};

function normalizeRadarValue(v: unknown): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  if (n <= 1) return Math.max(0, Math.min(100, Math.round(n * 100)));
  return Math.max(0, Math.min(100, Math.round(n)));
}

function parseOutlierRow(row: unknown): OutlierStat | null {
  if (!row || typeof row !== 'object') return null;
  const r = row as Record<string, unknown>;
  const name = String(r.name ?? r.Name ?? '').trim();
  if (!name) return null;
  const value = Number(r.value ?? r.Value ?? 0) || 0;
  const countRaw =
    r.count != null ? Number(r.count) : r.Count != null ? Number(r.Count) : r.matches != null ? Number(r.matches) : r.Matches != null ? Number(r.Matches) : Number.NaN;
  const o: OutlierStat = { name, value };
  if (Number.isFinite(countRaw)) {
    o.count = countRaw;
    o.matches = countRaw;
  }
  const pid = Number(r.playerId ?? r.PlayerId);
  if (Number.isFinite(pid) && pid > 0) o.playerId = pid;
  return o;
}

export async function getPlayerLookupApi(request: RequestLike): Promise<ApiResponseLike<PlayerLookupItem[]>> {
  const res = await request<unknown>('/player/lookup', { method: 'GET' });
  if (!res.success) return res as ApiResponseLike<PlayerLookupItem[]>;
  const raw = res.data;
  const rows: unknown[] = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object' && Array.isArray((raw as Record<string, unknown>).items)
      ? ((raw as Record<string, unknown>).items as unknown[])
      : [];
  const items = (rows as Record<string, unknown>[]).reduce<PlayerLookupItem[]>((acc, row) => {
    const id = Number(row.id ?? row.playerId ?? row.PlayerId ?? 0) || 0;
    if (id <= 0) return acc;
    acc.push({
      id,
      nickname: String(row.nickname ?? row.Nickname ?? 'Unknown'),
      teamName: String(row.teamName ?? row.TeamName ?? '').trim() || undefined,
      avatar: String(row.avatar ?? row.Avatar ?? row.photo ?? row.Photo ?? row.photoPath ?? row.PhotoPath ?? '').trim() || undefined,
      countryCode: String(row.countryCode ?? row.country ?? row.Country ?? '').trim() || undefined,
      worldRank: Number(row.worldRank ?? row.rank ?? row.Rank ?? 0) || undefined,
    });
    return acc;
  }, []);
  return { success: true, data: items, httpStatus: res.httpStatus };
}

export async function getMyPlayerStatsApi(request: RequestLike): Promise<ApiResponseLike<PlayerMyStatsData>> {
  const res = await request<unknown>('/player/my-stats', { method: 'GET' });
  if (!res.success) return res as ApiResponseLike<PlayerMyStatsData>;
  const root = (res.data ?? {}) as Record<string, unknown>;
  const radarRaw = Array.isArray(root.radar) ? root.radar : [];
  const radarBase = radarRaw.length > 0 ? (radarRaw[0] as Record<string, unknown>) : {};
  const radar: PlayerMyStatsRadar = {
    gpm: normalizeRadarValue(radarBase.gpm ?? radarBase.Gpm),
    kda: normalizeRadarValue(radarBase.kda ?? radarBase.Kda),
    tower: normalizeRadarValue(radarBase.tower ?? radarBase.towerDamage ?? radarBase.Tower ?? radarBase.TowerDamage),
    heroDmg: normalizeRadarValue(radarBase.heroDmg ?? radarBase.heroDamage ?? radarBase.HeroDmg ?? radarBase.HeroDamage),
  };
  const rolesRaw = Array.isArray(root.roles) ? root.roles : [];
  const roles: PlayerMyStatsRole[] = rolesRaw
    .map((row) => {
      const r = row as Record<string, unknown>;
      return { name: String(r.name ?? r.role ?? r.Role ?? 'Unknown').trim() || 'Unknown', value: Number(r.value ?? r.count ?? r.Count ?? 0) || 0 };
    })
    .filter((x) => x.value > 0);
  const phasesRaw = Array.isArray(root.gamePhases) ? root.gamePhases : [];
  const gamePhases: PlayerMyStatsGamePhase[] = phasesRaw
    .map((row) => {
      const r = row as Record<string, unknown>;
      const rawPhase = String(r.phase ?? r.Phase ?? '').trim().toLowerCase();
      const phase: 'Early' | 'Mid' | 'Late' = rawPhase === 'mid' ? 'Mid' : rawPhase === 'late' ? 'Late' : 'Early';
      return { phase, winRate: Math.max(0, Math.min(100, Number(r.winRate ?? r.WinRate ?? 0) || 0)) };
    })
    .filter((x) => Number.isFinite(x.winRate));
  return { success: true, data: { radar, roles, gamePhases }, httpStatus: res.httpStatus };
}

export async function getPlayersApi(request: RequestLike, params: GetPlayersParams): Promise<ApiResponseLike<PlayersPageResponse>> {
  const q = new URLSearchParams();
  q.set('page', String(params.page));
  q.set('pageSize', String(params.pageSize ?? 12));
  if (params.search?.trim()) q.set('search', params.search.trim());
  if (params.teamId != null) q.set('teamId', String(params.teamId));
  if (params.country?.trim()) q.set('country', params.country.trim());
  if (params.sortBy) q.set('sortBy', PLAYERS_SORT_MAP[params.sortBy] ?? 'nickname');
  const res = await request<unknown>(`/player?${q.toString()}`, { method: 'GET' });
  if (!res.success) return res as ApiResponseLike<PlayersPageResponse>;
  const payload = (res.data ?? {}) as Record<string, unknown>;
  const rows = (Array.isArray(payload.items) ? payload.items : []) as Record<string, unknown>[];
  const items = rows.map((r) => {
    const wr = r.winRate != null ? Number(r.winRate) : r.WinRate != null ? Number(r.WinRate) : r.winrate != null ? Number(r.winrate) : undefined;
    const kda = Number(r.avgKda ?? r.AvgKda ?? r.kda ?? r.Kda ?? 0) || 0;
    const lastRaw = (r.lastMatchDate ?? r.LastMatchDate ?? r.lastMatchTime ?? r.LastMatchTime) as string | undefined;
    return {
      id: Number(r.playerId ?? r.PlayerId ?? 0),
      nickname: String(r.nickname ?? r.Nickname ?? 'Unknown'),
      countryCode: String(r.country ?? r.Country ?? 'UN'),
      avatar: String(r.photoPath ?? r.PhotoPath ?? '').trim() || undefined,
      teamId: Number(r.teamId ?? r.TeamId ?? 0) || undefined,
      teamName: String(r.teamName ?? r.TeamName ?? '').trim() || undefined,
      teamLogo: String(r.teamLogo ?? r.TeamLogo ?? '').trim() || undefined,
      avgGpm: Number(r.avgGpm ?? r.AvgGpm ?? 0) || 0,
      avgKda: kda,
      totalMatches: Number(r.totalMatches ?? r.TotalMatches ?? 0) || 0,
      winRate: Number.isFinite(wr) ? wr : undefined,
      lastMatchDate: typeof lastRaw === 'string' && lastRaw.trim() ? lastRaw : undefined,
    };
  });
  const totalRaw = Number(payload.totalCount ?? payload.TotalCount ?? payload.total ?? payload.Total ?? items.length);
  return { success: true, data: { items, totalCount: Number.isFinite(totalRaw) ? totalRaw : items.length }, httpStatus: res.httpStatus };
}

export async function getPlayerDashboardApi(request: RequestLike): Promise<ApiResponseLike<PlayerDashboard>> {
  const res = await request<unknown>('/player/dashboard', { method: 'GET' });
  if (!res.success) return res as ApiResponseLike<PlayerDashboard>;
  const p = (res.data ?? {}) as Record<string, unknown>;
  const summaryRoot = p.summary && typeof p.summary === 'object' ? (p.summary as Record<string, unknown>) : null;
  const totalPlayers = Number(summaryRoot?.totalPlayers ?? p.totalPlayers ?? 0) || 0;
  const withTeam = Number(summaryRoot?.withTeam ?? p.withTeam ?? 0) || 0;
  const withoutTeam = Number(summaryRoot?.withoutTeam ?? p.withoutTeam ?? 0) || 0;
  const countriesCount = Number(summaryRoot?.countriesCount ?? p.countriesCount ?? 0) || 0;
  const countriesRaw = Array.isArray(p.countryDistribution) ? p.countryDistribution : [];
  const topGpmRaw = Array.isArray(p.topGpm) ? p.topGpm : p.TopGpm;
  const topKdaRaw = Array.isArray(p.topKda) ? p.topKda : p.TopKda;
  const mostActive = p.mostActive ?? p.MostActive;
  const roleDistRaw = Array.isArray(p.roleDistribution) ? p.roleDistribution : p.RoleDistribution;
  const activityRaw = Array.isArray(p.activityTrend) ? p.activityTrend : p.ActivityTrend;
  return {
    success: true,
    data: {
      totalPlayers: totalPlayers || withTeam + withoutTeam || 0,
      gpmKing: p.gpmKing && typeof p.gpmKing === 'object' ? { name: String((p.gpmKing as Record<string, unknown>).name ?? 'Unknown'), value: Number((p.gpmKing as Record<string, unknown>).value ?? 0) || 0 } : null,
      countryDistribution: countriesRaw.map((c) => {
        const x = c as Record<string, unknown>;
        const countryRaw = String(x.country ?? x.name ?? 'Unknown').trim();
        const codeFromName = countryRaw.length === 2 ? countryRaw : '';
        const countryCodeRaw = String(x.countryCode ?? x.code ?? codeFromName ?? x.name ?? 'UN').trim();
        const normalizedCode = countryCodeRaw.slice(0, 2).toUpperCase();
        const v = Number(x.value ?? x.count ?? 0) || 0;
        return { country: countryRaw || 'Unknown', countryCode: normalizedCode || 'UN', count: v, name: String(x.name ?? x.country ?? countryRaw).trim() || undefined, value: v };
      }),
      summary: { totalPlayers: totalPlayers || Number(p.totalPlayers ?? 0) || 0, withTeam, withoutTeam, countriesCount: countriesCount || (countriesRaw.length > 0 ? countriesRaw.length : 0) },
      topGpm: (Array.isArray(topGpmRaw) ? topGpmRaw : []).map((row) => { const x = row as Record<string, unknown>; const pId = Number(x.playerId ?? x.PlayerId ?? 0) || 0; return { name: String(x.name ?? x.nickname ?? x.Nickname ?? '—'), avgGpm: Number(x.avgGpm ?? x.AvgGpm ?? x.gpm ?? x.value ?? 0) || 0, matches: Number(x.matches ?? x.Matches ?? 0) || 0, playerId: pId > 0 ? pId : undefined }; }),
      topKda: (Array.isArray(topKdaRaw) ? topKdaRaw : []).map((row) => { const x = row as Record<string, unknown>; const pId = Number(x.playerId ?? x.PlayerId ?? 0) || 0; return { name: String(x.name ?? x.nickname ?? '—'), kda: Number(x.kda ?? x.Kda ?? x.value ?? 0) || 0, matches: Number(x.matches ?? x.Matches ?? 0) || 0, playerId: pId > 0 ? pId : undefined }; }),
      mostActive: mostActive && typeof mostActive === 'object' ? (() => { const a = mostActive as Record<string, unknown>; const pId = Number(a.playerId ?? a.PlayerId ?? 0) || 0; return { nickname: String(a.nickname ?? a.name ?? '—'), photoPath: String(a.photoPath ?? a.PhotoPath ?? '').trim() || undefined, matches: Number(a.matches ?? 0) || 0, playerId: pId > 0 ? pId : undefined }; })() : null,
      roleDistribution: (Array.isArray(roleDistRaw) ? roleDistRaw : []).map((row) => { const x = row as Record<string, unknown>; return { name: String(x.name ?? x.role ?? 'Unknown'), value: Number(x.value ?? x.count ?? 0) || 0 }; }),
      activityTrend: (Array.isArray(activityRaw) ? activityRaw : []).map((row) => { const x = row as Record<string, unknown>; return { date: String(x.date ?? x.label ?? '—'), uniquePlayers: Number(x.uniquePlayers ?? x.count ?? 0) || 0 }; }),
    },
    httpStatus: res.httpStatus,
  };
}

export async function getAdvancedPlayerAnalyticsApi(request: RequestLike): Promise<ApiResponseLike<AdvancedPlayerAnalytics>> {
  const res = await request<unknown>('/player/analytics/global', { method: 'GET' });
  if (!res.success) return res as ApiResponseLike<AdvancedPlayerAnalytics>;
  const p = (res.data ?? {}) as Record<string, unknown>;
  const riRaw = Array.isArray(p.regionalIndex) ? p.regionalIndex : p.RegionalIndex;
  const rbRaw = Array.isArray(p.roleBenchmarks) ? p.roleBenchmarks : p.RoleBenchmarks;
  const scRaw = Array.isArray(p.scatterData) ? p.scatterData : p.ScatterData;
  const regionalIndex: RegionalIndexRow[] = (Array.isArray(riRaw) ? riRaw : []).map((row) => { const r = row as Record<string, unknown>; return { country: String(r.country ?? r.Country ?? 'Unknown').trim() || 'Unknown', playerCount: Number(r.playerCount ?? r.PlayerCount ?? 0) || 0, avgKda: Number(r.avgKda ?? r.AvgKda ?? 0) || 0, winRate: Number(r.winRate ?? r.WinRate ?? 0) || 0 }; });
  const roleBenchmarks: RoleBenchmarkRow[] = (Array.isArray(rbRaw) ? rbRaw : []).map((row) => { const r = row as Record<string, unknown>; return { role: String(r.role ?? r.Role ?? 'Unknown').trim() || 'Unknown', avgGpm: Number(r.avgGpm ?? r.AvgGpm ?? 0) || 0, avgXpm: Number(r.avgXpm ?? r.AvgXpm ?? 0) || 0 }; });
  const scatterData: ScatterDataPoint[] = (Array.isArray(scRaw) ? scRaw : []).map((row) => { const r = row as Record<string, unknown>; const pId = Number(r.playerId ?? r.PlayerId ?? 0) || 0; return { name: String(r.name ?? r.Nickname ?? r.nickname ?? 'Unknown').trim() || 'Unknown', gpm: Number(r.gpm ?? r.Gpm ?? 0) || 0, kda: Number(r.kda ?? r.Kda ?? 0) || 0, matches: Number(r.matches ?? r.Matches ?? 0) || 0, playerId: pId > 0 ? pId : undefined }; });
  const o = (p.outliers ?? p.Outliers) as Record<string, unknown> | undefined;
  const greediest = o ? parseOutlierRow(o.greediest ?? o.Greediest) : null;
  const survivor = o ? parseOutlierRow(o.survivor ?? o.Survivor) : null;
  const heroOcean = o ? parseOutlierRow(o.heroOcean ?? o.HeroOcean) : null;
  const highestKda = o ? parseOutlierRow(o.highestKda ?? o.HighestKda) ?? parseOutlierRow(o.survivor ?? o.Survivor) : null;
  const mostMatches = o ? parseOutlierRow(o.mostMatches ?? o.MostMatches) ?? parseOutlierRow(o.heroOcean ?? o.HeroOcean) : null;
  return { success: true, data: { regionalIndex, roleBenchmarks, scatterData, outliers: { greediest, survivor, heroOcean, highestKda, mostMatches } }, httpStatus: res.httpStatus };
}

export async function getPlayerDetailsApi(request: RequestLike, id: string | number): Promise<ApiResponseLike<PlayerDetail>> {
  const res = await request<unknown>(`/player/${encodeURIComponent(String(id))}`, { method: 'GET' });
  if (!res.success) return res as ApiResponseLike<PlayerDetail>;
  const p = (res.data ?? {}) as Record<string, unknown>;
  const info = (p.info ?? p.Info ?? {}) as Record<string, unknown>;
  const perf = (p.performance ?? p.Performance ?? {}) as Record<string, unknown>;
  const signatureHeroesRaw = Array.isArray(p.signatureHeroes) ? p.signatureHeroes : [];
  const recentMatchesRaw = Array.isArray(p.recentMatches) ? p.recentMatches : [];
  const totalMatches = Number(perf.totalMatches ?? perf.TotalMatches ?? info.totalMatches ?? 0) || 0;
  const formStreakRaw = p.formStreak;
  const formStreak = Array.isArray(formStreakRaw) ? (formStreakRaw as unknown[]).map((x) => (String(x).toUpperCase().startsWith('W') ? 'W' : 'L')) : [];
  const performanceTrendRaw = Array.isArray(p.performanceTrend) ? p.performanceTrend : p.PerformanceTrend;
  const performanceTrend = (Array.isArray(performanceTrendRaw) ? performanceTrendRaw : []).map((row) => { const x = row as Record<string, unknown>; return { label: String(x.label ?? x.date ?? ''), games: Number(x.games ?? 0) || 0, wins: Number(x.wins ?? 0) || 0, winRate: Number(x.winRate ?? 0) || 0, avgGpm: Number(x.avgGpm ?? 0) || 0, avgKda: Number(x.avgKda ?? 0) || 0 }; });
  const recentMapped: PlayerRecentMatch[] = recentMatchesRaw.map((m) => {
    const x = m as Record<string, unknown>;
    const result = String(x.result ?? x.Result ?? 'Loss') === 'Win' ? 'Win' : 'Loss';
    const md = String(x.matchDate ?? x.MatchDate ?? x.playedAt ?? x.PlayedAt ?? '').trim();
    const tId = Number(x.tournamentId ?? x.TournamentId ?? 0) || 0;
    const otId = Number(x.opponentTeamId ?? x.OpponentTeamId ?? 0) || 0;
    return {
      matchId: Number(x.matchId ?? x.MatchId ?? 0) || 0,
      hero: String(x.hero ?? 'Unknown Hero'),
      heroName: String(x.heroName ?? x.hero ?? 'Unknown Hero'),
      heroIcon: undefined,
      kills: Number(x.kills ?? 0) || 0,
      deaths: Number(x.deaths ?? 0) || 0,
      assists: Number(x.assists ?? 0) || 0,
      gpm: Number(x.gpm ?? 0) || 0,
      xpm: Number(x.xpm ?? 0) || 0,
      duration: Number(x.duration ?? 0) || 0,
      playedAt: md || String(x.playedAt ?? new Date().toISOString()),
      isWin: result === 'Win',
      result,
      side: String(x.side ?? x.Side ?? '').trim() || undefined,
      opponentTeam: String(x.opponentTeam ?? x.OpponentTeam ?? '').trim() || undefined,
      matchDate: md || undefined,
      tournamentId: tId > 0 ? tId : undefined,
      tournamentName: String(x.tournamentName ?? x.TournamentName ?? '').trim() || undefined,
      opponentTeamId: otId > 0 ? otId : undefined,
    };
  });
  const wrFromInfo = Number(perf.winRate ?? perf.WinRate ?? info.winRate ?? info.WinRate);
  const wins = Number(perf.wins ?? perf.Wins ?? info.wins ?? info.Wins) || 0;
  const lossesFromApi = Number(perf.losses ?? perf.Losses ?? Number.NaN);
  const derivedLosses = totalMatches > 0 ? Math.max(0, totalMatches - wins) : 0;
  const losses = totalMatches <= 0 ? 0 : !Number.isFinite(lossesFromApi) || lossesFromApi < 0 ? derivedLosses : wins + lossesFromApi === totalMatches ? lossesFromApi : derivedLosses;
  const winRate = Number.isFinite(wrFromInfo) && wrFromInfo > 0 ? wrFromInfo : totalMatches > 0 ? (wins / totalMatches) * 100 : 0;
  const avgKillsP = Number(perf.avgKills ?? perf.AvgKills ?? 0) || 0;
  const avgDeathsP = Number(perf.avgDeaths ?? perf.AvgDeaths ?? 0) || 0;
  const avgAssistsP = Number(perf.avgAssists ?? perf.AvgAssists ?? 0) || 0;
  const kdaP = Number(perf.kda ?? perf.Kda ?? 0) || 0;
  const avgKda = kdaP > 0 ? kdaP : avgDeathsP > 0 ? (avgKillsP + avgAssistsP) / avgDeathsP : avgKillsP + avgAssistsP;
  return {
    success: true,
    data: {
      id: Number(info.playerId ?? info.PlayerId ?? id) || Number(id),
      nickname: String(info.nickname ?? info.Nickname ?? 'Unknown'),
      realName: String(info.realName ?? info.RealName ?? '').trim() || undefined,
      countryCode: String(info.country ?? info.Country ?? 'UN'),
      avatar: String(info.photoPath ?? info.PhotoPath ?? '').trim() || undefined,
      teamId: Number(info.teamId ?? info.TeamId) || undefined,
      teamName: String(info.teamName ?? info.TeamName ?? '').trim() || undefined,
      teamLogo: String(info.teamLogo ?? info.TeamLogo ?? '').trim() || undefined,
      avgGpm: Number(perf.avgGpm ?? perf.AvgGpm ?? info.avgGpm ?? 0) || 0,
      avgXpm: Number(perf.avgXpm ?? perf.AvgXpm ?? 0) || 0,
      avgKills: avgKillsP,
      avgDeaths: avgDeathsP,
      avgAssists: avgAssistsP,
      avgKda,
      careerTotalGames: totalMatches,
      winRate: winRate || 0,
      totalMatches,
      wins,
      losses,
      formStreak,
      performanceTrend,
      avgHeroDmg: Number(perf.avgHeroDmg ?? perf.AvgHeroDmg ?? 0) || 0,
      avgTowerDmg: Number(perf.avgTowerDmg ?? perf.AvgTowerDmg ?? 0) || 0,
      avgNetWorth: Number(perf.avgNetWorth ?? perf.AvgNetWorth ?? 0) || 0,
      avgLastHits: Number(perf.avgLastHits ?? perf.AvgLastHits ?? 0) || 0,
      signatureHeroes: signatureHeroesRaw.map((h) => {
        const x = h as Record<string, unknown>;
        const games = Number(x.games ?? x.matches ?? 0) || 0;
        return {
          heroId: String(x.heroId ?? x.id ?? x.name ?? 'hero'),
          heroName: String(x.name ?? x.heroName ?? 'Unknown Hero'),
          heroIcon: String(x.heroIcon ?? '').trim() || undefined,
          matches: games,
          games,
          winRate: Number(x.winRate ?? 0) || 0,
          avgGpm: Number(x.avgGpm ?? 0) || 0,
          avgKda: Number(x.avgKda ?? 0) || 0,
          avgKills: Number(x.avgKills ?? 0) || 0,
          avgDeaths: Number(x.avgDeaths ?? 0) || 0,
          avgAssists: Number(x.avgAssists ?? 0) || 0,
        };
      }),
      recentMatches: recentMapped,
    },
    httpStatus: res.httpStatus,
  };
}

export async function getPlayerAnalyticsApi(request: RequestLike, id: string | number): Promise<ApiResponseLike<PlayerAnalyticsData>> {
  const res = await request<unknown>(`/player/${encodeURIComponent(String(id))}/analytics`, { method: 'GET' });
  if (!res.success) return res as ApiResponseLike<PlayerAnalyticsData>;
  const p = (res.data ?? {}) as Record<string, unknown>;
  const scatterRaw = p.gpmDurationScatter ?? p.GpmDurationScatter;
  const roleRaw = p.roleBreakdown ?? p.RoleBreakdown;
  const radarRaw = p.radarComparison ?? p.RadarComparison;
  const bestRaw = p.bestGames ?? p.BestGames;
  const sp = (p.sidePerformance ?? p.SidePerformance ?? {}) as Record<string, unknown>;
  const hb = (p.heroBreadth ?? p.HeroBreadth ?? {}) as Record<string, unknown>;
  return {
    success: true,
    data: {
      gpmDurationScatter: (Array.isArray(scatterRaw) ? scatterRaw : []).map((row) => { const x = row as Record<string, unknown>; return { gpm: Number(x.gpm ?? 0) || 0, duration: Number(x.duration ?? 0) || 0, result: String(x.result ?? 'Loss') }; }),
      roleBreakdown: (Array.isArray(roleRaw) ? roleRaw : []).map((row) => { const x = row as Record<string, unknown>; return { role: String(x.role ?? x.name ?? 'Unknown'), count: Number(x.count ?? x.value ?? 0) || 0 }; }),
      radarComparison: (Array.isArray(radarRaw) ? radarRaw : []).map((row) => { const x = row as Record<string, unknown>; return { stat: String(x.stat ?? '—'), player: Number(x.player ?? 0) || 0, global: Number(x.global ?? 0) || 0 }; }),
      bestGames: (Array.isArray(bestRaw) ? bestRaw : []).map((row) => { const x = row as Record<string, unknown>; const tId = Number(x.tournamentId ?? x.TournamentId ?? 0) || 0; const otId = Number(x.opponentTeamId ?? x.OpponentTeamId ?? 0) || 0; return { matchId: Number(x.matchId ?? 0) || 0, hero: String(x.hero ?? '—'), kills: Number(x.kills ?? 0) || 0, deaths: Number(x.deaths ?? 0) || 0, assists: Number(x.assists ?? 0) || 0, gpm: Number(x.gpm ?? 0) || 0, duration: Number(x.duration ?? 0) || 0, matchDate: String(x.matchDate ?? ''), result: String(x.result ?? 'Loss') === 'Win' ? 'Win' : 'Loss', tournamentId: tId > 0 ? tId : undefined, tournamentName: String(x.tournamentName ?? x.TournamentName ?? '').trim() || undefined, opponentTeam: String(x.opponentTeam ?? x.OpponentTeam ?? '').trim() || undefined, opponentTeamId: otId > 0 ? otId : undefined }; }),
      sidePerformance: {
        radiantGames: Number(sp.radiantGames ?? 0) || 0,
        radiantWins: Number(sp.radiantWins ?? 0) || 0,
        radiantWinRate: Number(sp.radiantWinRate ?? 0) || 0,
        direGames: Number(sp.direGames ?? 0) || 0,
        direWins: Number(sp.direWins ?? 0) || 0,
        direWinRate: Number(sp.direWinRate ?? 0) || 0,
        preferredSide: String(sp.preferredSide ?? 'Radiant'),
      },
      heroBreadth: { uniqueHeroes: Number(hb.uniqueHeroes ?? 0) || 0, totalGames: Number(hb.totalGames ?? 0) || 0, diversityScore: Number(hb.diversityScore ?? 0) || 0 },
    },
    httpStatus: res.httpStatus,
  };
}

export async function getPlayerProfileApi(request: RequestLike, playerId: number): Promise<ApiResponseLike<PlayerProfileResponse>> {
  return request<PlayerProfileResponse>(`/v1/player/${playerId}/profile`);
}
export async function getPlayerStatsSummaryApi(request: RequestLike, playerId: number): Promise<ApiResponseLike<StatsSummaryResponse>> {
  return request<StatsSummaryResponse>(`/v1/player/${playerId}/stats/summary`);
}
export async function getPlayerTrendsApi(request: RequestLike, playerId: number, limit = 30, heroId?: number, tournamentId?: number): Promise<ApiResponseLike<PlayerTrendsResponse>> {
  const params = new URLSearchParams({ limit: String(limit) });
  if (heroId != null) params.set('heroId', String(heroId));
  if (tournamentId != null) params.set('tournamentId', String(tournamentId));
  return request<PlayerTrendsResponse>(`/v1/player/${playerId}/stats/trends?${params}`);
}
export async function getPlayerHeroPoolApi(request: RequestLike, playerId: number): Promise<ApiResponseLike<HeroPoolResponse>> {
  return request<HeroPoolResponse>(`/v1/player/${playerId}/heroes/pool`);
}
export async function getPlayerRadarApi(request: RequestLike, playerId: number): Promise<ApiResponseLike<RadarResponse>> {
  return request<RadarResponse>(`/v1/player/${playerId}/radar`);
}
export async function getPlayerMatchesApi(
  request: RequestLike,
  playerId: number,
  page = 1,
  perPage = 20,
  heroId?: number,
  tournamentId?: number,
  result = 'all'
): Promise<ApiResponseLike<PaginatedMatchesResponse>> {
  const params = new URLSearchParams({ page: String(page), perPage: String(perPage), result });
  if (heroId != null) params.set('heroId', String(heroId));
  if (tournamentId != null) params.set('tournamentId', String(tournamentId));
  return request<PaginatedMatchesResponse>(`/v1/player/${playerId}/matches?${params}`);
}
export async function getPlayerTeamCompareApi(request: RequestLike, playerId: number): Promise<ApiResponseLike<TeamCompareResponse>> {
  return request<TeamCompareResponse>(`/v1/player/${playerId}/team/compare`);
}
