'use client';

import { ReactNode, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { Progress } from '@/components/ui/progress';
import { CheckCircle, XCircle, Play } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ApiResponse } from '@/lib/api-service';
import { useSyncHubOptional } from '@/components/sync/sync-hub-provider';
import { hubKey, statusLineWithoutLeadingPercent } from '@/lib/sync-hub-live';

export type SyncStatus = 'idle' | 'loading' | 'success' | 'error';

const HUB_FAILURE_MARKERS = ['⚠️', '❌'] as const;

function hubStatusIndicatesFailure(line: string | undefined): boolean {
  if (!line) return false;
  return HUB_FAILURE_MARKERS.some((m) => line.includes(m));
}

function messageFromApiData(data: unknown): string | undefined {
  if (data == null || typeof data !== 'object') return undefined;
  if (!('message' in data)) return undefined;
  const m = (data as { message: unknown }).message;
  return typeof m === 'string' && m.trim() ? m : undefined;
}

interface SyncCardProps {
  title: string;
  description: string;
  icon: ReactNode;
  children: ReactNode;
  /** Тип синку з бекенду (Heroes, Teams, …) для SignalR ReceiveSyncUpdate */
  syncType?: string;
  onExecute: () => Promise<ApiResponse>;
}

export function SyncCard({
  title,
  description,
  icon,
  children,
  syncType,
  onExecute,
}: SyncCardProps) {
  const [status, setStatus] = useState<SyncStatus>('idle');
  const [message, setMessage] = useState<string>('');
  const [deferredHttpError, setDeferredHttpError] = useState<string | null>(null);
  const [hubWaitAfterAccepted, setHubWaitAfterAccepted] = useState(false);

  const runIdRef = useRef(0);

  const hub = useSyncHubOptional();
  const live =
    syncType && hub ? hub.manualLive[hubKey(syncType)] : undefined;

  const hubFailureLine =
    live?.statusLine && hubStatusIndicatesFailure(live.statusLine)
      ? live.statusLine.trim()
      : null;

  const hasLivePayload = Boolean(
    live && (live.statusLine.trim() !== '' || live.percent > 0)
  );
  const showProgressSection =
    Boolean(syncType) && (status === 'loading' || hasLivePayload);

  const barValue = Math.min(100, Math.max(0, live?.percent ?? 0));

  const progressCaption = hubFailureLine
    ? ''
    : live?.statusLine.trim()
      ? statusLineWithoutLeadingPercent(live.statusLine)
      : status === 'loading'
        ? 'Синхронізація…'
        : '';

  /** Повернення на /admin/sync під час 202+SignalR: відновити "loading" зі спільного хаба */
  useEffect(() => {
    if (!syncType || !hub || status !== 'idle') return;
    const key = hubKey(syncType);
    const entry = hub.manualLive[key];
    if (!entry) return;
    const line = entry.statusLine ?? '';
    if (hubStatusIndicatesFailure(line)) return;
    const lineLooksComplete =
      (entry.percent ?? 0) >= 100 || (line.length > 0 && /^\s*100\s*%/i.test(line.trim()));
    if (lineLooksComplete) return;
    setStatus('loading');
    setHubWaitAfterAccepted(true);
  }, [syncType, hub, status, live]);

  /** Після 202 або відкладеного 500 — завершення / помилка з хаба */
  useEffect(() => {
    if (status !== 'loading' || !syncType || !hub) return;

    const key = hubKey(syncType);
    const entry = hub.manualLive[key];
    const line = entry?.statusLine ?? '';

    if (hubStatusIndicatesFailure(line)) {
      setDeferredHttpError(null);
      setHubWaitAfterAccepted(false);
      setStatus('error');
      setMessage(line.trim());
      toast.error(title, { description: line.trim(), duration: 12_000 });
      hub.clearManualLive(syncType);
      return;
    }

    if (deferredHttpError && entry && (line.trim() !== '' || entry.percent > 0)) {
      setDeferredHttpError(null);
    }

    const lineLooksComplete =
      (entry?.percent ?? 0) >= 100 ||
      (line.length > 0 && /^\s*100\s*%/i.test(line.trim()));

    if (
      hubWaitAfterAccepted &&
      entry &&
      lineLooksComplete &&
      !hubStatusIndicatesFailure(line)
    ) {
      setHubWaitAfterAccepted(false);
      const msg = messageFromApiData(undefined) ?? 'Синхронізацію успішно завершено.';
      setStatus('success');
      setMessage(msg);
      toast.success(title, { description: msg, duration: 10_000 });
      window.setTimeout(() => hub.clearManualLive(syncType), 1200);
    }
  }, [status, syncType, hub, deferredHttpError, hubWaitAfterAccepted, title]);

  /** Internal Server Error + SignalR: дати хабу пріоритет, інакше показати помилку */
  useEffect(() => {
    if (!deferredHttpError || status !== 'loading') return;

    const err = deferredHttpError;
    const t = window.setTimeout(() => {
      setDeferredHttpError((still) => {
        if (still !== err) return still;
        setStatus('error');
        setMessage(err);
        toast.error(title, { description: err, duration: 12_000 });
        if (syncType && hub) hub.clearManualLive(syncType);
        setHubWaitAfterAccepted(false);
        return null;
      });
    }, 12_000);

    return () => window.clearTimeout(t);
  }, [deferredHttpError, status, title, syncType, hub]);

  /** 202 Accepted без жодних оновлень від хаба */
  useEffect(() => {
    if (!hubWaitAfterAccepted || status !== 'loading') return;

    const t = window.setTimeout(() => {
      setStatus((s) => {
        if (s !== 'loading') return s;
        setMessage('Не отримано оновлень від сервера (SignalR).');
        toast.error(title, {
          description: 'Перевірте підключення до SignalR.',
          duration: 12_000,
        });
        return 'error';
      });
      setHubWaitAfterAccepted(false);
      if (syncType && hub) hub.clearManualLive(syncType);
    }, 90_000);

    return () => window.clearTimeout(t);
  }, [hubWaitAfterAccepted, status, title, syncType, hub]);

  const handleExecute = async () => {
    const runId = ++runIdRef.current;
    setStatus('loading');
    setMessage('');
    setDeferredHttpError(null);
    setHubWaitAfterAccepted(false);

    const clearLive = () => {
      if (syncType && hub) hub.clearManualLive(syncType);
    };

    try {
      const result = await onExecute();
      if (runId !== runIdRef.current) return;

      if (result.success) {
        if (result.httpStatus === 202) {
          setHubWaitAfterAccepted(true);
          toast.message(title, {
            description: 'Запит прийнято. Очікуємо оновлення через SignalR…',
            duration: 5000,
          });
          return;
        }

        const msg =
          messageFromApiData(result.data) ?? 'Синхронізацію успішно завершено.';
        setStatus('success');
        setMessage(msg);
        toast.success(title, { description: msg, duration: 10_000 });
        window.setTimeout(clearLive, 1200);
        return;
      }

      const err = result.error?.trim() || 'Помилка під час синхронізації.';
      const is500 = result.httpStatus === 500;

      if (syncType && is500) {
        setDeferredHttpError(err);
        return;
      }

      setStatus('error');
      setMessage(err);
      toast.error(title, { description: err, duration: 12_000 });
      clearLive();
    } catch (error) {
      if (runId !== runIdRef.current) return;
      const err =
        error instanceof Error ? error.message : 'Несподівана помилка.';
      setStatus('error');
      setMessage(err);
      toast.error(title, { description: err, duration: 12_000 });
      clearLive();
    }
  };

  return (
    <Card
      className={cn(
        'border-border bg-card transition-all duration-300 hover:shadow-[0_0_20px_rgba(0,212,255,0.1)]',
        status === 'loading' && 'relative'
      )}
    >
      {status === 'loading' && (
        <div
          className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 rounded-xl bg-background/70 px-6 py-8 backdrop-blur-sm"
          aria-busy="true"
          aria-label="Синхронізація"
        >
          <Spinner className="h-9 w-9 text-primary" />
          {syncType && (
            <div className="w-full max-w-xs space-y-2">
              {progressCaption && (
                <p className="text-center text-xs text-muted-foreground leading-snug">
                  {progressCaption}
                </p>
              )}
              <Progress value={barValue} />
              {hubFailureLine && (
                <p className="text-center text-xs font-medium leading-snug text-destructive break-words">
                  {hubFailureLine}
                </p>
              )}
              {barValue > 0 && !hubFailureLine && (
                <p className="text-center text-[11px] tabular-nums text-muted-foreground">
                  {Math.round(barValue)}%
                </p>
              )}
            </div>
          )}
          {!syncType && (
            <p className="text-sm text-muted-foreground">Завантаження…</p>
          )}
        </div>
      )}
      <CardHeader className="pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
            {icon}
          </div>
          <div>
            <CardTitle className="text-lg text-foreground">{title}</CardTitle>
            <CardDescription className="text-muted-foreground">{description}</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className={cn(status === 'loading' && 'pointer-events-none opacity-60')}>
          {children}
        </div>

        {showProgressSection && status !== 'loading' && (
          <div className="space-y-2 rounded-lg border border-primary/20 bg-primary/5 p-3">
            <div className="flex items-start justify-between gap-2 text-xs text-muted-foreground">
              <span className="min-w-0 flex-1 leading-snug break-words">
                {progressCaption || 'Оновлення…'}
              </span>
              {barValue > 0 && !hubFailureLine && (
                <span className="shrink-0 tabular-nums text-foreground">
                  {Math.round(barValue)}%
                </span>
              )}
            </div>
            <Progress value={barValue} />
            {hubFailureLine && (
              <p className="text-xs font-medium leading-snug text-destructive break-words">
                {hubFailureLine}
              </p>
            )}
          </div>
        )}

        <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-start">
          <Button
            onClick={handleExecute}
            disabled={status === 'loading'}
            className="bg-primary text-primary-foreground hover:bg-primary/90 shadow-[0_0_15px_rgba(0,212,255,0.3)] transition-all duration-200 hover:shadow-[0_0_25px_rgba(0,212,255,0.5)]"
          >
            {status === 'loading' ? (
              <>
                <Spinner className="mr-2 h-4 w-4" />
                Завантаження…
              </>
            ) : (
              <>
                <Play className="mr-2 h-4 w-4" />
                Запустити
              </>
            )}
          </Button>

          {status !== 'idle' && status !== 'loading' && (
            <div
              className={cn(
                'flex min-w-0 flex-1 items-start gap-2 text-sm',
                status === 'success' ? 'text-success' : 'text-destructive'
              )}
            >
              {status === 'success' ? (
                <CheckCircle className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span className="leading-snug break-words">{message}</span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
