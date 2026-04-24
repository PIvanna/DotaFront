'use client';

import { Trophy } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TierFilterProps {
  selectedTier: number | null;
  onTierChange: (tier: number | null) => void;
}

const tiers = [
  { value: null as number | null, label: 'All Tiers', color: 'text-foreground' },
  { value: 1, label: 'Tier 1 (Premium)', color: 'text-amber-400' },
  { value: 2, label: 'Tier 2 (Professional)', color: 'text-primary' },
  { value: 3, label: 'Tier 3 (Amateur)', color: 'text-emerald-400' },
];

export function TierFilter({ selectedTier, onTierChange }: TierFilterProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {tiers.map((tier) => {
        const isSelected = selectedTier === tier.value;
        return (
          <button
            key={tier.value ?? 'all'}
            type="button"
            onClick={() => onTierChange(tier.value)}
            className={cn(
              'flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200',
              isSelected
                ? 'bg-primary/20 text-primary shadow-[0_0_10px_rgba(0,212,255,0.2)]'
                : 'bg-secondary/50 text-muted-foreground hover:bg-secondary hover:text-foreground'
            )}
          >
            {tier.value !== null && <Trophy className={cn('h-3.5 w-3.5', tier.color)} />}
            {tier.label}
          </button>
        );
      })}
    </div>
  );
}
