'use client';

import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { Calendar, Check, ChevronsUpDown, Search, X } from 'lucide-react';
import type { TeamLookup } from '@/lib/api-service';
import { cn } from '@/lib/utils';

export interface TournamentFilterOption {
  id: number;
  name: string;
}

export interface MatchFiltersState {
  teamId?: number;
  tournamentId?: number;
  startDate?: string;
  endDate?: string;
}

interface MatchFiltersProps {
  teamLookup: TeamLookup[];
  tournaments: TournamentFilterOption[];
  onApply: (filters: MatchFiltersState) => void;
}

export function MatchFilters({ teamLookup, tournaments, onApply }: MatchFiltersProps) {
  const [teamOpen, setTeamOpen] = useState(false);
  const [teamId, setTeamId] = useState<number | undefined>(undefined);
  const [tournamentId, setTournamentId] = useState<string>('all');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');

  const selectedTeam = teamLookup.find((t) => t.id === teamId);

  const handleApply = () => {
    onApply({
      teamId: teamId && teamId > 0 ? teamId : undefined,
      tournamentId:
        tournamentId && tournamentId !== 'all' ? Number(tournamentId) : undefined,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
    });
  };

  const handleClear = () => {
    setTeamId(undefined);
    setTournamentId('all');
    setStartDate('');
    setEndDate('');
    onApply({});
  };

  const hasActiveFilters =
    teamId != null ||
    tournamentId !== 'all' ||
    Boolean(startDate) ||
    Boolean(endDate);

  return (
    <div className="rounded-xl border border-border/50 bg-card/50 p-4 backdrop-blur-sm">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-end">
        <div className="min-w-[200px] flex-1">
          <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Team
          </label>
          <Popover open={teamOpen} onOpenChange={setTeamOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                role="combobox"
                aria-expanded={teamOpen}
                className="w-full justify-between border-border/50 bg-secondary/30 text-foreground"
              >
                {selectedTeam ? selectedTeam.name : 'All teams'}
                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
              <Command>
                <CommandInput placeholder="Search team..." />
                <CommandList>
                  <CommandEmpty>No team found.</CommandEmpty>
                  <CommandGroup>
                    <CommandItem
                      value="__all__"
                      onSelect={() => {
                        setTeamId(undefined);
                        setTeamOpen(false);
                      }}
                    >
                      <Check
                        className={cn(
                          'mr-2 h-4 w-4',
                          teamId == null ? 'opacity-100' : 'opacity-0',
                        )}
                      />
                      All teams
                    </CommandItem>
                    {teamLookup.map((t) => (
                      <CommandItem
                        key={t.id}
                        value={`${t.name} ${t.id}`}
                        onSelect={() => {
                          setTeamId(t.id);
                          setTeamOpen(false);
                        }}
                      >
                        <Check
                          className={cn(
                            'mr-2 h-4 w-4',
                            teamId === t.id ? 'opacity-100' : 'opacity-0',
                          )}
                        />
                        {t.name}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        </div>

        <div className="min-w-[200px] flex-1">
          <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Tournament
          </label>
          <Select value={tournamentId} onValueChange={setTournamentId}>
            <SelectTrigger className="border-border/50 bg-secondary/30 text-foreground">
              <SelectValue placeholder="All tournaments" />
            </SelectTrigger>
            <SelectContent className="border-border bg-card">
              <SelectItem value="all">All tournaments</SelectItem>
              {tournaments.map((t) => (
                <SelectItem key={t.id} value={String(t.id)}>
                  {t.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex min-w-0 flex-1 gap-2 xl:min-w-[320px] xl:max-w-[420px]">
          <div className="flex-1">
            <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-muted-foreground">
              From
            </label>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="border-border/50 bg-secondary/30 pl-10 text-foreground"
              />
            </div>
          </div>
          <div className="flex-1">
            <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-muted-foreground">
              To
            </label>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="border-border/50 bg-secondary/30 pl-10 text-foreground"
              />
            </div>
          </div>
        </div>

        <div className="flex w-full flex-wrap gap-2 xl:w-auto xl:flex-nowrap">
          <Button
            onClick={handleApply}
            className="w-full bg-primary text-primary-foreground shadow-[0_0_15px_rgba(0,212,255,0.3)] hover:bg-primary/90 sm:w-auto"
          >
            <Search className="mr-2 h-4 w-4" />
            Apply
          </Button>
          {hasActiveFilters ? (
            <Button
              variant="outline"
              onClick={handleClear}
              className="w-full border-border/50 text-muted-foreground hover:text-foreground sm:w-auto"
            >
              <X className="mr-2 h-4 w-4" />
              Clear
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
