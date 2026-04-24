import {
  parseTournamentsListPayload,
  parseTournamentDetailPayload,
} from '@/lib/tournament-map';

// API Service for Dota 2 Analytics
// Replace BASE_URL with your .NET API endpoint

const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'https://your-dotnet-api.com/api';

/** Маршрути входу / реєстрації — без Bearer (статичного діалогу). */
const AUTH_PUBLIC_PREFIXES = ['/auth/login', '/auth/register'] as const;

export interface AuthUser {
  id: number | string;
  username: string;
  email: string;
  role: string;
  playerId?: number | null; // ДОДАЙ ЦЕ
}

function isPublicAuthPath(endpoint: string): boolean {
  return AUTH_PUBLIC_PREFIXES.some((p) => endpoint.startsWith(p));
}

function parseUserPayload(data: unknown): AuthUser | null {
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
    playerId: Number.isFinite(playerIdNum) && (playerIdNum as number) > 0 ? (playerIdNum as number) : undefined,
  };
}

function parseAuthLoginRegisterPayload(
  data: unknown
): { token: string; user: AuthUser } | null {
  if (!data || typeof data !== 'object') return null;
  const d = data as Record<string, unknown>;
  
  const tokenRaw = d.token ?? d.Token;
  if (typeof tokenRaw !== 'string') return null;

  // Оскільки C# шле все в одному об'єкті, передаємо весь об'єкт 'd' у парсер юзера
  const user = parseUserPayload(d); 
  if (!user) return null;

  return { token: tokenRaw, user };
}

export interface TrainModelParams {
  epochs: number;
  features: string[];
  userId: number;
}

// Те, що повертає Python-скрипт відразу після тренування
export interface TrainModelResult {
  success: boolean;
  metrics: {
    acc: number;
    prec: number;
    f1: number;
  };
  datasetSize: number;
  featuresUsed: string[];
}

// Те, що приходить з бази даних (історія)
export interface MlHistoryItem {
  sessionId: number;
  trainedAt: string;
  trainerName?: string;
  accuracy: number;
  precisionScore: number; // назва як у C# моделі
  f1Score: number;        // назва як у C# моделі
  datasetSize: number;
  featuresList: string;   // рядок через кому
  isActive: boolean;
  modelPath: string;
  recallScore: number;
}

export interface MlHistoryPagedResponse {
  items: MlHistoryItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ApiSyncStatus {
  syncType: string;
  lastRunAt: string;
  status: string;
  isAutoSyncEnabled: boolean;
}

/** Рядок списку турнірів (відповідає C# / GET /tournament). */
export interface Tournament {
  tournamentId: number;
  name: string;
  /** Human-readable tier label from backend, e.g. "Professional". */
  tier: string;
  /** Numeric tier id used for UI color mapping. */
  tierId: number;
  matchCount: number;
  /** ISO datetime of latest recorded match (nullable). */
  lastMatchDate: string | null;
}

export interface TournamentListResponse {
  items: Tournament[];
  totalCount: number;
}

export interface TournamentPageResponse<T> {
  items: T[];
  totalCount: number;
}

/** Команда в деталях турніру (новий бекенд формат). */
export interface TournamentTeam {
  id: string | number;
  name: string;
  logo?: string;
  rank: number;
  wins: number;
  gamesPlayed: number;
  winRate: number;
}

/** Сторона / команда в матчі. */
export interface TournamentMatchTeamRef {
  id?: string | number;
  name: string;
  logo?: string;
}

/** Один матч у `recentMatches`. */
export interface TournamentMatch {
  id?: string;
  radiantTeam: TournamentMatchTeamRef;
  direTeam: TournamentMatchTeamRef;
  radiantScore: number;
  direScore: number;
  winner: 'radiant' | 'dire';
  duration: number;
  playedAt?: string;
}

/** Деталі турніру (GET /tournament/{id}). */
export interface TournamentDetail {
  tournamentId: number;
  name: string;
  tier: number;
  tierLabel?: string;
  totalMatches: number;
  teamsCount?: number;
  avgDurationMinutes?: number;
  teams: TournamentTeam[];
  matches: TournamentMatch[];
  analytics?: TournamentAnalytics;
  pagination?: {
    totalMatches: number;
  };
}

export interface TournamentAnalytics {
  radiantWinRate: number;
  direWinRate: number;
  /** Середня тривалість гри, хвилини */
  avgGameDuration: number;
  /** New backend alias for avgGameDuration (minutes). */
  avgDuration?: number;
  avgKillsPerGame?: number;
  records?: TournamentRecords;
  teamPlaystyles?: TeamPlaystyle[];
  mostPickedHeroes: { name: string; count?: number; wins?: number; pickRate: number; winRate?: number }[];
  mostSuccessfulHeroes: { name: string; count?: number; wins: number; pickRate?: number; winRate: number }[];
  activityTrend?: Array<{ date: string; count: number }>;
  durationDistribution?: Array<{ range: string; count: number }>;
  killsDistribution?: Array<{ range: string; count: number }>;
  topHeadToHead?: Array<{ team1: string; team2: string; total: number; team1Wins: number; team2Wins: number }>;
  scoreStats?: { avgWinnerScore: number; avgLoserScore: number; avgScoreDiff: number };
  // Backward compatibility with older payloads (kept optional)
  mostBannedHeroes?: { name: string; banRate: number }[];
}

export interface TournamentRecords {
  longestGame: TournamentRecordMatchValue;
  shortestGame: TournamentRecordMatchValue;
  maxKills: TournamentRecordPlayerValue;
  highestGpm: TournamentRecordPlayerValue;
  maxTowerDamage: TournamentRecordPlayerValue;
  bloodiestMatch: TournamentRecordMatchValue;
  maxAssists?: TournamentRecordPlayerValue;
  highestXpm?: TournamentRecordPlayerValue;
}

export interface TournamentRecordMatchValue {
  value: number;
  matchId?: string | number;
}

export interface TournamentRecordPlayerValue extends TournamentRecordMatchValue {
  player?: string;
  hero?: string;
}

export interface TeamPlaystyle {
  teamName: string;
  tag: string;
  kpm: number;
  avgGpm: number;
  avgXpm?: number;
  avgHeroDmg?: number;
  avgTowerDmg?: number;
  avgDurMin?: number;
  winRate?: number;
  games?: number;
}

/** Рядок таблиці команд для UI (обчислюється з wins / totalGames). */
export interface TournamentTeamRow {
  id: string;
  name: string;
  winRate: number;
  rank: number;
  gamesPlayed: number;
  logo?: string;
}

/** Дані для шапки сторінки деталей (частина полів опційна). */
export interface TournamentHeaderModel {
  id: string;
  name: string;
  tier: number;
  tierLabel?: string;
  totalGames: number;
  avgDurationMinutes: number;
  matchesTracked: number;
  teamsCount: number;
  startDate?: string;
  endDate?: string;
  prizePool?: string;
  location?: string;
  mostSuccessfulTeam?: {
    id: string;
    name: string;
    winRate: number;
    rank: number;
    gamesPlayed: number;
    logo?: string;
  };
}

export interface TournamentDashboardTierPoint {
  name: string;
  value: number;
}

export interface TournamentDashboardActivityPoint {
  date: string;
  count: number;
}

export interface TournamentDashboardTopTeamPoint {
  name: string;
  wins: number;
}

export interface TournamentDashboardData {
  tierDistribution: TournamentDashboardTierPoint[];
  activityTrend: TournamentDashboardActivityPoint[];
  topTournamentsByMatches?: Array<{ name: string; matchCount: number; tier?: string; tierId?: number }>;
  topTeams: TournamentDashboardTopTeamPoint[];
  durationDistribution?: Array<{ range: string; count: number }>;
  weekdayActivity?: Array<{ day: string; count: number }>;
  summary?: {
    totalTournaments: number;
    totalMatches: number;
    avgDurationMin: number;
    radiantWinRate: number;
    direWinRate: number;
    recentTournamentsCount: number;
  };
  sideStats: {
    radiantWinRate: number;
    direWinRate: number;
  };
  totalMatches: number;
}

export interface Player {
  id: number;
  nickname: string;
  countryCode: string;
  avatar?: string;
  teamId?: number;
  teamName?: string;
  teamLogo?: string;
  avgGpm: number;
  avgKda: number;
  totalMatches: number;
  /** 0…100, якщо бекенд повертає */
  winRate?: number;
  lastMatchDate?: string;
}

export interface PlayerDashboard {
  totalPlayers: number;
  gpmKing?: { name: string; value: number } | null;
  countryDistribution: Array<{ country: string; countryCode: string; count: number; name?: string; value?: number }>;
  summary?: {
    totalPlayers: number;
    withTeam: number;
    withoutTeam: number;
    countriesCount: number;
  };
  topGpm?: Array<{ name: string; avgGpm: number; matches: number; playerId?: number }>;
  topKda?: Array<{ name: string; kda: number; matches: number; playerId?: number }>;
  mostActive?: { nickname: string; photoPath?: string; matches: number; playerId?: number } | null;
  roleDistribution?: Array<{ name: string; value: number }>;
  activityTrend?: Array<{ date: string; uniquePlayers: number }>;
}

/** GET /player/analytics/global — глобальна аналітика (scatter, regional, role, outliers). */
export interface RegionalIndexRow {
  country: string;
  playerCount: number;
  avgKda: number;
  winRate: number;
}

export interface RoleBenchmarkRow {
  role: string;
  avgGpm: number;
  avgXpm: number;
}

export interface ScatterDataPoint {
  name: string;
  gpm: number;
  kda: number;
  matches: number;
  playerId?: number;
}

export interface OutlierStat {
  name: string;
  value: number;
  count?: number;
  /** alias для `count` (матчі) */
  matches?: number;
  playerId?: number;
}

export interface AdvancedPlayerAnalytics {
  regionalIndex: RegionalIndexRow[];
  roleBenchmarks: RoleBenchmarkRow[];
  scatterData: ScatterDataPoint[];
  outliers: {
    greediest: OutlierStat | null;
    survivor: OutlierStat | null;
    heroOcean: OutlierStat | null;
    /** як у специфікації, часто = survivor (KDA) */
    highestKda: OutlierStat | null;
    /** як у специфікації */
    mostMatches: OutlierStat | null;
  };
}

export interface PlayerSignatureHero {
  heroId: string;
  heroName: string;
  heroIcon?: string;
  matches: number;
  winRate: number;
  games?: number;
  avgGpm?: number;
  avgKda?: number;
  avgKills?: number;
  avgDeaths?: number;
  avgAssists?: number;
}

export interface PlayerRecentMatch {
  matchId: number;
  hero: string;
  heroName: string;
  heroIcon?: string;
  kills: number;
  deaths: number;
  assists: number;
  gpm: number;
  xpm: number;
  duration: number;
  playedAt: string;
  isWin: boolean;
  result: 'Win' | 'Loss';
  side?: string;
  opponentTeam?: string;
  matchDate?: string;
  tournamentId?: number;
  tournamentName?: string;
  opponentTeamId?: number;
}

export interface PlayerDetail {
  id: number;
  nickname: string;
  realName?: string;
  countryCode: string;
  avatar?: string;
  teamId?: number;
  teamName?: string;
  teamLogo?: string;
  avgGpm: number;
  avgXpm: number;
  avgKills: number;
  avgDeaths: number;
  avgAssists: number;
  avgKda: number;
  careerTotalGames: number;
  winRate: number;
  totalMatches: number;
  wins: number;
  losses: number;
  formStreak: string[];
  performanceTrend: Array<{
    label: string;
    games: number;
    wins: number;
    winRate: number;
    avgGpm: number;
    avgKda: number;
  }>;
  avgHeroDmg?: number;
  avgTowerDmg?: number;
  avgNetWorth?: number;
  avgLastHits?: number;
  signatureHeroes: PlayerSignatureHero[];
  recentMatches: PlayerRecentMatch[];
}

/** GET /player/{id}/analytics — deep analytics (lazy). */
export interface PlayerAnalyticsData {
  gpmDurationScatter: Array<{ gpm: number; duration: number; result: string }>;
  roleBreakdown: Array<{ role: string; count: number }>;
  radarComparison: Array<{ stat: string; player: number; global: number }>;
  bestGames: Array<{
    matchId: number;
    hero: string;
    kills: number;
    deaths: number;
    assists: number;
    gpm: number;
    duration: number;
    matchDate: string;
    result: string;
    tournamentId?: number;
    tournamentName?: string;
    opponentTeam?: string;
    opponentTeamId?: number;
  }>;
  sidePerformance: {
    radiantGames: number;
    radiantWins: number;
    radiantWinRate: number;
    direGames: number;
    direWins: number;
    direWinRate: number;
    preferredSide: string;
  };
  heroBreadth: {
    uniqueHeroes: number;
    totalGames: number;
    diversityScore: number;
  };
}

export interface PlayerLookupItem {
  id: number;
  nickname: string;
  teamName?: string;
  avatar?: string;
  countryCode?: string;
  worldRank?: number;
}

export interface PlayerMyStatsRadar {
  gpm: number;
  kda: number;
  tower: number;
  heroDmg: number;
}

export interface PlayerMyStatsRole {
  name: string;
  value: number;
}

export interface PlayerMyStatsGamePhase {
  phase: 'Early' | 'Mid' | 'Late';
  winRate: number;
}

export interface PlayerMyStatsData {
  radar: PlayerMyStatsRadar;
  roles: PlayerMyStatsRole[];
  gamePhases: PlayerMyStatsGamePhase[];
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  /** HTTP-код відповіді (наприклад 202 Accepted для асинхронного старту синку) */
  httpStatus?: number;
}

/** Витягує людочитаний текст з тіла помилки (.NET часто шле JSON з `message`). */
function extractErrorMessageFromBody(body: string, httpStatus: number): string {
  const trimmed = body.trim();
  if (!trimmed) return `HTTP error! status: ${httpStatus}`;

  const looksJson = trimmed.startsWith('{') && trimmed.endsWith('}');
  if (looksJson) {
    try {
      const parsed = JSON.parse(trimmed) as Record<string, unknown>;
      const msg = parsed.message ?? parsed.Message ?? parsed.title ?? parsed.Title;
      if (typeof msg === 'string' && msg.trim()) return msg.trim();
    } catch {
      /* не JSON — показуємо сирий текст */
    }
  }

  return trimmed;
}

function normalizeThrownErrorMessage(message: string): string {
  const t = message.trim();
  if (t.startsWith('{') && t.endsWith('}')) {
    try {
      const parsed = JSON.parse(t) as Record<string, unknown>;
      const msg = parsed.message ?? parsed.Message ?? parsed.title ?? parsed.Title;
      if (typeof msg === 'string' && msg.trim()) return msg.trim();
    } catch {
      /* ignore */
    }
  }
  return message;
}

function mergeRequestHeaders(endpoint: string, init?: HeadersInit): Headers {
  const headers = new Headers();
  headers.set('Content-Type', 'application/json');

  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('auth_token');
    if (token && !isPublicAuthPath(endpoint)) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  if (init) {
    const extra = new Headers(init);
    extra.forEach((value, key) => headers.set(key, value));
  }

  return headers;
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  try {
    const headers = mergeRequestHeaders(endpoint, options.headers);

    const response = await fetch(`${BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const errorText = await response.text();
      return {
        success: false,
        httpStatus: response.status,
        error: normalizeThrownErrorMessage(
          extractErrorMessageFromBody(errorText, response.status)
        ),
      };
    }

    const raw = await response.text();
    let data: T | undefined;
    if (raw) {
      try {
        data = JSON.parse(raw) as T;
      } catch {
        data = raw as T;
      }
    }
    return { success: true, data, httpStatus: response.status };
  } catch (error) {
    const rawMessage =
      error instanceof Error ? error.message : 'An unknown error occurred';
    return {
      success: false,
      error: normalizeThrownErrorMessage(rawMessage),
    };
  }
}

// Tournaments Sync
/** Значення tier як у OpenDota `leagues.tier` (рядок), не номер UI */
export interface SyncTournamentsParams {
  count: number;
  tiers: string[];
}

export async function syncTournaments(params: SyncTournamentsParams) {
  const searchParams = new URLSearchParams();
  searchParams.set('count', String(params.count));
  for (const tier of params.tiers) {
    searchParams.append('tiers', tier.toLowerCase());
  }
  return request<{ message: string }>(`/admin/sync/tournament?${searchParams.toString()}`, {
    method: 'POST',
  });
}

// Teams Sync
export interface SyncTeamsParams {
  count: number;
  minRating: number;
  activeDays: number;
}

export async function syncTeams(params: SyncTeamsParams) {
  const searchParams = new URLSearchParams({
    count: String(params.count),
    minRating: String(params.minRating),
    activeDays: String(params.activeDays),
  });
  return request<{ message: string }>(`/admin/sync/teams?${searchParams.toString()}`, {
    method: 'POST',
  });
}

// Players Sync
export interface SyncPlayersParams {
  count: number;
  daysInactive: number;
  mustHaveTeam: boolean;
}

export async function syncPlayers(params: SyncPlayersParams) {
  const searchParams = new URLSearchParams({
    count: String(params.count),
    daysInactive: String(params.daysInactive),
    mustHaveTeam: String(params.mustHaveTeam),
  });
  return request<{ message: string }>(`/admin/sync/players?${searchParams.toString()}`, {
    method: 'POST',
  });
}

// Matches Sync
export interface SyncMatchesParams {
  count: number;
  daysAgo: number;
  minDuration: number;
}

export async function syncMatches(params: SyncMatchesParams) {
  const searchParams = new URLSearchParams({
    count: String(params.count),
    daysAgo: String(params.daysAgo),
    minDurationMinutes: String(params.minDuration),
  });
  return request<{ message: string }>(`/admin/sync/matches?${searchParams.toString()}`, {
    method: 'POST',
  });
}

export async function syncHeroes() {
  return request<{ message: string }>('/admin/sync/heroes', {
    method: 'POST',
  });
}

// Database Tools
export async function clearDatabase() {
  return request('/admin/system/clear-db', {
    method: 'DELETE',
  });
}

export async function seedDatabase() {
  return request<string>('/admin/system/seed-initial', {
    method: 'POST',
  });
}

// Auth (публічні POST без Bearer — див. mergeRequestHeaders)
export async function login(payload: { email: string; password: string }) {
  const res = await request<unknown>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  if (!res.success || res.data === undefined) {
    return res as ApiResponse<{ token: string; user: AuthUser }>;
  }
  const parsed = parseAuthLoginRegisterPayload(res.data);
  if (!parsed) {
    return {
      success: false,
      error: 'Неочікувана відповідь сервера під час входу.',
    };
  }
  return {
    success: true,
    data: parsed,
    httpStatus: res.httpStatus,
  };
}

export async function register(payload: {
  username: string;
  email: string;
  password: string;
}) {
  const res = await request<unknown>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  if (!res.success || res.data === undefined) {
    return res as ApiResponse<{ token: string; user: AuthUser }>;
  }
  const parsed = parseAuthLoginRegisterPayload(res.data);
  if (parsed) {
    return {
      success: true,
      data: parsed,
      httpStatus: res.httpStatus,
    };
  }

  // Деякі бекенди після реєстрації повертають лише повідомлення без автологіну.
  if (res.data && typeof res.data === 'object') {
    const d = res.data as Record<string, unknown>;
    const message = d.message ?? d.Message;
    if (typeof message === 'string' && message.trim()) {
      return {
        success: true,
        data: { message: message.trim() },
        httpStatus: res.httpStatus,
      } as ApiResponse<{ token: string; user: AuthUser } | { message: string }>;
    }
  }

  return {
    success: false,
    error: 'Unexpected server response during registration.',
  };
}

export async function getCurrentUser() {
  const res = await request<unknown>('/auth/me', { method: 'GET' });
  if (!res.success || res.data === undefined) {
    return res as ApiResponse<AuthUser>;
  }
  const user = parseUserPayload(res.data);
  if (!user) {
    return {
      success: false,
      error: 'Не вдалося розпізнати профіль користувача.',
    };
  }
  return {
    success: true,
    data: user,
    httpStatus: res.httpStatus,
  };
}

export interface UpdateProfileParams {
  username: string;
  email: string;
}

export interface ChangePasswordParams {
  currentPassword: string;
  newPassword: string;
}

export async function updateProfile(params: UpdateProfileParams) {
  return request<{ message: string; username: string; email: string }>('/auth/profile', {
    method: 'PUT',
    body: JSON.stringify(params),
  });
}

export async function changePassword(params: ChangePasswordParams) {
  return request<{ message: string }>('/auth/change-password', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

/** Backend should return a new JWT with `player_id` so dashboard APIs (403 without it) work. */
export type LinkPlayerResponseBody = {
  message?: string;
  role?: string;
  /** New bearer token; save to localStorage so claims match linked player. */
  token?: string;
  Token?: string;
};

export async function linkPlayerAccount(playerId: number): Promise<ApiResponse<LinkPlayerResponseBody>> {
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

/**
 * Reads `player_id` / `PlayerId` from the stored JWT payload (if present).
 * Player dashboard API checks this claim; if missing while /auth/me has PlayerId, you get 403 — relink or re-login.
 */
export function getLinkedPlayerIdFromAuthToken(): number | null {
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

export async function getPlayerLookup(): Promise<ApiResponse<PlayerLookupItem[]>> {
  const res = await request<unknown>('/player/lookup', { method: 'GET' });
  if (!res.success) return res as ApiResponse<PlayerLookupItem[]>;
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
      avatar:
        String(
          row.avatar ??
            row.Avatar ??
            row.photo ??
            row.Photo ??
            row.photoPath ??
            row.PhotoPath ??
            ''
        ).trim() || undefined,
      countryCode: String(row.countryCode ?? row.country ?? row.Country ?? '').trim() || undefined,
      worldRank: Number(row.worldRank ?? row.rank ?? row.Rank ?? 0) || undefined,
    });
    return acc;
  }, []);
  return { success: true, data: items, httpStatus: res.httpStatus };
}

function normalizeRadarValue(v: unknown): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  if (n <= 1) return Math.max(0, Math.min(100, Math.round(n * 100)));
  return Math.max(0, Math.min(100, Math.round(n)));
}

export async function getMyPlayerStats(): Promise<ApiResponse<PlayerMyStatsData>> {
  const res = await request<unknown>('/player/my-stats', { method: 'GET' });
  if (!res.success) return res as ApiResponse<PlayerMyStatsData>;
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
      return {
        name: String(r.name ?? r.role ?? r.Role ?? 'Unknown').trim() || 'Unknown',
        value: Number(r.value ?? r.count ?? r.Count ?? 0) || 0,
      };
    })
    .filter((x) => x.value > 0);

  const phasesRaw = Array.isArray(root.gamePhases) ? root.gamePhases : [];
  const gamePhases: PlayerMyStatsGamePhase[] = phasesRaw
    .map((row) => {
      const r = row as Record<string, unknown>;
      const rawPhase = String(r.phase ?? r.Phase ?? '').trim().toLowerCase();
      const phase: 'Early' | 'Mid' | 'Late' =
        rawPhase === 'mid' ? 'Mid' : rawPhase === 'late' ? 'Late' : 'Early';
      return {
        phase,
        winRate: Math.max(0, Math.min(100, Number(r.winRate ?? r.WinRate ?? 0) || 0)),
      };
    })
    .filter((x) => Number.isFinite(x.winRate));

  return { success: true, data: { radar, roles, gamePhases }, httpStatus: res.httpStatus };
}

// Admin
export async function logout() {
  return request('/auth/logout', {
    method: 'POST',
  });
}

export async function trainModel(params: TrainModelParams) {
  return request<TrainModelResult>('/admin/ml/train', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export async function getMlHistory(page = 1, pageSize = 10, onlyMine = false) {
  const query = new URLSearchParams({
    page: String(Math.max(1, page)),
    pageSize: String(Math.max(1, pageSize)),
  });
  if (onlyMine) {
    query.set('onlyMine', 'true');
  }
  return request<MlHistoryPagedResponse>(`/admin/ml/history?${query.toString()}`, {
    method: 'GET',
  });
}

export async function setActiveModel(sessionId: string | number) {
  return request<{ message: string }>(`/admin/ml/set-active/${sessionId}`, {
    method: 'POST',
  });
}

export async function getSyncStatuses() {
  return request<ApiSyncStatus[]>('/admin/sync/status', { method: 'GET' });
}

export async function toggleAutoSync(type: string, enabled: boolean) {
  return request<{ message: string }>(`/admin/sync/toggle/${type}?enabled=${enabled}`, { 
    method: 'POST' 
  });
}

export interface GetTournamentsParams {
  page: number;
  pageSize: number;
  search?: string;
  tier?: number | null;
  fromDate?: string | null;
  toDate?: string | null;
  sortOrder?: 'asc' | 'desc';
}

export interface GetTournamentTeamsParams {
  search?: string;
  sortOrder?: 'asc' | 'desc';
  page: number;
  pageSize: number;
}

export interface GetTournamentMatchesParams {
  from?: string;
  to?: string;
  sortOrder?: 'asc' | 'desc';
  page: number;
  pageSize: number;
}

export interface GetPlayersParams {
  page: number;
  pageSize?: number;
  search?: string;
  teamId?: number;
  country?: string;
  sortBy?: 'nickname' | 'gpm' | 'kills' | 'kda' | 'wins' | 'activity' | 'winrate' | 'winRate';
}

/**
 * GET /team/lookup — команди для фільтрів.
 * `id` — teamId (БД), для query на matches/players.
 * `externalId` — OpenDota / ML id; тільки його слід слати в POST /prediction/predict як `team*ExternalId`.
 */
export interface TeamLookup {
  /** Внутрішній id (teamId), не плутати з externalId. */
  id: number;
  name: string;
  logo?: string;
  /** OpenDota external_id — обов'язковий для ML; рядки без нього не додаються. */
  externalId: number;
}

/** Рядок сторони матчу з бекенду (`radiant` / `dire`). */
export interface MatchTeamInfo {
  id: string;
  name: string;
  tag: string;
  logo?: string;
  isWinner?: boolean;
}

export interface MatchListItem {
  id: string;
  radiantTeam: MatchTeamInfo;
  direTeam: MatchTeamInfo;
  radiantScore: number;
  direScore: number;
  winner: 'radiant' | 'dire';
  duration: number;
  playedAt: string;
  tournamentId?: string;
  tournamentName?: string;
  tournamentTier?: number;
}

export interface MatchPlayerStats {
  playerId: string;
  playerName: string;
  heroId: string;
  heroName: string;
  /** Внутрішня назва героя (для CDN). */
  heroIcon?: string;
  kills: number;
  deaths: number;
  assists: number;
  gpm: number;
  xpm: number;
  netWorth: number;
  heroDamage: number;
  towerDamage: number;
  healing: number;
  lastHits: number;
  denies: number;
}

export interface GoldAdvantagePoint {
  minute: number;
  advantage: number;
}

export interface MatchNetWorthComparison {
  radiantTotal: number;
  direTotal: number;
  diff: number;
  leader: 'Radiant' | 'Dire';
  leaderAmount: number;
  leadMatchesWinner: boolean;
}

export interface MatchGoldXpComparison {
  radiantNetWorth: number;
  direNetWorth: number;
  radiantTotalXp: number;
  direTotalXp: number;
}

export interface MatchDetail {
  id: string;
  radiantTeam: MatchTeamInfo;
  direTeam: MatchTeamInfo;
  radiantScore: number;
  direScore: number;
  winner: 'radiant' | 'dire';
  duration: number;
  playedAt: string;
  tournamentId?: string;
  tournamentName?: string;
  tournamentTier?: number;
  radiantPlayers: MatchPlayerStats[];
  direPlayers: MatchPlayerStats[];
  goldAdvantage?: GoldAdvantagePoint[];
  firstBlood?: { team: 'radiant' | 'dire'; time: number };
  firstTower?: { team: 'radiant' | 'dire'; time: number };
  radiantTotalGold?: number;
  direTotalGold?: number;
  netWorthComparison?: MatchNetWorthComparison;
  goldXpComparison?: MatchGoldXpComparison;
}

/** Статистика для стрічки матчів (GET /match/dashboard). */
export interface MatchFeedStats {
  globalRadiantWinRate: number;
  avgMatchLength: number;
  recordKillsGame: { matchId: string; totalKills: number; teams: string };
  totalMatches?: number;
}

export interface MatchHubActivityPoint {
  date: string;
  count: number;
}

export interface MatchHubTournamentRow {
  name: string;
  matchCount: number;
  /** If API sends id — link to /tournaments/{id} */
  tournamentId?: string;
}

export interface MatchHubTopTeam {
  name: string;
  logo?: string;
  wins: number;
  /** If API sends id — link to /teams/{id} */
  teamId?: string;
}

export interface MatchHubFactionBlock {
  avgGpm: number;
  avgTowerDmg: number;
  avgHeroDmg: number;
  winRate: number;
}

export interface MatchHubRecordSlot {
  id: string;
  valueSec: number;
  valueMin: number;
  label: string;
  /** for bloodiest: kill count */
  value?: number;
}

/** Розширений /match/dashboard для Meta Pulse hub (summary + bento). */
export interface MatchHubDashboard extends MatchFeedStats {
  kpm: number;
  direWinRate: number;
  activityTrend: MatchHubActivityPoint[];
  hubDistribution: { range: string; count: number }[];
  topTournaments: MatchHubTournamentRow[];
  topTeams: MatchHubTopTeam[];
  hubFaction: { radiant: MatchHubFactionBlock; dire: MatchHubFactionBlock } | null;
  hubRecords: {
    longest: MatchHubRecordSlot | null;
    shortest: MatchHubRecordSlot | null;
    bloodiest: MatchHubRecordSlot | null;
  };
}

export interface GetMatchesParams {
  page?: number;
  pageSize?: number;
  teamId?: number;
  tournamentId?: number;
  /** ISO date (yyyy-MM-dd або повний ISO). */
  from?: string;
  to?: string;
}

export interface MatchesPagedResponse {
  items: MatchListItem[];
  total: number;
}

/** GET /dashboard/summary — головний дашборд адмінки. */
export interface DashboardActiveModel {
  accuracy: number;
  trainedAt: string;
  datasetSize: number;
  f1Score: number;
}

export interface DashboardSyncRow {
  syncType: string;
  status: string;
  lastRunAt: string | null;
}

export interface DashboardRecentMatch {
  id: string;
  radiantName: string;
  direName: string;
  winnerName: string;
  matchDate: string;
}

export interface DashboardSummaryData {
  ai: {
    activeModel: DashboardActiveModel | null;
    overallSystemConfidence: number;
  };
  sync: DashboardSyncRow[];
  database: {
    totalMatches: number;
    newMatchesWeek: number;
    totalTeams: number;
    totalPlayers: number;
    matchesTrend: { day: string; count: number }[];
  };
  highlights: {
    trendingTeam: {
      name: string;
      logo?: string;
      winRate: number;
      matches: number;
    } | null;
    topHero: { name: string; picks: number; winRate: number } | null;
    recentMatches: DashboardRecentMatch[];
  };
}

/** GET /match/analytics — Meta Pulse (три карти, гістограма, рекорди, сторони). */
export interface MatchAnalyticsMetaPulse {
  avgDuration: number;
  kpm: number;
  radiantWinRate: number;
  direWinRate: number;
}

export interface MatchAnalyticsDistributionBucket {
  range: string;
  count: number;
  percentage: number;
}

export interface MatchAnalyticsRecordCard {
  matchId: string;
  rawValue: number;
  /** Тривалість у HH:mm:ss або кількість кілів тощо. */
  displayValue: string;
  teams: string;
  playedAt: string;
  label: string;
}

export interface MatchAnalyticsData {
  totalMatches: number;
  metaPulse: MatchAnalyticsMetaPulse;
  distribution: MatchAnalyticsDistributionBucket[];
  records: {
    marathon: MatchAnalyticsRecordCard;
    stomp: MatchAnalyticsRecordCard;
    bloodbath: MatchAnalyticsRecordCard;
  };
  sideComparison: Array<{ metric: string; radiant: number; dire: number }>;
  /** % matches won by team with higher net worth (GET /match/analytics). */
  nwWinCorrelation?: number;
}

/** Формат тривалості для рекордів (секунди → HH:mm:ss). */
export function formatDurationHms(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hh = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

/** GET /team — paged list (ASP.NET TeamController). */
export interface Team {
  id: string;
  name: string;
  tag: string;
  logo?: string;
  /** Backend `CurrentRank` (shown as rating / rank in UI). */
  rating: number;
  worldRank: number;
  wins: number;
  losses: number;
  winRate: number;
  /** ISO string for relative time display. */
  lastPlayedAt: string;
  region: string;
  playersCount?: number;
}

export interface GetTeamsParams {
  page?: number;
  search?: string;
  /** Sent as `minRank` (backend filters by CurrentRank). */
  minRating?: number;
  sortBy?: 'rating' | 'wins' | 'recent';
}

export interface TeamsPageResponse {
  items: Team[];
  total: number;
  /** Global top 5 by rank from API (ignores list filters). */
  top5: Team[];
}

export type TeamRosterRole = 'Carry' | 'Mid' | 'Offlane' | 'Support' | 'Hard Support';

export interface TeamRosterPlayer {
  id: string;
  nickname: string;
  realName?: string;
  avatar?: string;
  country: string;
  countryCode: string;
  role: TeamRosterRole;
  avgKda: number;
  avgGpm: number;
  teamContribution: number;
}

export interface TeamMatch {
  id: string;
  opponent: { id: string; name: string; tag: string; logo?: string };
  isWin: boolean;
  teamScore: number;
  opponentScore: number;
  duration: number;
  playedAt: string;
  tournamentName?: string;
}

export interface TeamActiveTournament {
  id: string;
  name: string;
  tier: number;
  /** Original tier from API when string (e.g. "professional"). */
  tierLabel?: string;
  placement?: number;
}

export interface TeamDetail extends Team {
  roster: TeamRosterPlayer[];
  recentMatches: TeamMatch[];
  activeTournaments: TeamActiveTournament[];
  avgMatchDuration: number;
  totalGames: number;
}

/** GET /team/{id}/analytics — Strategy DNA (matrix, signatures, objectives). */
export interface TeamAnalyticsMatrixPoint {
  name: string;
  /** Average match length (minutes). */
  duration: number;
  kpm: number;
  /** Highlight this team on the scatter plot. */
  isTarget: boolean;
}

export interface TeamAnalyticsSignature {
  heroId: string;
  heroName: string;
  games: number;
  winRate: number;
}

export interface TeamAnalyticsObjectives {
  towerDamagePerMinute: number;
  comebackRate: number;
  totalLongGames: number;
}

export interface TeamAnalytics {
  matrix: TeamAnalyticsMatrixPoint[];
  signatures: TeamAnalyticsSignature[];
  objectives: TeamAnalyticsObjectives;
}

function parseTeamAnalyticsPayload(data: unknown): TeamAnalytics | null {
  const root = unwrapTeamDetailEnvelope(data);
  if (!root) return null;

  const matrixRaw = Array.isArray(root.matrix)
    ? root.matrix
    : Array.isArray(root.Matrix)
      ? root.Matrix
      : [];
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
  const towerDamagePerMinute =
    Number(obj.towerDamagePerMinute ?? obj.TowerDamagePerMinute ?? 0) || 0;
  const comebackRate = Number(obj.comebackRate ?? obj.ComebackRate ?? 0) || 0;
  const totalLongGames = Number(obj.totalLongGames ?? obj.TotalLongGames ?? 0) || 0;

  return {
    matrix,
    signatures,
    objectives: { towerDamagePerMinute, comebackRate, totalLongGames },
  };
}

export async function getTeamAnalytics(
  id: string | number,
): Promise<ApiResponse<TeamAnalytics>> {
  const slug = encodeURIComponent(String(id));
  let res = await request<unknown>(`/team/${slug}/analytics`, { method: 'GET' });
  if (!res.success && res.httpStatus === 404) {
    res = await request<unknown>(`/Team/${slug}/analytics`, { method: 'GET' });
  }
  if (!res.success) return res as ApiResponse<TeamAnalytics>;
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

/** Normalize last activity: Unix seconds, ISO string, or .NET date. */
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
    row.lastMatchDate ??
    row.LastMatchDate ??
    row.lastMatchTime ??
    row.LastMatchTime ??
    row.lastMatch ??
    row.LastMatch;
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

export async function getTeams(
  params: GetTeamsParams = {},
): Promise<ApiResponse<TeamsPageResponse>> {
  const q = new URLSearchParams();
  q.set('page', String(Math.max(1, params.page ?? 1)));
  if (params.search?.trim()) q.set('search', params.search.trim());
  if (params.minRating != null && params.minRating > 0) {
    q.set('minRank', String(params.minRating));
  }
  q.set('sortBy', mapTeamsSortToApi(params.sortBy));

  const res = await request<unknown>(`/team?${q.toString()}`, { method: 'GET' });
  if (!res.success) return res as ApiResponse<TeamsPageResponse>;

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

  return {
    success: true,
    data: { items, total, top5 },
    httpStatus: res.httpStatus,
  };
}

function inferCountryCode(country: string): string {
  const c = country.trim();
  if (c.length === 2) return c.toUpperCase();
  return 'UN';
}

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
  const inner =
    root.data ??
    root.Data ??
    root.result ??
    root.Result ??
    root.payload ??
    root.Payload;
  if (inner != null && typeof inner === 'object' && !Array.isArray(inner)) {
    return inner as Record<string, unknown>;
  }
  return root;
}

/** Backend may send match duration in seconds (> ~3h as minutes is unrealistic). */
function matchDurationToMinutes(raw: number): number {
  if (!raw || raw <= 0) return 0;
  if (raw > 180) return Math.round((raw / 60) * 10) / 10;
  return raw;
}

/** Map string tier labels (OpenDota-style) to UI tier bands. */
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

  const pick = (...vals: unknown[]): unknown =>
    vals.find((v) => v !== undefined && v !== null && v !== '');

  const name =
    String(
      pick(info.teamName, info.TeamName, root.teamName, root.TeamName) ?? '',
    ).trim() || 'Unknown';
  const tag = String(pick(info.acronym, info.Acronym, root.acronym, root.Acronym) ?? '').trim() || '—';
  const logoRaw = String(pick(info.logoPath, info.LogoPath, root.logoPath, root.LogoPath) ?? '').trim();
  const rank = Number(pick(info.currentRank, info.CurrentRank, root.currentRank, root.CurrentRank) ?? 0) || 0;
  const wins = Number(pick(info.wins, info.Wins, root.wins, root.Wins) ?? 0) || 0;
  const losses = Number(pick(info.losses, info.Losses, root.losses, root.Losses) ?? 0) || 0;
  const totalGames = wins + losses;
  const winRateRaw = Number(pick(info.winRate, info.WinRate, root.winRate, root.WinRate));
  let winRateFromApi = Number.NaN;
  if (Number.isFinite(winRateRaw) && winRateRaw >= 0) {
    if (winRateRaw <= 1 && winRateRaw > 0 && wins + losses > 0) {
      winRateFromApi = winRateRaw * 100;
    } else if (winRateRaw <= 100) {
      winRateFromApi = winRateRaw;
    }
  }
  const winRate = Number.isFinite(winRateFromApi)
    ? winRateFromApi
    : totalGames > 0
      ? (wins / totalGames) * 100
      : 0;
  const lastRaw = pick(
    info.lastMatch,
    info.LastMatch,
    info.lastMatchTime,
    info.LastMatchTime,
    root.lastMatch,
    root.LastMatch,
  );
  const avgDurRaw = Number(
    pick(info.avgDuration, info.AvgDuration, info.avgMatchDuration, root.avgDuration, root.AvgDuration) ?? NaN,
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
    const tierRaw = x.tier ?? x.Tier;
    const { tier, tierLabel } = parseTournamentTierValue(tierRaw);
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
    const code = inferCountryCode(country);
    const kda = Number(p.kda ?? p.Kda ?? 0) || 0;
    kdValues.push(kda);
    const avatar = String(p.photoPath ?? p.PhotoPath ?? '').trim() || undefined;
    return {
      id: String(pid || nickname),
      nickname,
      avatar,
      country: country.length === 2 ? country : country,
      countryCode: code,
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
            'Opponent',
    ).trim();
    const oppId = String(
      typeof m.opponent === 'object' && m.opponent
        ? (m.opponent as Record<string, unknown>).id ??
            (m.opponent as Record<string, unknown>).teamId ??
            ''
        : m.opponentTeamId ??
            m.OpponentTeamId ??
            '',
    );
    const oppLogo = String(
      m.opponentLogo ?? m.OpponentLogo ?? (typeof m.opponent === 'object' && m.opponent
        ? ((m.opponent as Record<string, unknown>).logoPath ??
            (m.opponent as Record<string, unknown>).logo)
        : '') ??
        '',
    ).trim();
    const oppTag =
      String(
        typeof m.opponent === 'object' && m.opponent
          ? (m.opponent as Record<string, unknown>).acronym ??
              (m.opponent as Record<string, unknown>).tag
          : '',
      ).trim() ||
      oppName.slice(0, 4).toUpperCase();
    const isWin = Boolean(m.isWinner ?? m.IsWinner);
    const teamScore = Number(m.score ?? m.Score ?? m.teamScore ?? m.TeamScore ?? 0) || 0;
    const opponentScore =
      Number(m.opponentScore ?? m.OpponentScore ?? m.enemyScore ?? m.EnemyScore ?? 0) || 0;
    const durationRaw = Number(m.duration ?? m.Duration ?? 0) || 0;
    const duration = matchDurationToMinutes(durationRaw);
    const playedRaw = m.matchDate ?? m.MatchDate ?? m.playedAt ?? m.PlayedAt;
    const tournamentNameRaw = String(
      m.tournamentName ?? m.TournamentName ?? m.leagueName ?? m.LeagueName ?? '',
    ).trim();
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
      duration,
      playedAt: teamLastPlayedToIso(playedRaw),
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

export async function getTeamDetails(
  id: string | number,
): Promise<ApiResponse<TeamDetail>> {
  const slug = encodeURIComponent(String(id));
  let res = await request<unknown>(`/team/${slug}`, { method: 'GET' });
  if (!res.success && res.httpStatus === 404) {
    res = await request<unknown>(`/Team/${slug}`, { method: 'GET' });
  }
  if (!res.success) return res as ApiResponse<TeamDetail>;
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

/** @deprecated Use getTeamDetails — same endpoint. */
export const getTeamById = getTeamDetails;

export async function getTeamLookup(): Promise<ApiResponse<TeamLookup[]>> {
  const res = await request<unknown>('/team/lookup', { method: 'GET' });
  if (!res.success) return res as ApiResponse<TeamLookup[]>;
  const raw = res.data;
  const rows: unknown[] = Array.isArray(raw)
    ? raw
    : (raw && typeof raw === 'object' && Array.isArray((raw as Record<string, unknown>).items)
        ? ((raw as Record<string, unknown>).items as unknown[])
        : Array.isArray((raw as Record<string, unknown>)?.data)
          ? ((raw as Record<string, unknown>).data as unknown[])
          : []);
  const items: TeamLookup[] = (rows as Record<string, unknown>[]).reduce<TeamLookup[]>(
    (acc, r) => {
      const ext =
        Number(r.externalId ?? r.ExternalId ?? 0) || 0;
      if (ext <= 0) {
        return acc;
      }
      const teamId =
        Number(r.teamId ?? r.TeamId ?? r.id ?? r.Id ?? 0) || 0;
      const id = teamId > 0 ? teamId : ext;
      const name =
        String(
          r.name ?? r.Name ?? r.teamName ?? r.TeamName ?? '',
        ).trim() || 'Unknown';
      const logoRaw = String(
        r.logo ?? r.Logo ?? r.logoPath ?? r.LogoPath ?? '',
      ).trim();
      acc.push({
        id,
        name,
        externalId: ext,
        ...(logoRaw ? { logo: logoRaw } : {}),
      });
      return acc;
    },
    [],
  );
  return { success: true, data: items, httpStatus: res.httpStatus };
}

/** Команда для Oracle UI (lookup + опційно compare-teams). */
export interface OracleTeam {
  /** Рядковий id для ключів React — зазвичай String(externalId). */
  id: string;
  externalId: number;
  name: string;
  tag: string;
  logo?: string;
  worldRank: number;
  wins?: number;
  losses?: number;
}

export function teamLookupToOracleTeam(row: TeamLookup): OracleTeam {
  const name = row.name.trim() || 'Unknown';
  const words = name.split(/\s+/).filter(Boolean);
  const tag =
    words.length <= 1
      ? words[0]?.slice(0, 5).toUpperCase() ?? 'TEAM'
      : words
          .map((w) => w[0])
          .join('')
          .slice(0, 5)
          .toUpperCase();
  return {
    id: String(row.id),
    /** ML / OpenDota — тільки це поле у POST /prediction/predict, не `id` (teamId). */
    externalId: row.externalId,
    name,
    tag,
    ...(row.logo ? { logo: row.logo } : {}),
    worldRank: 0,
  };
}

/** Рядок H2H з POST /prediction/predict. */
export interface PredictionH2HRow {
  matchId: string;
  radiantName: string;
  direName: string;
  radiantLogo?: string;
  direLogo?: string;
  winner: 'Radiant' | 'Dire';
  /** Від h2h_history (OpenDota) — для точнішого W/L (team1 vs team2). */
  radiantTeamId?: number;
  direTeamId?: number;
  radiantWin?: 0 | 1;
}

export interface PredictionOracleData {
  team1: OracleTeam;
  team2: OracleTeam;
  team1WinProbability: number;
  team2WinProbability: number;
  /** Відображаємо як «впевненість» — домінантний шанс у %. */
  confidence: number;
  model?: string;
  h2h: PredictionH2HRow[];
  predictedAt?: string;
}

export interface PredictWinnerParams {
  team1ExternalId: number;
  team2ExternalId: number;
}

export interface TeamsComparisonSnapshot {
  team1: {
    name: string;
    acronym: string;
    rank: number;
    wins: number;
    losses: number;
    totalGames: number;
    winRate: number;
    logoPath?: string;
  };
  team2: {
    name: string;
    acronym: string;
    rank: number;
    wins: number;
    losses: number;
    totalGames: number;
    winRate: number;
    logoPath?: string;
  };
}

/** Текст помилки про відсутність активної моделі (для посилання на /admin/ml). */
export function isNoActiveModelErrorMessage(message: string): boolean {
  const m = message.toLowerCase();
  return m.includes('no active model');
}

function readRecord(obj: unknown): Record<string, unknown> {
  return obj && typeof obj === 'object' ? (obj as Record<string, unknown>) : {};
}

function parseOracleTeamFromPredictPayload(
  raw: unknown,
  fallbackExternalId: number,
): OracleTeam | null {
  const o = readRecord(raw);
  const id =
    Number(
      o.externalId ??
        o.ExternalId ??
        o.id ??
        o.Id ??
        fallbackExternalId,
    ) || fallbackExternalId;
  const name =
    String(
      o.name ??
        o.Name ??
        o.teamName ??
        o.TeamName ??
        o.team_name ??
        '',
    ).trim() || 'Unknown';
  const logoRaw = String(o.logo ?? o.Logo ?? o.logoPath ?? o.LogoPath ?? '').trim();
  const rank = Number(o.rank ?? o.Rank ?? o.currentRank ?? o.CurrentRank ?? 0) || 0;
  const words = name.split(/\s+/).filter(Boolean);
  const tag =
    words.length <= 1
      ? words[0]?.slice(0, 5).toUpperCase() ?? 'TEAM'
      : words
          .map((w) => w[0])
          .join('')
          .slice(0, 5)
          .toUpperCase();
  return {
    id: String(id),
    externalId: id,
    name,
    tag,
    ...(logoRaw ? { logo: logoRaw } : {}),
    worldRank: rank,
  };
}

function parseH2HRows(raw: unknown): PredictionH2HRow[] {
  if (!Array.isArray(raw)) return [];
  return raw.reduce<PredictionH2HRow[]>((acc, row) => {
    const r = readRecord(row);
    const matchId = String(r.matchId ?? r.MatchId ?? '');
    const radiantName = String(r.radiantName ?? r.RadiantName ?? '').trim();
    const direName = String(r.direName ?? r.DireName ?? '').trim();
    const w = String(r.winner ?? r.Winner ?? '').trim();
    const winner: 'Radiant' | 'Dire' =
      w.toLowerCase() === 'dire' ? 'Dire' : 'Radiant';
    const radiantLogo = String(r.radiantLogo ?? r.RadiantLogo ?? '').trim();
    const direLogo = String(r.direLogo ?? r.DireLogo ?? '').trim();
    if (!matchId && !radiantName && !direName) return acc;
    acc.push({
      matchId: matchId || '?',
      radiantName: radiantName || 'Radiant',
      direName: direName || 'Dire',
      ...(radiantLogo ? { radiantLogo } : {}),
      ...(direLogo ? { direLogo } : {}),
      winner,
    });
    return acc;
  }, []);
}

/** Формат Python/SignalR: match_id, radiant_team_id, dire_team_id, radiant_win. */
function parseH2HHistoryOpenDotaRows(
  raw: unknown,
  team1: OracleTeam,
  team2: OracleTeam,
): PredictionH2HRow[] {
  if (!Array.isArray(raw)) return [];
  const nameForId = (tid: number) => {
    if (tid === team1.externalId) return team1.name;
    if (tid === team2.externalId) return team2.name;
    return tid ? `Team ${tid}` : '—';
  };
  const out: PredictionH2HRow[] = [];
  for (const item of raw) {
    const r = readRecord(item);
    const mid = r.match_id ?? r.MatchId ?? r.matchId ?? r.Match_id;
    const rid = Number(r.radiant_team_id ?? r.RadiantTeamId ?? r.radiantTeamId ?? 0);
    const did = Number(r.dire_team_id ?? r.DireTeamId ?? r.direTeamId ?? 0);
    if (mid == null || !Number.isFinite(rid) || !Number.isFinite(did) || rid <= 0 || did <= 0) {
      continue;
    }
    const matchId = String(mid);
    const radiantWin = Number(r.radiant_win ?? r.RadiantWin ?? 0);
    const winner: 'Radiant' | 'Dire' = radiantWin === 1 ? 'Radiant' : 'Dire';
    out.push({
      matchId,
      radiantName: nameForId(rid),
      direName: nameForId(did),
      winner,
      radiantTeamId: rid,
      direTeamId: did,
      radiantWin: radiantWin === 1 ? 1 : 0,
    });
  }
  return out;
}

/** Об'єднує `h2h` (імена сторін) та `h2h_history` (id сторін). */
function parseH2HCombined(
  raw: unknown,
  team1: OracleTeam,
  team2: OracleTeam,
): PredictionH2HRow[] {
  if (!Array.isArray(raw) || raw.length === 0) return [];
  const sample = readRecord(raw[0]);
  const hasRadiantDireIds =
    (sample.radiant_team_id != null || sample.RadiantTeamId != null) &&
    (sample.dire_team_id != null || sample.DireTeamId != null);
  if (hasRadiantDireIds) {
    return parseH2HHistoryOpenDotaRows(raw, team1, team2);
  }
  return parseH2HRows(raw);
}

export type PredictionResultDisplayTeams = {
  team1?: OracleTeam;
  team2?: OracleTeam;
};

function applyDisplayOntoParsedTeam(
  parsed: OracleTeam,
  slot: 'team1' | 'team2',
  displayTeams: PredictionResultDisplayTeams | undefined,
): OracleTeam {
  const dTeam = displayTeams?.[slot];
  if (!dTeam) return parsed;
  const nameMissing = !parsed.name || parsed.name === 'Unknown';
  return {
    ...parsed,
    name: nameMissing ? dTeam.name : parsed.name,
    tag: nameMissing ? dTeam.tag : parsed.tag,
    logo: parsed.logo || dTeam.logo,
    worldRank: parsed.worldRank || dTeam.worldRank,
    wins: parsed.wins ?? dTeam.wins,
    losses: parsed.losses ?? dTeam.losses,
  };
}

/** MLPredict подія (progress/status/result) з SignalR. */
export interface MlPredictSyncEvent {
  status: string;
  /** 0..100 */
  progress: number;
  result: unknown | null;
}

/**
 * Парсить `ReceiveSyncUpdate` для MLPredict (крок прогресу, помилка або готовий result).
 */
export function parseMlPredictSyncEvent(raw: unknown): MlPredictSyncEvent | null {
  let obj: unknown = raw;
  if (typeof raw === 'string') {
    try {
      obj = JSON.parse(raw) as unknown;
    } catch {
      return null;
    }
  }
  if (!obj || typeof obj !== 'object') return null;
  const r = obj as Record<string, unknown>;
  const syncType = String(r.syncType ?? r.SyncType ?? '')
    .replace(/\s+/g, '')
    .toLowerCase();
  if (syncType !== 'mlpredict') return null;
  const pr = Math.min(100, Math.max(0, Number(r.progress ?? r.Progress ?? 0) || 0));
  return {
    status: String(r.status ?? r.Status ?? ''),
    progress: pr,
    result: r.result ?? r.Result,
  };
}

/**
 * `true` якщо MLPredict повертає помилку (нема `result` і в статусі є `❌` / «no active model»).
 */
export function isMlPredictFailureStatus(status: string, hasResult: boolean): boolean {
  if (hasResult) return false;
  const s = String(status);
  if (/^❌/u.test(s) || s.trim() === '❌') return true;
  if (/no active model/i.test(s) || /train a model first/i.test(s)) return true;
  return false;
}

/** Дістає `result` з події ReceiveSyncUpdate, якщо syncType — MLPredict. */
export function extractMlPredictResultFromSyncPayload(raw: unknown): unknown | null {
  let obj: unknown = raw;
  if (typeof raw === 'string') {
    try {
      obj = JSON.parse(raw) as unknown;
    } catch {
      return null;
    }
  }
  if (!obj || typeof obj !== 'object') return null;
  const r = obj as Record<string, unknown>;
  const syncType = String(r.syncType ?? r.SyncType ?? '')
    .replace(/\s+/g, '')
    .toLowerCase();
  if (syncType !== 'mlpredict') return null;
  const result = r.result ?? r.Result;
  if (result == null) return null;
  return result;
}

/** Парсить тіло відповіді predict або поле `result` з SignalR (MLPredict). */
export function parsePredictionResultPayload(
  data: unknown,
  fallbackTeam1ExternalId: number,
  fallbackTeam2ExternalId: number,
  displayTeams?: PredictionResultDisplayTeams,
): PredictionOracleData | null {
  if (!data || typeof data !== 'object') return null;
  const d = data as Record<string, unknown>;
  const ok = d.success ?? d.Success;
  if (ok === false) return null;

  const t1Raw = d.team1 ?? d.Team1;
  const t2Raw = d.team2 ?? d.Team2;
  let team1 = parseOracleTeamFromPredictPayload(t1Raw, fallbackTeam1ExternalId);
  let team2 = parseOracleTeamFromPredictPayload(t2Raw, fallbackTeam2ExternalId);
  if (!team1 || !team2) return null;
  if (displayTeams) {
    team1 = applyDisplayOntoParsedTeam(team1, 'team1', displayTeams);
    team2 = applyDisplayOntoParsedTeam(team2, 'team2', displayTeams);
  }

  const t1o = readRecord(t1Raw);
  const t2o = readRecord(t2Raw);
  const c1Root =
    d.chance1 ??
    d.Chance1 ??
    d.team1_win_chance ??
    d.Team1_win_chance ??
    d.team1WinChance ??
    d.Team1WinChance;
  const c2Root =
    d.chance2 ??
    d.Chance2 ??
    d.team2_win_chance ??
    d.Team2_win_chance ??
    d.team2WinChance ??
    d.Team2WinChance;
  const c1FromTeam = t1o.winChance ?? t1o.WinChance;
  const c2FromTeam = t2o.winChance ?? t2o.WinChance;
  const c1Raw = c1Root != null && c1Root !== '' ? c1Root : c1FromTeam;
  const c2Raw = c2Root != null && c2Root !== '' ? c2Root : c2FromTeam;
  let c1 = normalizeMlMetricPercent(
    c1Raw != null && c1Raw !== '' ? c1Raw : 0,
  );
  let c2 = normalizeMlMetricPercent(
    c2Raw != null && c2Raw !== '' ? c2Raw : 0,
  );
  if ((c1Raw != null && c1Raw !== '') || (c2Raw != null && c2Raw !== '')) {
    if ((c2Raw == null || c2Raw === '') && c1 > 0) c2 = Math.max(0, Math.min(100, 100 - c1));
    if ((c1Raw == null || c1Raw === '') && c2 > 0) c1 = Math.max(0, Math.min(100, 100 - c2));
  }
  const sum = c1 + c2;
  const p1 = sum > 0 ? (c1 / sum) * 100 : 50;
  const p2 = sum > 0 ? (c2 / sum) * 100 : 50;
  const confidence = Math.max(p1, p2);

  const modelRaw =
    d.modelUsed ??
    d.ModelUsed ??
    d.model ??
    d.Model ??
    d.model_used ??
    d.Model_Used;
  const model = typeof modelRaw === 'string' ? modelRaw : undefined;

  const atRaw = d.predictedAt ?? d.PredictedAt ?? d.predicted_at;
  const predictedAt =
    typeof atRaw === 'string' && atRaw.trim() ? atRaw : undefined;

  const h2hRaw =
    d.h2hHistory ??
    d.H2hHistory ??
    d.H2HHistory ??
    d.h2h_history ??
    d.h2h ??
    d.H2H ??
    d.h2H ??
    d.H2H_History;

  return {
    team1,
    team2,
    team1WinProbability: Math.round(p1 * 10) / 10,
    team2WinProbability: Math.round(p2 * 10) / 10,
    confidence: Math.round(confidence * 10) / 10,
    ...(model ? { model } : {}),
    ...(predictedAt ? { predictedAt } : {}),
    h2h: parseH2HCombined(h2hRaw, team1, team2),
  };
}

function parseTeamsComparisonPayload(data: unknown): TeamsComparisonSnapshot | null {
  if (!data || typeof data !== 'object') return null;
  const d = data as Record<string, unknown>;
  const t1 = readRecord(d.team1 ?? d.Team1);
  const t2 = readRecord(d.team2 ?? d.Team2);

  const pickSide = (o: Record<string, unknown>) => {
    const name = String(o.teamName ?? o.TeamName ?? o.name ?? o.Name ?? '').trim() || '—';
    const wins = Number(o.wins ?? o.Wins ?? 0) || 0;
    const losses = Number(o.losses ?? o.Losses ?? 0) || 0;
    const totalFromApi = Number(o.totalGames ?? o.TotalGames ?? 0);
    const totalGames =
      totalFromApi > 0
        ? totalFromApi
        : wins + losses > 0
          ? wins + losses
          : 0;
    const wrRaw = o.winRate ?? o.WinRate;
    let winRate = Number(wrRaw);
    if (wrRaw === undefined || wrRaw === null || !Number.isFinite(winRate)) {
      const tg = wins + losses;
      winRate = tg > 0 ? (wins / tg) * 100 : 0;
    } else {
      if (winRate > 0 && winRate <= 1) {
        winRate = winRate * 100;
      }
    }
    const logoPathRaw = String(
      o.logoPath ?? o.LogoPath ?? o.logoUrl ?? o.LogoUrl ?? o.logo ?? o.Logo ?? '',
    ).trim();
    return {
      name,
      acronym: String(o.acronym ?? o.Acronym ?? '').trim() || '—',
      rank: Number(o.currentRank ?? o.CurrentRank ?? o.rank ?? o.Rank ?? 0) || 0,
      wins,
      losses,
      totalGames,
      winRate: Math.round(winRate * 10) / 10,
      ...(logoPathRaw ? { logoPath: logoPathRaw } : {}),
    };
  };

  const a = pickSide(t1);
  const b = pickSide(t2);
  if (a.name === '—' && b.name === '—') return null;
  return { team1: a, team2: b };
}

/** POST /prediction/predict — 202 Accepted: результат у SignalR (`MLPredict` / `result`). */
export async function predictWinner(
  params: PredictWinnerParams,
): Promise<ApiResponse<PredictionOracleData>> {
  const res = await request<unknown>('/prediction/predict', {
    method: 'POST',
    body: JSON.stringify({
      team1ExternalId: params.team1ExternalId,
      team2ExternalId: params.team2ExternalId,
    }),
  });
  if (!res.success) return res as ApiResponse<PredictionOracleData>;
  if (res.httpStatus === 202) {
    return { success: true, httpStatus: 202 };
  }
  const parsed = parsePredictionResultPayload(
    res.data,
    params.team1ExternalId,
    params.team2ExternalId,
  );
  if (!parsed) {
    return {
      success: false,
      error: 'Could not parse prediction response from the server.',
      httpStatus: res.httpStatus,
    };
  }
  return { success: true, data: parsed, httpStatus: res.httpStatus };
}

/** GET /prediction/compare-teams — query: `t1Id`, `t2Id` (як у C# action параметрах). */
export async function getTeamsComparison(
  t1ExternalId: number,
  t2ExternalId: number,
): Promise<ApiResponse<TeamsComparisonSnapshot>> {
  const q = new URLSearchParams({
    t1Id: String(t1ExternalId),
    t2Id: String(t2ExternalId),
  });
  const query = q.toString();
  let res = await request<unknown>(`/prediction/compare-teams?${query}`, {
    method: 'GET',
  });
  if (!res.success && res.httpStatus === 404) {
    res = await request<unknown>(`/Prediction/compare-teams?${query}`, {
      method: 'GET',
    });
  }
  if (!res.success) {
    const q2 = new URLSearchParams({
      t1ExtId: String(t1ExternalId),
      t2ExtId: String(t2ExternalId),
    });
    res = await request<unknown>(`/prediction/compare-teams?${q2.toString()}`, {
      method: 'GET',
    });
  }
  if (!res.success) {
    return res as ApiResponse<TeamsComparisonSnapshot>;
  }
  const parsed = parseTeamsComparisonPayload(res.data);
  if (!parsed) {
    return {
      success: false,
      error: 'Could not parse teams comparison from the server.',
      httpStatus: res.httpStatus,
    };
  }
  return { success: true, data: parsed, httpStatus: res.httpStatus };
}

/** GET /tournament — список з пагінацією та фільтрами. */
export async function getTournaments(
  params: GetTournamentsParams
): Promise<ApiResponse<TournamentListResponse>> {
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
    return res as ApiResponse<TournamentListResponse>;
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

/** GET /tournament/{id} — деталі турніру. */
export async function getTournamentDetails(
  id: string | number,
  params?: {
    matchPage?: number;
    matchPageSize?: number;
  }
): Promise<ApiResponse<TournamentDetail>> {
  const q = new URLSearchParams();
  if (params?.matchPage != null) q.set('matchPage', String(params.matchPage));
  if (params?.matchPageSize != null) q.set('matchPageSize', String(params.matchPageSize));
  const endpoint = `/tournament/${encodeURIComponent(String(id))}${q.toString() ? `?${q.toString()}` : ''}`;

  const res = await request<unknown>(endpoint, {
    method: 'GET',
  });

  if (!res.success) {
    return res as ApiResponse<TournamentDetail>;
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

/** GET /tournament/{id}/teams — teams tab with filters + pagination. */
export async function getTournamentTeams(
  id: string | number,
  params: GetTournamentTeamsParams
): Promise<ApiResponse<TournamentPageResponse<TournamentTeam>>> {
  const q = new URLSearchParams();
  if (params.search?.trim()) q.set('search', params.search.trim());
  if (params.sortOrder) q.set('sortOrder', params.sortOrder);
  q.set('page', String(params.page));
  q.set('pageSize', String(params.pageSize));
  const endpoint = `/tournament/${encodeURIComponent(String(id))}/teams?${q.toString()}`;
  const res = await request<unknown>(endpoint, { method: 'GET' });
  if (!res.success) return res as ApiResponse<TournamentPageResponse<TournamentTeam>>;
  const payload = res.data as Record<string, unknown> | unknown[];
  const payloadData = !Array.isArray(payload) && payload && typeof payload === 'object'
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

/** GET /tournament/{id}/matches — matches tab with filters + pagination. */
export async function getTournamentMatches(
  id: string | number,
  params: GetTournamentMatchesParams
): Promise<ApiResponse<TournamentPageResponse<TournamentMatch>>> {
  const q = new URLSearchParams();
  if (params.from) q.set('from', params.from);
  if (params.to) q.set('to', params.to);
  if (params.sortOrder) q.set('sortOrder', params.sortOrder);
  q.set('page', String(params.page));
  q.set('pageSize', String(params.pageSize));
  const endpoint = `/tournament/${encodeURIComponent(String(id))}/matches?${q.toString()}`;
  const res = await request<unknown>(endpoint, { method: 'GET' });
  if (!res.success) return res as ApiResponse<TournamentPageResponse<TournamentMatch>>;
  const payload = res.data as Record<string, unknown> | unknown[];
  const payloadData = !Array.isArray(payload) && payload && typeof payload === 'object'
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
          id: (radiantObj.id ?? radiantObj.Id ?? radiantObj.teamId ?? radiantObj.TeamId) as string | number | undefined,
          name: String(radiantObj.name ?? radiantObj.Name ?? 'Radiant'),
          logo: String(radiantObj.logo ?? radiantObj.Logo ?? radiantObj.logoPath ?? radiantObj.LogoPath ?? '').trim() || undefined,
        },
        direTeam: {
          id: (direObj.id ?? direObj.Id ?? direObj.teamId ?? direObj.TeamId) as string | number | undefined,
          name: String(direObj.name ?? direObj.Name ?? 'Dire'),
          logo: String(direObj.logo ?? direObj.Logo ?? direObj.logoPath ?? direObj.LogoPath ?? '').trim() || undefined,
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

/** GET /tournament/{id}/analytics — full tournament analytics (lazy tab load). */
export async function getTournamentAnalytics(
  id: string | number
): Promise<ApiResponse<TournamentAnalytics>> {
  return request<TournamentAnalytics>(`/tournament/${encodeURIComponent(String(id))}/analytics`, {
    method: 'GET',
  });
}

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

export async function getPlayers(
  params: GetPlayersParams
): Promise<ApiResponse<TournamentPageResponse<Player>>> {
  const q = new URLSearchParams();
  q.set('page', String(params.page));
  q.set('pageSize', String(params.pageSize ?? 12));
  if (params.search?.trim()) q.set('search', params.search.trim());
  if (params.teamId != null) q.set('teamId', String(params.teamId));
  if (params.country?.trim()) q.set('country', params.country.trim());
  if (params.sortBy) {
    const apiSort = PLAYERS_SORT_MAP[params.sortBy] ?? 'nickname';
    q.set('sortBy', apiSort);
  }
  const res = await request<unknown>(`/player?${q.toString()}`, { method: 'GET' });
  if (!res.success) return res as ApiResponse<TournamentPageResponse<Player>>;
  const payload = (res.data ?? {}) as Record<string, unknown>;
  const rows = (Array.isArray(payload.items) ? payload.items : []) as Record<string, unknown>[];
  const items: Player[] = rows.map((r) => {
    const wr =
      r.winRate != null
        ? Number(r.winRate)
        : r.WinRate != null
          ? Number(r.WinRate)
          : r.winrate != null
            ? Number(r.winrate)
            : undefined;
    const kda = Number(r.avgKda ?? r.AvgKda ?? r.kda ?? r.Kda ?? 0) || 0;
    const lastRaw = (r.lastMatchDate ?? r.LastMatchDate ?? r.lastMatchTime ?? r.LastMatchTime) as
      | string
      | undefined;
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
  const totalRaw = Number(
    payload.totalCount ??
      payload.TotalCount ??
      payload.total ??
      payload.Total ??
      items.length
  );
  return {
    success: true,
    data: {
      items,
      totalCount: Number.isFinite(totalRaw) ? totalRaw : items.length,
    },
    httpStatus: res.httpStatus,
  };
}

export async function getPlayerDashboard(): Promise<ApiResponse<PlayerDashboard>> {
  const res = await request<unknown>('/player/dashboard', { method: 'GET' });
  if (!res.success) return res as ApiResponse<PlayerDashboard>;
  const p = (res.data ?? {}) as Record<string, unknown>;
  const summaryRoot = p.summary;
  const summaryFromRoot =
    summaryRoot && typeof summaryRoot === 'object' ? (summaryRoot as Record<string, unknown>) : null;
  const totalPlayers = Number(
    (summaryFromRoot?.totalPlayers ?? p.totalPlayers ?? 0) as number
  ) || 0;
  const withTeam = Number(summaryFromRoot?.withTeam ?? p.withTeam ?? 0) || 0;
  const withoutTeam = Number(summaryFromRoot?.withoutTeam ?? p.withoutTeam ?? 0) || 0;
  const countriesCount = Number(
    summaryFromRoot?.countriesCount ?? p.countriesCount ?? 0
  ) || 0;
  const countriesRaw = Array.isArray(p.countryDistribution) ? p.countryDistribution : [];
  const topGpmRaw = Array.isArray(p.topGpm) ? p.topGpm : p.TopGpm;
  const topKdaRaw = Array.isArray(p.topKda) ? p.topKda : p.TopKda;
  const mostActive = p.mostActive ?? p.MostActive;
  const roleDistRaw = Array.isArray(p.roleDistribution) ? p.roleDistribution : p.RoleDistribution;
  const activityRaw = Array.isArray(p.activityTrend) ? p.activityTrend : p.ActivityTrend;

  const topGpm: PlayerDashboard['topGpm'] = (Array.isArray(topGpmRaw) ? topGpmRaw : []).map((row) => {
    const x = row as Record<string, unknown>;
    const pId = Number(x.playerId ?? x.PlayerId ?? 0) || 0;
    return {
      name: String(x.name ?? x.nickname ?? x.Nickname ?? '—'),
      avgGpm: Number(x.avgGpm ?? x.AvgGpm ?? x.gpm ?? x.value ?? 0) || 0,
      matches: Number(x.matches ?? x.Matches ?? 0) || 0,
      playerId: pId > 0 ? pId : undefined,
    };
  });
  const topKda: PlayerDashboard['topKda'] = (Array.isArray(topKdaRaw) ? topKdaRaw : []).map((row) => {
    const x = row as Record<string, unknown>;
    const pId = Number(x.playerId ?? x.PlayerId ?? 0) || 0;
    return {
      name: String(x.name ?? x.nickname ?? '—'),
      kda: Number(x.kda ?? x.Kda ?? x.value ?? 0) || 0,
      matches: Number(x.matches ?? x.Matches ?? 0) || 0,
      playerId: pId > 0 ? pId : undefined,
    };
  });

  const mostActiveParsed: PlayerDashboard['mostActive'] =
    mostActive && typeof mostActive === 'object'
      ? (() => {
          const a = mostActive as Record<string, unknown>;
          const pId = Number(a.playerId ?? a.PlayerId ?? 0) || 0;
          return {
            nickname: String(a.nickname ?? a.name ?? '—'),
            photoPath: String(a.photoPath ?? a.PhotoPath ?? '').trim() || undefined,
            matches: Number(a.matches ?? 0) || 0,
            playerId: pId > 0 ? pId : undefined,
          };
        })()
      : null;

  const roleDistribution: PlayerDashboard['roleDistribution'] = (
    Array.isArray(roleDistRaw) ? roleDistRaw : []
  ).map((row) => {
    const x = row as Record<string, unknown>;
    return {
      name: String(x.name ?? x.role ?? 'Unknown'),
      value: Number(x.value ?? x.count ?? 0) || 0,
    };
  });

  const activityTrend: PlayerDashboard['activityTrend'] = (Array.isArray(activityRaw) ? activityRaw : []).map(
    (row) => {
      const x = row as Record<string, unknown>;
      return {
        date: String(x.date ?? x.label ?? '—'),
        uniquePlayers: Number(x.uniquePlayers ?? x.count ?? 0) || 0,
      };
    }
  );

  return {
    success: true,
    data: {
      totalPlayers: totalPlayers || (withTeam + withoutTeam) || 0,
      gpmKing:
        p.gpmKing && typeof p.gpmKing === 'object'
          ? {
              name: String((p.gpmKing as Record<string, unknown>).name ?? 'Unknown'),
              value: Number((p.gpmKing as Record<string, unknown>).value ?? 0) || 0,
            }
          : null,
      countryDistribution: countriesRaw.map((c) => {
        const x = c as Record<string, unknown>;
        const countryRaw = String(x.country ?? x.name ?? 'Unknown').trim();
        const codeFromName = countryRaw.length === 2 ? countryRaw : '';
        const countryCodeRaw = String(
          x.countryCode ?? x.code ?? codeFromName ?? x.name ?? 'UN'
        ).trim();
        const normalizedCode = countryCodeRaw.slice(0, 2).toUpperCase();
        const v = Number(x.value ?? x.count ?? 0) || 0;
        return {
          country: countryRaw || 'Unknown',
          countryCode: normalizedCode || 'UN',
          count: v,
          name: String(x.name ?? x.country ?? countryRaw).trim() || undefined,
          value: v,
        };
      }),
      summary: {
        totalPlayers: totalPlayers || Number(p.totalPlayers ?? 0) || 0,
        withTeam,
        withoutTeam,
        countriesCount: countriesCount || (countriesRaw.length > 0 ? countriesRaw.length : 0),
      },
      topGpm,
      topKda,
      mostActive: mostActiveParsed,
      roleDistribution: roleDistribution.length > 0 ? roleDistribution : undefined,
      activityTrend: activityTrend.length > 0 ? activityTrend : undefined,
    },
    httpStatus: res.httpStatus,
  };
}

function parseOutlierRow(row: unknown): OutlierStat | null {
  if (!row || typeof row !== 'object') return null;
  const r = row as Record<string, unknown>;
  const name = String(r.name ?? r.Name ?? '').trim();
  if (!name) return null;
  const value = Number(r.value ?? r.Value ?? 0) || 0;
  const countRaw =
    r.count != null
      ? Number(r.count)
      : r.Count != null
        ? Number(r.Count)
        : r.matches != null
          ? Number(r.matches)
          : r.Matches != null
            ? Number(r.Matches)
            : NaN;
  const o: OutlierStat = { name, value };
  if (Number.isFinite(countRaw)) {
    o.count = countRaw;
    o.matches = countRaw;
  }
  const playerIdRaw = r.playerId ?? r.PlayerId;
  const pid = Number(playerIdRaw);
  if (Number.isFinite(pid) && pid > 0) o.playerId = pid;
  return o;
}

export async function getAdvancedPlayerAnalytics(): Promise<ApiResponse<AdvancedPlayerAnalytics>> {
  const res = await request<unknown>('/player/analytics/global', { method: 'GET' });
  if (!res.success) return res as ApiResponse<AdvancedPlayerAnalytics>;
  const p = (res.data ?? {}) as Record<string, unknown>;
  const riRaw = Array.isArray(p.regionalIndex) ? p.regionalIndex : p.RegionalIndex;
  const rbRaw = Array.isArray(p.roleBenchmarks) ? p.roleBenchmarks : p.RoleBenchmarks;
  const scRaw = Array.isArray(p.scatterData) ? p.scatterData : p.ScatterData;
  const regionalIndex: RegionalIndexRow[] = (Array.isArray(riRaw) ? riRaw : []).map((row) => {
    const r = row as Record<string, unknown>;
    return {
      country: String(r.country ?? r.Country ?? 'Unknown').trim() || 'Unknown',
      playerCount: Number(r.playerCount ?? r.PlayerCount ?? 0) || 0,
      avgKda: Number(r.avgKda ?? r.AvgKda ?? 0) || 0,
      winRate: Number(r.winRate ?? r.WinRate ?? 0) || 0,
    };
  });
  const roleBenchmarks: RoleBenchmarkRow[] = (Array.isArray(rbRaw) ? rbRaw : []).map((row) => {
    const r = row as Record<string, unknown>;
    return {
      role: String(r.role ?? r.Role ?? 'Unknown').trim() || 'Unknown',
      avgGpm: Number(r.avgGpm ?? r.AvgGpm ?? 0) || 0,
      avgXpm: Number(r.avgXpm ?? r.AvgXpm ?? 0) || 0,
    };
  });
  const scatterData: ScatterDataPoint[] = (Array.isArray(scRaw) ? scRaw : []).map((row) => {
    const r = row as Record<string, unknown>;
    const pId = Number(r.playerId ?? r.PlayerId ?? 0) || 0;
    return {
      name: String(r.name ?? r.Nickname ?? r.nickname ?? 'Unknown').trim() || 'Unknown',
      gpm: Number(r.gpm ?? r.Gpm ?? 0) || 0,
      kda: Number(r.kda ?? r.Kda ?? 0) || 0,
      matches: Number(r.matches ?? r.Matches ?? 0) || 0,
      playerId: pId > 0 ? pId : undefined,
    };
  });
  const o = (p.outliers ?? p.Outliers) as Record<string, unknown> | undefined;
  const greediest = o ? parseOutlierRow(o.greediest ?? o.Greediest) : null;
  const survivor = o ? parseOutlierRow(o.survivor ?? o.Survivor) : null;
  const heroOcean = o ? parseOutlierRow(o.heroOcean ?? o.HeroOcean) : null;
  const highestKda = o
    ? parseOutlierRow(o.highestKda ?? o.HighestKda) ?? parseOutlierRow(o.survivor ?? o.Survivor)
    : null;
  const mostMatches = o
    ? parseOutlierRow(o.mostMatches ?? o.MostMatches) ?? parseOutlierRow(o.heroOcean ?? o.HeroOcean)
    : null;
  return {
    success: true,
    data: {
      regionalIndex,
      roleBenchmarks,
      scatterData,
      outliers: { greediest, survivor, heroOcean, highestKda, mostMatches },
    },
    httpStatus: res.httpStatus,
  };
}

export async function getPlayerDetails(id: string | number): Promise<ApiResponse<PlayerDetail>> {
  const res = await request<unknown>(`/player/${encodeURIComponent(String(id))}`, { method: 'GET' });
  if (!res.success) return res as ApiResponse<PlayerDetail>;
  const p = (res.data ?? {}) as Record<string, unknown>;
  const info = (p.info ?? p.Info ?? {}) as Record<string, unknown>;
  const perf = (p.performance ?? p.Performance ?? {}) as Record<string, unknown>;
  const signatureHeroesRaw = Array.isArray(p.signatureHeroes) ? p.signatureHeroes : [];
  const recentMatchesRaw = Array.isArray(p.recentMatches) ? p.recentMatches : [];
  const totalMatches = Number(perf.totalMatches ?? perf.TotalMatches ?? info.totalMatches ?? 0) || 0;
  const formStreakRaw = p.formStreak;
  const formStreak: string[] = Array.isArray(formStreakRaw)
    ? (formStreakRaw as unknown[]).map((x) => (String(x).toUpperCase().startsWith('W') ? 'W' : 'L'))
    : [];
  const performanceTrendRaw = Array.isArray(p.performanceTrend) ? p.performanceTrend : p.PerformanceTrend;
  const performanceTrend = (Array.isArray(performanceTrendRaw) ? performanceTrendRaw : []).map((row) => {
    const x = row as Record<string, unknown>;
    return {
      label: String(x.label ?? x.date ?? ''),
      games: Number(x.games ?? 0) || 0,
      wins: Number(x.wins ?? 0) || 0,
      winRate: Number(x.winRate ?? 0) || 0,
      avgGpm: Number(x.avgGpm ?? 0) || 0,
      avgKda: Number(x.avgKda ?? 0) || 0,
    };
  });
  const recentMapped: PlayerRecentMatch[] = recentMatchesRaw.map((m) => {
    const x = m as Record<string, unknown>;
    const result = String(x.result ?? x.Result ?? 'Loss') === 'Win' ? 'Win' : 'Loss';
    const md = String(x.matchDate ?? x.MatchDate ?? x.playedAt ?? x.PlayedAt ?? '').trim();
    const sideRaw = String(x.side ?? x.Side ?? '').trim();
    const opRaw = String(x.opponentTeam ?? x.OpponentTeam ?? '').trim();
    const tId = Number(x.tournamentId ?? x.TournamentId ?? 0) || 0;
    const otId = Number(x.opponentTeamId ?? x.OpponentTeamId ?? 0) || 0;
    const tName = String(x.tournamentName ?? x.TournamentName ?? '').trim() || undefined;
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
      side: sideRaw || undefined,
      opponentTeam: opRaw || undefined,
      matchDate: md || undefined,
      tournamentId: tId > 0 ? tId : undefined,
      tournamentName: tName,
      opponentTeamId: otId > 0 ? otId : undefined,
    };
  });
  const wrFromInfo = Number(perf.winRate ?? perf.WinRate ?? info.winRate ?? info.WinRate);
  const wins = Number(perf.wins ?? perf.Wins ?? info.wins ?? info.Wins) || 0;
  const lossesFromApi = Number(perf.losses ?? perf.Losses ?? NaN);
  const derivedLosses = totalMatches > 0 ? Math.max(0, totalMatches - wins) : 0;
  // Якщо бекенд шле 0/NaN або wins+losses ≠ totalMatches — поразки з різниці (надійніше)
  const losses = (() => {
    if (totalMatches <= 0) return 0;
    if (!Number.isFinite(lossesFromApi) || lossesFromApi < 0) return derivedLosses;
    if (wins + lossesFromApi === totalMatches) return lossesFromApi;
    return derivedLosses;
  })();
  const winRate =
    Number.isFinite(wrFromInfo) && wrFromInfo > 0
      ? wrFromInfo
      : totalMatches > 0
        ? (wins / totalMatches) * 100
        : 0;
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

export async function getPlayerAnalytics(
  id: string | number
): Promise<ApiResponse<PlayerAnalyticsData>> {
  const res = await request<unknown>(
    `/player/${encodeURIComponent(String(id))}/analytics`,
    { method: 'GET' }
  );
  if (!res.success) return res as ApiResponse<PlayerAnalyticsData>;
  const p = (res.data ?? {}) as Record<string, unknown>;
  const scatterRaw = p.gpmDurationScatter ?? p.GpmDurationScatter;
  const gpmDurationScatter: PlayerAnalyticsData['gpmDurationScatter'] = (
    Array.isArray(scatterRaw) ? scatterRaw : []
  ).map((row) => {
    const x = row as Record<string, unknown>;
    return {
      gpm: Number(x.gpm ?? 0) || 0,
      duration: Number(x.duration ?? 0) || 0,
      result: String(x.result ?? 'Loss'),
    };
  });
  const roleRaw = p.roleBreakdown ?? p.RoleBreakdown;
  const roleBreakdown: PlayerAnalyticsData['roleBreakdown'] = (Array.isArray(roleRaw) ? roleRaw : []).map(
    (row) => {
      const x = row as Record<string, unknown>;
      return {
        role: String(x.role ?? x.name ?? 'Unknown'),
        count: Number(x.count ?? x.value ?? 0) || 0,
      };
    }
  );
  const radarRaw = p.radarComparison ?? p.RadarComparison;
  const radarComparison: PlayerAnalyticsData['radarComparison'] = (Array.isArray(radarRaw) ? radarRaw : []).map(
    (row) => {
      const x = row as Record<string, unknown>;
      return {
        stat: String(x.stat ?? '—'),
        player: Number(x.player ?? 0) || 0,
        global: Number(x.global ?? 0) || 0,
      };
    }
  );
  const bestRaw = p.bestGames ?? p.BestGames;
  const bestGames: PlayerAnalyticsData['bestGames'] = (Array.isArray(bestRaw) ? bestRaw : []).map((row) => {
    const x = row as Record<string, unknown>;
    const tId = Number(x.tournamentId ?? x.TournamentId ?? 0) || 0;
    const otId = Number(x.opponentTeamId ?? x.OpponentTeamId ?? 0) || 0;
    return {
      matchId: Number(x.matchId ?? 0) || 0,
      hero: String(x.hero ?? '—'),
      kills: Number(x.kills ?? 0) || 0,
      deaths: Number(x.deaths ?? 0) || 0,
      assists: Number(x.assists ?? 0) || 0,
      gpm: Number(x.gpm ?? 0) || 0,
      duration: Number(x.duration ?? 0) || 0,
      matchDate: String(x.matchDate ?? ''),
      result: String(x.result ?? 'Loss') === 'Win' ? 'Win' : 'Loss',
      tournamentId: tId > 0 ? tId : undefined,
      tournamentName: String(x.tournamentName ?? x.TournamentName ?? '').trim() || undefined,
      opponentTeam: String(x.opponentTeam ?? x.OpponentTeam ?? '').trim() || undefined,
      opponentTeamId: otId > 0 ? otId : undefined,
    };
  });
  const sp = (p.sidePerformance ?? p.SidePerformance ?? {}) as Record<string, unknown>;
  const sidePerformance: PlayerAnalyticsData['sidePerformance'] = {
    radiantGames: Number(sp.radiantGames ?? 0) || 0,
    radiantWins: Number(sp.radiantWins ?? 0) || 0,
    radiantWinRate: Number(sp.radiantWinRate ?? 0) || 0,
    direGames: Number(sp.direGames ?? 0) || 0,
    direWins: Number(sp.direWins ?? 0) || 0,
    direWinRate: Number(sp.direWinRate ?? 0) || 0,
    preferredSide: String(sp.preferredSide ?? 'Radiant'),
  };
  const hb = (p.heroBreadth ?? p.HeroBreadth ?? {}) as Record<string, unknown>;
  const heroBreadth: PlayerAnalyticsData['heroBreadth'] = {
    uniqueHeroes: Number(hb.uniqueHeroes ?? 0) || 0,
    totalGames: Number(hb.totalGames ?? 0) || 0,
    diversityScore: Number(hb.diversityScore ?? 0) || 0,
  };
  return {
    success: true,
    data: {
      gpmDurationScatter,
      roleBreakdown,
      radarComparison,
      bestGames,
      sidePerformance,
      heroBreadth,
    },
    httpStatus: res.httpStatus,
  };
}

function parseMatchSideTeam(side: unknown): MatchTeamInfo {
  if (!side || typeof side !== 'object') {
    return { id: '0', name: 'Unknown', tag: '—' };
  }
  const s = side as Record<string, unknown>;
  const name =
    String(s.teamName ?? s.TeamName ?? s.name ?? s.Name ?? 'Unknown').trim() || 'Unknown';
  const idRaw = s.teamId ?? s.TeamId ?? s.id ?? s.Id;
  const id = idRaw != null && String(idRaw).trim() !== '' ? String(idRaw) : '0';
  const logoRaw = String(s.logoPath ?? s.LogoPath ?? s.logo ?? s.Logo ?? '').trim();
  const acronym = String(s.acronym ?? s.Acronym ?? '').trim();
  const tag = acronym || teamTagFromName(name);
  const isWinnerRaw = s.isWinner ?? s.IsWinner;
  const isWinner = typeof isWinnerRaw === 'boolean' ? isWinnerRaw : undefined;
  return {
    id,
    name,
    tag,
    ...(logoRaw ? { logo: logoRaw } : {}),
    ...(isWinner === true || isWinner === false ? { isWinner } : {}),
  };
}

function parseMatchListRowFromApi(row: unknown): MatchListItem | null {
  if (!row || typeof row !== 'object') return null;
  const r = row as Record<string, unknown>;
  const matchId = Number(r.matchId ?? r.MatchId ?? 0);
  if (!Number.isFinite(matchId) || matchId <= 0) return null;
  const radiant = parseMatchSideTeam(r.radiant ?? r.Radiant);
  const dire = parseMatchSideTeam(r.dire ?? r.Dire);
  const radObj = (r.radiant ?? r.Radiant) as Record<string, unknown> | undefined;
  const direObj = (r.dire ?? r.Dire) as Record<string, unknown> | undefined;
  const radiantScore = Number(radObj?.score ?? radObj?.Score ?? 0) || 0;
  const direScore = Number(direObj?.score ?? direObj?.Score ?? 0) || 0;
  const rWin = Boolean(radObj?.isWinner ?? radObj?.IsWinner);
  const dWin = Boolean(direObj?.isWinner ?? direObj?.IsWinner);
  let winner: 'radiant' | 'dire' = 'radiant';
  if (dWin && !rWin) winner = 'dire';
  else if (!rWin && !dWin) {
    winner = radiantScore >= direScore ? 'radiant' : 'dire';
  }
  const matchDateRaw = r.matchDate ?? r.MatchDate;
  const playedAt =
    typeof matchDateRaw === 'string' && matchDateRaw.trim()
      ? matchDateRaw
      : new Date().toISOString();
  const duration = Number(r.duration ?? r.Duration ?? 0) || 0;
  const tournamentName = String(r.tournamentName ?? r.TournamentName ?? '').trim() || undefined;
  const tournamentIdRaw = r.tournamentId ?? r.TournamentId;
  const tournamentId =
    tournamentIdRaw != null && String(tournamentIdRaw).trim() !== ''
      ? String(tournamentIdRaw)
      : undefined;
  const tournamentTierRaw = r.tournamentTier ?? r.TournamentTier;
  const tournamentTier =
    tournamentTierRaw != null && Number.isFinite(Number(tournamentTierRaw))
      ? Number(tournamentTierRaw)
      : undefined;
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

export async function getMatches(
  params: GetMatchesParams = {},
): Promise<ApiResponse<MatchesPagedResponse>> {
  const q = new URLSearchParams();
  q.set('page', String(Math.max(1, params.page ?? 1)));
  if (params.pageSize != null && params.pageSize > 0) {
    q.set('pageSize', String(params.pageSize));
  }
  if (params.teamId != null && params.teamId > 0) {
    q.set('teamId', String(params.teamId));
  }
  if (params.tournamentId != null && params.tournamentId > 0) {
    q.set('tournamentId', String(params.tournamentId));
  }
  if (params.from?.trim()) q.set('from', params.from.trim());
  if (params.to?.trim()) q.set('to', params.to.trim());
  const res = await request<unknown>(`/match?${q.toString()}`, { method: 'GET' });
  if (!res.success) return res as ApiResponse<MatchesPagedResponse>;
  const payload = (res.data ?? {}) as Record<string, unknown>;
  const itemsRaw = Array.isArray(payload.items)
    ? payload.items
    : Array.isArray(payload.Items)
      ? payload.Items
      : [];
  const items: MatchListItem[] = [];
  for (const row of itemsRaw) {
    const m = parseMatchListRowFromApi(row);
    if (m) items.push(m);
  }
  const total = Number(payload.total ?? payload.Total ?? items.length) || items.length;
  return { success: true, data: { items, total }, httpStatus: res.httpStatus };
}

function parseHubRecordSlot(
  raw: unknown,
  kind: 'long' | 'short' | 'blood',
): MatchHubRecordSlot | null {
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

export async function getMatchDashboard(): Promise<ApiResponse<MatchHubDashboard>> {
  const res = await request<unknown>('/match/dashboard', { method: 'GET' });
  if (!res.success) return res as ApiResponse<MatchHubDashboard>;
  const root = (res.data ?? {}) as Record<string, unknown>;
  const p = (root.summary ?? root.Summary ?? root) as Record<string, unknown>;
  const totalMatches = Number(p.totalMatches ?? p.TotalMatches ?? root.totalMatches ?? 0) || 0;
  const radiantWinRate =
    Number(
      p.radiantWinRate ?? p.RadiantWinRate ?? p.globalRadiantWinRate ?? root.radiantWinRate ?? 0,
    ) || 0;
  const direWinRate = Number(p.direWinRate ?? p.DireWinRate ?? root.direWinRate ?? 0) || 0;
  const kpm = Number(p.kpm ?? p.Kpm ?? root.kpm ?? 0) || 0;
  const avgMatchLength =
    Number(
      p.avgDurationMin ?? p.AvgDurationMin ?? p.avgDuration ?? p.AvgDuration ?? p.avgMatchLength ?? 0,
    ) || 0;
  const mk = (p.maxKillsGame ?? p.MaxKillsGame ?? root.maxKillsGame) as Record<string, unknown> | undefined;
  let recordKillsGame: MatchFeedStats['recordKillsGame'] = {
    matchId: '0',
    totalKills: 0,
    teams: '—',
  };
  if (mk && typeof mk === 'object') {
    const mid = mk.id ?? mk.Id ?? mk.matchId ?? mk.MatchId;
    const kills = Number(mk.kills ?? mk.Kills ?? mk.totalKills ?? mk.TotalKills ?? 0) || 0;
    const teamsStr = String(mk.teams ?? mk.Teams ?? '').trim();
    recordKillsGame = {
      matchId: mid != null ? String(mid) : '0',
      totalKills: kills,
      teams: teamsStr || `Match #${mid ?? '?'}`,
    };
  }

  const recRoot = (root.records ?? root.Records) as Record<string, unknown> | undefined;
  const longest =
    recRoot && typeof recRoot === 'object' ?
      parseHubRecordSlot(recRoot.longest ?? recRoot.Longest, 'long')
    : null;
  const shortest =
    recRoot && typeof recRoot === 'object' ?
      parseHubRecordSlot(recRoot.shortest ?? recRoot.Shortest, 'short')
    : null;
  const bloodiest =
    recRoot && typeof recRoot === 'object' ?
      parseHubRecordSlot(recRoot.bloodiest ?? recRoot.Bloodiest, 'blood')
    : null;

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

  const distRaw = Array.isArray(root.distribution)
    ? root.distribution
    : Array.isArray(root.Distribution)
      ? root.Distribution
      : [];
  const hubDistribution: { range: string; count: number }[] = [];
  for (const row of distRaw) {
    if (!row || typeof row !== 'object') continue;
    const d = row as Record<string, unknown>;
    hubDistribution.push({
      range: String(d.range ?? d.Range ?? '—').trim() || '—',
      count: Number(d.count ?? d.Count ?? 0) || 0,
    });
  }

  const actRaw = Array.isArray(root.activityTrend)
    ? root.activityTrend
    : Array.isArray(root.ActivityTrend)
      ? root.ActivityTrend
      : [];
  const activityTrend: MatchHubActivityPoint[] = [];
  for (const row of actRaw) {
    if (!row || typeof row !== 'object') continue;
    const a = row as Record<string, unknown>;
    activityTrend.push({
      date: String(a.date ?? a.Date ?? a.day ?? a.Day ?? '—').trim() || '—',
      count: Number(a.count ?? a.Count ?? 0) || 0,
    });
  }

  const topTournRaw = Array.isArray(root.topTournaments)
    ? root.topTournaments
    : Array.isArray(root.TopTournaments)
      ? root.TopTournaments
      : [];
  const topTournaments: MatchHubTournamentRow[] = topTournRaw
    .filter((x) => x && typeof x === 'object')
    .map((x) => {
      const t = x as Record<string, unknown>;
      const tid = t.tournamentId ?? t.TournamentId ?? t.id ?? t.Id;
      const tournamentIdStr =
        tid != null && String(tid).trim() !== '' ? String(tid) : undefined;
      return {
        name: String(t.name ?? t.Name ?? '—').trim() || '—',
        matchCount: Number(t.matchCount ?? t.MatchCount ?? 0) || 0,
        ...(tournamentIdStr && tournamentIdStr !== '0' ? { tournamentId: tournamentIdStr } : {}),
      };
    });

  const topTeamsRaw = Array.isArray(root.topTeams) ? root.topTeams : Array.isArray(root.TopTeams) ? root.TopTeams : [];
  const topTeams: MatchHubTopTeam[] = topTeamsRaw
    .filter((x) => x && typeof x === 'object')
    .map((x) => {
      const t = x as Record<string, unknown>;
      const logo = String(t.logo ?? t.Logo ?? '').trim();
      const teamIdRaw = t.teamId ?? t.TeamId ?? t.id ?? t.Id;
      const teamId =
        teamIdRaw != null && String(teamIdRaw).trim() !== '' && String(teamIdRaw) !== '0'
          ? String(teamIdRaw)
          : undefined;
      return {
        name: String(t.name ?? t.Name ?? '—').trim() || '—',
        wins: Number(t.wins ?? t.Wins ?? 0) || 0,
        ...(logo ? { logo } : {}),
        ...(teamId ? { teamId } : {}),
      };
    });

  const data: MatchHubDashboard = {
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
  };
  return {
    success: true,
    data,
    httpStatus: res.httpStatus,
  };
}

function parseMatchPlayerRow(row: unknown): MatchPlayerStats | null {
  if (!row || typeof row !== 'object') return null;
  const r = row as Record<string, unknown>;
  const nestedPlayer =
    r.player && typeof r.player === 'object' ? (r.player as Record<string, unknown>) : null;
  const playerIdRaw =
    r.playerId ??
    r.PlayerId ??
    nestedPlayer?.id ??
    nestedPlayer?.Id ??
    nestedPlayer?.playerId ??
    nestedPlayer?.PlayerId;
  const playerId =
    playerIdRaw != null && String(playerIdRaw).trim() !== '' ? String(playerIdRaw) : '';
  const playerName = String(
    r.nickname ??
      r.Nickname ??
      r.playerName ??
      r.PlayerName ??
      nestedPlayer?.nickname ??
      nestedPlayer?.Nickname ??
      'Unknown',
  ).trim();
  const heroName = String(
    r.localizedName ?? r.LocalizedName ?? r.heroName ?? r.HeroName ?? 'Unknown Hero',
  ).trim();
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

export async function getMatchDetails(
  id: string | number,
): Promise<ApiResponse<MatchDetail>> {
  const res = await request<unknown>(`/match/${encodeURIComponent(String(id))}`, {
    method: 'GET',
  });
  if (!res.success) return res as ApiResponse<MatchDetail>;
  const root = (res.data ?? {}) as Record<string, unknown>;
  const info = (root.info ?? root.Info ?? {}) as Record<string, unknown>;
  const matchId = Number(info.matchId ?? info.MatchId ?? id) || Number(id) || 0;
  const radTeamRaw = root.radiantTeam ?? root.RadiantTeam ?? info.radiantTeam;
  const direTeamRaw = root.direTeam ?? root.DireTeam ?? info.direTeam;
  const rObj = radTeamRaw && typeof radTeamRaw === 'object' ? (radTeamRaw as Record<string, unknown>) : null;
  const dObj = direTeamRaw && typeof direTeamRaw === 'object' ? (direTeamRaw as Record<string, unknown>) : null;
  let radiantScore =
    Number(info.radiantScore ?? info.RadiantScore ?? rObj?.score ?? rObj?.Score ?? 0) || 0;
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
  const playedAt =
    typeof playedAtRaw === 'string' && playedAtRaw.trim()
      ? playedAtRaw
      : new Date().toISOString();
  const tournamentName = String(info.tournamentName ?? info.TournamentName ?? '').trim() || undefined;
  const tournamentIdRaw = info.tournamentId ?? info.TournamentId;
  const tournamentId =
    tournamentIdRaw != null && String(tournamentIdRaw).trim() !== ''
      ? String(tournamentIdRaw)
      : undefined;
  const radiantTeam =
    radTeamRaw && typeof radTeamRaw === 'object'
      ? parseMatchSideTeam(radTeamRaw)
      : { id: '0', name: 'Radiant', tag: 'R' };
  const direTeam =
    direTeamRaw && typeof direTeamRaw === 'object'
      ? parseMatchSideTeam(direTeamRaw)
      : { id: '0', name: 'Dire', tag: 'D' };

  const radPlayersRaw = Array.isArray(root.radiantPlayers)
    ? root.radiantPlayers
    : Array.isArray(root.RadiantPlayers)
      ? root.RadiantPlayers
      : [];
  const direPlayersRaw = Array.isArray(root.direPlayers)
    ? root.direPlayers
    : Array.isArray(root.DirePlayers)
      ? root.DirePlayers
      : [];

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

  const sumNet = (arr: MatchPlayerStats[]) =>
    arr.reduce((acc, x) => acc + (Number(x.netWorth) || 0), 0);

  const nwc = (root.netWorthComparison ?? root.NetWorthComparison) as Record<string, unknown> | undefined;
  let netWorthComparison: MatchNetWorthComparison | undefined;
  if (nwc && typeof nwc === 'object') {
    const leaderStr = String(nwc.leader ?? nwc.Leader ?? 'Radiant');
    const leader: 'Radiant' | 'Dire' = leaderStr.toLowerCase() === 'dire' ? 'Dire' : 'Radiant';
    netWorthComparison = {
      radiantTotal: Number(nwc.radiantTotal ?? nwc.RadiantTotal ?? 0) || 0,
      direTotal: Number(nwc.direTotal ?? nwc.DireTotal ?? 0) || 0,
      diff: Number(nwc.diff ?? nwc.Diff ?? 0) || 0,
      leader,
      leaderAmount: Number(nwc.leaderAmount ?? nwc.LeaderAmount ?? 0) || 0,
      leadMatchesWinner: Boolean(nwc.leadMatchesWinner ?? nwc.LeadMatchesWinner),
    };
  }

  const gxc = (root.goldXpComparison ?? root.GoldXpComparison) as Record<string, unknown> | undefined;
  let goldXpComparison: MatchGoldXpComparison | undefined;
  if (gxc && typeof gxc === 'object') {
    goldXpComparison = {
      radiantNetWorth: Number(gxc.radiantNetWorth ?? gxc.RadiantNetWorth ?? 0) || 0,
      direNetWorth: Number(gxc.direNetWorth ?? gxc.DireNetWorth ?? 0) || 0,
      radiantTotalXp: Number(gxc.radiantTotalXp ?? gxc.RadiantTotalXp ?? 0) || 0,
      direTotalXp: Number(gxc.direTotalXp ?? gxc.DireTotalXp ?? 0) || 0,
    };
  }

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

/** Alias для деталей матчу. */
export async function getMatchById(
  id: string | number,
): Promise<ApiResponse<MatchDetail>> {
  return getMatchDetails(id);
}

function emptyMatchAnalyticsRecord(label: string): MatchAnalyticsRecordCard {
  return {
    matchId: '0',
    rawValue: 0,
    displayValue: '—',
    teams: 'No data',
    playedAt: '',
    label,
  };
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

function parseAnalyticsRecordRow(
  row: unknown,
  kind: 'marathon' | 'stomp' | 'bloodbath',
): MatchAnalyticsRecordCard {
  if (!row || typeof row !== 'object') {
    const labels = {
      marathon: 'The Marathon',
      stomp: 'The Stomp',
      bloodbath: 'The Bloodbath',
    };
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
    return {
      matchId,
      rawValue: val,
      displayValue: `${Math.round(val).toLocaleString()} kills`,
      teams,
      playedAt,
      label: label || 'The Bloodbath',
    };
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

/** Бекенд: `records` у фіксованому порядку [longest, shortest, bloodiest]. */
function assignRecordsFromArray(recordsRaw: unknown[]): MatchAnalyticsData['records'] {
  const arr = (recordsRaw ?? []).filter((x) => x && typeof x === 'object');
  return {
    marathon:
      arr[0] ?
        parseAnalyticsRecordRow(arr[0], 'marathon')
      : emptyMatchAnalyticsRecord('The Marathon'),
    stomp:
      arr[1] ? parseAnalyticsRecordRow(arr[1], 'stomp') : emptyMatchAnalyticsRecord('The Stomp'),
    bloodbath:
      arr[2] ?
        parseAnalyticsRecordRow(arr[2], 'bloodbath')
      : emptyMatchAnalyticsRecord('The Bloodbath'),
  };
}

export async function getMatchAnalytics(): Promise<ApiResponse<MatchAnalyticsData>> {
  const res = await request<unknown>('/match/analytics', { method: 'GET' });
  if (!res.success) return res as ApiResponse<MatchAnalyticsData>;
  const root = (res.data ?? {}) as Record<string, unknown>;
  const totalMatches = Number(root.totalMatches ?? root.TotalMatches ?? 0) || 0;

  if (
    totalMatches === 0 &&
    root.metaPulse == null &&
    root.MetaPulse == null &&
    !Array.isArray(root.distribution) &&
    !Array.isArray(root.Distribution)
  ) {
    return {
      success: true,
      data: emptyMatchAnalyticsData(),
      httpStatus: res.httpStatus,
    };
  }

  const mp = (root.metaPulse ?? root.MetaPulse) as Record<string, unknown> | undefined;
  const metaPulse: MatchAnalyticsMetaPulse = {
    avgDuration: Number(mp?.avgDuration ?? mp?.AvgDuration ?? 0) || 0,
    kpm: Number(mp?.kpm ?? mp?.Kpm ?? 0) || 0,
    radiantWinRate: Number(mp?.radiantWinRate ?? mp?.RadiantWinRate ?? 0) || 0,
    direWinRate: Number(mp?.direWinRate ?? mp?.DireWinRate ?? 0) || 0,
  };

  const distRaw = Array.isArray(root.distribution)
    ? root.distribution
    : Array.isArray(root.Distribution)
      ? root.Distribution
      : [];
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

  const recordsRaw = Array.isArray(root.records)
    ? root.records
    : Array.isArray(root.Records)
      ? root.Records
      : [];
  const records = assignRecordsFromArray(recordsRaw as unknown[]);

  const fsRaw = Array.isArray(root.factionStats)
    ? root.factionStats
    : Array.isArray(root.FactionStats)
      ? root.FactionStats
      : [];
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
    data: {
      totalMatches,
      metaPulse,
      distribution,
      records,
      sideComparison,
      ...(nwWinCorrelation != null ? { nwWinCorrelation } : {}),
    },
    httpStatus: res.httpStatus,
  };
}

/** Нормалізація метрик ML: якщо 0–1 — трактуємо як частку й множимо на 100. */
function normalizeMlMetricPercent(value: unknown): number {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return 0;
  if (n <= 1) return Math.round(n * 10000) / 100;
  return Math.round(n * 10) / 10;
}

export async function getDashboardSummary(): Promise<ApiResponse<DashboardSummaryData>> {
  const res = await request<unknown>('/dashboard/summary', { method: 'GET' });
  if (!res.success) return res as ApiResponse<DashboardSummaryData>;
  const root = (res.data ?? {}) as Record<string, unknown>;

  const aiRoot = (root.ai ?? root.Ai ?? {}) as Record<string, unknown>;
  const activeRaw = aiRoot.activeModel ?? aiRoot.ActiveModel;
  let activeModel: DashboardActiveModel | null = null;
  if (activeRaw && typeof activeRaw === 'object') {
    const a = activeRaw as Record<string, unknown>;
    activeModel = {
      accuracy: normalizeMlMetricPercent(a.accuracy ?? a.Accuracy),
      trainedAt: String(a.trainedAt ?? a.TrainedAt ?? new Date().toISOString()),
      datasetSize: Number(a.datasetSize ?? a.DatasetSize ?? 0) || 0,
      f1Score: normalizeMlMetricPercent(a.f1Score ?? a.F1Score),
    };
  }
  const overallSystemConfidence =
    Number(aiRoot.overallSystemConfidence ?? aiRoot.OverallSystemConfidence ?? 0) || 0;

  const syncRaw = Array.isArray(root.sync)
    ? root.sync
    : Array.isArray(root.Sync)
      ? root.Sync
      : [];
  const sync: DashboardSyncRow[] = (syncRaw as Record<string, unknown>[]).map((s) => ({
    syncType: String(s.syncType ?? s.SyncType ?? 'Unknown'),
    status: String(s.status ?? s.Status ?? ''),
    lastRunAt:
      s.lastRunAt != null && String(s.lastRunAt).trim()
        ? String(s.lastRunAt)
        : s.LastRunAt != null && String(s.LastRunAt).trim()
          ? String(s.LastRunAt)
          : null,
  }));

  const dbRoot = (root.database ?? root.Database ?? {}) as Record<string, unknown>;
  const trendRaw = Array.isArray(dbRoot.matchesTrend)
    ? dbRoot.matchesTrend
    : Array.isArray(dbRoot.MatchesTrend)
      ? dbRoot.MatchesTrend
      : [];
  const matchesTrend = (trendRaw as Record<string, unknown>[]).map((t) => ({
    day: String(t.date ?? t.Date ?? t.day ?? t.Day ?? '').trim() || '—',
    count: Number(t.count ?? t.Count ?? 0) || 0,
  }));

  const hi = (root.highlights ?? root.Highlights ?? {}) as Record<string, unknown>;
  const ttRaw = hi.trendingTeam ?? hi.TrendingTeam;
  let trendingTeam: DashboardSummaryData['highlights']['trendingTeam'] = null;
  if (ttRaw && typeof ttRaw === 'object') {
    const t = ttRaw as Record<string, unknown>;
    const name = String(t.name ?? t.Name ?? '').trim();
    if (name) {
      const logo = String(t.logo ?? t.Logo ?? '').trim();
      trendingTeam = {
        name,
        winRate: Number(t.winRate ?? t.WinRate ?? 0) || 0,
        matches: Number(t.matches ?? t.Matches ?? 0) || 0,
        ...(logo ? { logo } : {}),
      };
    }
  }

  const thRaw = hi.topHero ?? hi.TopHero;
  let topHero: DashboardSummaryData['highlights']['topHero'] = null;
  if (thRaw && typeof thRaw === 'object') {
    const h = thRaw as Record<string, unknown>;
    const name = String(h.name ?? h.Name ?? '').trim();
    if (name) {
      topHero = {
        name,
        picks: Number(h.picks ?? h.Picks ?? 0) || 0,
        winRate: Number(h.winRate ?? h.WinRate ?? 0) || 0,
      };
    }
  }

  const rmRaw = Array.isArray(hi.recentMatches)
    ? hi.recentMatches
    : Array.isArray(hi.RecentMatches)
      ? hi.RecentMatches
      : [];
  const recentMatches: DashboardRecentMatch[] = (rmRaw as Record<string, unknown>[]).map((m) => {
    const id = String(m.matchId ?? m.MatchId ?? '').trim() || '0';
    const radiant = String(m.radiant ?? m.Radiant ?? '').trim() || 'Radiant';
    const dire = String(m.dire ?? m.Dire ?? '').trim() || 'Dire';
    const winner = String(m.winner ?? m.Winner ?? '').trim();
    const matchDate = String(m.matchDate ?? m.MatchDate ?? '').trim();
    return { id, radiantName: radiant, direName: dire, winnerName: winner, matchDate };
  });

  return {
    success: true,
    data: {
      ai: { activeModel, overallSystemConfidence },
      sync,
      database: {
        totalMatches: Number(dbRoot.totalMatches ?? dbRoot.TotalMatches ?? 0) || 0,
        newMatchesWeek: Number(dbRoot.newMatchesWeek ?? dbRoot.NewMatchesWeek ?? 0) || 0,
        totalTeams: Number(dbRoot.totalTeams ?? dbRoot.TotalTeams ?? 0) || 0,
        totalPlayers: Number(dbRoot.totalPlayers ?? dbRoot.TotalPlayers ?? 0) || 0,
        matchesTrend,
      },
      highlights: { trendingTeam, topHero, recentMatches },
    },
    httpStatus: res.httpStatus,
  };
}

/** GET /tournament/dashboard — aggregated charts for dashboard. */
export async function getTournamentDashboard(): Promise<ApiResponse<TournamentDashboardData>> {
  return request<TournamentDashboardData>('/tournament/dashboard', { method: 'GET' });
}

export const apiService = {
  request,
  login,
  register,
  getCurrentUser,
  updateProfile,
  changePassword,
  linkPlayerAccount,
  getPlayerLookup,
  getMyPlayerStats,
  syncTournaments,
  syncTeams,
  syncPlayers,
  syncMatches,
  syncHeroes,
  clearDatabase,
  seedDatabase,
  logout,
  trainModel,
  getMlHistory,
  setActiveModel,
  getSyncStatuses,
  toggleAutoSync,
  getTournaments,
  getTournamentDetails,
  getTournamentAnalytics,
  getTournamentTeams,
  getTournamentMatches,
  getTournamentDashboard,
  getTeamLookup,
  predictWinner,
  extractMlPredictResultFromSyncPayload,
  parseMlPredictSyncEvent,
  isMlPredictFailureStatus,
  parsePredictionResultPayload,
  getTeamsComparison,
  getTeams,
  getTeamDetails,
  getTeamById,
  getTeamAnalytics,
  getMatches,
  getMatchDashboard,
  getMatchAnalytics,
  getMatchDetails,
  getMatchById,
  getDashboardSummary,
  getPlayers,
  getPlayerDashboard,
  getAdvancedPlayerAnalytics,
  getPlayerDetails,
  getPlayerAnalytics,
  // Player Personal Dashboard
  getPlayerProfile,
  getPlayerStatsSummary,
  getPlayerTrends,
  getPlayerHeroPool,
  getPlayerRadar,
  getPlayerMatches,
  getPlayerTeamCompare,
};

// ──────────────────────────────────────────────────────────────────────────────
// Player Personal Dashboard API
// ──────────────────────────────────────────────────────────────────────────────

export interface PlayerProfileResponse {
  playerId: number;
  nickname: string;
  country?: string;
  photoPath?: string;
  /** May be 17+ digit SteamID64 — keep as string to avoid float precision issues. */
  steamId?: number | string;
  lastMatchTime?: string;
  team?: {
    teamId: number;
    teamName: string;
    acronym?: string;
    teamRank?: number;
    teamLogoPath?: string;
    teamWins: number;
    teamLosses: number;
  } | null;
  totalMatches: number;
  totalWins: number;
  winratePct: number;
}

export interface StatsMetrics {
  avgKda: number;
  avgKills: number;
  avgDeaths: number;
  avgAssists: number;
  avgGpm: number;
  avgXpm: number;
  avgNetWorth: number;
  avgLastHits: number;
  avgDenies: number;
  avgHeroDamage: number;
  avgTowerDamage: number;
  matchesCount: number;
}

export interface StatsSummaryResponse {
  current: StatsMetrics;
  delta: Record<string, number>;
}

export interface MatchTimelineItem {
  matchId: number;
  matchDate: string;
  durationMinutes: number;
  heroName: string;
  primaryAttr?: string;
  kills: number;
  deaths: number;
  assists: number;
  kda: number;
  gpm: number;
  xpm: number;
  netWorth: number;
  lastHits: number;
  heroDamage: number;
  towerDamage: number;
  isWinner: boolean;
  side?: string;
  tournamentName?: string;
  tournamentTier?: string;
}

export interface WeeklyWinrateItem {
  weekStart: string;
  totalMatches: number;
  wins: number;
  winratePct: number;
}

export interface PlayerTrendsResponse {
  matchTimeline: MatchTimelineItem[];
  weeklyWinrate: WeeklyWinrateItem[];
}

export interface HeroStatItem {
  heroId: number;
  heroName: string;
  localizedName?: string;
  primaryAttr?: string;
  roles: string[];
  gamesPlayed: number;
  wins: number;
  winratePct: number;
  avgKda: number;
  avgGpm: number;
  avgNetWorth: number;
}

export interface RoleDistributionItem {
  roleName: string;
  gamesInRole: number;
}

export interface HeroPoolResponse {
  heroPool: HeroStatItem[];
  roleDistribution: RoleDistributionItem[];
}

export interface RadarInsightItem {
  axis: string;
  pct: number;
  severity: string;
  tip: string;
}

export interface RadarResponse {
  radar: Record<string, number>;
  insights: RadarInsightItem[];
}

export interface PaginatedMatchesResponse {
  pagination: { page: number; perPage: number; total: number };
  matches: MatchTimelineItem[];
}

export interface TeamPlayerStatItem {
  playerId: number;
  nickname: string;
  photoPath?: string;
  isCurrentPlayer: boolean;
  avgGpm: number;
  avgXpm: number;
  avgNetWorth: number;
  avgLastHits: number;
  avgKda: number;
  gamesPlayed: number;
}

export interface TeamCompareResponse {
  teamName: string;
  comparison: TeamPlayerStatItem[];
}

async function getPlayerProfile(
  playerId: number
): Promise<ApiResponse<PlayerProfileResponse>> {
  return request<PlayerProfileResponse>(`/v1/player/${playerId}/profile`);
}

async function getPlayerStatsSummary(
  playerId: number
): Promise<ApiResponse<StatsSummaryResponse>> {
  return request<StatsSummaryResponse>(`/v1/player/${playerId}/stats/summary`);
}

async function getPlayerTrends(
  playerId: number,
  limit = 30,
  heroId?: number,
  tournamentId?: number
): Promise<ApiResponse<PlayerTrendsResponse>> {
  const params = new URLSearchParams({ limit: String(limit) });
  if (heroId != null) params.set('heroId', String(heroId));
  if (tournamentId != null) params.set('tournamentId', String(tournamentId));
  return request<PlayerTrendsResponse>(`/v1/player/${playerId}/stats/trends?${params}`);
}

async function getPlayerHeroPool(
  playerId: number
): Promise<ApiResponse<HeroPoolResponse>> {
  return request<HeroPoolResponse>(`/v1/player/${playerId}/heroes/pool`);
}

async function getPlayerRadar(playerId: number): Promise<ApiResponse<RadarResponse>> {
  return request<RadarResponse>(`/v1/player/${playerId}/radar`);
}

async function getPlayerMatches(
  playerId: number,
  page = 1,
  perPage = 20,
  heroId?: number,
  tournamentId?: number,
  result = 'all'
): Promise<ApiResponse<PaginatedMatchesResponse>> {
  const params = new URLSearchParams({ page: String(page), perPage: String(perPage), result });
  if (heroId != null) params.set('heroId', String(heroId));
  if (tournamentId != null) params.set('tournamentId', String(tournamentId));
  return request<PaginatedMatchesResponse>(`/v1/player/${playerId}/matches?${params}`);
}

async function getPlayerTeamCompare(
  playerId: number
): Promise<ApiResponse<TeamCompareResponse>> {
  return request<TeamCompareResponse>(`/v1/player/${playerId}/team/compare`);
}
