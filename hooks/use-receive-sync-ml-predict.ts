'use client';

import * as signalR from '@microsoft/signalr';
import { useCallback, useEffect, useRef } from 'react';
import {
  extractMlPredictResultFromSyncPayload,
  parsePredictionResultPayload,
  type PredictionOracleData,
  type PredictionResultDisplayTeams,
} from '@/lib/api-service';

const DEFAULT_HUB_URL = 'http://localhost:5082/syncHub';

export type MlPredictPendingPair = { t1: number; t2: number };

/**
 * Підключення до syncHub і обробка ReceiveSyncUpdate для syncType === MLPredict.
 * Перед викликом POST /prediction/predict (202) викличте setMlPredictPendingPair({ t1, t2 }).
 */
export function useReceiveSyncMlPredict(
  onMlPredictResult: (data: PredictionOracleData) => void,
  getDisplayTeams?: () => PredictionResultDisplayTeams | undefined,
) {
  const cbRef = useRef(onMlPredictResult);
  cbRef.current = onMlPredictResult;
  const pendingRef = useRef<MlPredictPendingPair | null>(null);
  const getDisplayRef = useRef(getDisplayTeams);
  getDisplayRef.current = getDisplayTeams;

  const setMlPredictPendingPair = useCallback((pair: MlPredictPendingPair | null) => {
    pendingRef.current = pair;
  }, []);

  const hubUrl =
    (typeof process !== 'undefined' &&
      process.env.NEXT_PUBLIC_SIGNALR_HUB_URL?.replace(/\/$/, '')) ||
    DEFAULT_HUB_URL;

  useEffect(() => {
    const connection = new signalR.HubConnectionBuilder()
      .withUrl(hubUrl)
      .withAutomaticReconnect()
      .build();

    connection.on('ReceiveSyncUpdate', (payload: unknown) => {
      const rawResult = extractMlPredictResultFromSyncPayload(payload);
      if (rawResult == null) return;
      const ids = pendingRef.current;
      if (!ids) return;
      const display = getDisplayRef.current?.();
      const parsed = parsePredictionResultPayload(
        rawResult,
        ids.t1,
        ids.t2,
        display?.team1 && display?.team2 ? display : undefined,
      );
      if (!parsed) return;
      pendingRef.current = null;
      cbRef.current(parsed);
    });

    connection.start().catch((err) => {
      console.error('SignalR (MLPredict / syncHub):', err);
    });

    return () => {
      void connection.stop();
    };
  }, [hubUrl]);

  return { setMlPredictPendingPair };
}
