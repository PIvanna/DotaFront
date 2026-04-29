import type { LinkPlayerResponseBody } from '@/lib/api/models/user';

type ApiResponseLike<T> = {
  success: boolean;
  data?: T;
  error?: string;
  httpStatus?: number;
};
type RequestLike = <T>(endpoint: string, options?: RequestInit) => Promise<ApiResponseLike<T>>;

export async function linkPlayerAccountApi(
  request: RequestLike,
  playerId: number
): Promise<ApiResponseLike<LinkPlayerResponseBody>> {
  let res = await request<LinkPlayerResponseBody>(`/auth/link-player/${playerId}`, {
    method: 'POST',
  });
  if (!res.success && res.httpStatus === 404) {
    res = await request<LinkPlayerResponseBody>(`/player/link-player/${playerId}`, {
      method: 'POST',
    });
  }
  return res;
}

export function getLinkedPlayerIdFromAuthTokenApi(): number | null {
  if (typeof window === 'undefined') return null;
  const t = localStorage.getItem('auth_token');
  if (!t) return null;
  const parts = t.split('.');
  if (parts.length < 2) return null;
  try {
    const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4));
    const json = atob(b64 + pad);
    const payload = JSON.parse(json) as Record<string, unknown>;
    for (const [key, value] of Object.entries(payload)) {
      const k = key.toLowerCase();
      if (k === 'player_id' || k === 'playerid' || k.endsWith('/player_id')) {
        const n = Number(value);
        if (Number.isFinite(n) && n > 0) return n;
      }
    }
  } catch {
    return null;
  }
  return null;
}
