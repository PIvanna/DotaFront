'use client';

import {
  RefreshCw,
  Swords,
  Shield,
  Users,
  Crown,
  Database,
  CheckCircle2,
  XCircle,
  Clock,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

export interface LiveSyncItem {
  id: string;
  name: string;
  icon: React.ElementType;
  status: 'success' | 'error' | 'pending';
  lastRun: string;
  itemsProcessed?: number;
}

interface LiveSyncStatusProps {
  syncItems: LiveSyncItem[];
}

function getStatusColor(status: LiveSyncItem['status']) {
  switch (status) {
    case 'success':
      return {
        dot: 'bg-emerald-500',
        glow: 'shadow-[0_0_8px_rgba(16,185,129,0.6)]',
        text: 'text-emerald-500',
      };
    case 'error':
      return { dot: 'bg-rose-500', glow: 'shadow-[0_0_8px_rgba(244,63,94,0.6)]', text: 'text-rose-500' };
    case 'pending':
      return {
        dot: 'animate-pulse bg-amber-500',
        glow: 'shadow-[0_0_8px_rgba(245,158,11,0.6)]',
        text: 'text-amber-500',
      };
  }
}

function getStatusIcon(status: LiveSyncItem['status']) {
  switch (status) {
    case 'success':
      return <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />;
    case 'error':
      return <XCircle className="h-3.5 w-3.5 text-rose-500" />;
    case 'pending':
      return <RefreshCw className="h-3.5 w-3.5 animate-spin text-amber-500" />;
  }
}

export function LiveSyncStatus({ syncItems }: LiveSyncStatusProps) {
  const successCount = syncItems.filter((item) => item.status === 'success').length;
  const errorCount = syncItems.filter((item) => item.status === 'error').length;
  const pendingCount = syncItems.filter((item) => item.status === 'pending').length;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-border/50 bg-gradient-to-br from-card/80 via-card/60 to-card/40 p-5 shadow-lg backdrop-blur-sm">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/20 shadow-[0_0_15px_rgba(0,212,255,0.3)]">
            <RefreshCw className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h3 className="text-base font-bold text-foreground">Sync status</h3>
            <p className="text-xs text-muted-foreground">From dashboard summary</p>
          </div>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-4 rounded-lg border border-border/50 bg-secondary/30 p-2.5">
        <div className="flex items-center gap-1.5">
          <div className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.5)]" />
          <span className="text-xs text-muted-foreground">{successCount} OK</span>
        </div>
        {errorCount > 0 ?
          <div className="flex items-center gap-1.5">
            <div className="h-2 w-2 rounded-full bg-rose-500 shadow-[0_0_6px_rgba(244,63,94,0.5)]" />
            <span className="text-xs text-muted-foreground">{errorCount} failed</span>
          </div>
        : null}
        {pendingCount > 0 ?
          <div className="flex items-center gap-1.5">
            <div className="h-2 w-2 animate-pulse rounded-full bg-amber-500 shadow-[0_0_6px_rgba(245,158,11,0.5)]" />
            <span className="text-xs text-muted-foreground">{pendingCount} pending</span>
          </div>
        : null}
      </div>

      <div className="space-y-2">
        {syncItems.length === 0 ?
          <p className="py-4 text-center text-sm text-muted-foreground">No sync status rows.</p>
        : null}
        {syncItems.map((item) => {
          const statusColors = getStatusColor(item.status);
          const StatusIcon = item.icon;
          return (
            <div
              key={item.id}
              className="group flex items-center justify-between rounded-xl border border-border/30 bg-secondary/20 p-3 transition-colors hover:border-border/50"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <div className={`h-2.5 w-2.5 shrink-0 rounded-full ${statusColors.dot} ${statusColors.glow}`} />
                <div className="flex min-w-0 items-center gap-2">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-secondary/50 group-hover:bg-secondary/70">
                    <StatusIcon className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">{item.name}</p>
                    {item.itemsProcessed != null && item.status === 'success' ?
                      <p className="text-xs text-muted-foreground">+{item.itemsProcessed} items</p>
                    : null}
                  </div>
                </div>
              </div>
              <div className="ml-2 flex shrink-0 items-center gap-2">
                <div className="hidden items-center gap-1 text-xs text-muted-foreground sm:flex">
                  <Clock className="h-3 w-3" />
                  <span className="max-w-[120px] truncate">{item.lastRun}</span>
                </div>
                {getStatusIcon(item.status)}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function mapSyncTypeToIcon(syncType: string): React.ElementType {
  const t = syncType.toLowerCase();
  if (t.includes('match')) return Swords;
  if (t.includes('team')) return Shield;
  if (t.includes('player')) return Users;
  if (t.includes('hero')) return Crown;
  if (t.includes('tournament') || t.includes('league')) return Database;
  return Database;
}

export function mapDashboardStatusToUi(
  status: string,
): 'success' | 'error' | 'pending' {
  const s = status.toLowerCase();
  if (s.includes('fail') || s.includes('error')) return 'error';
  if (s.includes('run') || s.includes('progress') || s.includes('pending') || s.includes('syncing'))
    return 'pending';
  return 'success';
}

export function formatSyncLastRun(iso: string | null): string {
  if (!iso?.trim()) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  try {
    return formatDistanceToNow(d, { addSuffix: true });
  } catch {
    return iso;
  }
}
