import type { OracleTeam, TeamLookup } from '@/lib/api/models/teams';
import type {
  MlPredictSyncEvent,
  PredictionH2HRow,
  PredictionOracleData,
  PredictionResultDisplayTeams,
  PredictWinnerParams,
  TeamsComparisonSnapshot,
} from '@/lib/api/models/prediction';

type ApiResponseLike<T> = { success: boolean; data?: T; error?: string; httpStatus?: number };
type RequestLike = <T>(endpoint: string, options?: RequestInit) => Promise<ApiResponseLike<T>>;

export function teamLookupToOracleTeamApi(row: TeamLookup): OracleTeam {
  const name = row.name.trim() || 'Unknown';
  const words = name.split(/\s+/).filter(Boolean);
  const tag = words.length <= 1 ? words[0]?.slice(0, 5).toUpperCase() ?? 'TEAM' : words.map((w) => w[0]).join('').slice(0, 5).toUpperCase();
  return { id: String(row.id), externalId: row.externalId, name, tag, ...(row.logo ? { logo: row.logo } : {}), worldRank: 0 };
}

export function isNoActiveModelErrorMessageApi(message: string): boolean {
  return message.toLowerCase().includes('no active model');
}

function normalizeMlMetricPercentLocal(value: unknown): number {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return 0;
  if (n <= 1) return Math.round(n * 10000) / 100;
  return Math.round(n * 10) / 10;
}

function readRecord(obj: unknown): Record<string, unknown> {
  return obj && typeof obj === 'object' ? (obj as Record<string, unknown>) : {};
}

function parseOracleTeamFromPredictPayload(raw: unknown, fallbackExternalId: number): OracleTeam | null {
  const o = readRecord(raw);
  const id = Number(o.externalId ?? o.ExternalId ?? o.id ?? o.Id ?? fallbackExternalId) || fallbackExternalId;
  const name = String(o.name ?? o.Name ?? o.teamName ?? o.TeamName ?? o.team_name ?? '').trim() || 'Unknown';
  const logoRaw = String(o.logo ?? o.Logo ?? o.logoPath ?? o.LogoPath ?? '').trim();
  const rank = Number(o.rank ?? o.Rank ?? o.currentRank ?? o.CurrentRank ?? 0) || 0;
  const words = name.split(/\s+/).filter(Boolean);
  const tag = words.length <= 1 ? words[0]?.slice(0, 5).toUpperCase() ?? 'TEAM' : words.map((w) => w[0]).join('').slice(0, 5).toUpperCase();
  return { id: String(id), externalId: id, name, tag, ...(logoRaw ? { logo: logoRaw } : {}), worldRank: rank };
}

function parseH2HRows(raw: unknown): PredictionH2HRow[] {
  if (!Array.isArray(raw)) return [];
  return raw.reduce<PredictionH2HRow[]>((acc, row) => {
    const r = readRecord(row);
    const matchId = String(r.matchId ?? r.MatchId ?? '');
    const radiantName = String(r.radiantName ?? r.RadiantName ?? '').trim();
    const direName = String(r.direName ?? r.DireName ?? '').trim();
    const winner: 'Radiant' | 'Dire' = String(r.winner ?? r.Winner ?? '').trim().toLowerCase() === 'dire' ? 'Dire' : 'Radiant';
    const radiantLogo = String(r.radiantLogo ?? r.RadiantLogo ?? '').trim();
    const direLogo = String(r.direLogo ?? r.DireLogo ?? '').trim();
    if (!matchId && !radiantName && !direName) return acc;
    acc.push({ matchId: matchId || '?', radiantName: radiantName || 'Radiant', direName: direName || 'Dire', ...(radiantLogo ? { radiantLogo } : {}), ...(direLogo ? { direLogo } : {}), winner });
    return acc;
  }, []);
}

function parseH2HHistoryOpenDotaRows(raw: unknown, team1: OracleTeam, team2: OracleTeam): PredictionH2HRow[] {
  if (!Array.isArray(raw)) return [];
  const nameForId = (tid: number) => (tid === team1.externalId ? team1.name : tid === team2.externalId ? team2.name : tid ? `Team ${tid}` : '—');
  const out: PredictionH2HRow[] = [];
  for (const item of raw) {
    const r = readRecord(item);
    const mid = r.match_id ?? r.MatchId ?? r.matchId ?? r.Match_id;
    const rid = Number(r.radiant_team_id ?? r.RadiantTeamId ?? r.radiantTeamId ?? 0);
    const did = Number(r.dire_team_id ?? r.DireTeamId ?? r.direTeamId ?? 0);
    if (mid == null || !Number.isFinite(rid) || !Number.isFinite(did) || rid <= 0 || did <= 0) continue;
    const radiantWin = Number(r.radiant_win ?? r.RadiantWin ?? 0);
    out.push({ matchId: String(mid), radiantName: nameForId(rid), direName: nameForId(did), winner: radiantWin === 1 ? 'Radiant' : 'Dire', radiantTeamId: rid, direTeamId: did, radiantWin: radiantWin === 1 ? 1 : 0 });
  }
  return out;
}

function parseH2HCombined(raw: unknown, team1: OracleTeam, team2: OracleTeam): PredictionH2HRow[] {
  if (!Array.isArray(raw) || raw.length === 0) return [];
  const sample = readRecord(raw[0]);
  const hasIds = (sample.radiant_team_id != null || sample.RadiantTeamId != null) && (sample.dire_team_id != null || sample.DireTeamId != null);
  return hasIds ? parseH2HHistoryOpenDotaRows(raw, team1, team2) : parseH2HRows(raw);
}

function applyDisplayOntoParsedTeam(parsed: OracleTeam, slot: 'team1' | 'team2', displayTeams?: PredictionResultDisplayTeams): OracleTeam {
  const dTeam = displayTeams?.[slot];
  if (!dTeam) return parsed;
  const nameMissing = !parsed.name || parsed.name === 'Unknown';
  return { ...parsed, name: nameMissing ? dTeam.name : parsed.name, tag: nameMissing ? dTeam.tag : parsed.tag, logo: parsed.logo || dTeam.logo, worldRank: parsed.worldRank || dTeam.worldRank, wins: parsed.wins ?? dTeam.wins, losses: parsed.losses ?? dTeam.losses };
}

export function parsePredictionResultPayloadApi(
  data: unknown,
  fallbackTeam1ExternalId: number,
  fallbackTeam2ExternalId: number,
  displayTeams?: PredictionResultDisplayTeams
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
  const c1Raw = (d.chance1 ?? d.Chance1 ?? d.team1_win_chance ?? d.Team1_win_chance ?? d.team1WinChance ?? d.Team1WinChance) ?? (t1o.winChance ?? t1o.WinChance);
  const c2Raw = (d.chance2 ?? d.Chance2 ?? d.team2_win_chance ?? d.Team2_win_chance ?? d.team2WinChance ?? d.Team2WinChance) ?? (t2o.winChance ?? t2o.WinChance);
  let c1 = normalizeMlMetricPercentLocal(c1Raw != null && c1Raw !== '' ? c1Raw : 0);
  let c2 = normalizeMlMetricPercentLocal(c2Raw != null && c2Raw !== '' ? c2Raw : 0);
  if (c2Raw == null || c2Raw === '') c2 = Math.max(0, Math.min(100, 100 - c1));
  if (c1Raw == null || c1Raw === '') c1 = Math.max(0, Math.min(100, 100 - c2));
  const sum = c1 + c2;
  const p1 = sum > 0 ? (c1 / sum) * 100 : 50;
  const p2 = sum > 0 ? (c2 / sum) * 100 : 50;
  const modelRaw = d.modelUsed ?? d.ModelUsed ?? d.model ?? d.Model ?? d.model_used ?? d.Model_Used;
  const atRaw = d.predictedAt ?? d.PredictedAt ?? d.predicted_at;
  const h2hRaw = d.h2hHistory ?? d.H2hHistory ?? d.H2HHistory ?? d.h2h_history ?? d.h2h ?? d.H2H ?? d.h2H ?? d.H2H_History;
  return {
    team1,
    team2,
    team1WinProbability: Math.round(p1 * 10) / 10,
    team2WinProbability: Math.round(p2 * 10) / 10,
    confidence: Math.round(Math.max(p1, p2) * 10) / 10,
    ...(typeof modelRaw === 'string' ? { model: modelRaw } : {}),
    ...(typeof atRaw === 'string' && atRaw.trim() ? { predictedAt: atRaw } : {}),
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
    const totalGames = totalFromApi > 0 ? totalFromApi : wins + losses > 0 ? wins + losses : 0;
    let winRate = Number(o.winRate ?? o.WinRate);
    if (!Number.isFinite(winRate)) winRate = wins + losses > 0 ? (wins / (wins + losses)) * 100 : 0;
    if (winRate > 0 && winRate <= 1) winRate = winRate * 100;
    const logoPathRaw = String(o.logoPath ?? o.LogoPath ?? o.logoUrl ?? o.LogoUrl ?? o.logo ?? o.Logo ?? '').trim();
    return { name, acronym: String(o.acronym ?? o.Acronym ?? '').trim() || '—', rank: Number(o.currentRank ?? o.CurrentRank ?? o.rank ?? o.Rank ?? 0) || 0, wins, losses, totalGames, winRate: Math.round(winRate * 10) / 10, ...(logoPathRaw ? { logoPath: logoPathRaw } : {}) };
  };
  const a = pickSide(t1);
  const b = pickSide(t2);
  if (a.name === '—' && b.name === '—') return null;
  return { team1: a, team2: b };
}

export function parseMlPredictSyncEventApi(raw: unknown): MlPredictSyncEvent | null {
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
  const syncType = String(r.syncType ?? r.SyncType ?? '').replace(/\s+/g, '').toLowerCase();
  if (syncType !== 'mlpredict') return null;
  return { status: String(r.status ?? r.Status ?? ''), progress: Math.min(100, Math.max(0, Number(r.progress ?? r.Progress ?? 0) || 0)), result: r.result ?? r.Result };
}

export function isMlPredictFailureStatusApi(status: string, hasResult: boolean): boolean {
  if (hasResult) return false;
  const s = String(status);
  return /^❌/u.test(s) || s.trim() === '❌' || /no active model/i.test(s) || /train a model first/i.test(s);
}

export function extractMlPredictResultFromSyncPayloadApi(raw: unknown): unknown | null {
  const ev = parseMlPredictSyncEventApi(raw);
  return ev?.result ?? null;
}

export async function predictWinnerApi(
  request: RequestLike,
  params: PredictWinnerParams
): Promise<ApiResponseLike<PredictionOracleData>> {
  const res = await request<unknown>('/prediction/predict', {
    method: 'POST',
    body: JSON.stringify({ team1ExternalId: params.team1ExternalId, team2ExternalId: params.team2ExternalId }),
  });
  if (!res.success) return res as ApiResponseLike<PredictionOracleData>;
  if (res.httpStatus === 202) return { success: true, httpStatus: 202 };
  const parsed = parsePredictionResultPayloadApi(res.data, params.team1ExternalId, params.team2ExternalId);
  if (!parsed) return { success: false, error: 'Could not parse prediction response from the server.', httpStatus: res.httpStatus };
  return { success: true, data: parsed, httpStatus: res.httpStatus };
}

export async function getTeamsComparisonApi(
  request: RequestLike,
  t1ExternalId: number,
  t2ExternalId: number
): Promise<ApiResponseLike<TeamsComparisonSnapshot>> {
  const query = new URLSearchParams({ t1Id: String(t1ExternalId), t2Id: String(t2ExternalId) }).toString();
  let res = await request<unknown>(`/prediction/compare-teams?${query}`, { method: 'GET' });
  if (!res.success && res.httpStatus === 404) {
    res = await request<unknown>(`/Prediction/compare-teams?${query}`, { method: 'GET' });
  }
  if (!res.success) {
    const q2 = new URLSearchParams({ t1ExtId: String(t1ExternalId), t2ExtId: String(t2ExternalId) });
    res = await request<unknown>(`/prediction/compare-teams?${q2.toString()}`, { method: 'GET' });
  }
  if (!res.success) return res as ApiResponseLike<TeamsComparisonSnapshot>;
  const parsed = parseTeamsComparisonPayload(res.data);
  if (!parsed) return { success: false, error: 'Could not parse teams comparison from the server.', httpStatus: res.httpStatus };
  return { success: true, data: parsed, httpStatus: res.httpStatus };
}
