'use client';

import { useState } from 'react';
import { Trophy } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { SyncCard } from './sync-card';
import { syncTournaments } from '@/lib/api-service';

/** Ключі збігаються зі значеннями tier у OpenDota / твоїм [FromQuery] string[] tiers */
const TIER_OPTIONS = [
  { key: 'premium', label: 'Tier 1 (Premium)' },
  { key: 'professional', label: 'Tier 2 (Professional)' },
  { key: 'amateur', label: 'Tier 3 (Amateur)' },
] as const;

export function TournamentsSyncCard() {
  const [count, setCount] = useState<number>(10);
  const [selectedTiers, setSelectedTiers] = useState<string[]>(['premium', 'professional']);

  const handleTierChange = (tierKey: string, checked: boolean) => {
    if (checked) {
      setSelectedTiers([...selectedTiers, tierKey]);
    } else {
      setSelectedTiers(selectedTiers.filter((t) => t !== tierKey));
    }
  };

  const handleExecute = async () => {
    return syncTournaments({ count, tiers: selectedTiers });
  };

  return (
    <SyncCard
      title="Tournaments"
      description="Sync tournament data from the API"
      icon={<Trophy className="h-5 w-5 text-primary" />}
      syncType="Tournaments"
      onExecute={handleExecute}
    >
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="tournament-count" className="text-foreground">
            Count
          </Label>
          <Input
            id="tournament-count"
            type="number"
            value={count}
            onChange={(e) => setCount(Number(e.target.value))}
            min={1}
            max={100}
            className="bg-secondary border-border text-foreground"
          />
        </div>

        <div className="space-y-2">
          <Label className="text-foreground">Tiers</Label>
          <div className="space-y-2">
            {TIER_OPTIONS.map((tier) => (
              <div key={tier.key} className="flex items-center gap-2">
                <Checkbox
                  id={`tier-${tier.key}`}
                  checked={selectedTiers.includes(tier.key)}
                  onCheckedChange={(checked) => handleTierChange(tier.key, checked === true)}
                />
                <Label
                  htmlFor={`tier-${tier.key}`}
                  className="text-sm text-muted-foreground cursor-pointer"
                >
                  {tier.label}
                </Label>
              </div>
            ))}
          </div>
        </div>
      </div>
    </SyncCard>
  );
}
