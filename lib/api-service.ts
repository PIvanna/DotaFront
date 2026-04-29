import {
  changePasswordApi,
  getCurrentUserApi,
  loginApi,
  logoutApi,
  registerApi,
  updateProfileApi,
} from '@/lib/api/auth/services/auth';
import {
  getMlHistoryApi,
  setActiveModelApi,
  trainModelApi,
} from '@/lib/api/admin/ml';
import { getSyncStatusesApi, toggleAutoSyncApi } from '@/lib/api/admin/sync';
import {
  getTournamentAnalyticsApi,
  getTournamentDashboardApi,
  getTournamentDetailsApi,
  getTournamentMatchesApi,
  getTournamentTeamsApi,
  getTournamentsApi,
} from '@/lib/api/tournaments/services/tournaments';
import {
  getTeamAnalyticsApi,
  getTeamDetailsApi,
  getTeamLookupApi,
  getTeamsApi,
  teamLastPlayedToIso as teamLastPlayedToIsoFromTeamsService,
} from '@/lib/api/teams/services/teams';
import {
  formatDurationHms as formatDurationHmsFromMatchesService,
  getMatchAnalyticsApi,
  getMatchDashboardApi,
  getMatchDetailsApi,
  getMatchesApi,
} from '@/lib/api/matches/services/matches';
import {
  getAdvancedPlayerAnalyticsApi,
  getMyPlayerStatsApi,
  getPlayerAnalyticsApi,
  getPlayerDashboardApi,
  getPlayerDetailsApi,
  getPlayerHeroPoolApi,
  getPlayerLookupApi,
  getPlayerMatchesApi,
  getPlayerProfileApi,
  getPlayerRadarApi,
  getPlayersApi,
  getPlayerStatsSummaryApi,
  getPlayerTeamCompareApi,
  getPlayerTrendsApi,
} from '@/lib/api/players/services/players';
import {
  extractMlPredictResultFromSyncPayloadApi,
  getTeamsComparisonApi,
  isMlPredictFailureStatusApi,
  isNoActiveModelErrorMessageApi,
  parseMlPredictSyncEventApi,
  parsePredictionResultPayloadApi,
  predictWinnerApi,
  teamLookupToOracleTeamApi,
} from '@/lib/api/prediction/services/prediction';
import {
  getLinkedPlayerIdFromAuthTokenApi,
  linkPlayerAccountApi,
} from '@/lib/api/user/services/user';
import {
  syncHeroesApi,
  syncMatchesApi,
  syncPlayersApi,
  syncTeamsApi,
  syncTournamentsApi,
} from '@/lib/api/sync/services/sync';
import type {
  ApiSyncStatus,
  MlHistoryItem,
  MlHistoryPagedResponse,
  TrainModelParams,
  TrainModelResult,
} from '@/lib/api/models/admin';
import type {
  AuthUser,
  ChangePasswordParams,
  LoginParams,
  RegisterParams,
  UpdateProfileParams,
} from '@/lib/api/models/auth';
import type {
  GetTournamentMatchesParams,
  GetTournamentTeamsParams,
  GetTournamentsParams,
  TeamPlaystyle,
  Tournament,
  TournamentAnalytics,
  TournamentDashboardActivityPoint,
  TournamentDashboardData,
  TournamentDashboardTierPoint,
  TournamentDashboardTopTeamPoint,
  TournamentDetail,
  TournamentHeaderModel,
  TournamentListResponse,
  TournamentMatch,
  TournamentMatchTeamRef,
  TournamentPageResponse,
  TournamentRecordMatchValue,
  TournamentRecordPlayerValue,
  TournamentRecords,
  TournamentTeam,
  TournamentTeamRow,
} from '@/lib/api/models/tournaments';
import type {
  GetTeamsParams,
  OracleTeam,
  Team,
  TeamActiveTournament,
  TeamAnalytics,
  TeamAnalyticsMatrixPoint,
  TeamAnalyticsObjectives,
  TeamAnalyticsSignature,
  TeamDetail,
  TeamLookup,
  TeamMatch,
  TeamRosterPlayer,
  TeamRosterRole,
  TeamsPageResponse,
} from '@/lib/api/models/teams';
import type { LinkPlayerResponseBody } from '@/lib/api/models/user';
import type {
  SyncMatchesParams,
  SyncPlayersParams,
  SyncTeamsParams,
  SyncTournamentsParams,
} from '@/lib/api/models/sync';
import type {
  AdvancedPlayerAnalytics,
  GetPlayersParams,
  HeroPoolResponse,
  HeroStatItem,
  MatchTimelineItem,
  OutlierStat,
  PaginatedMatchesResponse,
  Player,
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
  PlayerSignatureHero,
  PlayerTrendsResponse,
  PlayersPageResponse,
  RadarInsightItem,
  RadarResponse,
  RegionalIndexRow,
  RoleBenchmarkRow,
  RoleDistributionItem,
  ScatterDataPoint,
  StatsMetrics,
  StatsSummaryResponse,
  TeamCompareResponse,
  TeamPlayerStatItem,
  WeeklyWinrateItem,
} from '@/lib/api/models/players';
import type {
  MlPredictSyncEvent,
  PredictionH2HRow,
  PredictionOracleData,
  PredictionResultDisplayTeams,
  PredictWinnerParams,
  TeamsComparisonSnapshot,
} from '@/lib/api/models/prediction';
import type {
  GetMatchesParams,
  GoldAdvantagePoint,
  MatchAnalyticsData,
  MatchAnalyticsDistributionBucket,
  MatchAnalyticsMetaPulse,
  MatchAnalyticsRecordCard,
  MatchDetail,
  MatchFeedStats,
  MatchGoldXpComparison,
  MatchHubActivityPoint,
  MatchHubDashboard,
  MatchHubFactionBlock,
  MatchHubRecordSlot,
  MatchHubTopTeam,
  MatchHubTournamentRow,
  MatchListItem,
  MatchNetWorthComparison,
  MatchPlayerStats,
  MatchTeamInfo,
  MatchesPagedResponse,
} from '@/lib/api/models/matches';

const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'https://your-dotnet-api.com/api';

const AUTH_PUBLIC_PREFIXES = ['/auth/login', '/auth/register'] as const;

function isPublicAuthPath(endpoint: string): boolean {
  return AUTH_PUBLIC_PREFIXES.some((p) => endpoint.startsWith(p));
}

export type {
  ApiSyncStatus,
  AuthUser,
  ChangePasswordParams,
  LoginParams,
  MlHistoryItem,
  MlHistoryPagedResponse,
  RegisterParams,
  GetTournamentMatchesParams,
  GetTournamentTeamsParams,
  GetTournamentsParams,
  TeamPlaystyle,
  GetTeamsParams,
  OracleTeam,
  Team,
  TeamActiveTournament,
  TeamAnalytics,
  TeamAnalyticsMatrixPoint,
  TeamAnalyticsObjectives,
  TeamAnalyticsSignature,
  TeamDetail,
  TeamLookup,
  TeamMatch,
  TeamRosterPlayer,
  TeamRosterRole,
  TeamsPageResponse,
  GetMatchesParams,
  GoldAdvantagePoint,
  MatchAnalyticsData,
  MatchAnalyticsDistributionBucket,
  MatchAnalyticsMetaPulse,
  MatchAnalyticsRecordCard,
  MatchDetail,
  MatchFeedStats,
  MatchGoldXpComparison,
  MatchHubActivityPoint,
  MatchHubDashboard,
  MatchHubFactionBlock,
  MatchHubRecordSlot,
  MatchHubTopTeam,
  MatchHubTournamentRow,
  MatchListItem,
  MatchNetWorthComparison,
  MatchPlayerStats,
  MatchTeamInfo,
  MatchesPagedResponse,
  AdvancedPlayerAnalytics,
  GetPlayersParams,
  HeroPoolResponse,
  HeroStatItem,
  LinkPlayerResponseBody,
  SyncMatchesParams,
  SyncPlayersParams,
  SyncTeamsParams,
  SyncTournamentsParams,
  MatchTimelineItem,
  OutlierStat,
  PaginatedMatchesResponse,
  Player,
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
  PlayerSignatureHero,
  PlayerTrendsResponse,
  PlayersPageResponse,
  RadarInsightItem,
  RadarResponse,
  RegionalIndexRow,
  RoleBenchmarkRow,
  RoleDistributionItem,
  ScatterDataPoint,
  StatsMetrics,
  StatsSummaryResponse,
  TeamCompareResponse,
  TeamPlayerStatItem,
  WeeklyWinrateItem,
  MlPredictSyncEvent,
  PredictionH2HRow,
  PredictionOracleData,
  PredictionResultDisplayTeams,
  PredictWinnerParams,
  TeamsComparisonSnapshot,
  TrainModelParams,
  TrainModelResult,
  Tournament,
  TournamentAnalytics,
  TournamentDashboardActivityPoint,
  TournamentDashboardData,
  TournamentDashboardTierPoint,
  TournamentDashboardTopTeamPoint,
  TournamentDetail,
  TournamentHeaderModel,
  TournamentListResponse,
  TournamentMatch,
  TournamentMatchTeamRef,
  TournamentPageResponse,
  TournamentRecordMatchValue,
  TournamentRecordPlayerValue,
  TournamentRecords,
  TournamentTeam,
  TournamentTeamRow,
  UpdateProfileParams,
};


export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  httpStatus?: number;
}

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

export async function syncTournaments(params: SyncTournamentsParams) {
  return syncTournamentsApi(request, params);
}

export async function syncTeams(params: SyncTeamsParams) {
  return syncTeamsApi(request, params);
}

export async function syncPlayers(params: SyncPlayersParams) {
  return syncPlayersApi(request, params);
}

export async function syncMatches(params: SyncMatchesParams) {
  return syncMatchesApi(request, params);
}

export async function syncHeroes() {
  return syncHeroesApi(request);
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
export async function login(payload: LoginParams) {
  return loginApi(request, payload);
}

export async function register(payload: RegisterParams) {
  return registerApi(request, payload);
}

export async function getCurrentUser() {
  return getCurrentUserApi(request);
}

export async function updateProfile(params: UpdateProfileParams) {
  return updateProfileApi(request, params);
}

export async function changePassword(params: ChangePasswordParams) {
  return changePasswordApi(request, params);
}

export async function linkPlayerAccount(playerId: number): Promise<ApiResponse<LinkPlayerResponseBody>> {
  return linkPlayerAccountApi(request, playerId);
}

/**
 * Reads `player_id` / `PlayerId` from the stored JWT payload (if present).
 * Player dashboard API checks this claim; if missing while /auth/me has PlayerId, you get 403 — relink or re-login.
 */
export function getLinkedPlayerIdFromAuthToken(): number | null {
  return getLinkedPlayerIdFromAuthTokenApi();
}

export async function getPlayerLookup(): Promise<ApiResponse<PlayerLookupItem[]>> {
  return getPlayerLookupApi(request);
}

export async function getMyPlayerStats(): Promise<ApiResponse<PlayerMyStatsData>> {
  return getMyPlayerStatsApi(request);
}

// Admin
export async function logout() {
  return logoutApi(request);
}

export async function trainModel(params: TrainModelParams) {
  return trainModelApi(request, params);
}

export async function getMlHistory(page = 1, pageSize = 10, onlyMine = false) {
  return getMlHistoryApi(request, page, pageSize, onlyMine);
}

export async function setActiveModel(sessionId: string | number) {
  return setActiveModelApi(request, sessionId);
}

export async function getSyncStatuses() {
  return getSyncStatusesApi(request);
}

export async function toggleAutoSync(type: string, enabled: boolean) {
  return toggleAutoSyncApi(request, type, enabled);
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

/** Формат тривалості для рекордів (секунди → HH:mm:ss). */
export function formatDurationHms(totalSeconds: number): string {
  return formatDurationHmsFromMatchesService(totalSeconds);
}

export async function getTeamAnalytics(
  id: string | number,
): Promise<ApiResponse<TeamAnalytics>> {
  return getTeamAnalyticsApi(request, id);
}

/** Normalize last activity: Unix seconds, ISO string, or .NET date. */
export function teamLastPlayedToIso(raw: unknown): string {
  return teamLastPlayedToIsoFromTeamsService(raw);
}

export async function getTeams(
  params: GetTeamsParams = {},
): Promise<ApiResponse<TeamsPageResponse>> {
  return getTeamsApi(request, params);
}

export async function getTeamDetails(
  id: string | number,
): Promise<ApiResponse<TeamDetail>> {
  return getTeamDetailsApi(request, id);
}

export const getTeamById = getTeamDetails;

export async function getTeamLookup(): Promise<ApiResponse<TeamLookup[]>> {
  return getTeamLookupApi(request);
}

export function teamLookupToOracleTeam(row: TeamLookup): OracleTeam {
  return teamLookupToOracleTeamApi(row);
}

export function isNoActiveModelErrorMessage(message: string): boolean {
  return isNoActiveModelErrorMessageApi(message);
}


export function parseMlPredictSyncEvent(raw: unknown): MlPredictSyncEvent | null {
  return parseMlPredictSyncEventApi(raw);
}


export function isMlPredictFailureStatus(status: string, hasResult: boolean): boolean {
  return isMlPredictFailureStatusApi(status, hasResult);
}

export function extractMlPredictResultFromSyncPayload(raw: unknown): unknown | null {
  return extractMlPredictResultFromSyncPayloadApi(raw);
}

export function parsePredictionResultPayload(
  data: unknown,
  fallbackTeam1ExternalId: number,
  fallbackTeam2ExternalId: number,
  displayTeams?: PredictionResultDisplayTeams,
): PredictionOracleData | null {
  return parsePredictionResultPayloadApi(
    data,
    fallbackTeam1ExternalId,
    fallbackTeam2ExternalId,
    displayTeams
  );
}

/** POST /prediction/predict — 202 Accepted: результат у SignalR (`MLPredict` / `result`). */
export async function predictWinner(
  params: PredictWinnerParams,
): Promise<ApiResponse<PredictionOracleData>> {
  return predictWinnerApi(request, params);
}

/** GET /prediction/compare-teams — query: `t1Id`, `t2Id` (як у C# action параметрах). */
export async function getTeamsComparison(
  t1ExternalId: number,
  t2ExternalId: number,
): Promise<ApiResponse<TeamsComparisonSnapshot>> {
  return getTeamsComparisonApi(request, t1ExternalId, t2ExternalId);
}

/** GET /tournament — список з пагінацією та фільтрами. */
export async function getTournaments(
  params: GetTournamentsParams
): Promise<ApiResponse<TournamentListResponse>> {
  return getTournamentsApi(request, params);
}

/** GET /tournament/{id} — деталі турніру. */
export async function getTournamentDetails(
  id: string | number,
  params?: {
    matchPage?: number;
    matchPageSize?: number;
  }
): Promise<ApiResponse<TournamentDetail>> {
  return getTournamentDetailsApi(request, id, params);
}

/** GET /tournament/{id}/teams — teams tab with filters + pagination. */
export async function getTournamentTeams(
  id: string | number,
  params: GetTournamentTeamsParams
): Promise<ApiResponse<TournamentPageResponse<TournamentTeam>>> {
  return getTournamentTeamsApi(request, id, params);
}

/** GET /tournament/{id}/matches — matches tab with filters + pagination. */
export async function getTournamentMatches(
  id: string | number,
  params: GetTournamentMatchesParams
): Promise<ApiResponse<TournamentPageResponse<TournamentMatch>>> {
  return getTournamentMatchesApi(request, id, params);
}

/** GET /tournament/{id}/analytics — full tournament analytics (lazy tab load). */
export async function getTournamentAnalytics(
  id: string | number
): Promise<ApiResponse<TournamentAnalytics>> {
  return getTournamentAnalyticsApi(request, id);
}

export async function getPlayers(
  params: GetPlayersParams
): Promise<ApiResponse<TournamentPageResponse<Player>>> {
  return getPlayersApi(request, params);
}

export async function getPlayerDashboard(): Promise<ApiResponse<PlayerDashboard>> {
  return getPlayerDashboardApi(request);
}

export async function getAdvancedPlayerAnalytics(): Promise<ApiResponse<AdvancedPlayerAnalytics>> {
  return getAdvancedPlayerAnalyticsApi(request);
}

export async function getPlayerDetails(id: string | number): Promise<ApiResponse<PlayerDetail>> {
  return getPlayerDetailsApi(request, id);
}

export async function getPlayerAnalytics(
  id: string | number
): Promise<ApiResponse<PlayerAnalyticsData>> {
  return getPlayerAnalyticsApi(request, id);
}

export async function getMatches(
  params: GetMatchesParams = {},
): Promise<ApiResponse<MatchesPagedResponse>> {
  return getMatchesApi(request, params);
}

export async function getMatchDashboard(): Promise<ApiResponse<MatchHubDashboard>> {
  return getMatchDashboardApi(request);
}

export async function getMatchDetails(
  id: string | number,
): Promise<ApiResponse<MatchDetail>> {
  return getMatchDetailsApi(request, id);
}

/** Alias для деталей матчу. */
export async function getMatchById(
  id: string | number,
): Promise<ApiResponse<MatchDetail>> {
  return getMatchDetails(id);
}

export async function getMatchAnalytics(): Promise<ApiResponse<MatchAnalyticsData>> {
  return getMatchAnalyticsApi(request);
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
  return getTournamentDashboardApi(request);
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
  getPlayerProfile,
  getPlayerStatsSummary,
  getPlayerTrends,
  getPlayerHeroPool,
  getPlayerRadar,
  getPlayerMatches,
  getPlayerTeamCompare,
};


async function getPlayerProfile(
  playerId: number
): Promise<ApiResponse<PlayerProfileResponse>> {
  return getPlayerProfileApi(request, playerId);
}

async function getPlayerStatsSummary(
  playerId: number
): Promise<ApiResponse<StatsSummaryResponse>> {
  return getPlayerStatsSummaryApi(request, playerId);
}

async function getPlayerTrends(
  playerId: number,
  limit = 30,
  heroId?: number,
  tournamentId?: number
): Promise<ApiResponse<PlayerTrendsResponse>> {
  return getPlayerTrendsApi(request, playerId, limit, heroId, tournamentId);
}

async function getPlayerHeroPool(
  playerId: number
): Promise<ApiResponse<HeroPoolResponse>> {
  return getPlayerHeroPoolApi(request, playerId);
}

async function getPlayerRadar(playerId: number): Promise<ApiResponse<RadarResponse>> {
  return getPlayerRadarApi(request, playerId);
}

async function getPlayerMatches(
  playerId: number,
  page = 1,
  perPage = 20,
  heroId?: number,
  tournamentId?: number,
  result = 'all'
): Promise<ApiResponse<PaginatedMatchesResponse>> {
  return getPlayerMatchesApi(request, playerId, page, perPage, heroId, tournamentId, result);
}

async function getPlayerTeamCompare(
  playerId: number
): Promise<ApiResponse<TeamCompareResponse>> {
  return getPlayerTeamCompareApi(request, playerId);
}
