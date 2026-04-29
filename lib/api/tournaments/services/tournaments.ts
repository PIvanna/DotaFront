import {
  parseTournamentDetailPayload,
  parseTournamentsListPayload,
} from '@/lib/tournament-map';
import type {
  GetTournamentMatchesParams,
  GetTournamentTeamsParams,
  GetTournamentsParams,
  TournamentAnalytics,
  TournamentDashboardData,
  TournamentDetail,
  TournamentListResponse,
  TournamentMatch,
  TournamentPageResponse,
  TournamentTeam,
} from '@/lib/api/models/tournaments';

type ApiResponseLike<T> = {
  success: boolean;
  data?: T;
  error?: string;
  httpStatus?: number;
};
type RequestLike = <T>(endpoint: string, options?: RequestInit) => Promise<ApiResponseLike<T>>;

export async function getTournamentsApi(
  request: RequestLike,
  params: GetTournamentsParams
): Promise<ApiResponseLike<TournamentListResponse>> {
  const searchParams = new URLSearchParams();
  searchParams.set('page', String(params.page));
  searchParams.set('pageSize', String(params.pageSize));
  if (params.search?.trim()) {
    searchParams.set('search', params.search.trim());
  }
  if (params.tier != null && !Number.isNaN(params.tier)) {
    searchParams.set('tier', String(params.tier));
  }
  if (params.fromDate) {
    searchParams.set('fromDate', params.fromDate);
  }
  if (params.toDate) {
    searchParams.set('toDate', params.toDate);
  }
  if (params.sortOrder) {
    searchParams.set('sortOrder', params.sortOrder);
  }

  const res = await request<unknown>(`/tournament?${searchParams.toString()}`, {
    method: 'GET',
  });

  if (!res.success) {
    return res as ApiResponseLike<TournamentListResponse>;
  }

  const parsed = parseTournamentsListPayload(res.data);
  return {
    success: true,
    data: {
      items: parsed.items,
      totalCount: parsed.totalCount,
    },
    httpStatus: res.httpStatus,
  };
}

export async function getTournamentDetailsApi(
  request: RequestLike,
  id: string | number,
  params?: {
    matchPage?: number;
    matchPageSize?: number;
  }
): Promise<ApiResponseLike<TournamentDetail>> {
  const q = new URLSearchParams();
  if (params?.matchPage != null) q.set('matchPage', String(params.matchPage));
  if (params?.matchPageSize != null) q.set('matchPageSize', String(params.matchPageSize));
  const endpoint = `/tournament/${encodeURIComponent(String(id))}${q.toString() ? `?${q.toString()}` : ''}`;

  const res = await request<unknown>(endpoint, {
    method: 'GET',
  });

  if (!res.success) {
    return res as ApiResponseLike<TournamentDetail>;
  }

  const parsed = parseTournamentDetailPayload(res.data);
  if (!parsed) {
    return {
      success: false,
      error: 'Не вдалося розпізнати відповідь сервера для турніру.',
      httpStatus: res.httpStatus,
    };
  }

  return {
    success: true,
    data: parsed,
    httpStatus: res.httpStatus,
  };
}

export async function getTournamentTeamsApi(
  request: RequestLike,
  id: string | number,
  params: GetTournamentTeamsParams
): Promise<ApiResponseLike<TournamentPageResponse<TournamentTeam>>> {
  const q = new URLSearchParams();
  if (params.search?.trim()) q.set('search', params.search.trim());
  if (params.sortOrder) q.set('sortOrder', params.sortOrder);
  q.set('page', String(params.page));
  q.set('pageSize', String(params.pageSize));
  const endpoint = `/tournament/${encodeURIComponent(String(id))}/teams?${q.toString()}`;
  const res = await request<unknown>(endpoint, { method: 'GET' });
  if (!res.success) return res as ApiResponseLike<TournamentPageResponse<TournamentTeam>>;
  const payload = res.data as Record<string, unknown> | unknown[];
  const payloadData =
    !Array.isArray(payload) && payload && typeof payload === 'object'
      ? ((payload as Record<string, unknown>).data ?? (payload as Record<string, unknown>).Data)
      : undefined;
  const rows = Array.isArray(payload)
    ? payload
    : (payload as Record<string, unknown>)?.items ??
      (payload as Record<string, unknown>)?.teams ??
      (payloadData as Record<string, unknown> | undefined)?.items ??
      (payloadData as Record<string, unknown> | undefined)?.teams ??
      (payload as Record<string, unknown>)?.data ??
      [];
  const items = (Array.isArray(rows) ? rows : [])
    .map((row) => {
      if (!row || typeof row !== 'object') return null;
      const r = row as Record<string, unknown>;
      return {
        id: (r.id ?? r.Id ?? r.teamId ?? r.TeamId ?? '') as string | number,
        name: String(r.name ?? r.Name ?? r.teamName ?? r.TeamName ?? 'Team'),
        logo: String(r.logo ?? r.Logo ?? r.logoPath ?? r.LogoPath ?? '').trim() || undefined,
        rank: Number(r.rank ?? r.Rank ?? 0) || 0,
        wins: Number(r.wins ?? r.Wins ?? 0) || 0,
        gamesPlayed: Number(r.gamesPlayed ?? r.GamesPlayed ?? r.totalGames ?? r.TotalGames ?? 0) || 0,
        winRate: Number(r.winRate ?? r.WinRate ?? 0) || 0,
      } as TournamentTeam;
    })
    .filter((x) => x !== null && !!x.id) as TournamentTeam[];
  const totalCountRaw = Array.isArray(payload)
    ? payload.length
    : Number(
        (payload as Record<string, unknown>)?.totalCount ??
          (payload as Record<string, unknown>)?.TotalCount ??
          (payload as Record<string, unknown>)?.total ??
          (payload as Record<string, unknown>)?.Total ??
          (payloadData as Record<string, unknown> | undefined)?.totalCount ??
          (payloadData as Record<string, unknown> | undefined)?.TotalCount ??
          (payloadData as Record<string, unknown> | undefined)?.total ??
          (payloadData as Record<string, unknown> | undefined)?.Total ??
          items.length
      );
  return {
    success: true,
    data: { items, totalCount: Number.isFinite(totalCountRaw) ? totalCountRaw : items.length },
    httpStatus: res.httpStatus,
  };
}

export async function getTournamentMatchesApi(
  request: RequestLike,
  id: string | number,
  params: GetTournamentMatchesParams
): Promise<ApiResponseLike<TournamentPageResponse<TournamentMatch>>> {
  const q = new URLSearchParams();
  if (params.from) q.set('from', params.from);
  if (params.to) q.set('to', params.to);
  if (params.sortOrder) q.set('sortOrder', params.sortOrder);
  q.set('page', String(params.page));
  q.set('pageSize', String(params.pageSize));
  const endpoint = `/tournament/${encodeURIComponent(String(id))}/matches?${q.toString()}`;
  const res = await request<unknown>(endpoint, { method: 'GET' });
  if (!res.success) return res as ApiResponseLike<TournamentPageResponse<TournamentMatch>>;
  const payload = res.data as Record<string, unknown> | unknown[];
  const payloadData =
    !Array.isArray(payload) && payload && typeof payload === 'object'
      ? ((payload as Record<string, unknown>).data ?? (payload as Record<string, unknown>).Data)
      : undefined;
  const rows = Array.isArray(payload)
    ? payload
    : (payload as Record<string, unknown>)?.items ??
      (payload as Record<string, unknown>)?.matches ??
      (payloadData as Record<string, unknown> | undefined)?.items ??
      (payloadData as Record<string, unknown> | undefined)?.matches ??
      (payload as Record<string, unknown>)?.data ??
      [];
  const items = (Array.isArray(rows) ? rows : [])
    .map((row) => {
      if (!row || typeof row !== 'object') return null;
      const r = row as Record<string, unknown>;
      const radiantObj = (r.radiantTeam ?? r.RadiantTeam ?? {}) as Record<string, unknown>;
      const direObj = (r.direTeam ?? r.DireTeam ?? {}) as Record<string, unknown>;
      const winnerRaw = String(r.winner ?? r.Winner ?? 'radiant').toLowerCase();
      return {
        id: String(r.id ?? r.matchId ?? r.MatchId ?? ''),
        radiantTeam: {
          id: (radiantObj.id ?? radiantObj.Id ?? radiantObj.teamId ?? radiantObj.TeamId) as
            | string
            | number
            | undefined,
          name: String(radiantObj.name ?? radiantObj.Name ?? 'Radiant'),
          logo: String(
            radiantObj.logo ?? radiantObj.Logo ?? radiantObj.logoPath ?? radiantObj.LogoPath ?? ''
          ).trim() || undefined,
        },
        direTeam: {
          id: (direObj.id ?? direObj.Id ?? direObj.teamId ?? direObj.TeamId) as
            | string
            | number
            | undefined,
          name: String(direObj.name ?? direObj.Name ?? 'Dire'),
          logo:
            String(direObj.logo ?? direObj.Logo ?? direObj.logoPath ?? direObj.LogoPath ?? '').trim() ||
            undefined,
        },
        radiantScore: Number(r.radiantScore ?? r.RadiantScore ?? 0) || 0,
        direScore: Number(r.direScore ?? r.DireScore ?? 0) || 0,
        winner: winnerRaw.includes('dire') ? 'dire' : 'radiant',
        duration:
          Number(
            r.duration ??
              r.Duration ??
              r.durationSeconds ??
              r.DurationSeconds ??
              r.lengthSeconds ??
              r.LengthSeconds ??
              0
          ) || 0,
        playedAt: String(r.playedAt ?? r.PlayedAt ?? r.startTime ?? r.StartTime ?? ''),
      } as TournamentMatch;
    })
    .filter((x) => x !== null) as TournamentMatch[];
  const totalCountRaw = Array.isArray(payload)
    ? payload.length
    : Number(
        (payload as Record<string, unknown>)?.totalCount ??
          (payload as Record<string, unknown>)?.TotalCount ??
          (payload as Record<string, unknown>)?.total ??
          (payload as Record<string, unknown>)?.Total ??
          (payloadData as Record<string, unknown> | undefined)?.totalCount ??
          (payloadData as Record<string, unknown> | undefined)?.TotalCount ??
          (payloadData as Record<string, unknown> | undefined)?.total ??
          (payloadData as Record<string, unknown> | undefined)?.Total ??
          items.length
      );
  return {
    success: true,
    data: { items, totalCount: Number.isFinite(totalCountRaw) ? totalCountRaw : items.length },
    httpStatus: res.httpStatus,
  };
}

export async function getTournamentAnalyticsApi(
  request: RequestLike,
  id: string | number
): Promise<ApiResponseLike<TournamentAnalytics>> {
  return request<TournamentAnalytics>(`/tournament/${encodeURIComponent(String(id))}/analytics`, {
    method: 'GET',
  });
}

export async function getTournamentDashboardApi(
  request: RequestLike
): Promise<ApiResponseLike<TournamentDashboardData>> {
  return request<TournamentDashboardData>('/tournament/dashboard', { method: 'GET' });
}
