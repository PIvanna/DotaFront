'use client';

import { useMemo, useState } from 'react';
import { Check, ChevronsUpDown, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import type { TeamLookup } from '@/lib/api-service';

type TeamComboboxProps = {
  teams: TeamLookup[];
  value: number | null;
  onValueChange: (id: number | null) => void;
  isLoading?: boolean;
  className?: string;
};

export function TeamCombobox({
  teams,
  value,
  onValueChange,
  isLoading,
  className,
}: TeamComboboxProps) {
  const [open, setOpen] = useState(false);
  const selected = useMemo(() => (value == null ? null : teams.find((t) => t.id === value) ?? null), [teams, value]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          role="combobox"
          variant="outline"
          aria-expanded={open}
          disabled={isLoading}
          className={cn(
            'h-10 w-full min-w-0 justify-between border-border bg-secondary/30 px-3 text-left font-normal',
            !selected && 'text-muted-foreground',
            className,
          )}
        >
          <span className="flex min-w-0 items-center gap-2">
            <Shield className="h-4 w-4 shrink-0 text-muted-foreground" />
            {selected ? (
              <>
                <Avatar className="size-5 shrink-0">
                  {selected.logo ? <AvatarImage src={selected.logo} alt="" /> : null}
                  <AvatarFallback className="text-[10px]">
                    {selected.name.slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <span className="truncate">{selected.name}</span>
              </>
            ) : (
              <span>All teams</span>
            )}
          </span>
          <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[var(--radix-popover-trigger-width)] min-w-[16rem] p-0" align="start">
        <Command
          filter={(val, search) => {
            const s = search.trim().toLowerCase();
            if (!s) return 1;
            return val.toLowerCase().includes(s) ? 1 : 0;
          }}
        >
          <CommandInput placeholder="Search team..." />
          <CommandList>
            <CommandEmpty>No team found.</CommandEmpty>
            <CommandGroup>
              <CommandItem
                value="clear team filter all teams"
                onSelect={() => {
                  onValueChange(null);
                  setOpen(false);
                }}
                className="text-muted-foreground"
              >
                Clear team filter
              </CommandItem>
              {teams.map((team) => (
                <CommandItem
                  key={team.id}
                  value={`${team.name} ${team.id}`}
                  onSelect={() => {
                    onValueChange(team.id);
                    setOpen(false);
                  }}
                >
                  <Avatar className="size-6 shrink-0">
                    {team.logo ? <AvatarImage src={team.logo} alt="" /> : null}
                    <AvatarFallback className="text-[10px]">
                      {team.name.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <span className="flex-1 truncate">{team.name}</span>
                  <Check
                    className={cn('ml-auto h-4 w-4 shrink-0', value === team.id ? 'opacity-100' : 'opacity-0')}
                  />
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
