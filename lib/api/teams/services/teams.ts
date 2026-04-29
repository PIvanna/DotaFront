import type {
  GetTeamsParams,
  Team,
  TeamActiveTournament,
  TeamAnalytics,
  TeamAnalyticsMatrixPoint,
  TeamAnalyticsSignature,
  TeamDetail,
  TeamLookup,
  TeamMatch,
  TeamRosterPlayer,
  TeamRosterRole,
  TeamsPageResponse,
} from '@/lib/api/models/teams';

type ApiResponseLike<T> = {
  success: boolean;
  data?: T;
  error?: string;
  httpStatus?: number;
};
type RequestLike = <T>(endpoint: string, options?: RequestInit) => Promise<ApiResponseLike<T>>;

function parseJsonIfString(data: unknown): unknown {
  if (typeof data !== 'string') return data;
  const t = data.trim();
  if (!t) return null;
  try {
    return JSON.parse(t) as unknown;
  } catch {
    return null;
  }
}

function unwrapTeamDetailEnvelope(data: unknown): Record<string, unknown> | null {
  const first = parseJsonIfString(data);
  if (!first || typeof first !== 'object') return null;
  const root = first as Record<string, unknown>;
  const inner = root.data ?? root.Data ?? root.result ?? root.Result ?? root.payload ?? root.Payload;
  if (inner != null && typeof inner === 'object' && !Array.isArray(inner)) {
    return inner as Record<string, unknown>;
  }
  return root;
}

function parseTeamAnalyticsPayload(data: unknown): TeamAnalytics | null {
  const root = unwrapTeamDetailEnvelope(data);
  if (!root) return null;

  const matrixRaw = Array.isArray(root.matrix) ? root.matrix : Array.isArray(root.Matrix) ? root.Matrix : [];
  const matrix: TeamAnalyticsMatrixPoint[] = (matrixRaw as Record<string, unknown>[]).map((row, i) => {
    const name = String(row.name ?? row.Name ?? `Team ${i}`).trim() || `Team ${i}`;
    const duration = Number(row.duration ?? row.Duration ?? 0) || 0;
    const kpm = Number(row.kpm ?? row.Kpm ?? row.KPM ?? 0) || 0;
    const isTarget = Boolean(row.isTarget ?? row.IsTarget ?? row.isCurrentTeam ?? row.IsCurrentTeam);
    return { name, duration, kpm, isTarget };
  });

  const sigRaw = Array.isArray(root.signatures)
    ? root.signatures
    : Array.isArray(root.Signatures)
      ? root.Signatures
      : [];
  const signatures: TeamAnalyticsSignature[] = (sigRaw as Record<string, unknown>[]).map((row, i) => {
    const heroName = String(row.heroName ?? row.HeroName ?? row.name ?? row.Name ?? 'Unknown').trim();
    const games = Number(row.games ?? row.Games ?? row.gamesPlayed ?? row.GamesPlayed ?? 0) || 0;
    const winRate = Number(row.winRate ?? row.WinRate ?? 0) || 0;
    const idSlug = heroName.replace(/\s+/g, '-').slice(0, 40) || `h-${i}`;
    return {
      heroId: String(row.heroId ?? row.HeroId ?? idSlug),
      heroName: heroName || 'Unknown',
      games,
      winRate,
    };
  });

  const obj = (root.objectives ?? root.Objectives ?? {}) as Record<string, unknown>;
  const towerDamagePerMinute = Number(obj.towerDamagePerMinute ?? obj.TowerDamagePerMinute ?? 0) || 0;
  const comebackRate = Number(obj.comebackRate ?? obj.ComebackRate ?? 0) || 0;
  const totalLongGames = Number(obj.totalLongGames ?? obj.TotalLongGames ?? 0) || 0;

  return {
    matrix,
    signatures,
    objectives: { towerDamagePerMinute, comebackRate, totalLongGames },
  };
}

export function teamLastPlayedToIso(raw: unknown): string {
  if (raw == null) return new Date(0).toISOString();
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
    const ms = raw > 1e12 ? raw : raw * 1000;
    return new Date(ms).toISOString();
  }
  if (typeof raw === 'string' && raw.trim()) {
    const t = raw.trim();
    const asNum = Number(t);
    if (!Number.isNaN(asNum) && asNum > 0) {
      const ms = asNum > 1e12 ? asNum : asNum * 1000;
      return new Date(ms).toISOString();
    }
    const parsed = Date.parse(t);
    if (!Number.isNaN(parsed)) return new Date(parsed).toISOString();
  }
  return new Date(0).toISOString();
}

function mapTeamsSortToApi(sortBy: GetTeamsParams['sortBy'] | undefined): string {
  switch (sortBy) {
    case 'wins':
      return 'wins';
    case 'recent':
      return 'activity';
    default:
      return 'rank';
  }
}

function teamTagFromName(name: string): string {
  const parts = name.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0]![0] + parts[1]![0]).toUpperCase();
  const compact = name.replace(/\s+/g, '');
  return compact.slice(0, 3).toUpperCase() || '—';
}

function parseTeamListRow(row: Record<string, unknown>): Team | null {
  const id = Number(row.teamId ?? row.TeamId ?? 0);
  if (!Number.isFinite(id) || id <= 0) return null;
  const name = String(row.teamName ?? row.TeamName ?? '').trim() || 'Unknown';
  const acronym = String(row.acronym ?? row.Acronym ?? '').trim();
  const tag = acronym || teamTagFromName(name);
  const logoRaw = String(row.logoPath ?? row.LogoPath ?? '').trim();
  const rank = Number(row.currentRank ?? row.CurrentRank ?? 0) || 0;
  const wins = Number(row.wins ?? row.Wins ?? 0) || 0;
  const losses = Number(row.losses ?? row.Losses ?? 0) || 0;
  const winRate = Number(row.winRate ?? row.WinRate ?? 0) || 0;
  const lastRaw =
    row.lastMatchDate ?? row.LastMatchDate ?? row.lastMatchTime ?? row.LastMatchTime ?? row.lastMatch ?? row.LastMatch;
  const playersCount = Number(row.playersCount ?? row.PlayersCount ?? 0) || undefined;
  return {
    id: String(id),
    name,
    tag,
    ...(logoRaw ? { logo: logoRaw } : {}),
    rating: rank,
    worldRank: rank,
    wins,
    losses,
    winRate,
    lastPlayedAt: teamLastPlayedToIso(lastRaw),
    region: String(row.region ?? row.Region ?? '').trim() || '—',
    ...(playersCount != null && playersCount > 0 ? { playersCount } : {}),
  };
}

function inferCountryCode(country: string): string {
  const c = country.trim();
  if (c.length === 2) return c.toUpperCase();
  return 'UN';
}

function matchDurationToMinutes(raw: number): number {
  if (!raw || raw <= 0) return 0;
  if (raw > 180) return Math.round((raw / 60) * 10) / 10;
  return raw;
}

function parseTournamentTierValue(tier: unknown): { tier: number; tierLabel?: string } {
  if (typeof tier === 'number' && Number.isFinite(tier) && tier > 0) {
    return { tier };
  }
  const label = String(tier ?? '').trim();
  if (!label) return { tier: 0 };
  const s = label.toLowerCase();
  let n = 0;
  if (s.includes('premium')) n = 1;
  else if (s.includes('professional') || s.includes('pro')) n = 1;
  else if (s.includes('major')) n = 1;
  else if (s.includes('minor') || s.includes('qualifier')) n = 2;
  else if (s.includes('amateur')) n = 3;
  else n = 2;
  return { tier: n, tierLabel: label };
}

function parseTeamDetailPayload(data: unknown): TeamDetail | null {
  const root = unwrapTeamDetailEnvelope(data);
  if (!root) return null;
  const nestedInfo = root.info ?? root.Info;
  const nested =
    nestedInfo && typeof nestedInfo === 'object' && !Array.isArray(nestedInfo)
      ? (nestedInfo as Record<string, unknown>)
      : null;
  const idFromNested = Number(nested?.teamId ?? nested?.TeamId ?? 0);
  const idFromRoot = Number(root.teamId ?? root.TeamId ?? 0);
  const useFlatTeam = !idFromNested && idFromRoot > 0;
  const info: Record<string, unknown> = useFlatTeam ? root : nested ?? root;
  const id = Number(info.teamId ?? info.TeamId ?? idFromRoot ?? 0);
  if (!Number.isFinite(id) || id <= 0) return null;
  const pick = (...vals: unknown[]): unknown => vals.find((v) => v !== undefined && v !== null && v !== '');

  const name = String(pick(info.teamName, info.TeamName, root.teamName, root.TeamName) ?? '').trim() || 'Unknown';
  const tag = String(pick(info.acronym, info.Acronym, root.acronym, root.Acronym) ?? '').trim() || '—';
  const logoRaw = String(pick(info.logoPath, info.LogoPath, root.logoPath, root.LogoPath) ?? '').trim();
  const rank = Number(pick(info.currentRank, info.CurrentRank, root.currentRank, root.CurrentRank) ?? 0) || 0;
  const wins = Number(pick(info.wins, info.Wins, root.wins, root.Wins) ?? 0) || 0;
  const losses = Number(pick(info.losses, info.Losses, root.losses, root.Losses) ?? 0) || 0;
  const totalGames = wins + losses;
  const winRateRaw = Number(pick(info.winRate, info.WinRate, root.winRate, root.WinRate));
  let winRateFromApi = Number.NaN;
  if (Number.isFinite(winRateRaw) && winRateRaw >= 0) {
    if (winRateRaw <= 1 && winRateRaw > 0 && wins + losses > 0) winRateFromApi = winRateRaw * 100;
    else if (winRateRaw <= 100) winRateFromApi = winRateRaw;
  }
  const winRate = Number.isFinite(winRateFromApi) ? winRateFromApi : totalGames > 0 ? (wins / totalGames) * 100 : 0;
  const lastRaw = pick(
    info.lastMatch,
    info.LastMatch,
    info.lastMatchTime,
    info.LastMatchTime,
    root.lastMatch,
    root.LastMatch
  );
  const avgDurRaw = Number(
    pick(info.avgDuration, info.AvgDuration, info.avgMatchDuration, root.avgDuration, root.AvgDuration) ?? NaN
  );
  const avgMatchDuration = Number.isFinite(avgDurRaw) && avgDurRaw > 0 ? avgDurRaw : 0;

  const tournamentsRaw = Array.isArray(root.tournaments)
    ? root.tournaments
    : Array.isArray(root.Tournaments)
      ? root.Tournaments
      : nested && Array.isArray(nested.tournaments)
        ? nested.tournaments
        : nested && Array.isArray(nested.Tournaments)
          ? nested.Tournaments
          : [];
  const activeTournaments: TeamActiveTournament[] = tournamentsRaw.map((t, idx) => {
    const x = t as Record<string, unknown>;
    const tid = Number(x.tournamentId ?? x.TournamentId ?? 0) || 0;
    const tname = String(x.name ?? x.Name ?? 'Tournament').trim() || 'Tournament';
    const { tier, tierLabel } = parseTournamentTierValue(x.tier ?? x.Tier);
    const row: TeamActiveTournament = {
      id: tid > 0 ? String(tid) : `t-${idx}-${tname.slice(0, 12)}`,
      name: tname,
      tier,
    };
    if (tierLabel) row.tierLabel = tierLabel;
    return row;
  });

  const rosterFromNested =
    nested && Array.isArray(nested.roster)
      ? nested.roster
      : nested && Array.isArray(nested.Roster)
        ? nested.Roster
        : null;
  const rosterRaw = Array.isArray(rosterFromNested)
    ? rosterFromNested
    : Array.isArray(root.roster)
      ? root.roster
      : Array.isArray(root.Roster)
        ? root.Roster
        : Array.isArray(root.players)
          ? root.players
          : Array.isArray(root.Players)
            ? root.Players
            : [];
  const kdValues: number[] = [];
  const roster: TeamRosterPlayer[] = (rosterRaw as Record<string, unknown>[]).map((p) => {
    const pid = Number(p.playerId ?? p.PlayerId ?? 0) || 0;
    const nickname = String(p.nickname ?? p.Nickname ?? 'Unknown').trim() || 'Unknown';
    const country = String(p.country ?? p.Country ?? '').trim() || 'UN';
    const kda = Number(p.kda ?? p.Kda ?? 0) || 0;
    kdValues.push(kda);
    const avatar = String(p.photoPath ?? p.PhotoPath ?? '').trim() || undefined;
    return {
      id: String(pid || nickname),
      nickname,
      avatar,
      country: country.length === 2 ? country : country,
      countryCode: inferCountryCode(country),
      role: 'Carry' as TeamRosterRole,
      avgKda: kda,
      avgGpm: 0,
      teamContribution: 0,
    };
  });
  const maxKda = kdValues.length ? Math.max(...kdValues, 0.001) : 1;
  roster.forEach((pl, i) => {
    const k = kdValues[i] ?? 0;
    pl.teamContribution = Math.round((k / maxKda) * 100);
  });

  const matchesRaw = Array.isArray(root.recentMatches)
    ? root.recentMatches
    : Array.isArray(root.RecentMatches)
      ? root.RecentMatches
      : nested && Array.isArray(nested.recentMatches)
        ? nested.recentMatches
        : nested && Array.isArray(nested.RecentMatches)
          ? nested.RecentMatches
          : [];
  const recentMatches: TeamMatch[] = (matchesRaw as Record<string, unknown>[]).map((m) => {
    const mid = Number(m.matchId ?? m.MatchId ?? 0) || 0;
    const oppName = String(
      typeof m.opponent === 'string'
        ? m.opponent
        : (m.opponent as Record<string, unknown>)?.name ??
            (m.opponent as Record<string, unknown>)?.Name ??
            m.opponentName ??
            m.OpponentName ??
            'Opponent'
    ).trim();
    const oppId = String(
      typeof m.opponent === 'object' && m.opponent
        ? (m.opponent as Record<string, unknown>).id ?? (m.opponent as Record<string, unknown>).teamId ?? ''
        : m.opponentTeamId ?? m.OpponentTeamId ?? ''
    );
    const oppLogo = String(
      m.opponentLogo ??
        m.OpponentLogo ??
        (typeof m.opponent === 'object' && m.opponent
          ? ((m.opponent as Record<string, unknown>).logoPath ?? (m.opponent as Record<string, unknown>).logo)
          : '') ??
        ''
    ).trim();
    const oppTag =
      String(
        typeof m.opponent === 'object' && m.opponent
          ? (m.opponent as Record<string, unknown>).acronym ?? (m.opponent as Record<string, unknown>).tag
          : ''
      ).trim() || oppName.slice(0, 4).toUpperCase();
    const isWin = Boolean(m.isWinner ?? m.IsWinner);
    const teamScore = Number(m.score ?? m.Score ?? m.teamScore ?? m.TeamScore ?? 0) || 0;
    const opponentScore = Number(m.opponentScore ?? m.OpponentScore ?? m.enemyScore ?? m.EnemyScore ?? 0) || 0;
    const durationRaw = Number(m.duration ?? m.Duration ?? 0) || 0;
    const tournamentNameRaw = String(m.tournamentName ?? m.TournamentName ?? m.leagueName ?? m.LeagueName ?? '').trim();
    return {
      id: String(mid || `m-${Math.random().toString(36).slice(2)}`),
      opponent: {
        id: oppId,
        name: oppName || 'Opponent',
        tag: oppTag,
        ...(oppLogo ? { logo: oppLogo } : {}),
      },
      isWin,
      teamScore,
      opponentScore,
      duration: matchDurationToMinutes(durationRaw),
      playedAt: teamLastPlayedToIso(m.matchDate ?? m.MatchDate ?? m.playedAt ?? m.PlayedAt),
      ...(tournamentNameRaw ? { tournamentName: tournamentNameRaw } : {}),
    };
  });

  const base: Team = {
    id: String(id),
    name,
    tag,
    ...(logoRaw ? { logo: logoRaw } : {}),
    rating: rank,
    worldRank: rank,
    wins,
    losses,
    winRate,
    lastPlayedAt: teamLastPlayedToIso(lastRaw),
    region: '—',
  };

  return {
    ...base,
    roster,
    recentMatches,
    activeTournaments,
    avgMatchDuration,
    totalGames,
  };
}

export async function getTeamAnalyticsApi(
  request: RequestLike,
  id: string | number
): Promise<ApiResponseLike<TeamAnalytics>> {
  const slug = encodeURIComponent(String(id));
  let res = await request<unknown>(`/team/${slug}/analytics`, { method: 'GET' });
  if (!res.success && res.httpStatus === 404) {
    res = await request<unknown>(`/Team/${slug}/analytics`, { method: 'GET' });
  }
  if (!res.success) return res as ApiResponseLike<TeamAnalytics>;
  const parsed = parseTeamAnalyticsPayload(res.data);
  if (!parsed) {
    return {
      success: false,
      error: 'Could not parse team analytics from the server.',
      httpStatus: res.httpStatus,
    };
  }
  return { success: true, data: parsed, httpStatus: res.httpStatus };
}

export async function getTeamsApi(
  request: RequestLike,
  params: GetTeamsParams = {}
): Promise<ApiResponseLike<TeamsPageResponse>> {
  const q = new URLSearchParams();
  q.set('page', String(Math.max(1, params.page ?? 1)));
  if (params.search?.trim()) q.set('search', params.search.trim());
  if (params.minRating != null && params.minRating > 0) q.set('minRank', String(params.minRating));
  q.set('sortBy', mapTeamsSortToApi(params.sortBy));

  const res = await request<unknown>(`/team?${q.toString()}`, { method: 'GET' });
  if (!res.success) return res as ApiResponseLike<TeamsPageResponse>;
  const payload = (res.data ?? {}) as Record<string, unknown>;
  const rows = Array.isArray(payload.items)
    ? (payload.items as unknown[])
    : Array.isArray(payload.Items)
      ? (payload.Items as unknown[])
      : [];
  const items: Team[] = [];
  for (const row of rows) {
    if (!row || typeof row !== 'object') continue;
    const t = parseTeamListRow(row as Record<string, unknown>);
    if (t) items.push(t);
  }
  const totalRaw = payload.total ?? payload.Total ?? items.length;
  const total = Number(totalRaw) || items.length;
  const top5Raw = Array.isArray(payload.top5)
    ? (payload.top5 as unknown[])
    : Array.isArray(payload.Top5)
      ? (payload.Top5 as unknown[])
      : [];
  const top5: Team[] = [];
  for (const row of top5Raw) {
    if (!row || typeof row !== 'object') continue;
    const t = parseTeamListRow(row as Record<string, unknown>);
    if (t) top5.push(t);
  }
  return { success: true, data: { items, total, top5 }, httpStatus: res.httpStatus };
}

export async function getTeamDetailsApi(
  request: RequestLike,
  id: string | number
): Promise<ApiResponseLike<TeamDetail>> {
  const slug = encodeURIComponent(String(id));
  let res = await request<unknown>(`/team/${slug}`, { method: 'GET' });
  if (!res.success && res.httpStatus === 404) {
    res = await request<unknown>(`/Team/${slug}`, { method: 'GET' });
  }
  if (!res.success) return res as ApiResponseLike<TeamDetail>;
  const parsed = parseTeamDetailPayload(res.data);
  if (!parsed) {
    return {
      success: false,
      error: 'Could not parse team details from the server.',
      httpStatus: res.httpStatus,
    };
  }
  return { success: true, data: parsed, httpStatus: res.httpStatus };
}

export async function getTeamLookupApi(request: RequestLike): Promise<ApiResponseLike<TeamLookup[]>> {
  const res = await request<unknown>('/team/lookup', { method: 'GET' });
  if (!res.success) return res as ApiResponseLike<TeamLookup[]>;
  const raw = res.data;
  const rows: unknown[] = Array.isArray(raw)
    ? raw
    : raw &&
        typeof raw === 'object' &&
        Array.isArray((raw as Record<string, unknown>).items)
      ? ((raw as Record<string, unknown>).items as unknown[])
      : Array.isArray((raw as Record<string, unknown>)?.data)
        ? ((raw as Record<string, unknown>).data as unknown[])
        : [];
  const items: TeamLookup[] = (rows as Record<string, unknown>[]).reduce<TeamLookup[]>((acc, r) => {
    const ext = Number(r.externalId ?? r.ExternalId ?? 0) || 0;
    if (ext <= 0) return acc;
    const teamId = Number(r.teamId ?? r.TeamId ?? r.id ?? r.Id ?? 0) || 0;
    const id = teamId > 0 ? teamId : ext;
    const name = String(r.name ?? r.Name ?? r.teamName ?? r.TeamName ?? '').trim() || 'Unknown';
    const logoRaw = String(r.logo ?? r.Logo ?? r.logoPath ?? r.LogoPath ?? '').trim();
    acc.push({
      id,
      name,
      externalId: ext,
      ...(logoRaw ? { logo: logoRaw } : {}),
    });
    return acc;
  }, []);
  return { success: true, data: items, httpStatus: res.httpStatus };
}
