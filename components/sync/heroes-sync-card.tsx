'use client';

import { Shield } from 'lucide-react';
import { SyncCard } from './sync-card';
import { syncHeroes } from '@/lib/api-service';

export function HeroesSyncCard() {
  const handleExecute = async () => {
    return syncHeroes();
  };

  return (
    <SyncCard
      title="Heroes"
      description="Sync heroes data from the API"
      icon={<Shield className="h-5 w-5 text-primary" />}
      syncType="Heroes"
      onExecute={handleExecute}
    >
      <p className="text-sm text-muted-foreground">
        Syncs the latest heroes list and updates existing entries.
      </p>
    </SyncCard>
  );
}
