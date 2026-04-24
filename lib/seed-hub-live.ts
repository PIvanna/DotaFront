type SeedProgressPatch = { progress?: number; currentTask?: string };

function normalizeSeedSyncType(value: string) {
  return value.replace(/\s+/g, '').toLowerCase();
}

/** 0–100% */
function parsePercentValue(val: unknown): number | undefined {
  if (val == null) return undefined;
  let n: number;
  if (typeof val === 'number' && !Number.isNaN(val)) n = val;
  else if (typeof val === 'string') {
    n = parseFloat(val.trim());
    if (Number.isNaN(n)) return undefined;
  } else return undefined;

  if (n < 0) return 0;
  if (n > 100) return 100;
  if (n > 1) return n;
  if (n === 1 && Number.isInteger(n)) return 1;
  if (n > 0 && n <= 1 && !Number.isInteger(n)) return Math.round(n * 100);
  return n;
}

/**
 * Парсить подію сидіння (InitialSeed тощо) з ReceiveSyncUpdate.
 */
export function parseInitialSeedHubPayload(raw: unknown): SeedProgressPatch | null {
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

  const syncTypeRaw = r.syncType ?? r.SyncType;
  if (typeof syncTypeRaw !== 'string') return null;

  const expected = normalizeSeedSyncType(
    process.env.NEXT_PUBLIC_SEED_SIGNALR_SYNC_TYPE || 'InitialSeed'
  );
  if (normalizeSeedSyncType(syncTypeRaw) !== expected) return null;

  const rawProgress =
    r.progress ??
    r.Progress ??
    r.progressPercent ??
    r.ProgressPercent ??
    r.percentage ??
    r.Percentage ??
    r.percentComplete ??
    r.PercentComplete;

  const taskRaw =
    r.status ??
    r.Status ??
    r.currentTask ??
    r.CurrentTask ??
    r.task ??
    r.Task ??
    r.message ??
    r.Message ??
    r.statusMessage ??
    r.StatusMessage;

  const out: SeedProgressPatch = {};
  const p = parsePercentValue(rawProgress);
  if (p !== undefined) out.progress = p;
  if (typeof taskRaw === 'string' && taskRaw.trim()) out.currentTask = taskRaw.trim();

  if (out.progress === undefined && out.currentTask === undefined) {
    return {};
  }
  return out;
}

/** "10% - Текст" → 10 */
export function percentFromTaskPrefix(text: string): number | undefined {
  const m = text.trim().match(/^\s*(\d{1,3})\s*%/);
  if (!m) return undefined;
  const n = parseInt(m[1], 10);
  if (Number.isNaN(n) || n < 0 || n > 100) return undefined;
  return n;
}

export function taskTextWithoutLeadingPercent(text: string) {
  return text.replace(/^\s*\d{1,3}\s*%\s*[-–—]?\s*/u, '').trim() || text;
}
