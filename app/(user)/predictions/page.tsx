'use client';

import * as signalR from '@microsoft/signalr';
import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  History,
  Loader2,
  Brain,
  RotateCcw,
  AlertCircle,
  Swords,
} from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { OracleTeamField } from '@/components/oracle/oracle-team-field';
import { OracleTeamAvatar } from '@/components/oracle/oracle-team-avatar';
import { OracleH2HBlock } from '@/components/oracle/oracle-h2h-block';
import {
  getTeamLookup,
  teamLookupToOracleTeam,
  predictWinner,
  getTeamsComparison,
  isNoActiveModelErrorMessage,
  parsePredictionResultPayload,
  parseMlPredictSyncEvent,
  isMlPredictFailureStatus,
  getDashboardSummary,
  type OracleTeam,
  type PredictionOracleData,
  type TeamsComparisonSnapshot,
} from '@/lib/api-service';

const DEFAULT_SYNC_HUB_URL = 'http://localhost:5082/syncHub';
const PREDICT_SIGNALR_TIMEOUT_MS = 120_000;
const PRED_HISTORY_KEY = 'oracleHistory';
const PRED_HISTORY_KEY_LEGACY = 'dota-ml-prediction-history-v1';
const MAX_HISTORY = 10;

type PredictionState = 'idle' | 'loading' | 'ready' | 'error';
type PredictionHistoryRow = {
  id: string;
  at: string;
  team1: string;
  team2: string;
  p1: number;
  p2: number;
  confidence?: number;
  model?: string;
};

function readPredictionHistory(): PredictionHistoryRow[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw =
      sessionStorage.getItem(PRED_HISTORY_KEY) ??
      sessionStorage.getItem(PRED_HISTORY_KEY_LEGACY);
    if (!raw) return [];
    const p = JSON.parse(raw) as unknown;
    if (!Array.isArray(p)) return [];
    return p.map((row) => {
      const o = row as Record<string, unknown>;
      if (o.team1Name != null && o.team1Chance != null) {
        return {
          id: String(o.id ?? `${o.time}`),
          at: String(o.time),
          team1: String(o.team1Name),
          team2: String(o.team2Name),
          p1: Number(o.team1Chance) / 100,
          p2: Number(o.team2Chance) / 100,
          confidence: Number(o.confidence) / 100,
          model: o.modelUsed != null ? String(o.modelUsed) : undefined,
        } as PredictionHistoryRow;
      }
      return row as PredictionHistoryRow;
    });
  } catch {
    return [];
  }
}

function writePredictionHistory(rows: PredictionHistoryRow[]) {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(PRED_HISTORY_KEY, JSON.stringify(rows.slice(0, MAX_HISTORY)));
  } catch {
    /* ignore */
  }
}

function displayPct(n: number) {
  if (n <= 1.01) return n * 100;
  return n;
}

function mergeComparisonSideIntoOracleTeam(
  base: OracleTeam,
  row: TeamsComparisonSnapshot['team1'],
): OracleTeam {
  return {
    ...base,
    name: row.name && row.name !== '—' ? row.name : base.name,
    tag: row.acronym && row.acronym !== '—' ? row.acronym : base.tag,
    worldRank: row.rank > 0 ? row.rank : base.worldRank,
    wins: row.wins,
    losses: row.losses,
    ...(row.logoPath ? { logo: row.logoPath } : {}),
  };
}

function probColor(percent: number) {
  if (percent >= 60) return 'text-emerald-400';
  if (percent >= 40) return 'text-amber-400';
  return 'text-rose-400';
}

export default function PredictionsPage() {
  const [teams, setTeams] = useState<OracleTeam[]>([]);
  const [teamsLoadError, setTeamsLoadError] = useState<string | null>(null);
  const [teamsLoading, setTeamsLoading] = useState(true);

  const [team1, setTeam1] = useState<OracleTeam | null>(null);
  const [team2, setTeam2] = useState<OracleTeam | null>(null);
  const [comparison, setComparison] = useState<TeamsComparisonSnapshot | null>(null);
  const [comparisonLoading, setComparisonLoading] = useState(false);

  const [predictState, setPredictState] = useState<PredictionState>('idle');
  const [predictProgress, setPredictProgress] = useState(0);
  const [statusText, setStatusText] = useState('');

  const [predictionResult, setPredictionResult] = useState<PredictionOracleData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [predHistory, setPredHistory] = useState<PredictionHistoryRow[]>([]);
  const [datasetSizeHint, setDatasetSizeHint] = useState<number | null>(null);

  const lastHistorySig = useRef<string | null>(null);
  const awaitingHubRef = useRef(false);
  const [pendSync, setPendSync] = useState(false);
  const pendingPairRef = useRef<{ t1: number; t2: number } | null>(null);
  const comparisonRef = useRef<TeamsComparisonSnapshot | null>(null);
  const latestTeamsRef = useRef<{ t1: OracleTeam | null; t2: OracleTeam | null }>({
    t1: null,
    t2: null,
  });

  const hubUrl =
    process.env.NEXT_PUBLIC_SIGNALR_HUB_URL?.replace(/\/$/, '') || DEFAULT_SYNC_HUB_URL;

  useEffect(() => {
    setPredHistory(readPredictionHistory());
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const res = await getDashboardSummary();
        if (res.success && res.data) {
          const d = res.data.ai?.activeModel?.datasetSize;
          if (d != null && d > 0) setDatasetSizeHint(d);
        }
      } catch {
        /* 403 or network — banner shows … */
      }
    })();
  }, []);

  useEffect(() => {
    if (!predictionResult) return;
    const t1c = displayPct(predictionResult.team1WinProbability);
    const t2c = displayPct(predictionResult.team2WinProbability);
    const conf = Math.max(t1c, t2c);
    const sig = JSON.stringify({
      t1: predictionResult.team1.name,
      t2: predictionResult.team2.name,
      w1: Math.round(t1c * 100) / 100,
      c: conf,
    });
    if (lastHistorySig.current === sig) return;
    lastHistorySig.current = sig;
    const row: PredictionHistoryRow = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      at: predictionResult.predictedAt ?? new Date().toISOString(),
      team1: predictionResult.team1.name,
      team2: predictionResult.team2.name,
      p1: t1c / 100,
      p2: t2c / 100,
      confidence: conf,
      model: predictionResult.model,
    };
    setPredHistory((prev) => {
      const next = [row, ...prev].slice(0, MAX_HISTORY);
      writePredictionHistory(next);
      return next;
    });
  }, [predictionResult]);

  useEffect(() => {
    comparisonRef.current = comparison;
  }, [comparison]);

  const enrichedTeam1 = useMemo((): OracleTeam | null => {
    if (!team1) return null;
    if (!comparison) return team1;
    return mergeComparisonSideIntoOracleTeam(team1, comparison.team1);
  }, [team1, comparison]);

  const enrichedTeam2 = useMemo((): OracleTeam | null => {
    if (!team2) return null;
    if (!comparison) return team2;
    return mergeComparisonSideIntoOracleTeam(team2, comparison.team2);
  }, [team2, comparison]);

  useEffect(() => {
    latestTeamsRef.current = {
      t1: enrichedTeam1 ?? team1,
      t2: enrichedTeam2 ?? team2,
    };
  }, [enrichedTeam1, enrichedTeam2, team1, team2]);

  useEffect(() => {
    const connection = new signalR.HubConnectionBuilder()
      .withUrl(hubUrl, {
        accessTokenFactory: () =>
          typeof window === 'undefined' ? '' : localStorage.getItem('auth_token') ?? '',
      })
      .withAutomaticReconnect()
      .build();

    connection.on('ReceiveSyncUpdate', (payload: unknown) => {
      const ev = parseMlPredictSyncEvent(payload);
      if (!ev) return;
      if (!awaitingHubRef.current) return;

      setStatusText(ev.status);
      setPredictProgress(ev.progress);

      const hasResult = ev.result != null && typeof ev.result === 'object' && !Array.isArray(ev.result);
      if (hasResult) {
        const ids = pendingPairRef.current;
        if (!ids) return;
        const ctx = latestTeamsRef.current;
        const parsed = parsePredictionResultPayload(
          ev.result,
          ids.t1,
          ids.t2,
          ctx.t1 && ctx.t2 ? { team1: ctx.t1, team2: ctx.t2 } : undefined,
        );
        if (!parsed) {
          console.warn('[Oracle] MLPredict result parse failed', ev.result);
          awaitingHubRef.current = false;
          setPendSync(false);
          pendingPairRef.current = null;
          setError(
            'Could not parse prediction (expected team1/team2 with winChance, h2hHistory, modelUsed).',
          );
          setPredictState('error');
          return;
        }
        pendingPairRef.current = null;
        awaitingHubRef.current = false;
        setPendSync(false);
        const snap = comparisonRef.current;
        const merged: PredictionOracleData = snap
          ? {
              ...parsed,
              team1: mergeComparisonSideIntoOracleTeam(parsed.team1, snap.team1),
              team2: mergeComparisonSideIntoOracleTeam(parsed.team2, snap.team2),
            }
          : parsed;
        setPredictionResult(merged);
        setPredictState('ready');
        setError(null);
        return;
      }

      if (ev.progress === 0 && !hasResult) {
        const msg = String(ev.status ?? '')
          .replace(/^❌\s*/u, '')
          .replace(/^❌/u, '')
          .trim();
        if (msg) {
          awaitingHubRef.current = false;
          setPendSync(false);
          pendingPairRef.current = null;
          setError(msg || 'Oracle error');
          setPredictState('error');
        }
        return;
      }

      if (isMlPredictFailureStatus(ev.status, false)) {
        awaitingHubRef.current = false;
        setPendSync(false);
        pendingPairRef.current = null;
        setError(ev.status.replace(/^❌\s*/u, '').trim() || 'Oracle unavailable');
        setPredictState('error');
        return;
      }
      setPredictState('loading');
    });

    connection.start().catch((err) => {
      console.error('SignalR (syncHub / MLPredict):', err);
    });

    return () => {
      void connection.stop();
    };
  }, [hubUrl]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setTeamsLoading(true);
      setTeamsLoadError(null);
      const res = await getTeamLookup();
      if (cancelled) return;
      if (!res.success || !res.data) {
        setTeamsLoadError(res.error ?? 'Could not load teams.');
        setTeams([]);
      } else {
        setTeams(res.data.map(teamLookupToOracleTeam));
      }
      setTeamsLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!team1 || !team2) {
      setComparison(null);
      return;
    }
    let cancelled = false;
    (async () => {
      setComparisonLoading(true);
      const res = await getTeamsComparison(team1.externalId, team2.externalId);
      if (cancelled) return;
      if (res.success && res.data) {
        setComparison(res.data);
      } else {
        setComparison(null);
      }
      setComparisonLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [team1?.externalId, team2?.externalId]);

  useEffect(() => {
    if (predictState !== 'loading' || !pendSync) return;
    const t = window.setTimeout(() => {
      if (!awaitingHubRef.current) return;
      awaitingHubRef.current = false;
      setPendSync(false);
      pendingPairRef.current = null;
      setError(
        'No prediction result received via SignalR in time. Check that syncHub is reachable and the backend pushes MLPredict.',
      );
      setPredictState('error');
    }, PREDICT_SIGNALR_TIMEOUT_MS);
    return () => window.clearTimeout(t);
  }, [predictState, pendSync]);

  const canPredict =
    !!team1 &&
    !!team2 &&
    team1.externalId !== team2.externalId &&
    !teamsLoading &&
    teams.length > 0;

  const isPredicting = predictState === 'loading';

  const handleInvokePrediction = useCallback(async () => {
    if (!team1 || !team2) return;

    lastHistorySig.current = null;
    setPredictState('loading');
    setPredictProgress(0);
    setStatusText('Надсилаємо запит…');
    setPredictionResult(null);
    setError(null);
    awaitingHubRef.current = false;
    setPendSync(false);
    pendingPairRef.current = null;

    const res = await predictWinner({
      team1ExternalId: team1.externalId,
      team2ExternalId: team2.externalId,
    });

    if (!res.success) {
      setError(res.error ?? 'Prediction request failed.');
      setPredictState('error');
      return;
    }

    if (res.httpStatus === 202) {
      awaitingHubRef.current = true;
      setPendSync(true);
      pendingPairRef.current = { t1: team1.externalId, t2: team2.externalId };
      return;
    }

    if (res.data) {
      const snap = comparisonRef.current;
      const merged: PredictionOracleData = snap
        ? {
            ...res.data,
            team1: mergeComparisonSideIntoOracleTeam(res.data.team1, snap.team1),
            team2: mergeComparisonSideIntoOracleTeam(res.data.team2, snap.team2),
          }
        : res.data;
      setPredictionResult(merged);
      setPredictState('ready');
      return;
    }

    setError('Unexpected response from prediction API.');
    setPredictState('error');
  }, [team1, team2]);

  const handleReset = () => {
    lastHistorySig.current = null;
    setTeam1(null);
    setTeam2(null);
    setPredictionResult(null);
    setError(null);
    setComparison(null);
    setPredictState('idle');
    setPredictProgress(0);
    setStatusText('');
    awaitingHubRef.current = false;
    setPendSync(false);
    pendingPairRef.current = null;
  };

  const errRetry = () => {
    setPredictState('idle');
    setError(null);
  };

  const displayTeam1 = predictionResult?.team1 ?? enrichedTeam1 ?? team1;
  const displayTeam2 = predictionResult?.team2 ?? enrichedTeam2 ?? team2;

  const c1p =
    predictionResult
      ? displayPct(predictionResult.team1WinProbability)
      : team1 && team2
        ? 0
        : 0;
  const c2p = predictionResult ? displayPct(predictionResult.team2WinProbability) : 0;

  const evenMatch = predictionResult ? Math.abs(c1p - c2p) < 0.05 : false;
  const t1Favored = predictionResult ? c1p > c2p && !evenMatch : false;
  const bar1Width =
    predictionResult && c1p + c2p > 0
      ? (c1p / (c1p + c2p)) * 100
      : c1p > 0
        ? c1p
        : 0;

  return (
    <div className="min-h-[50vh] space-y-6 text-slate-100" style={{ background: 'transparent' }}>
      <div
        className="relative overflow-hidden rounded-xl border border-slate-700 bg-slate-800/50 p-8
                   text-center backdrop-blur-sm"
      >
        <div
          className="absolute inset-0"
          style={{
            background: 'radial-gradient(ellipse at center, rgba(168,85,247,0.08) 0%, transparent 70%)',
          }}
        />
        <div
          className="relative mx-auto mb-4 inline-flex h-20 w-20 items-center justify-center rounded-full
                     border border-[#a855f7]/30 bg-[#a855f7]/10
                     shadow-[0_0_30px_rgba(168,85,247,0.4)]"
        >
          <Sparkles className="h-10 w-10 animate-pulse text-[#a855f7]" />
        </div>
        <h1 className="relative mb-2 text-4xl font-bold text-white">
          The <span className="text-[#a855f7]">Oracle</span>
        </h1>
        <p className="relative mx-auto max-w-md text-sm text-slate-400">
          AI-powered match outcome predictor · Random Forest ML model · Trained on{' '}
          {datasetSizeHint != null ? (
            <>
              {datasetSizeHint.toLocaleString()} matches
            </>
          ) : (
            '… (dataset size from dashboard if available)'
          )}
        </p>
      </div>

      {teamsLoadError && (
        <div className="rounded-lg border border-rose-500/20 bg-rose-500/5 px-4 py-3 text-sm text-rose-300">
          {teamsLoadError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <OracleTeamField
          label="Team 1"
          teams={teams}
          selected={enrichedTeam1 ?? team1}
          onSelect={setTeam1}
          disabledExternalId={team2?.externalId}
        />
        <OracleTeamField
          label="Team 2"
          teams={teams}
          selected={enrichedTeam2 ?? team2}
          onSelect={setTeam2}
          disabledExternalId={team1?.externalId}
        />
      </div>

      {team1 && team2 && team1.externalId === team2.externalId && (
        <p className="text-center text-sm text-rose-400">Select two different teams</p>
      )}

      {comparison && displayTeam1 && displayTeam2 && !comparisonLoading && (
        <div
          className="mb-2 rounded-xl border border-slate-700 bg-slate-800/50 p-5
                     hover:border-[#a855f7]/30 hover:shadow-[0_0_20px_rgba(168,85,247,0.1)]"
        >
          <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-3">
            <div className="text-center">
              <div className="mb-2 flex justify-center">
                <OracleTeamAvatar
                  logo={comparison.team1.logoPath}
                  name={comparison.team1.name}
                  size={52}
                  className="mx-auto"
                />
              </div>
              <div className="font-bold text-white">{comparison.team1.name}</div>
              <div className="mb-2 text-xs text-slate-500">#{comparison.team1.rank} Rank</div>
              <div className="mx-auto grid max-w-[180px] grid-cols-2 gap-2 text-center">
                <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-2">
                  <div className="font-mono font-bold text-emerald-400">{comparison.team1.wins}</div>
                  <div className="text-xs text-slate-600">W</div>
                </div>
                <div className="rounded-lg border border-rose-500/20 bg-rose-500/10 p-2">
                  <div className="font-mono font-bold text-rose-400">{comparison.team1.losses}</div>
                  <div className="text-xs text-slate-600">L</div>
                </div>
              </div>
              <div
                className={`mt-2 text-lg font-mono font-bold ${
                  comparison.team1.winRate >= 55
                    ? 'text-emerald-400'
                    : comparison.team1.winRate >= 45
                      ? 'text-[#00d4ff]'
                      : 'text-rose-400'
                }`}
              >
                {comparison.team1.winRate}% WR
              </div>
            </div>
            <div className="text-center">
              <div className="mb-2 text-3xl font-bold text-slate-600">VS</div>
              <div className="text-xs text-slate-500">
                {comparison.team1.totalGames + comparison.team2.totalGames} total games
              </div>
            </div>
            <div className="text-center">
              <div className="mb-2 flex justify-center">
                <OracleTeamAvatar
                  logo={comparison.team2.logoPath}
                  name={comparison.team2.name}
                  size={52}
                />
              </div>
              <div className="font-bold text-white">{comparison.team2.name}</div>
              <div className="mb-2 text-xs text-slate-500">#{comparison.team2.rank} Rank</div>
              <div className="mx-auto grid max-w-[180px] grid-cols-2 gap-2 text-center">
                <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-2">
                  <div className="font-mono font-bold text-emerald-400">{comparison.team2.wins}</div>
                  <div className="text-xs text-slate-600">W</div>
                </div>
                <div className="rounded-lg border border-rose-500/20 bg-rose-500/10 p-2">
                  <div className="font-mono font-bold text-rose-400">{comparison.team2.losses}</div>
                  <div className="text-xs text-slate-600">L</div>
                </div>
              </div>
              <div
                className={`mt-2 text-lg font-mono font-bold ${
                  comparison.team2.winRate >= 55
                    ? 'text-emerald-400'
                    : comparison.team2.winRate >= 45
                      ? 'text-[#00d4ff]'
                      : 'text-rose-400'
                }`}
              >
                {comparison.team2.winRate}% WR
              </div>
            </div>
          </div>
          <div className="mt-5">
            <div className="mb-1 flex justify-between text-xs text-slate-500">
              <span>{comparison.team1.winRate}% WR</span>
              <span>Win rate comparison</span>
              <span>{comparison.team2.winRate}% WR</span>
            </div>
            <div className="flex h-2 overflow-hidden rounded-full bg-slate-700">
              <div
                className="bg-gradient-to-r from-[#10b981] to-[#059669] transition-all duration-700"
                style={{
                  width: `${
                    (() => {
                      const a = comparison.team1.winRate;
                      const b = comparison.team2.winRate;
                      if (a + b <= 0) return 50;
                      return (a / (a + b)) * 100;
                    })()
                  }%`,
                }}
              />
              <div className="h-full min-w-0 flex-1 bg-gradient-to-l from-rose-600 to-rose-500" />
            </div>
          </div>
        </div>
      )}

      {comparisonLoading && team1 && team2 && (
        <p className="text-center text-sm text-slate-500">Loading comparison…</p>
      )}

      <button
        type="button"
        disabled={!canPredict || isPredicting}
        onClick={() => void handleInvokePrediction()}
        className={[
          'w-full flex items-center justify-center gap-3 rounded-xl py-4 text-lg font-bold transition-all duration-300',
          !canPredict
            ? 'cursor-not-allowed bg-slate-700 text-slate-500'
            : isPredicting
              ? 'cursor-wait border border-[#a855f7]/40 bg-[#a855f7]/20 text-[#a855f7]'
              : 'cursor-pointer bg-gradient-to-r from-[#a855f7] to-[#7c3aed] text-white hover:scale-[1.01] hover:shadow-[0_0_30px_rgba(168,85,247,0.4)]',
        ].join(' ')}
      >
        {isPredicting ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin" />
            Consulting the Oracle…
          </>
        ) : (
          <>
            <Sparkles className="h-5 w-5" />
            Ask the Oracle
          </>
        )}
      </button>

      {predictState === 'loading' && isPredicting && (
        <div
          className="rounded-xl border border-[#a855f7]/30 bg-slate-800/50 p-8 text-center
                     shadow-[0_0_20px_rgba(168,85,247,0.1)]"
        >
          <div
            className="mx-auto mb-4 flex h-20 w-20 animate-pulse items-center justify-center rounded-full
                       border border-[#a855f7]/30 bg-[#a855f7]/10
                       shadow-[0_0_30px_rgba(168,85,247,0.3)]"
          >
            <Sparkles className="h-10 w-10 text-[#a855f7]" />
          </div>
          <p className="mb-4 text-sm text-slate-400">
            {statusText || 'Оракул обробляє запит…'}
          </p>
          <div className="mx-auto h-1.5 max-w-xs overflow-hidden rounded-full bg-slate-700">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#a855f7] to-[#7c3aed] transition-all
                         duration-500"
              style={{ width: `${Math.max(predictProgress, 2)}%` }}
            />
          </div>
          <div className="mt-2 font-mono text-sm text-[#a855f7]">{predictProgress}%</div>
        </div>
      )}

      {predictState === 'error' && error && (
        <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-6 text-center">
          <AlertCircle className="mx-auto mb-2 h-8 w-8 text-rose-400" />
          <p className="mb-1 font-medium text-rose-300">Oracle unavailable</p>
          <p className="text-sm text-slate-500">{error}</p>
          {isNoActiveModelErrorMessage(error) && (
            <p className="mt-2 text-slate-300">
              Train or activate:{' '}
              <Link href="/admin/ml" className="text-[#00d4ff] hover:underline">
                ML admin
              </Link>
            </p>
          )}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={errRetry} className="text-[#00d4ff]">
              Try again
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={handleReset} className="text-slate-500">
              <RotateCcw className="mr-1 h-4 w-4" />
              Reset
            </Button>
          </div>
        </div>
      )}

      <AnimatePresence mode="wait">
        {predictState === 'ready' && predictionResult && displayTeam1 && displayTeam2 && (
          <motion.div
            key="res"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
            className="overflow-hidden rounded-xl border border-slate-700 bg-slate-800/50"
          >
            <div className="flex items-center justify-between border-b border-slate-700 px-6 py-4">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#a855f7]" />
                <span className="font-bold text-white">Oracle Prediction</span>
              </div>
              {predictionResult.predictedAt && (
                <span className="text-xs text-slate-500">
                  {new Date(predictionResult.predictedAt).toLocaleTimeString()}
                </span>
              )}
            </div>
            <div className="p-6">
              <div className="mb-6 grid grid-cols-1 items-center gap-4 sm:grid-cols-3">
                <div className="text-center">
                  <div className="mb-2 flex justify-center">
                    <OracleTeamAvatar
                      logo={displayTeam1.logo}
                      name={displayTeam1.name}
                      size={56}
                    />
                  </div>
                  <div className="mb-1 text-sm font-bold text-white">{displayTeam1.name}</div>
                  <div
                    className={[
                      'text-4xl font-mono font-bold drop-shadow-[0_0_10px_rgba(0,0,0,0.4)]',
                      probColor(c1p),
                    ].join(' ')}
                  >
                    {c1p.toFixed(1)}%
                  </div>
                  <div className="mt-1 text-xs text-slate-500">win probability</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-slate-600">VS</div>
                  {predictionResult && (
                    <div
                      className={[
                        'mt-2 inline-flex max-w-full items-center justify-center rounded-full border px-3 py-1 text-center text-xs font-medium',
                        evenMatch
                          ? 'border-slate-600/50 bg-slate-800/50 text-slate-400'
                          : t1Favored
                            ? 'border-emerald-500/30 bg-emerald-500/20 text-emerald-400'
                            : 'border-rose-500/30 bg-rose-500/20 text-rose-400',
                      ].join(' ')}
                    >
                      {evenMatch
                        ? 'Even match'
                        : t1Favored
                          ? `${displayTeam1.name} favored`
                          : `${displayTeam2.name} favored`}
                    </div>
                  )}
                </div>
                <div className="text-center">
                  <div className="mb-2 flex justify-center">
                    <OracleTeamAvatar
                      logo={displayTeam2.logo}
                      name={displayTeam2.name}
                      size={56}
                    />
                  </div>
                  <div className="mb-1 text-sm font-bold text-white">{displayTeam2.name}</div>
                  <div
                    className={[
                      'text-4xl font-mono font-bold',
                      probColor(c2p),
                    ].join(' ')}
                  >
                    {c2p.toFixed(1)}%
                  </div>
                  <div className="mt-1 text-xs text-slate-500">win probability</div>
                </div>
              </div>
              <div className="mb-2 flex justify-between text-xs text-slate-500">
                <span className="truncate pr-1">{displayTeam1.name}</span>
                <span className="truncate pl-1 text-right">{displayTeam2.name}</span>
              </div>
              <div className="flex h-4 overflow-hidden rounded-full bg-slate-700">
                <div
                  className={[
                    'h-full rounded-l-full transition-all duration-1000',
                    c1p >= 60
                      ? 'bg-gradient-to-r from-[#10b981] to-[#059669]'
                      : c1p >= 40
                        ? 'bg-gradient-to-r from-[#fbbf24] to-[#f59e0b]'
                        : 'bg-gradient-to-r from-[#ef4444] to-[#dc2626]',
                  ].join(' ')}
                  style={{ width: `${bar1Width || 0}%` }}
                />
                <div className="h-full min-w-0 flex-1 bg-gradient-to-l from-slate-600 to-slate-500" />
              </div>
              {predictionResult.model && (
                <div className="mt-4 flex items-center justify-center gap-2 text-xs text-slate-600">
                  <Brain className="h-3.5 w-3.5" />
                  <span>Model: {predictionResult.model}</span>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {predictState === 'ready' && predictionResult && displayTeam1 && displayTeam2 && (
        predictionResult.h2h.length > 0 ?
          <OracleH2HBlock
            team1={displayTeam1}
            team2={displayTeam2}
            matches={predictionResult.h2h}
          />
        : <div
            className="rounded-xl border border-slate-700/50 border-t-slate-700/50 bg-slate-800/30 px-6 py-5"
          >
            <div className="mb-2 flex items-center gap-2">
              <Swords className="h-4 w-4 text-slate-600" />
              <span className="text-sm font-medium text-slate-500">Head-to-Head History</span>
            </div>
            <p className="text-sm text-slate-600">
              No previous matches between these teams in the database.
            </p>
          </div>
      )}

      {predictState === 'ready' && (team1 || team2) && (
        <div className="flex justify-center">
          <Button
            type="button"
            variant="outline"
            onClick={handleReset}
            className="border-slate-600 text-slate-300"
          >
            <RotateCcw className="mr-2 h-4 w-4" />
            Reset
          </Button>
        </div>
      )}

      <Card className="border-slate-700 bg-slate-800/40">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-white">
            <History className="h-5 w-5 text-slate-400" />
            Останні прогнози
          </CardTitle>
          <CardDescription className="text-slate-500">
            Локальна історія (sessionStorage).
          </CardDescription>
        </CardHeader>
        <CardContent>
          {predHistory.length === 0 ? (
            <p className="text-sm text-slate-500">Ще немає збережених прогнозів.</p>
          ) : (
            <div className="overflow-x-auto rounded-md border border-slate-700/50">
              <Table>
                <TableHeader>
                  <TableRow className="border-slate-700">
                    <TableHead className="w-[150px] text-slate-400">Час</TableHead>
                    <TableHead className="text-slate-400">Команда 1</TableHead>
                    <TableHead className="text-slate-400">Команда 2</TableHead>
                    <TableHead className="text-right text-slate-400">% 1</TableHead>
                    <TableHead className="text-right text-slate-400">% 2</TableHead>
                    <TableHead className="text-right text-slate-400">Conf</TableHead>
                    <TableHead className="text-slate-400">Модель</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {predHistory.map((h) => (
                    <TableRow key={h.id} className="border-slate-800">
                      <TableCell className="whitespace-nowrap text-xs text-slate-500">
                        {new Date(h.at).toLocaleString()}
                      </TableCell>
                      <TableCell className="font-medium text-slate-200">{h.team1}</TableCell>
                      <TableCell className="font-medium text-slate-200">{h.team2}</TableCell>
                      <TableCell className="text-right font-mono text-slate-300">
                        {displayPct(h.p1).toFixed(1)}%
                      </TableCell>
                      <TableCell className="text-right font-mono text-slate-300">
                        {displayPct(h.p2).toFixed(1)}%
                      </TableCell>
                      <TableCell className="text-right text-slate-500">
                        {h.confidence != null ? `${displayPct(h.confidence).toFixed(0)}%` : '—'}
                      </TableCell>
                      <TableCell className="max-w-[120px] truncate text-xs text-slate-500">
                        {h.model ?? '—'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
