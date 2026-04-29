import type {
  GetMatchesParams,
  MatchAnalyticsData,
  MatchAnalyticsDistributionBucket,
  MatchAnalyticsMetaPulse,
  MatchAnalyticsRecordCard,
  MatchDetail,
  MatchHubDashboard,
  MatchHubRecordSlot,
  MatchListItem,
  MatchPlayerStats,
  MatchTeamInfo,
  MatchesPagedResponse,
} from '@/lib/api/models/matches';

type ApiResponseLike<T> = {
  success: boolean;
  data?: T;
  error?: string;
  httpStatus?: number;
};
type RequestLike = <T>(endpoint: string, options?: RequestInit) => Promise<ApiResponseLike<T>>;

export function formatDurationHms(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hh = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

function parseMatchSideTeam(side: unknown): MatchTeamInfo {
  if (!side || typeof side !== 'object') {
    return { id: '0', name: 'Unknown', tag: 'UNK' };
  }
  const s = side as Record<string, unknown>;
  const id = Number(s.id ?? s.teamId ?? s.TeamId ?? 0) || 0;
  const name = String(
    s.name ??
      s.teamName ??
      s.TeamName ??
      s.team ??
      s.Team ??
      'Unknown'
  ).trim() || 'Unknown';
  const tag = String(s.acronym ?? s.tag ?? s.Tag ?? '').trim() || name.slice(0, 3).toUpperCase();
  const logo = String(
    s.logo ??
      s.logoPath ??
      s.LogoPath ??
      s.logoUrl ??
      s.LogoUrl ??
      s.teamLogo ??
      s.TeamLogo ??
      ''
  ).trim() || undefined;
  const isWinner = Boolean(s.isWinner ?? s.IsWinner);
  return {
    id: String(id || 0),
    name,
    tag,
    ...(logo ? { logo } : {}),
    ...(isWinner ? { isWinner } : {}),
  };
}

function parseMatchSideTeamFromRow(
  row: Record<string, unknown>,
  side: 'radiant' | 'dire'
): MatchTeamInfo {
  const isRadiant = side === 'radiant';
  const nested =
    (isRadiant
      ? row.radiantTeam ??
        row.RadiantTeam ??
        row.radiant ??
        row.Radiant ??
        row.team1 ??
        row.Team1
      : row.direTeam ??
        row.DireTeam ??
        row.dire ??
        row.Dire ??
        row.team2 ??
        row.Team2) ?? null;
  if (nested && typeof nested === 'object') {
    return parseMatchSideTeam(nested);
  }

  const teamIdRaw = isRadiant
    ? row.radiantTeamId ??
      row.RadiantTeamId ??
      row.team1Id ??
      row.Team1Id
    : row.direTeamId ??
      row.DireTeamId ??
      row.team2Id ??
      row.Team2Id;
  const nameRaw = isRadiant
    ? row.radiantTeamName ??
      row.RadiantTeamName ??
      row.radiantName ??
      row.RadiantName ??
      row.team1Name ??
      row.Team1Name
    : row.direTeamName ??
      row.DireTeamName ??
      row.direName ??
      row.DireName ??
      row.team2Name ??
      row.Team2Name;
  const tagRaw = isRadiant
    ? row.radiantTag ?? row.RadiantTag ?? row.team1Tag ?? row.Team1Tag
    : row.direTag ?? row.DireTag ?? row.team2Tag ?? row.Team2Tag;
  const logoRaw = isRadiant
    ? row.radiantLogo ??
      row.RadiantLogo ??
      row.radiantLogoPath ??
      row.RadiantLogoPath ??
      row.team1Logo ??
      row.Team1Logo
    : row.direLogo ??
      row.DireLogo ??
      row.direLogoPath ??
      row.DireLogoPath ??
      row.team2Logo ??
      row.Team2Logo;

  const name = String(nameRaw ?? '').trim() || 'Unknown';
  const id = Number(teamIdRaw ?? 0) || 0;
  const tag = String(tagRaw ?? '').trim() || name.slice(0, 3).toUpperCase();
  const logo = String(logoRaw ?? '').trim() || undefined;
  return {
    id: String(id || 0),
    name,
    tag,
    ...(logo ? { logo } : {}),
  };
}

function parseMatchListRowFromApi(row: unknown): MatchListItem | null {
  if (!row || typeof row !== 'object') return null;
  const r = row as Record<string, unknown>;
  const matchId = Number(r.matchId ?? r.MatchId ?? r.id ?? r.Id ?? 0) || 0;
  if (!matchId) return null;
  const radiant = parseMatchSideTeamFromRow(r, 'radiant');
  const dire = parseMatchSideTeamFromRow(r, 'dire');
  let radiantScore = Number(
    r.radiantScore ??
      r.RadiantScore ??
      r.team1Score ??
      r.Team1Score ??
      0
  ) || 0;
  let direScore = Number(
    r.direScore ??
      r.DireScore ??
      r.team2Score ??
      r.Team2Score ??
      0
  ) || 0;
  if (radiantScore === 0 && direScore === 0) {
    const radObj = r.radiantTeam && typeof r.radiantTeam === 'object'
      ? (r.radiantTeam as Record<string, unknown>)
      : r.RadiantTeam && typeof r.RadiantTeam === 'object'
        ? (r.RadiantTeam as Record<string, unknown>)
        : r.radiant && typeof r.radiant === 'object'
          ? (r.radiant as Record<string, unknown>)
          : r.Radiant && typeof r.Radiant === 'object'
            ? (r.Radiant as Record<string, unknown>)
            : r.team1 && typeof r.team1 === 'object'
              ? (r.team1 as Record<string, unknown>)
              : r.Team1 && typeof r.Team1 === 'object'
                ? (r.Team1 as Record<string, unknown>)
                : null;
    const dirObj = r.direTeam && typeof r.direTeam === 'object'
      ? (r.direTeam as Record<string, unknown>)
      : r.DireTeam && typeof r.DireTeam === 'object'
        ? (r.DireTeam as Record<string, unknown>)
        : r.dire && typeof r.dire === 'object'
          ? (r.dire as Record<string, unknown>)
          : r.Dire && typeof r.Dire === 'object'
            ? (r.Dire as Record<string, unknown>)
            : r.team2 && typeof r.team2 === 'object'
              ? (r.team2 as Record<string, unknown>)
              : r.Team2 && typeof r.Team2 === 'object'
                ? (r.Team2 as Record<string, unknown>)
                : null;
    radiantScore = Number(radObj?.teamScore ?? radObj?.score ?? radObj?.Score ?? 0) || 0;
    direScore = Number(dirObj?.teamScore ?? dirObj?.score ?? dirObj?.Score ?? 0) || 0;
  }
  const winnerRaw = String(r.winner ?? r.Winner ?? '').toLowerCase();
  const winner: 'radiant' | 'dire' = winnerRaw.includes('dire') ? 'dire' : 'radiant';
  const matchDateRaw = r.matchDate ?? r.MatchDate;
  const playedAt =
    typeof matchDateRaw === 'string' && matchDateRaw.trim() ? matchDateRaw : new Date().toISOString();
  const duration = Number(r.duration ?? r.Duration ?? 0) || 0;
  const tournamentName = String(r.tournamentName ?? r.TournamentName ?? '').trim() || undefined;
  const tournamentIdRaw = r.tournamentId ?? r.TournamentId;
  const tournamentId = tournamentIdRaw != null && String(tournamentIdRaw).trim() !== '' ? String(tournamentIdRaw) : undefined;
  const tournamentTierRaw = r.tournamentTier ?? r.TournamentTier;
  const tournamentTier =
    tournamentTierRaw != null && Number.isFinite(Number(tournamentTierRaw)) ? Number(tournamentTierRaw) : undefined;
  return {
    id: String(matchId),
    radiantTeam: radiant,
    direTeam: dire,
    radiantScore,
    direScore,
    winner,
    duration,
    playedAt,
    ...(tournamentId ? { tournamentId } : {}),
    ...(tournamentName ? { tournamentName } : {}),
    ...(tournamentTier != null ? { tournamentTier } : {}),
  };
}

export async function getMatchesApi(
  request: RequestLike,
  params: GetMatchesParams = {}
): Promise<ApiResponseLike<MatchesPagedResponse>> {
  const q = new URLSearchParams();
  q.set('page', String(Math.max(1, params.page ?? 1)));
  if (params.pageSize != null && params.pageSize > 0) q.set('pageSize', String(params.pageSize));
  if (params.teamId != null && params.teamId > 0) q.set('teamId', String(params.teamId));
  if (params.tournamentId != null && params.tournamentId > 0) q.set('tournamentId', String(params.tournamentId));
  if (params.from?.trim()) q.set('from', params.from.trim());
  if (params.to?.trim()) q.set('to', params.to.trim());
  const res = await request<unknown>(`/match?${q.toString()}`, { method: 'GET' });
  if (!res.success) return res as ApiResponseLike<MatchesPagedResponse>;
  const payload = (res.data ?? {}) as Record<string, unknown>;
  const itemsRaw = Array.isArray(payload.items) ? payload.items : Array.isArray(payload.Items) ? payload.Items : [];
  const items: MatchListItem[] = [];
  for (const row of itemsRaw) {
    const m = parseMatchListRowFromApi(row);
    if (m) items.push(m);
  }
  const total = Number(payload.total ?? payload.Total ?? items.length) || items.length;
  return { success: true, data: { items, total }, httpStatus: res.httpStatus };
}

function parseHubRecordSlot(raw: unknown, kind: 'long' | 'short' | 'blood'): MatchHubRecordSlot | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const id = String(r.id ?? r.Id ?? r.matchId ?? r.MatchId ?? '').trim();
  if (!id) return null;
  const label = String(r.label ?? r.Label ?? '').trim() || (kind === 'blood' ? 'The Bloodbath' : '—');
  if (kind === 'blood') {
    const value = Number(r.value ?? r.Value ?? r.kills ?? r.Kills ?? 0) || 0;
    return { id, valueSec: 0, valueMin: 0, label, value };
  }
  const valueSec = Number(r.valueSec ?? r.ValueSec ?? 0) || 0;
  const valueMin = Number(r.valueMin ?? r.ValueMin ?? (valueSec > 0 ? valueSec / 60 : 0)) || 0;
  return { id, valueSec: valueSec > 0 ? valueSec : Math.max(0, valueMin * 60), valueMin, label };
}

export async function getMatchDashboardApi(request: RequestLike): Promise<ApiResponseLike<MatchHubDashboard>> {
  const res = await request<unknown>('/match/dashboard', { method: 'GET' });
  if (!res.success) return res as ApiResponseLike<MatchHubDashboard>;
  const root = (res.data ?? {}) as Record<string, unknown>;
  const p = (root.summary ?? root.Summary ?? root) as Record<string, unknown>;
  const totalMatches = Number(p.totalMatches ?? p.TotalMatches ?? root.totalMatches ?? 0) || 0;
  const radiantWinRate = Number(p.radiantWinRate ?? p.RadiantWinRate ?? p.globalRadiantWinRate ?? root.radiantWinRate ?? 0) || 0;
  const direWinRate = Number(p.direWinRate ?? p.DireWinRate ?? root.direWinRate ?? 0) || 0;
  const kpm = Number(p.kpm ?? p.Kpm ?? root.kpm ?? 0) || 0;
  const avgMatchLength = Number(p.avgDurationMin ?? p.AvgDurationMin ?? p.avgDuration ?? p.AvgDuration ?? p.avgMatchLength ?? 0) || 0;
  const mk = (p.maxKillsGame ?? p.MaxKillsGame ?? root.maxKillsGame) as Record<string, unknown> | undefined;
  let recordKillsGame: MatchHubDashboard['recordKillsGame'] = { matchId: '0', totalKills: 0, teams: '—' };
  if (mk && typeof mk === 'object') {
    const mid = mk.id ?? mk.Id ?? mk.matchId ?? mk.MatchId;
    const kills = Number(mk.kills ?? mk.Kills ?? mk.totalKills ?? mk.TotalKills ?? 0) || 0;
    const teamsStr = String(mk.teams ?? mk.Teams ?? '').trim();
    recordKillsGame = { matchId: mid != null ? String(mid) : '0', totalKills: kills, teams: teamsStr || `Match #${mid ?? '?'}` };
  }
  const recRoot = (root.records ?? root.Records) as Record<string, unknown> | undefined;
  const longest = recRoot && typeof recRoot === 'object' ? parseHubRecordSlot(recRoot.longest ?? recRoot.Longest, 'long') : null;
  const shortest = recRoot && typeof recRoot === 'object' ? parseHubRecordSlot(recRoot.shortest ?? recRoot.Shortest, 'short') : null;
  const bloodiest = recRoot && typeof recRoot === 'object' ? parseHubRecordSlot(recRoot.bloodiest ?? recRoot.Bloodiest, 'blood') : null;
  const fsRoot = (root.factionStats ?? root.FactionStats) as Record<string, unknown> | undefined;
  let hubFaction: MatchHubDashboard['hubFaction'] = null;
  if (fsRoot && typeof fsRoot === 'object') {
    const rad = fsRoot.radiant ?? fsRoot.Radiant;
    const dir = fsRoot.dire ?? fsRoot.Dire;
    if (rad && typeof rad === 'object' && dir && typeof dir === 'object') {
      const r = rad as Record<string, unknown>;
      const d = dir as Record<string, unknown>;
      hubFaction = {
        radiant: {
          avgGpm: Number(r.avgGpm ?? r.AvgGpm ?? 0) || 0,
          avgTowerDmg: Number(r.avgTowerDmg ?? r.AvgTowerDmg ?? 0) || 0,
          avgHeroDmg: Number(r.avgHeroDmg ?? r.AvgHeroDmg ?? 0) || 0,
          winRate: Number(r.winRate ?? r.WinRate ?? radiantWinRate) || 0,
        },
        dire: {
          avgGpm: Number(d.avgGpm ?? d.AvgGpm ?? 0) || 0,
          avgTowerDmg: Number(d.avgTowerDmg ?? d.AvgTowerDmg ?? 0) || 0,
          avgHeroDmg: Number(d.avgHeroDmg ?? d.AvgHeroDmg ?? 0) || 0,
          winRate: Number(d.winRate ?? d.WinRate ?? direWinRate) || 0,
        },
      };
    }
  }
  const distRaw = Array.isArray(root.distribution) ? root.distribution : Array.isArray(root.Distribution) ? root.Distribution : [];
  const hubDistribution: { range: string; count: number }[] = [];
  for (const row of distRaw) {
    if (!row || typeof row !== 'object') continue;
    const d = row as Record<string, unknown>;
    hubDistribution.push({ range: String(d.range ?? d.Range ?? '—').trim() || '—', count: Number(d.count ?? d.Count ?? 0) || 0 });
  }
  const actRaw = Array.isArray(root.activityTrend) ? root.activityTrend : Array.isArray(root.ActivityTrend) ? root.ActivityTrend : [];
  const activityTrend = actRaw
    .filter((x) => x && typeof x === 'object')
    .map((x) => {
      const a = x as Record<string, unknown>;
      return { date: String(a.date ?? a.Date ?? a.day ?? a.Day ?? '—').trim() || '—', count: Number(a.count ?? a.Count ?? 0) || 0 };
    });
  const topTournaments = (Array.isArray(root.topTournaments) ? root.topTournaments : Array.isArray(root.TopTournaments) ? root.TopTournaments : [])
    .filter((x) => x && typeof x === 'object')
    .map((x) => {
      const t = x as Record<string, unknown>;
      const tid = t.tournamentId ?? t.TournamentId ?? t.id ?? t.Id;
      const tournamentIdStr = tid != null && String(tid).trim() !== '' ? String(tid) : undefined;
      return {
        name: String(t.name ?? t.Name ?? '—').trim() || '—',
        matchCount: Number(t.matchCount ?? t.MatchCount ?? 0) || 0,
        ...(tournamentIdStr && tournamentIdStr !== '0' ? { tournamentId: tournamentIdStr } : {}),
      };
    });
  const topTeams = (Array.isArray(root.topTeams) ? root.topTeams : Array.isArray(root.TopTeams) ? root.TopTeams : [])
    .filter((x) => x && typeof x === 'object')
    .map((x) => {
      const t = x as Record<string, unknown>;
      const logo = String(t.logo ?? t.Logo ?? '').trim();
      const teamIdRaw = t.teamId ?? t.TeamId ?? t.id ?? t.Id;
      const teamId = teamIdRaw != null && String(teamIdRaw).trim() !== '' && String(teamIdRaw) !== '0' ? String(teamIdRaw) : undefined;
      return { name: String(t.name ?? t.Name ?? '—').trim() || '—', wins: Number(t.wins ?? t.Wins ?? 0) || 0, ...(logo ? { logo } : {}), ...(teamId ? { teamId } : {}) };
    });
  return {
    success: true,
    data: {
      globalRadiantWinRate: radiantWinRate,
      avgMatchLength,
      recordKillsGame,
      totalMatches: totalMatches > 0 ? totalMatches : undefined,
      kpm,
      direWinRate: direWinRate > 0 ? direWinRate : 100 - radiantWinRate,
      activityTrend,
      hubDistribution,
      topTournaments,
      topTeams,
      hubFaction,
      hubRecords: { longest, shortest, bloodiest },
    },
    httpStatus: res.httpStatus,
  };
}

function parseMatchPlayerRow(row: unknown): MatchPlayerStats | null {
  if (!row || typeof row !== 'object') return null;
  const r = row as Record<string, unknown>;
  const nestedPlayer = r.player && typeof r.player === 'object' ? (r.player as Record<string, unknown>) : null;
  const playerIdRaw = r.playerId ?? r.PlayerId ?? nestedPlayer?.id ?? nestedPlayer?.Id ?? nestedPlayer?.playerId ?? nestedPlayer?.PlayerId;
  const playerId = playerIdRaw != null && String(playerIdRaw).trim() !== '' ? String(playerIdRaw) : '';
  const playerName = String(r.nickname ?? r.Nickname ?? r.playerName ?? r.PlayerName ?? nestedPlayer?.nickname ?? nestedPlayer?.Nickname ?? 'Unknown').trim();
  const heroName = String(r.localizedName ?? r.LocalizedName ?? r.heroName ?? r.HeroName ?? 'Unknown Hero').trim();
  const heroIcon = String(r.heroIcon ?? r.HeroIcon ?? '').trim() || undefined;
  const heroId = String(r.heroId ?? r.HeroId ?? heroIcon ?? 'hero');
  return {
    playerId,
    playerName: playerName || 'Unknown',
    heroId,
    heroName: heroName || 'Unknown Hero',
    ...(heroIcon ? { heroIcon } : {}),
    kills: Number(r.kills ?? r.Kills ?? 0) || 0,
    deaths: Number(r.deaths ?? r.Deaths ?? 0) || 0,
    assists: Number(r.assists ?? r.Assists ?? 0) || 0,
    gpm: Number(r.gpm ?? r.Gpm ?? 0) || 0,
    xpm: Number(r.xpm ?? r.Xpm ?? 0) || 0,
    netWorth: Number(r.netWorth ?? r.NetWorth ?? 0) || 0,
    heroDamage: Number(r.heroDamage ?? r.HeroDamage ?? 0) || 0,
    towerDamage: Number(r.towerDamage ?? r.TowerDamage ?? 0) || 0,
    healing: Number(r.healing ?? r.Healing ?? 0) || 0,
    lastHits: Number(r.lastHits ?? r.LastHits ?? 0) || 0,
    denies: Number(r.denies ?? r.Denies ?? 0) || 0,
  };
}

export async function getMatchDetailsApi(
  request: RequestLike,
  id: string | number
): Promise<ApiResponseLike<MatchDetail>> {
  const res = await request<unknown>(`/match/${encodeURIComponent(String(id))}`, { method: 'GET' });
  if (!res.success) return res as ApiResponseLike<MatchDetail>;
  const root = (res.data ?? {}) as Record<string, unknown>;
  const info = (root.info ?? root.Info ?? {}) as Record<string, unknown>;
  const matchId = Number(info.matchId ?? info.MatchId ?? id) || Number(id) || 0;
  const radTeamRaw = root.radiantTeam ?? root.RadiantTeam ?? info.radiantTeam;
  const direTeamRaw = root.direTeam ?? root.DireTeam ?? info.direTeam;
  const rObj = radTeamRaw && typeof radTeamRaw === 'object' ? (radTeamRaw as Record<string, unknown>) : null;
  const dObj = direTeamRaw && typeof direTeamRaw === 'object' ? (direTeamRaw as Record<string, unknown>) : null;
  let radiantScore = Number(info.radiantScore ?? info.RadiantScore ?? rObj?.score ?? rObj?.Score ?? 0) || 0;
  let direScore = Number(info.direScore ?? info.DireScore ?? dObj?.score ?? dObj?.Score ?? 0) || 0;
  if (radiantScore === 0 && direScore === 0) {
    radiantScore = Number(rObj?.teamScore ?? rObj?.Score ?? 0) || 0;
    direScore = Number(dObj?.teamScore ?? dObj?.Score ?? 0) || 0;
  }
  const rWin = Boolean(rObj?.isWinner ?? rObj?.IsWinner);
  const dWin = Boolean(dObj?.isWinner ?? dObj?.IsWinner);
  let winner: 'radiant' | 'dire' = 'radiant';
  if (rWin && !dWin) winner = 'radiant';
  else if (dWin && !rWin) winner = 'dire';
  else if (direScore > radiantScore) winner = 'dire';
  else if (radiantScore > direScore) winner = 'radiant';
  const duration = Number(info.duration ?? info.Duration ?? 0) || 0;
  const playedAtRaw = info.matchDate ?? info.MatchDate;
  const playedAt = typeof playedAtRaw === 'string' && playedAtRaw.trim() ? playedAtRaw : new Date().toISOString();
  const tournamentName = String(info.tournamentName ?? info.TournamentName ?? '').trim() || undefined;
  const tournamentIdRaw = info.tournamentId ?? info.TournamentId;
  const tournamentId = tournamentIdRaw != null && String(tournamentIdRaw).trim() !== '' ? String(tournamentIdRaw) : undefined;
  const radiantTeam = radTeamRaw && typeof radTeamRaw === 'object' ? parseMatchSideTeam(radTeamRaw) : { id: '0', name: 'Radiant', tag: 'R' };
  const direTeam = direTeamRaw && typeof direTeamRaw === 'object' ? parseMatchSideTeam(direTeamRaw) : { id: '0', name: 'Dire', tag: 'D' };
  const radPlayersRaw = Array.isArray(root.radiantPlayers) ? root.radiantPlayers : Array.isArray(root.RadiantPlayers) ? root.RadiantPlayers : [];
  const direPlayersRaw = Array.isArray(root.direPlayers) ? root.direPlayers : Array.isArray(root.DirePlayers) ? root.DirePlayers : [];
  const radiantPlayers: MatchPlayerStats[] = [];
  for (const row of radPlayersRaw) {
    const p = parseMatchPlayerRow(row);
    if (p) radiantPlayers.push(p);
  }
  const direPlayers: MatchPlayerStats[] = [];
  for (const row of direPlayersRaw) {
    const p = parseMatchPlayerRow(row);
    if (p) direPlayers.push(p);
  }
  const sumNet = (arr: MatchPlayerStats[]) => arr.reduce((acc, x) => acc + (Number(x.netWorth) || 0), 0);
  const nwc = (root.netWorthComparison ?? root.NetWorthComparison) as Record<string, unknown> | undefined;
  const netWorthComparison =
    nwc && typeof nwc === 'object'
      ? {
          radiantTotal: Number(nwc.radiantTotal ?? nwc.RadiantTotal ?? 0) || 0,
          direTotal: Number(nwc.direTotal ?? nwc.DireTotal ?? 0) || 0,
          diff: Number(nwc.diff ?? nwc.Diff ?? 0) || 0,
          leader: String(nwc.leader ?? nwc.Leader ?? 'Radiant').toLowerCase() === 'dire' ? ('Dire' as const) : ('Radiant' as const),
          leaderAmount: Number(nwc.leaderAmount ?? nwc.LeaderAmount ?? 0) || 0,
          leadMatchesWinner: Boolean(nwc.leadMatchesWinner ?? nwc.LeadMatchesWinner),
        }
      : undefined;
  const gxc = (root.goldXpComparison ?? root.GoldXpComparison) as Record<string, unknown> | undefined;
  const goldXpComparison =
    gxc && typeof gxc === 'object'
      ? {
          radiantNetWorth: Number(gxc.radiantNetWorth ?? gxc.RadiantNetWorth ?? 0) || 0,
          direNetWorth: Number(gxc.direNetWorth ?? gxc.DireNetWorth ?? 0) || 0,
          radiantTotalXp: Number(gxc.radiantTotalXp ?? gxc.RadiantTotalXp ?? 0) || 0,
          direTotalXp: Number(gxc.direTotalXp ?? gxc.DireTotalXp ?? 0) || 0,
        }
      : undefined;
  return {
    success: true,
    data: {
      id: String(matchId),
      radiantTeam,
      direTeam,
      radiantScore,
      direScore,
      winner,
      duration,
      playedAt,
      ...(tournamentId ? { tournamentId } : {}),
      tournamentName,
      radiantPlayers,
      direPlayers,
      radiantTotalGold: sumNet(radiantPlayers),
      direTotalGold: sumNet(direPlayers),
      ...(netWorthComparison ? { netWorthComparison } : {}),
      ...(goldXpComparison ? { goldXpComparison } : {}),
    },
    httpStatus: res.httpStatus,
  };
}

function emptyMatchAnalyticsRecord(label: string): MatchAnalyticsRecordCard {
  return { matchId: '0', rawValue: 0, displayValue: '—', teams: 'No data', playedAt: '', label };
}

function emptyMatchAnalyticsData(): MatchAnalyticsData {
  return {
    totalMatches: 0,
    metaPulse: { avgDuration: 0, kpm: 0, radiantWinRate: 0, direWinRate: 0 },
    distribution: [],
    records: {
      marathon: emptyMatchAnalyticsRecord('The Marathon'),
      stomp: emptyMatchAnalyticsRecord('The Stomp'),
      bloodbath: emptyMatchAnalyticsRecord('The Bloodbath'),
    },
    sideComparison: [
      { metric: 'Avg GPM', radiant: 0, dire: 0 },
      { metric: 'Avg Tower Damage', radiant: 0, dire: 0 },
    ],
  };
}

function parseAnalyticsRecordRow(row: unknown, kind: 'marathon' | 'stomp' | 'bloodbath'): MatchAnalyticsRecordCard {
  if (!row || typeof row !== 'object') {
    const labels = { marathon: 'The Marathon', stomp: 'The Stomp', bloodbath: 'The Bloodbath' };
    return emptyMatchAnalyticsRecord(labels[kind]);
  }
  const r = row as Record<string, unknown>;
  const idRaw = r.id ?? r.Id ?? r.matchId ?? r.MatchId;
  const matchId = idRaw != null && String(idRaw).trim() !== '' ? String(idRaw) : '0';
  const val = Number(r.val ?? r.Val ?? 0) || 0;
  const label = String(r.label ?? r.Label ?? '').trim();
  const teams = String(r.teams ?? r.Teams ?? '').trim() || `Match #${matchId}`;
  const playedAt = String(r.playedAt ?? r.PlayedAt ?? '').trim();
  if (kind === 'bloodbath') {
    return { matchId, rawValue: val, displayValue: `${Math.round(val).toLocaleString()} kills`, teams, playedAt, label: label || 'The Bloodbath' };
  }
  const secondsFromMinutes = Math.max(0, Math.round(val * 60));
  return {
    matchId,
    rawValue: secondsFromMinutes,
    displayValue: formatDurationHms(secondsFromMinutes),
    teams,
    playedAt,
    label: label || (kind === 'marathon' ? 'The Marathon' : 'The Stomp'),
  };
}

function assignRecordsFromArray(recordsRaw: unknown[]): MatchAnalyticsData['records'] {
  const arr = (recordsRaw ?? []).filter((x) => x && typeof x === 'object');
  return {
    marathon: arr[0] ? parseAnalyticsRecordRow(arr[0], 'marathon') : emptyMatchAnalyticsRecord('The Marathon'),
    stomp: arr[1] ? parseAnalyticsRecordRow(arr[1], 'stomp') : emptyMatchAnalyticsRecord('The Stomp'),
    bloodbath: arr[2] ? parseAnalyticsRecordRow(arr[2], 'bloodbath') : emptyMatchAnalyticsRecord('The Bloodbath'),
  };
}

export async function getMatchAnalyticsApi(request: RequestLike): Promise<ApiResponseLike<MatchAnalyticsData>> {
  const res = await request<unknown>('/match/analytics', { method: 'GET' });
  if (!res.success) return res as ApiResponseLike<MatchAnalyticsData>;
  const root = (res.data ?? {}) as Record<string, unknown>;
  const totalMatches = Number(root.totalMatches ?? root.TotalMatches ?? 0) || 0;
  if (totalMatches === 0 && root.metaPulse == null && root.MetaPulse == null && !Array.isArray(root.distribution) && !Array.isArray(root.Distribution)) {
    return { success: true, data: emptyMatchAnalyticsData(), httpStatus: res.httpStatus };
  }
  const mp = (root.metaPulse ?? root.MetaPulse) as Record<string, unknown> | undefined;
  const metaPulse: MatchAnalyticsMetaPulse = {
    avgDuration: Number(mp?.avgDuration ?? mp?.AvgDuration ?? 0) || 0,
    kpm: Number(mp?.kpm ?? mp?.Kpm ?? 0) || 0,
    radiantWinRate: Number(mp?.radiantWinRate ?? mp?.RadiantWinRate ?? 0) || 0,
    direWinRate: Number(mp?.direWinRate ?? mp?.DireWinRate ?? 0) || 0,
  };
  const distRaw = Array.isArray(root.distribution) ? root.distribution : Array.isArray(root.Distribution) ? root.Distribution : [];
  let distSum = 0;
  const distBucketsPre: { range: string; count: number; sortKey: number }[] = [];
  for (const row of distRaw) {
    if (!row || typeof row !== 'object') continue;
    const d = row as Record<string, unknown>;
    const range = String(d.range ?? d.Range ?? '').trim() || '—';
    const count = Number(d.count ?? d.Count ?? 0) || 0;
    const sortKey = Number(d.sortKey ?? d.SortKey ?? distBucketsPre.length) || 0;
    distBucketsPre.push({ range, count, sortKey });
    distSum += count;
  }
  distBucketsPre.sort((a, b) => a.sortKey - b.sortKey);
  const denom = distSum > 0 ? distSum : totalMatches > 0 ? totalMatches : 1;
  const distribution: MatchAnalyticsDistributionBucket[] = distBucketsPre.map((b) => ({
    range: b.range,
    count: b.count,
    percentage: (b.count / denom) * 100,
  }));
  const recordsRaw = Array.isArray(root.records) ? root.records : Array.isArray(root.Records) ? root.Records : [];
  const records = assignRecordsFromArray(recordsRaw as unknown[]);
  const fsRaw = Array.isArray(root.factionStats) ? root.factionStats : Array.isArray(root.FactionStats) ? root.FactionStats : [];
  const normSide = (s: unknown) => String(s ?? '').trim().toLowerCase();
  let radiantGpm = 0;
  let direGpm = 0;
  let radiantTd = 0;
  let direTd = 0;
  for (const row of fsRaw) {
    if (!row || typeof row !== 'object') continue;
    const f = row as Record<string, unknown>;
    const side = normSide(f.side ?? f.Side);
    const gpm = Number(f.avgGpm ?? f.AvgGpm ?? 0) || 0;
    const td = Number(f.avgTowerDamage ?? f.AvgTowerDamage ?? 0) || 0;
    if (side === 'radiant') {
      radiantGpm = gpm;
      radiantTd = td;
    } else if (side === 'dire') {
      direGpm = gpm;
      direTd = td;
    }
  }
  const sideComparison = [
    { metric: 'Avg GPM', radiant: radiantGpm, dire: direGpm },
    { metric: 'Avg Tower Damage', radiant: radiantTd, dire: direTd },
  ];
  const nwCorRaw = root.nwWinCorrelation ?? root.NWWinCorrelation ?? root.nwWinCorr;
  const nwWinCorrelation =
    nwCorRaw != null && String(nwCorRaw).trim() !== ''
      ? (() => {
          const n = Number(nwCorRaw);
          if (!Number.isFinite(n) || n < 0) return undefined;
          return n > 0 && n <= 1 ? Math.round(n * 1000) / 10 : Math.round(n * 10) / 10;
        })()
      : undefined;
  return {
    success: true,
    data: { totalMatches, metaPulse, distribution, records, sideComparison, ...(nwWinCorrelation != null ? { nwWinCorrelation } : {}) },
    httpStatus: res.httpStatus,
  };
}
