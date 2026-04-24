'use client';

import { SyncHubProvider } from '@/components/sync/sync-hub-provider';

export function AdminHubGate({ children }: { children: React.ReactNode }) {
  return <SyncHubProvider>{children}</SyncHubProvider>;
}
