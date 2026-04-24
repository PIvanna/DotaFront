'use client';

import { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Calendar, Clock, Trophy } from 'lucide-react';
import type { DateRange } from 'react-day-picker';
import { Calendar as DateCalendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { TournamentMatch } from '@/lib/api-service';

interface MatchesTabProps {
  matches: TournamentMatch[];
  dateRange?: DateRange;
  onDateRangeChange: (value: DateRange | undefined) => void;
  sortOrder: 'asc' | 'desc';
  onSortOrderChange: (value: 'asc' | 'desc') => void;
  page: number;
  totalCount: number;
  pageSize: number;
  isLoading?: boolean;
  onPageChange: (page: number) => void;
}

export function MatchesTab({
  matches,
  dateRange,
  onDateRangeChange,
  sortOrder,
  onSortOrderChange,
  page,
  totalCount,
  pageSize,
  isLoading = false,
  onPageChange,
}: MatchesTabProps) {
  const router = useRouter();
  const formatDuration = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };
  const dateRangeLabel = useMemo(() => {
    if (!dateRange?.from && !dateRange?.to) return 'Match Date Range';
    const format = (d: Date) =>
      d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    if (dateRange?.from && dateRange?.to) return `${format(dateRange.from)} - ${format(dateRange.to)}`;
    if (dateRange?.from) return `From ${format(dateRange.from)}`;
    return 'Match Date Range';
  }, [dateRange]);

  const hasPrev = page > 1;
  const hasNext = page * pageSize < totalCount;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-4">
        <Popover>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              className={[
                'justify-start gap-2 border-border bg-secondary/50 text-left font-medium md:col-span-2',
                dateRange?.from
                  ? 'border-primary/40 bg-primary/10 text-primary shadow-[0_0_10px_rgba(0,212,255,0.2)]'
                  : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
              ].join(' ')}
            >
              <Calendar className="h-4 w-4" />
              <span className="max-w-[280px] truncate">{dateRangeLabel}</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-auto p-0">
            <div className="border-b border-border p-2">
              <Button size="sm" variant="ghost" className="h-8 text-xs" onClick={() => onDateRangeChange(undefined)}>
                Clear range
              </Button>
            </div>
            <DateCalendar mode="range" selected={dateRange} onSelect={onDateRangeChange} numberOfMonths={2} />
          </PopoverContent>
        </Popover>
        <Select value={sortOrder} onValueChange={(v) => onSortOrderChange(v as 'asc' | 'desc')}>
          <SelectTrigger className="md:col-span-2">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="desc">Duration: Longest</SelectItem>
            <SelectItem value="asc">Duration: Shortest</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {matches.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-secondary/50">
            <Trophy className="h-8 w-8 text-muted-foreground" />
          </div>
          <h3 className="mb-2 text-lg font-semibold text-foreground">No matches found</h3>
          <p className="text-muted-foreground">Try changing date range or sorting.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {matches.map((match, index) => (
        <div
          key={match.id ?? `m-${index}`}
          className="cursor-pointer rounded-lg border border-border bg-card/50 p-4 transition-all hover:border-primary/30 hover:shadow-[0_0_15px_rgba(0,212,255,0.1)]"
          onClick={() => {
            if (match.id) router.push(`/matches/${encodeURIComponent(String(match.id))}`);
          }}
        >
          <div className="flex items-center justify-between gap-4">
            <div
              className={cn(
                'relative flex flex-1 items-center justify-end gap-3',
                match.winner === 'radiant' && 'relative'
              )}
            >
              {match.winner === 'radiant' && (
                <Badge className="absolute -left-2 -top-2 border-0 bg-emerald-500/20 text-xs text-emerald-400">
                  Winner
                </Badge>
              )}
              <div className="text-right">
                <p
                  className={cn(
                    'font-semibold',
                    match.winner === 'radiant' ? 'text-emerald-400' : 'text-foreground'
                  )}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (match.radiantTeam.id != null) {
                      router.push(`/teams/${encodeURIComponent(String(match.radiantTeam.id))}`);
                    }
                  }}
                >
                  {match.radiantTeam.name}
                </p>
                <p className="text-xs text-muted-foreground">Radiant</p>
              </div>
              <Avatar
                className={cn(
                  'h-10 w-10 border-2',
                  match.winner === 'radiant'
                    ? 'border-emerald-500/50 shadow-[0_0_10px_rgba(16,185,129,0.3)]'
                    : 'border-border'
                )}
              >
                <AvatarImage src={match.radiantTeam.logo} />
                <AvatarFallback className="bg-secondary text-sm">
                  {match.radiantTeam.name.substring(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
            </div>

            <div className="flex items-center gap-3 px-4">
              <span
                className={cn(
                  'text-2xl font-bold tabular-nums',
                  match.winner === 'radiant' ? 'text-emerald-400' : 'text-foreground'
                )}
              >
                {match.radiantScore}
              </span>
              <span className="text-muted-foreground">-</span>
              <span
                className={cn(
                  'text-2xl font-bold tabular-nums',
                  match.winner === 'dire' ? 'text-red-400' : 'text-foreground'
                )}
              >
                {match.direScore}
              </span>
            </div>

            <div className={cn('relative flex flex-1 items-center gap-3', match.winner === 'dire' && 'relative')}>
              {match.winner === 'dire' && (
                <Badge className="absolute -right-2 -top-2 border-0 bg-red-500/20 text-xs text-red-400">
                  Winner
                </Badge>
              )}
              <Avatar
                className={cn(
                  'h-10 w-10 border-2',
                  match.winner === 'dire'
                    ? 'border-red-500/50 shadow-[0_0_10px_rgba(239,68,68,0.3)]'
                    : 'border-border'
                )}
              >
                <AvatarImage src={match.direTeam.logo} />
                <AvatarFallback className="bg-secondary text-sm">
                  {match.direTeam.name.substring(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div>
                <p
                  className={cn('font-semibold', match.winner === 'dire' ? 'text-red-400' : 'text-foreground')}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (match.direTeam.id != null) {
                      router.push(`/teams/${encodeURIComponent(String(match.direTeam.id))}`);
                    }
                  }}
                >
                  {match.direTeam.name}
                </p>
                <p className="text-xs text-muted-foreground">Dire</p>
              </div>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-center gap-4 border-t border-border pt-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {formatDuration(match.duration)}
            </span>
            {match.playedAt && <span>{formatDate(match.playedAt)}</span>}
          </div>
        </div>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Page {page} • {totalCount} matches
        </p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" disabled={!hasPrev || isLoading} onClick={() => onPageChange(page - 1)}>
            Previous
          </Button>
          <Button variant="outline" size="sm" disabled={!hasNext || isLoading} onClick={() => onPageChange(page + 1)}>
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
