'use client';

import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Search, SlidersHorizontal } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TeamFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  minRating: number;
  onMinRatingChange: (value: number) => void;
  sortBy: 'rating' | 'wins' | 'recent';
  onSortByChange: (value: 'rating' | 'wins' | 'recent') => void;
}

export function TeamFilters({
  search,
  onSearchChange,
  minRating,
  onMinRatingChange,
  sortBy,
  onSortByChange,
}: TeamFiltersProps) {
  const ratingPresets = [0, 500, 1000, 1500, 2000];

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="relative max-w-md flex-1">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="text"
          placeholder="Search by team name or tag..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="border-border bg-card/50 pl-10 focus:border-primary focus:shadow-[0_0_15px_rgba(0,212,255,0.15)]"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-muted-foreground" />
          <span className="hidden text-sm text-muted-foreground sm:inline">Min rank:</span>
          <div className="flex flex-wrap items-center gap-1">
            {ratingPresets.map((preset) => (
              <Button
                key={preset}
                size="sm"
                variant={minRating === preset ? 'default' : 'outline'}
                onClick={() => onMinRatingChange(preset)}
                className={cn(
                  'h-8 px-3 text-xs',
                  minRating === preset
                    ? 'bg-primary text-primary-foreground shadow-[0_0_10px_rgba(0,212,255,0.3)] hover:bg-primary/90'
                    : 'border-border bg-card/50 hover:border-primary/50 hover:bg-secondary',
                )}
              >
                {preset === 0 ? 'All' : `${preset}+`}
              </Button>
            ))}
          </div>
        </div>

        <Select value={sortBy} onValueChange={(v) => onSortByChange(v as typeof sortBy)}>
          <SelectTrigger className="w-[160px] border-border bg-card/50">
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent className="border-border bg-card">
            <SelectItem value="rating">Rank</SelectItem>
            <SelectItem value="wins">Most wins</SelectItem>
            <SelectItem value="recent">Recent activity</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
