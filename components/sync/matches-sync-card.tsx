'use client';

import { useState } from 'react';
import { Swords } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SyncCard } from './sync-card';
import { syncMatches } from '@/lib/api-service';

/** POST /admin/sync/matches → 202 Accepted; прогрес і помилки — через SignalR (ReceiveSyncUpdate). */
export function MatchesSyncCard() {
  const [count, setCount] = useState<number>(100);
  const [daysAgo, setDaysAgo] = useState<number>(7);
  const [minDuration, setMinDuration] = useState<number>(20);

  const handleExecute = async () => {
    return syncMatches({
      count,
      daysAgo,
      minDuration,
    });
  };

  return (
    <SyncCard
      title="Matches"
      description="Sync match data from the API"
      icon={<Swords className="h-5 w-5 text-primary" />}
      syncType="Matches"
      onExecute={handleExecute}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="match-count" className="text-foreground">
            Count
          </Label>
          <Input
            id="match-count"
            type="number"
            value={count}
            onChange={(e) => setCount(Number(e.target.value))}
            min={1}
            max={1000}
            className="bg-secondary border-border text-foreground"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="days-ago" className="text-foreground">
            Days Ago
          </Label>
          <Input
            id="days-ago"
            type="number"
            value={daysAgo}
            onChange={(e) => setDaysAgo(Number(e.target.value))}
            min={1}
            max={365}
            className="bg-secondary border-border text-foreground"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="min-duration" className="text-foreground">
            Min Duration (min)
          </Label>
          <Input
            id="min-duration"
            type="number"
            value={minDuration}
            onChange={(e) => setMinDuration(Number(e.target.value))}
            min={0}
            max={180}
            className="bg-secondary border-border text-foreground"
          />
        </div>
      </div>
    </SyncCard>
  );
}
