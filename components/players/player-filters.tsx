'use client';

import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { TeamCombobox } from '@/components/players/team-combobox';
import type { TeamLookup } from '@/lib/api-service';

interface PlayerFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  teamId: number | null;
  onTeamIdChange: (id: number | null) => void;
  teams: TeamLookup[];
  teamsLoading?: boolean;
  sortBy: 'nickname' | 'gpm' | 'kills';
  onSortChange: (value: 'nickname' | 'gpm' | 'kills') => void;
}

export function PlayerFilters({
  search,
  onSearchChange,
  teamId,
  onTeamIdChange,
  teams,
  teamsLoading,
  sortBy,
  onSortChange,
}: PlayerFiltersProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-end md:gap-3">
        <div className="relative min-w-0 flex-1 md:min-w-[200px]">
          <label className="mb-1.5 block text-xs font-medium text-muted-foreground">Nickname</label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by nickname..."
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              className="h-10 bg-secondary/30 pl-10 border-border"
            />
          </div>
        </div>

        <div className="w-full min-w-0 flex-1 md:max-w-sm md:shrink-0">
          <div className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <span>Team</span>
          </div>
          <TeamCombobox
            teams={teams}
            value={teamId}
            onValueChange={onTeamIdChange}
            isLoading={teamsLoading}
            className="w-full"
          />
        </div>

        <div className="w-full min-w-0 sm:w-48 sm:shrink-0">
          <label className="mb-1.5 block text-xs font-medium text-muted-foreground">Sort</label>
          <Select value={sortBy} onValueChange={(v) => onSortChange(v as 'nickname' | 'gpm' | 'kills')}>
            <SelectTrigger className="h-10 w-full bg-secondary/30 border-border">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="nickname">Sort: Nickname</SelectItem>
              <SelectItem value="gpm">Sort: GPM</SelectItem>
              <SelectItem value="kills">Sort: Kills</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
}
