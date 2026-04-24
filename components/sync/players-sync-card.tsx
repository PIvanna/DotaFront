'use client';

import { useState } from 'react';
import { UserCircle } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { SyncCard } from './sync-card';
import { syncPlayers } from '@/lib/api-service';

export function PlayersSyncCard() {
  const [count, setCount] = useState<number>(50);
  const [daysInactive, setDaysInactive] = useState<number>(60);
  const [mustHaveTeam, setMustHaveTeam] = useState<boolean>(false);

  const handleExecute = async () => {
    return syncPlayers({ count, daysInactive, mustHaveTeam });
  };

  return (
    <SyncCard
      title="Players"
      description="Sync player data from the API"
      icon={<UserCircle className="h-5 w-5 text-primary" />}
      syncType="Players"
      onExecute={handleExecute}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="player-count" className="text-foreground">
              Count
            </Label>
            <Input
              id="player-count"
              type="number"
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              min={1}
              max={1000}
              className="bg-secondary border-border text-foreground"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="days-inactive" className="text-foreground">
              Days Inactive
            </Label>
            <Input
              id="days-inactive"
              type="number"
              value={daysInactive}
              onChange={(e) => setDaysInactive(Number(e.target.value))}
              min={0}
              max={365}
              className="bg-secondary border-border text-foreground"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Checkbox
            id="must-have-team"
            checked={mustHaveTeam}
            onCheckedChange={(checked) => setMustHaveTeam(checked === true)}
          />
          <Label
            htmlFor="must-have-team"
            className="text-sm text-muted-foreground cursor-pointer"
          >
            Must have team
          </Label>
        </div>
      </div>
    </SyncCard>
  );
}
