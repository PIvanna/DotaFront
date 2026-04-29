import type { AuthUser } from '@/lib/api/models/auth';

export function parseUserPayload(data: unknown): AuthUser | null {
  if (!data || typeof data !== 'object') return null;
  const d = data as Record<string, unknown>;
  const nested = d.user ?? d.User;
  const src =
    nested && typeof nested === 'object' ? (nested as Record<string, unknown>) : d;
  const username = String(src.username ?? src.Username ?? '').trim();
  const email = String(src.email ?? src.Email ?? '').trim();
  if (!username && !email) return null;

  const playerIdRaw =
    src.playerId ??
    src.PlayerId ??
    d.playerId ??
    d.PlayerId ??
    (d.linkedPlayer as Record<string, unknown> | undefined)?.id ??
    (d.LinkedPlayer as Record<string, unknown> | undefined)?.id;
  const playerIdNum =
    playerIdRaw != null && String(playerIdRaw).trim() !== ''
      ? Number(playerIdRaw)
      : undefined;

  return {
    id: (src.id ?? src.Id ?? src.userId ?? src.UserId ?? '') as string | number,
    username: username || email.split('@')[0] || 'user',
    email: email || username,
    role: String(src.role ?? src.Role ?? 'User'),
    playerId:
      Number.isFinite(playerIdNum) && (playerIdNum as number) > 0
        ? (playerIdNum as number)
        : undefined,
  };
}

export function parseAuthLoginRegisterPayload(
  data: unknown
): { token: string; user: AuthUser } | null {
  if (!data || typeof data !== 'object') return null;
  const d = data as Record<string, unknown>;

  const tokenRaw = d.token ?? d.Token;
  if (typeof tokenRaw !== 'string') return null;

  const user = parseUserPayload(d);
  if (!user) return null;

  return { token: tokenRaw, user };
}
