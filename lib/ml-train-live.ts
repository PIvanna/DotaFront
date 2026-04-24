import { hubKey, percentFromStatusPrefix, statusLineWithoutLeadingPercent } from '@/lib/sync-hub-live';

export type TrainMetrics = {
  acc: number;
  prec: number;
  f1: number;
};

export type TrainResultState = {
  metrics: TrainMetrics;
  datasetSize: number;
};

export type MlTrainLiveUpdate = {
  percent: number;
  statusLine: string;
  result?: TrainResultState;
  error?: string;
};

export const ML_TRAIN_HUB_KEY = hubKey('MLTrain');

/**
 * Парсить оновлення тренування ML з тієї ж події ReceiveSyncUpdate, що й інші сінки.
 */
export function parseMlTrainLiveUpdate(raw: unknown): MlTrainLiveUpdate | null {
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
  const syncType = r.syncType ?? r.SyncType ?? r.type ?? r.Type;
  if (typeof syncType !== 'string' || hubKey(syncType) !== ML_TRAIN_HUB_KEY) return null;

  const statusRaw =
    r.status ??
    r.Status ??
    r.currentTask ??
    r.CurrentTask ??
    r.task ??
    r.Task ??
    r.message ??
    r.Message;
  const statusText = typeof statusRaw === 'string' ? statusRaw.trim() : '';

  const progressRaw = r.progress ?? r.Progress ?? r.progressPercent ?? r.ProgressPercent;
  let percent: number | undefined;
  if (typeof progressRaw === 'number' && !Number.isNaN(progressRaw)) {
    percent = progressRaw > 1 ? progressRaw : Math.round(progressRaw * 100);
  } else if (typeof progressRaw === 'string') {
    const parsed = Number.parseFloat(progressRaw);
    if (!Number.isNaN(parsed)) {
      percent = parsed > 1 ? parsed : Math.round(parsed * 100);
    }
  }

  if (percent === undefined) {
    percent = percentFromStatusPrefix(statusText);
  }
  if (percent === undefined) return null;

  const boundedPercent = Math.max(0, Math.min(100, Math.round(percent)));
  const statusLine = statusText
    ? statusLineWithoutLeadingPercent(statusText)
    : 'Model training in progress...';
  const errorRaw = r.error ?? r.Error;
  const error = typeof errorRaw === 'string' && errorRaw.trim() ? errorRaw.trim() : undefined;

  const metricsRaw = r.metrics ?? r.Metrics;
  let result: TrainResultState | undefined;
  if (metricsRaw && typeof metricsRaw === 'object') {
    const m = metricsRaw as Record<string, unknown>;
    const acc = Number(m.acc ?? m.Acc);
    const prec = Number(m.prec ?? m.Prec ?? m.precision ?? m.Precision);
    const f1 = Number(m.f1 ?? m.F1 ?? m.f1Score ?? m.F1Score);
    if (![acc, prec, f1].some((n) => Number.isNaN(n))) {
      result = {
        metrics: { acc, prec, f1 },
        datasetSize: Number(r.datasetSize ?? r.DatasetSize ?? 0),
      };
    }
  }

  return {
    percent: boundedPercent,
    statusLine,
    ...(result ? { result } : {}),
    ...(error ? { error } : {}),
  };
}

export function hasImmediateTrainResult(data: unknown): data is TrainResultState {
  if (!data || typeof data !== 'object') return false;
  const d = data as Record<string, unknown>;
  const metrics = d.metrics;
  if (!metrics || typeof metrics !== 'object') return false;
  const m = metrics as Record<string, unknown>;
  return [m.acc, m.prec, m.f1].every((n) => typeof n === 'number');
}
