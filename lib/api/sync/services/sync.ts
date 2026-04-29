import type {
  SyncMatchesParams,
  SyncPlayersParams,
  SyncTeamsParams,
  SyncTournamentsParams,
} from '@/lib/api/models/sync';

type ApiResponseLike<T> = {
  success: boolean;
  data?: T;
  error?: string;
  httpStatus?: number;
};
type RequestLike = <T>(endpoint: string, options?: RequestInit) => Promise<ApiResponseLike<T>>;

export async function syncTournamentsApi(
  request: RequestLike,
  params: SyncTournamentsParams
) {
  const searchParams = new URLSearchParams();
  searchParams.set('count', String(params.count));
  for (const tier of params.tiers) {
    searchParams.append('tiers', tier.toLowerCase());
  }
  return request<{ message: string }>(`/admin/sync/tournament?${searchParams.toString()}`, {
    method: 'POST',
  });
}

export async function syncTeamsApi(request: RequestLike, params: SyncTeamsParams) {
  const searchParams = new URLSearchParams({
    count: String(params.count),
    minRating: String(params.minRating),
    activeDays: String(params.activeDays),
  });
  return request<{ message: string }>(`/admin/sync/teams?${searchParams.toString()}`, {
    method: 'POST',
  });
}

export async function syncPlayersApi(request: RequestLike, params: SyncPlayersParams) {
  const searchParams = new URLSearchParams({
    count: String(params.count),
    daysInactive: String(params.daysInactive),
    mustHaveTeam: String(params.mustHaveTeam),
  });
  return request<{ message: string }>(`/admin/sync/players?${searchParams.toString()}`, {
    method: 'POST',
  });
}

export async function syncMatchesApi(request: RequestLike, params: SyncMatchesParams) {
  const searchParams = new URLSearchParams({
    count: String(params.count),
    daysAgo: String(params.daysAgo),
    minDurationMinutes: String(params.minDuration),
  });
  return request<{ message: string }>(`/admin/sync/matches?${searchParams.toString()}`, {
    method: 'POST',
  });
}

export async function syncHeroesApi(request: RequestLike) {
  return request<{ message: string }>('/admin/sync/heroes', {
    method: 'POST',
  });
}
