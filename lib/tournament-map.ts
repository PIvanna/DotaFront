import type {
  Tournament,
  TournamentDetail,
  TournamentMatch,
  TournamentTeam,
  TournamentAnalytics,
  TournamentTeamRow,
  TournamentHeaderModel,
} from '@/lib/api-service';

function num(v: unknown, fallback = 0): number {
  const n = typeof v === 'number' ? v : typeof v === 'string' ? Number.parseFloat(v) : NaN;
  return Number.isFinite(n) ? n : fallback;
}

function str(v: unknown, fallback = ''): string {
  if (typeof v === 'string') return v;
  if (v == null) return fallback;
  return String(v);
}

function mapTierLabelToId(labelRaw: string): number {
  const label = labelRaw.trim().toLowerCase();
  if (!label) return 0;
  if (label.includes('premium') || label.includes('tier 1') || label.includes('t1')) return 1;
  if (label.includes('professional') || label.includes('pro') || label.includes('tier 2') || label.includes('t2')) return 2;
  if (label.includes('amateur') || label.includes('tier 3') || label.includes('t3')) return 3;
  return 0;
}

function parseHeroStatsArray(
  raw: unknown,
  mode: 'picked' | 'successful'
): { name: string; pickRate: number }[] | { name: string; wins: number; winRate: number }[] {
  if (!Array.isArray(raw)) return [];
  if (mode === 'picked') {
    return raw
      .map((item) => {
        if (!item || typeof item !== 'object') return null;
        const o = item as Record<string, unknown>;
        const name = str(o.name ?? o.Name, '').trim();
        if (!name) return null;
        const pickRate = num(o.pickRate ?? o.PickRate, 0);
        return { name, pickRate };
      })
      .filter((x): x is { name: string; pickRate: number } => x !== null);
  }

  return raw
    .map((item) => {
      if (!item || typeof item !== 'object') return null;
      const o = item as Record<string, unknown>;
      const name = str(o.name ?? o.Name ?? o.heroName ?? o.HeroName, '').trim();
      if (!name) return null;
      const wins = num(o.wins ?? o.Wins ?? o.winCount ?? o.WinCount, 0);
      const winRate = num(o.winRate ?? o.WinRate ?? o.winFrequency ?? o.WinFrequency, 0);
      return { name, wins, winRate };
    })
    .filter((x): x is { name: string; wins: number; winRate: number } => x !== null);
}

function parseRecordValue(raw: unknown): { value: number; matchId?: string | number; player?: string; hero?: string } {
  if (raw && typeof raw === 'object') {
    const r = raw as Record<string, unknown>;
    const matchIdRaw = r.matchId ?? r.MatchId;
    const player = str(r.player ?? r.Player, '').trim() || undefined;
    const hero = str(r.hero ?? r.Hero, '').trim() || undefined;
    return {
      value: num(r.value ?? r.Value, 0),
      ...(typeof matchIdRaw === 'string' || typeof matchIdRaw === 'number' ? { matchId: matchIdRaw } : {}),
      ...(player ? { player } : {}),
      ...(hero ? { hero } : {}),
    };
  }
  return { value: num(raw, 0) };
}

/** Нормалізує один рядок списку турнірів (camelCase / PascalCase). */
export function parseTournamentRow(raw: unknown): Tournament | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const tournamentId = num(r.tournamentId ?? r.TournamentId, NaN);
  if (!Number.isFinite(tournamentId)) return null;
  const tierId = num(r.tierId ?? r.TierId ?? r.tier ?? r.Tier, 0);
  const tierLabel = str(r.tier ?? r.TierName ?? r.tierName ?? r.Tier, '').trim();
  return {
    tournamentId,
    name: str(r.name ?? r.Name, 'Tournament'),
    tier: tierLabel || `Tier ${tierId || 0}`,
    tierId,
    matchCount: num(r.matchCount ?? r.MatchCount, 0),
    lastMatchDate: (() => {
      const rawDate = r.lastMatchDate ?? r.LastMatchDate;
      if (rawDate == null) return null;
      const asString = str(rawDate, '').trim();
      return asString || null;
    })(),
  };
}

export function parseTournamentsListPayload(raw: unknown): { items: Tournament[]; totalCount: number } {
  if (raw == null) return { items: [], totalCount: 0 };

  let rows: unknown[] = [];
  let totalCount = 0;

  if (Array.isArray(raw)) {
    rows = raw;
    totalCount = raw.length;
  } else if (typeof raw === 'object') {
    const o = raw as Record<string, unknown>;
    const nested =
      o.data ??
      o.Data ??
      o.items ??
      o.Items ??
      o.results ??
      o.Results ??
      o.value ??
      o.Value;
    if (Array.isArray(nested)) rows = nested;
    totalCount = num(
      o.totalCount ?? o.TotalCount ?? o.total ?? o.Total ?? o.count ?? o.Count,
      rows.length
    );
  }

  const items = rows.map(parseTournamentRow).filter((x): x is Tournament => x != null);
  return { items, totalCount: Math.max(totalCount, items.length) };
}

function parseTeamStat(raw: unknown): TournamentTeam | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const idRaw = r.id ?? r.Id ?? r.teamId ?? r.TeamId;
  if (typeof idRaw !== 'string' && typeof idRaw !== 'number') return null;
  const wins = num(r.wins ?? r.Wins, 0);
  const gamesPlayed = num(r.gamesPlayed ?? r.GamesPlayed ?? r.totalGames ?? r.TotalGames, 0);
  const winRate =
    gamesPlayed > 0
      ? num(r.winRate ?? r.WinRate, (wins / gamesPlayed) * 100)
      : num(r.winRate ?? r.WinRate, 0);
  const name = str(r.name ?? r.Name ?? r.teamName ?? r.TeamName, '').trim() || `Team ${idRaw}`;
  const logo = str(r.logo ?? r.Logo, '').trim() || undefined;
  const rank = num(r.rank ?? r.Rank, 0);
  return {
    id: idRaw,
    name,
    ...(logo ? { logo } : {}),
    rank,
    wins,
    gamesPlayed,
    winRate,
  };
}

function parseRecentMatch(raw: unknown): TournamentMatch | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const explicitRadiant = r.radiantTeam ?? r.RadiantTeam;
  const explicitDire = r.direTeam ?? r.DireTeam;
  const teamsRaw = r.teams ?? r.Teams;

  let radiantName = 'Radiant';
  let direName = 'Dire';
  let radiantId: string | number | undefined;
  let direId: string | number | undefined;

  if (explicitRadiant && typeof explicitRadiant === 'object') {
    const x = explicitRadiant as Record<string, unknown>;
    radiantName = str(x.name ?? x.Name ?? x.teamName ?? x.TeamName, 'Radiant');
    radiantId = (x.teamId ?? x.TeamId ?? x.id ?? x.Id) as string | number | undefined;
  }
  if (explicitDire && typeof explicitDire === 'object') {
    const x = explicitDire as Record<string, unknown>;
    direName = str(x.name ?? x.Name ?? x.teamName ?? x.TeamName, 'Dire');
    direId = (x.teamId ?? x.TeamId ?? x.id ?? x.Id) as string | number | undefined;
  }

  if ((!explicitRadiant || !explicitDire) && Array.isArray(teamsRaw) && teamsRaw.length >= 2) {
    const parseSide = (t: unknown, idx: number) => {
      if (typeof t === 'string') return { name: t, id: undefined as string | number | undefined };
      if (t && typeof t === 'object') {
        const o = t as Record<string, unknown>;
        const name = str(o.name ?? o.Name ?? o.teamName ?? o.TeamName, idx === 0 ? 'Radiant' : 'Dire');
        const id = (o.teamId ?? o.TeamId ?? o.id ?? o.Id) as string | number | undefined;
        return { name, id };
      }
      return { name: idx === 0 ? 'Radiant' : 'Dire', id: undefined };
    };
    const a = parseSide(teamsRaw[0], 0);
    const b = parseSide(teamsRaw[1], 1);
    radiantName = a.name;
    direName = b.name;
    radiantId = a.id;
    direId = b.id;
  } else if (teamsRaw && typeof teamsRaw === 'object' && !Array.isArray(teamsRaw)) {
    const o = teamsRaw as Record<string, unknown>;
    const rad = o.radiant ?? o.Radiant;
    const dr = o.dire ?? o.Dire;
    if (rad && typeof rad === 'object') {
      const x = rad as Record<string, unknown>;
      radiantName = str(x.name ?? x.Name, 'Radiant');
      radiantId = (x.teamId ?? x.TeamId ?? x.id ?? x.Id) as string | number | undefined;
    }
    if (dr && typeof dr === 'object') {
      const x = dr as Record<string, unknown>;
      direName = str(x.name ?? x.Name, 'Dire');
      direId = (x.teamId ?? x.TeamId ?? x.id ?? x.Id) as string | number | undefined;
    }
  }

  let radiantScore = num(r.radiantScore ?? r.RadiantScore, 0);
  let direScore = num(r.direScore ?? r.DireScore, 0);
  const scoreRaw = r.score ?? r.Score;
  if ((radiantScore === 0 && direScore === 0) && scoreRaw && typeof scoreRaw === 'object') {
    const s = scoreRaw as Record<string, unknown>;
    radiantScore = num(
      s.radiantScore ?? s.RadiantScore ?? s.radiant ?? s.Radiant ?? s.radiantKills,
      0
    );
    direScore = num(s.direScore ?? s.DireScore ?? s.dire ?? s.Dire ?? s.direKills, 0);
  } else if (radiantScore === 0 && direScore === 0 && typeof scoreRaw === 'string') {
    const m = scoreRaw.match(/(\d+)\s*[-:]\s*(\d+)/);
    if (m) {
      radiantScore = Number(m[1]);
      direScore = Number(m[2]);
    }
  }

  const iw = r.isWinner ?? r.IsWinner ?? r.winner ?? r.Winner;
  let winner: 'radiant' | 'dire' = 'radiant';
  if (typeof iw === 'string') {
    const w = iw.toLowerCase();
    if (w === 'dire' || w.includes('dire')) winner = 'dire';
    else if (w === 'radiant' || w.includes('radiant')) winner = 'radiant';
    else winner = 'radiant';
  } else if (typeof iw === 'boolean') {
    winner = iw ? 'radiant' : 'dire';
  } else if (typeof iw === 'number') {
    winner = iw === 1 ? 'dire' : 'radiant';
  }

  const duration = num(r.duration ?? r.Duration ?? r.lengthSeconds ?? r.LengthSeconds, 0);
  const playedAt = str(r.playedAt ?? r.PlayedAt ?? r.startTime ?? r.StartTime, '');
  const id = str(r.id ?? r.matchId ?? r.MatchId ?? '', '') || undefined;

  return {
    ...(id ? { id } : {}),
    radiantTeam: { name: radiantName, id: radiantId },
    direTeam: { name: direName, id: direId },
    radiantScore,
    direScore,
    winner,
    duration,
    playedAt: playedAt || undefined,
  };
}

export function parseTournamentDetailPayload(raw: unknown): TournamentDetail | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const data = (r.data ?? r.Data ?? r) as Record<string, unknown>;
  const info = (data.info ?? data.Info ?? data) as Record<string, unknown>;
  const tournamentId = num(info.tournamentId ?? info.TournamentId, NaN);
  if (!Number.isFinite(tournamentId)) return null;

  const teamsRaw = data.teams ?? data.Teams;
  const teams: TournamentTeam[] = Array.isArray(teamsRaw)
    ? teamsRaw.map(parseTeamStat).filter((x): x is TournamentTeam => x != null)
    : [];

  const matchesRaw = data.matches ?? data.Matches ?? data.recentMatches ?? data.RecentMatches;
  const matches: TournamentMatch[] = Array.isArray(matchesRaw)
    ? matchesRaw.map(parseRecentMatch).filter((x): x is TournamentMatch => x != null)
    : [];

  const paginationRaw = data.pagination ?? data.Pagination;
  const pagination =
    paginationRaw && typeof paginationRaw === 'object'
      ? {
          totalMatches: num(
            (paginationRaw as Record<string, unknown>).totalMatches ??
              (paginationRaw as Record<string, unknown>).TotalMatches,
            matches.length
          ),
        }
      : undefined;

  const analyticsRaw = data.analytics ?? data.Analytics;
  const analytics =
    analyticsRaw && typeof analyticsRaw === 'object'
      ? {
          radiantWinRate: num(
            (analyticsRaw as Record<string, unknown>).radiantWinRate ??
              (analyticsRaw as Record<string, unknown>).RadiantWinRate,
            0
          ),
          direWinRate: num(
            (analyticsRaw as Record<string, unknown>).direWinRate ??
              (analyticsRaw as Record<string, unknown>).DireWinRate,
            0
          ),
          avgGameDuration: num(
            (analyticsRaw as Record<string, unknown>).avgDuration ??
              (analyticsRaw as Record<string, unknown>).AvgDuration ??
              (analyticsRaw as Record<string, unknown>).avgGameDuration ??
              (analyticsRaw as Record<string, unknown>).AvgGameDuration,
            0
          ),
          avgDuration: num(
            (analyticsRaw as Record<string, unknown>).avgDuration ??
              (analyticsRaw as Record<string, unknown>).AvgDuration ??
              (analyticsRaw as Record<string, unknown>).avgGameDuration ??
              (analyticsRaw as Record<string, unknown>).AvgGameDuration,
            0
          ),
          records: (() => {
            const recordsRaw =
              (analyticsRaw as Record<string, unknown>).records ??
              (analyticsRaw as Record<string, unknown>).Records;
            if (!recordsRaw || typeof recordsRaw !== 'object') return undefined;
            const rr = recordsRaw as Record<string, unknown>;
            return {
              longestGame: parseRecordValue(rr.longestGame ?? rr.LongestGame),
              shortestGame: parseRecordValue(rr.shortestGame ?? rr.ShortestGame),
              maxKills: parseRecordValue(
                rr.maxKills ?? rr.MaxKills ?? rr.maxPlayerKills ?? rr.MaxPlayerKills
              ),
              highestGpm: parseRecordValue(
                rr.highestGpm ?? rr.HighestGpm ?? rr.maxPlayerGpm ?? rr.MaxPlayerGpm
              ),
              maxTowerDamage: parseRecordValue(rr.maxTowerDamage ?? rr.MaxTowerDamage),
              bloodiestMatch: parseRecordValue(
                rr.bloodiestMatch ?? rr.BloodiestMatch ?? rr.bloodiestMatchKills ?? rr.BloodiestMatchKills
              ),
            };
          })(),
          teamPlaystyles: (() => {
            const rawRows =
              (analyticsRaw as Record<string, unknown>).teamPlaystyles ??
              (analyticsRaw as Record<string, unknown>).TeamPlaystyles;
            if (!Array.isArray(rawRows)) return [];
            return rawRows
              .map((row) => {
                if (!row || typeof row !== 'object') return null;
                const x = row as Record<string, unknown>;
                const teamName = str(x.teamName ?? x.TeamName, '').trim();
                if (!teamName) return null;
                return {
                  teamName,
                  tag: str(x.tag ?? x.Tag, 'Tactical'),
                  kpm: num(x.kpm ?? x.Kpm, 0),
                  avgGpm: num(x.avgGpm ?? x.AvgGpm, 0),
                };
              })
              .filter(
                (x): x is { teamName: string; tag: string; kpm: number; avgGpm: number } => x !== null
              );
          })(),
          mostPickedHeroes: parseHeroStatsArray(
            (analyticsRaw as Record<string, unknown>).mostPickedHeroes ??
              (analyticsRaw as Record<string, unknown>).MostPickedHeroes,
            'picked'
          ) as { name: string; pickRate: number }[],
          mostSuccessfulHeroes: parseHeroStatsArray(
            (analyticsRaw as Record<string, unknown>).mostSuccessfulHeroes ??
              (analyticsRaw as Record<string, unknown>).MostSuccessfulHeroes,
            'successful'
          ) as { name: string; wins: number; winRate: number }[],
        }
      : undefined;

  const tierLabelRaw = str(
    info.tierLabel ?? info.TierLabel ?? info.tierName ?? info.TierName ?? info.tier ?? info.Tier ?? '',
    ''
  ).trim();
  const tierFromNumber = num(info.tier ?? info.Tier, 0);
  const tierResolved = tierFromNumber > 0 ? tierFromNumber : mapTierLabelToId(tierLabelRaw);

  return {
    tournamentId,
    name: str(info.name ?? info.Name, 'Tournament'),
    tier: tierResolved,
    tierLabel: tierLabelRaw || undefined,
    totalMatches: num(
      info.totalMatches ?? info.TotalMatches ?? pagination?.totalMatches,
      matches.length
    ),
    teamsCount: num(
      info.teamsCount ?? info.TeamsCount ?? info.teamCount ?? info.TeamCount,
      teams.length
    ),
    avgDurationMinutes: num(
      info.avgDurationMin ??
        info.AvgDurationMin ??
        info.avgDurationMinutes ??
        info.AvgDurationMinutes ??
        info.avgDuration ??
        info.AvgDuration,
      0
    ),
    teams,
    matches,
    ...(analytics ? { analytics } : {}),
    ...(pagination ? { pagination } : {}),
  };
}

export function buildTeamRows(teams: TournamentTeam[]): TournamentTeamRow[] {
  return [...teams]
    .map((t, i) => ({
      id: String(t.id ?? `idx-${i}`),
      name: (t.name?.trim() || `Team ${i + 1}`).trim(),
      winRate: t.winRate,
      rank: t.rank > 0 ? t.rank : i + 1,
      gamesPlayed: t.gamesPlayed,
      logo: t.logo,
    }))
    .sort((a, b) => a.rank - b.rank || b.winRate - a.winRate);
}

export function buildHeaderModel(
  detail: TournamentDetail,
  avgDurationMinutes: number
): TournamentHeaderModel {
  const rows = buildTeamRows(detail.teams);
  const top = rows[0];
  return {
    id: String(detail.tournamentId),
    name: detail.name,
    tier: detail.tier,
    tierLabel: detail.tierLabel,
    totalGames: detail.totalMatches,
    avgDurationMinutes: Math.round(avgDurationMinutes * 10) / 10,
    matchesTracked: detail.totalMatches,
    teamsCount: detail.teamsCount ?? detail.teams.length,
    mostSuccessfulTeam: top
      ? {
          id: top.id,
          name: top.name,
          winRate: top.winRate,
          rank: top.rank,
          gamesPlayed: top.gamesPlayed,
          logo: top.logo,
        }
      : undefined,
  };
}

export function buildAnalyticsFromMatches(matches: TournamentMatch[]): TournamentAnalytics {
  if (matches.length === 0) {
    return {
      radiantWinRate: 0,
      direWinRate: 0,
      avgGameDuration: 0,
      mostPickedHeroes: [],
      mostSuccessfulHeroes: [],
    };
  }

  let radiantWins = 0;
  let direWins = 0;
  let durationSumSec = 0;

  for (const m of matches) {
    if (m.winner === 'radiant') radiantWins += 1;
    else direWins += 1;
    durationSumSec += m.duration > 0 ? m.duration : 0;
  }

  const total = radiantWins + direWins || 1;
  const radiantWinRate = (radiantWins / total) * 100;
  const direWinRate = (direWins / total) * 100;
  const avgGameDuration = durationSumSec > 0 ? durationSumSec / matches.length / 60 : 0;

  return {
    radiantWinRate,
    direWinRate,
    avgGameDuration,
    mostPickedHeroes: [],
    mostSuccessfulHeroes: [],
  };
}
