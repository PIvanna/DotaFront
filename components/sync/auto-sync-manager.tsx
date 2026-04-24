'use client';

import { useMemo } from 'react';
import { Activity, Clock3, ShieldCheck } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import type { ApiSyncStatus } from '@/lib/api-service';
import { hubKey } from '@/lib/sync-hub-live';
import { cn } from '@/lib/utils';
import { useSyncHub } from '@/components/sync/sync-hub-provider';

const ORDERED_TYPES = ['matches', 'teams', 'heroes', 'tournaments', 'players'] as const;

const TYPE_LABELS: Record<(typeof ORDERED_TYPES)[number], string> = {
  matches: 'Matches',
  teams: 'Teams',
  heroes: 'Heroes',
  tournaments: 'Tournaments',
  players: 'Players',
};

/** Надійний парс для .NET: довгі дробові секунди ламають `new Date` у частини браузерів */
function parseLastRunAt(value: string): Date {
  let s = value.trim();

  if (s.includes('T')) {
    const baseDate = s.split('.')[0];
    if (!baseDate.includes('+')) {
      s = baseDate.includes('Z') ? baseDate : `${baseDate}Z`;
    } else {
      s = s.split('+')[0] + 'Z';
    }
  }

  return new Date(s);
}

function formatLastRunFull(value: string | null | undefined) {
  if (!value) return '—';
  const parsed = parseLastRunAt(value);
  if (Number.isNaN(parsed.getTime())) return '—';

  return parsed.toLocaleString('uk-UA', {
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function mapStatusColor(status: string) {
  return status.toLowerCase() === 'success'
    ? 'bg-green-500/20 text-green-400 border-green-500/40'
    : 'bg-orange-500/20 text-orange-300 border-orange-500/40';
}

export function AutoSyncManager() {
  const {
    statuses,
    isLoadingStatuses,
    handleToggle,
    togglingTypeKey,
  } = useSyncHub();

  const statusMap = useMemo(() => {
    const map = new Map<string, ApiSyncStatus>();
    for (const item of statuses) {
      map.set(hubKey(item.syncType), item);
    }
    return map;
  }, [statuses]);

  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-5">
      {ORDERED_TYPES.map((type) => {
        const item = statusMap.get(type);
        const resolvedStatus = item?.status || 'Idle';
        const statusClass = mapStatusColor(resolvedStatus);
        const autoEnabled = Boolean(item?.isAutoSyncEnabled);
        const isBusy = isLoadingStatuses || togglingTypeKey === type;

        return (
          <Card
            key={type}
            className="border-border bg-card/80 transition-all duration-300 hover:shadow-[0_0_12px_rgba(0,212,255,0.12)]"
          >
            <CardContent className="space-y-2 p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-foreground">
                  {TYPE_LABELS[type]}
                </p>
                <ShieldCheck
                  className={cn(
                    'h-3.5 w-3.5',
                    autoEnabled ? 'text-primary' : 'text-muted-foreground'
                  )}
                />
              </div>

              <div className="flex items-start gap-1.5 text-[10px] leading-snug text-muted-foreground">
                <Clock3 className="mt-0.5 h-3 w-3 shrink-0" />
                <span className="break-words">{formatLastRunFull(item?.lastRunAt)}</span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <Badge
                  variant="outline"
                  className={cn('relative text-[10px] font-medium capitalize', statusClass)}
                >
                  {autoEnabled && (
                    <Activity className="absolute -left-1 -top-1 h-2.5 w-2.5 animate-ping text-primary" />
                  )}
                  {resolvedStatus}
                </Badge>
                <Switch
                  checked={autoEnabled}
                  disabled={isBusy || !item}
                  onCheckedChange={(checked) =>
                    item ? handleToggle(item.syncType, checked) : undefined
                  }
                  aria-label={`Toggle auto sync for ${TYPE_LABELS[type]}`}
                />
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
