'use client';

import * as signalR from '@microsoft/signalr';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  getSyncStatuses,
  toggleAutoSync,
  type ApiSyncStatus,
} from '@/lib/api-service';
import {
  parseMlTrainLiveUpdate,
  type MlTrainLiveUpdate,
} from '@/lib/ml-train-live';
import { parseInitialSeedHubPayload, percentFromTaskPrefix } from '@/lib/seed-hub-live';
import {
  hubKey,
  parseApiSyncStatusRowPatch,
  parseManualSyncLivePayload,
} from '@/lib/sync-hub-live';

const DEFAULT_HUB_URL = 'http://localhost:5082/syncHub';

export type ManualSyncLiveState = {
  statusLine: string;
  percent: number;
};

export type DbOpStatus = 'idle' | 'loading' | 'success' | 'error';

export type DatabaseClearState = {
  status: DbOpStatus;
  message: string;
};

export type DatabaseSeedState = {
  status: DbOpStatus;
  message: string;
  progress: number;
  currentTask: string;
};

type SyncHubContextValue = {
  statuses: ApiSyncStatus[];
  isLoadingStatuses: boolean;
  fetchStatuses: () => Promise<void>;
  handleToggle: (syncType: string, enabled: boolean) => Promise<void>;
  togglingTypeKey: string | null;
  manualLive: Record<string, ManualSyncLiveState>;
  clearManualLive: (syncType: string) => void;
  mlTrain: MlTrainLiveUpdate | null;
  setMlTrainFromClient: (
    u:
      | MlTrainLiveUpdate
      | null
      | ((prev: MlTrainLiveUpdate | null) => MlTrainLiveUpdate | null)
  ) => void;
  databaseClear: DatabaseClearState;
  databaseSeed: DatabaseSeedState;
  beginDatabaseClear: () => Promise<void>;
  completeDatabaseClear: (ok: boolean, message: string) => Promise<void>;
  beginDatabaseSeed: () => void;
  completeDatabaseSeed: (ok: boolean, message: string) => void;
};

const SyncHubContext = createContext<SyncHubContextValue | null>(null);

const initialDatabaseClear: DatabaseClearState = { status: 'idle', message: '' };
const initialDatabaseSeed: DatabaseSeedState = {
  status: 'idle',
  message: '',
  progress: 0,
  currentTask: '',
};

export function useSyncHub(): SyncHubContextValue {
  const ctx = useContext(SyncHubContext);
  if (!ctx) {
    throw new Error('useSyncHub must be used within SyncHubProvider');
  }
  return ctx;
}

export function useSyncHubOptional(): SyncHubContextValue | null {
  return useContext(SyncHubContext);
}

type SyncHubProviderProps = {
  children: ReactNode;
};

export function SyncHubProvider({ children }: SyncHubProviderProps) {
  const [statuses, setStatuses] = useState<ApiSyncStatus[]>([]);
  const [isLoadingStatuses, setIsLoadingStatuses] = useState(true);
  const [togglingTypeKey, setTogglingTypeKey] = useState<string | null>(null);
  const [manualLive, setManualLive] = useState<Record<string, ManualSyncLiveState>>({});
  const [mlTrain, setMlTrain] = useState<MlTrainLiveUpdate | null>(null);
  const [databaseClear, setDatabaseClear] = useState<DatabaseClearState>(initialDatabaseClear);
  const [databaseSeed, setDatabaseSeed] = useState<DatabaseSeedState>(initialDatabaseSeed);

  /** Під час clear DB: усі події з хаба ігноруються; setMlTrainFromClient теж (виключення — внутрішнє setMlTrain у begin). */
  const blockAllHubWhileClearDbRef = useRef(false);
  const connectionRef = useRef<signalR.HubConnection | null>(null);

  const hubUrl =
    process.env.NEXT_PUBLIC_SIGNALR_HUB_URL?.replace(/\/$/, '') || DEFAULT_HUB_URL;

  const fetchStatuses = useCallback(async () => {
    const response = await getSyncStatuses();
    if (response.success && response.data) {
      setStatuses(response.data);
    }
    setIsLoadingStatuses(false);
  }, []);

  const setMlTrainFromClient = useCallback(
    (
      u:
        | MlTrainLiveUpdate
        | null
        | ((prev: MlTrainLiveUpdate | null) => MlTrainLiveUpdate | null)
    ) => {
      if (blockAllHubWhileClearDbRef.current) return;
      setMlTrain((prev) => (typeof u === 'function' ? u(prev) : u));
    },
    []
  );

  const beginDatabaseClear = useCallback(async () => {
    blockAllHubWhileClearDbRef.current = true;
    setMlTrain(null);
    setDatabaseSeed({ ...initialDatabaseSeed });
    setManualLive({});
    setDatabaseClear({ status: 'loading', message: '' });

    const c = connectionRef.current;
    if (!c) return;
    try {
      await c.stop();
    } catch (e) {
      console.error('SignalR: stop before clear-db', e);
    }
  }, []);

  const completeDatabaseClear = useCallback(
    async (ok: boolean, message: string) => {
      setDatabaseClear({ status: ok ? 'success' : 'error', message });
      try {
        const c = connectionRef.current;
        if (c && c.state !== signalR.HubConnectionState.Connected) {
          await c.start();
        }
      } catch (e) {
        console.error('SignalR: start after clear-db', e);
      } finally {
        blockAllHubWhileClearDbRef.current = false;
      }
      void fetchStatuses();
    },
    [fetchStatuses]
  );

  const beginDatabaseSeed = useCallback(() => {
    setDatabaseSeed({
      status: 'loading',
      message: '',
      progress: 0,
      currentTask: '',
    });
    setDatabaseClear((c) => ({ ...c, status: 'idle', message: '' }));
  }, []);

  const completeDatabaseSeed = useCallback((ok: boolean, message: string) => {
    setDatabaseSeed((prev) => ({
      status: ok ? 'success' : 'error',
      message,
      progress: ok ? 100 : 0,
      currentTask: ok ? '' : '',
    }));
  }, []);

  useEffect(() => {
    void fetchStatuses();
    const id = window.setInterval(() => void fetchStatuses(), 30_000);
    return () => window.clearInterval(id);
  }, [fetchStatuses]);

  useEffect(() => {
    const connection = new signalR.HubConnectionBuilder()
      .withUrl(hubUrl)
      .withAutomaticReconnect()
      .build();

    connectionRef.current = connection;

    connection.on('ReceiveSyncUpdate', (updatedStatus: unknown) => {
      if (blockAllHubWhileClearDbRef.current) return;

      const ml = parseMlTrainLiveUpdate(updatedStatus);
      if (ml) {
        setMlTrain(ml);
        return;
      }

      const seedPatch = parseInitialSeedHubPayload(updatedStatus);
      if (seedPatch != null && Object.keys(seedPatch).length > 0) {
        setDatabaseSeed((prev) => {
          if (prev.status !== 'loading') return prev;
          let nextProgress = prev.progress;
          if (typeof seedPatch.progress === 'number') {
            nextProgress = Math.max(nextProgress, seedPatch.progress);
          }
          if (seedPatch.currentTask !== undefined && seedPatch.currentTask !== '') {
            const fromText = percentFromTaskPrefix(seedPatch.currentTask);
            if (fromText !== undefined) {
              nextProgress = Math.max(nextProgress, fromText);
            }
          }
          const progress = Math.min(100, Math.max(0, nextProgress));
          const currentTask =
            seedPatch.currentTask !== undefined && seedPatch.currentTask !== ''
              ? seedPatch.currentTask
              : prev.currentTask;
          return { ...prev, progress, currentTask };
        });
        return;
      }

      const manual = parseManualSyncLivePayload(updatedStatus);
      if (manual) {
        const key = hubKey(manual.syncType);
        setManualLive((prev) => ({
          ...prev,
          [key]: { statusLine: manual.statusLine, percent: manual.percent },
        }));
        return;
      }

      const patch = parseApiSyncStatusRowPatch(updatedStatus);
      if (!patch) return;

      setStatuses((prev) => {
        const key = hubKey(patch.syncType);
        const idx = prev.findIndex((s) => hubKey(s.syncType) === key);
        if (idx === -1) {
          const full: ApiSyncStatus = {
            syncType: patch.syncType,
            lastRunAt: patch.lastRunAt ?? '',
            status: patch.status ?? 'Idle',
            isAutoSyncEnabled: patch.isAutoSyncEnabled ?? false,
          };
          return [...prev, full];
        }
        return prev.map((s) =>
          hubKey(s.syncType) === key ? { ...s, ...patch, syncType: s.syncType } : s
        );
      });
    });

    connection
      .start()
      .then(() => {
        if (blockAllHubWhileClearDbRef.current) {
          void connection.stop();
        }
      })
      .catch((err) => {
        console.error('SignalR Error:', err);
      });

    return () => {
      void connection.stop();
      connectionRef.current = null;
    };
  }, [hubUrl]);

  const handleToggle = useCallback(
    async (syncType: string, enabled: boolean) => {
      const key = hubKey(syncType);
      setTogglingTypeKey(key);
      setStatuses((prev) =>
        prev.map((item) =>
          hubKey(item.syncType) === key ? { ...item, isAutoSyncEnabled: enabled } : item
        )
      );

      const response = await toggleAutoSync(syncType, enabled);
      if (!response.success) {
        setStatuses((prev) =>
          prev.map((item) =>
            hubKey(item.syncType) === key ? { ...item, isAutoSyncEnabled: !enabled } : item
          )
        );
      } else {
        await fetchStatuses();
      }

      setTogglingTypeKey(null);
    },
    [fetchStatuses]
  );

  const clearManualLive = useCallback((syncType: string) => {
    const key = hubKey(syncType);
    setManualLive((prev) => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }, []);

  const value = useMemo<SyncHubContextValue>(
    () => ({
      statuses,
      isLoadingStatuses,
      fetchStatuses,
      handleToggle,
      togglingTypeKey,
      manualLive,
      clearManualLive,
      mlTrain,
      setMlTrainFromClient,
      databaseClear,
      databaseSeed,
      beginDatabaseClear,
      completeDatabaseClear,
      beginDatabaseSeed,
      completeDatabaseSeed,
    }),
    [
      statuses,
      isLoadingStatuses,
      fetchStatuses,
      handleToggle,
      togglingTypeKey,
      manualLive,
      clearManualLive,
      mlTrain,
      setMlTrainFromClient,
      databaseClear,
      databaseSeed,
      beginDatabaseClear,
      completeDatabaseClear,
      beginDatabaseSeed,
      completeDatabaseSeed,
    ]
  );

  return <SyncHubContext.Provider value={value}>{children}</SyncHubContext.Provider>;
}
