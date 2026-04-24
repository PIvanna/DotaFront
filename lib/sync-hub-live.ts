import type { ApiSyncStatus } from '@/lib/api-service';

export function hubKey(type: string): string {
  return type.trim().replace(/\s+/g, '').toLowerCase();
}

/** "60% - Текст" → 60 */
export function percentFromStatusPrefix(text: string): number | undefined {
  const m = text.trim().match(/^\s*(\d{1,3})\s*%/);
  if (!m) return undefined;
  const n = parseInt(m[1], 10);
  if (Number.isNaN(n) || n < 0 || n > 100) return undefined;
  return n;
}

export function statusLineWithoutLeadingPercent(text: string): string {
  return text.replace(/^\s*\d{1,3}\s*%\s*[-–—]?\s*/u, '').trim() || text;
}

function clampPercent(n: number): number {
  return Math.min(100, Math.max(0, n));
}

function parseNumericProgress(val: unknown): number | undefined {
  if (val == null) return undefined;
  if (typeof val === 'number' && !Number.isNaN(val)) {
    if (val > 1) return clampPercent(val);
    if (val === 1 && Number.isInteger(val)) return 1;
    if (val > 0 && val <= 1 && !Number.isInteger(val)) return clampPercent(Math.round(val * 100));
    return clampPercent(val);
  }
  if (typeof val === 'string') {
    const p = parseFloat(val.trim());
    if (Number.isNaN(p)) return undefined;
    return parseNumericProgress(p);
  }
  return undefined;
}

/** Живий прогрес ручної синхронізації: { syncType, status: "60% - ..." } або progress */
export function parseManualSyncLivePayload(
  raw: unknown
): { syncType: string; statusLine: string; percent: number } | null {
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

  const st = r.syncType ?? r.SyncType;
  if (typeof st !== 'string' || !st.trim()) return null;

  const lineRaw =
    r.status ??
    r.Status ??
    r.currentTask ??
    r.CurrentTask ??
    r.task ??
    r.Task ??
    r.message ??
    r.Message;
  const line = typeof lineRaw === 'string' ? lineRaw.trim() : '';

  const hasPercentInLine = /\d+\s*%/.test(line);
  const pNum =
    parseNumericProgress(r.progress ?? r.Progress ?? r.progressPercent ?? r.ProgressPercent) ??
    undefined;

  if (!hasPercentInLine && pNum === undefined) return null;

  let pct = pNum ?? 0;
  if (hasPercentInLine) {
    const fromLine = percentFromStatusPrefix(line);
    if (fromLine !== undefined) pct = Math.max(pct, fromLine);
  }
  pct = clampPercent(pct);

  return { syncType: st.trim(), statusLine: line, percent: pct };
}

/** Рядок стану авто-синку (без префікса "NN% — …" для ручного прогресу) */
export function parseApiSyncStatusRowPatch(
  raw: unknown
): (Partial<ApiSyncStatus> & { syncType: string }) | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const st = r.syncType ?? r.SyncType;
  if (typeof st !== 'string' || !st.trim()) return null;

  const line =
    typeof (r.status ?? r.Status) === 'string' ? String(r.status ?? r.Status).trim() : '';
  if (/\d+\s*%/.test(line)) return null;

  const lastRunAt =
    typeof r.lastRunAt === 'string'
      ? r.lastRunAt
      : typeof r.LastRunAt === 'string'
        ? r.LastRunAt
        : undefined;
  const status =
    typeof r.status === 'string'
      ? r.status
      : typeof r.Status === 'string'
        ? r.Status
        : undefined;
  const isAutoSyncEnabled =
    typeof r.isAutoSyncEnabled === 'boolean'
      ? r.isAutoSyncEnabled
      : typeof r.IsAutoSyncEnabled === 'boolean'
        ? r.IsAutoSyncEnabled
        : undefined;

  return {
    syncType: st.trim(),
    ...(lastRunAt !== undefined ? { lastRunAt } : {}),
    ...(status !== undefined ? { status } : {}),
    ...(isAutoSyncEnabled !== undefined ? { isAutoSyncEnabled } : {}),
  };
}
