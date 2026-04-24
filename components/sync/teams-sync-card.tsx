'use client';

import { useState } from 'react';
import { Users } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SyncCard } from './sync-card';
import { syncTeams } from '@/lib/api-service';

export function TeamsSyncCard() {
  const [count, setCount] = useState<number>(20);
  const [minRating, setMinRating] = useState<number>(1000);
  const [activeDays, setActiveDays] = useState<number>(30);

  const handleExecute = async () => {
    return syncTeams({ count, minRating, activeDays });
  };

  return (
    <SyncCard
      title="Teams"
      description="Sync team data from the API"
      icon={<Users className="h-5 w-5 text-primary" />}
      syncType="Teams"
      onExecute={handleExecute}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="team-count" className="text-foreground">
            Count
          </Label>
          <Input
            id="team-count"
            type="number"
            value={count}
            onChange={(e) => setCount(Number(e.target.value))}
            min={1}
            max={500}
            className="bg-secondary border-border text-foreground"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="min-rating" className="text-foreground">
            Min Rating
          </Label>
          <Input
            id="min-rating"
            type="number"
            value={minRating}
            onChange={(e) => setMinRating(Number(e.target.value))}
            min={0}
            max={5000}
            className="bg-secondary border-border text-foreground"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="active-days" className="text-foreground">
            Active Days
          </Label>
          <Input
            id="active-days"
            type="number"
            value={activeDays}
            onChange={(e) => setActiveDays(Number(e.target.value))}
            min={1}
            max={365}
            className="bg-secondary border-border text-foreground"
          />
        </div>
      </div>
    </SyncCard>
  );
}
