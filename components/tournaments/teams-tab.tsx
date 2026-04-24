'use client';

import { Users } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import type { TournamentTeamRow } from '@/lib/api-service';

interface TeamsTabProps {
  teams: TournamentTeamRow[];
  search: string;
  onSearchChange: (value: string) => void;
  sortOrder: 'asc' | 'desc';
  onSortOrderChange: (value: 'asc' | 'desc') => void;
  page: number;
  totalCount: number;
  pageSize: number;
  isLoading?: boolean;
  onPageChange: (page: number) => void;
}

export function TeamsTab({
  teams,
  search,
  onSearchChange,
  sortOrder,
  onSortOrderChange,
  page,
  totalCount,
  pageSize,
  isLoading = false,
  onPageChange,
}: TeamsTabProps) {
  const router = useRouter();
  const getWinRateColor = (winRate: number) => {
    if (winRate >= 70) return 'text-emerald-400 bg-emerald-500/20';
    if (winRate >= 55) return 'text-primary bg-primary/20';
    if (winRate >= 45) return 'text-accent bg-accent/20';
    if (winRate >= 35) return 'text-orange-400 bg-orange-500/20';
    return 'text-red-400 bg-red-500/20';
  };

  const getRankBadge = (rank: number) => {
    if (rank === 1) return 'bg-amber-500/20 text-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.3)]';
    if (rank === 2) return 'bg-slate-400/20 text-slate-300';
    if (rank === 3) return 'bg-amber-700/20 text-amber-600';
    return 'bg-secondary text-muted-foreground';
  };

  const hasPrev = page > 1;
  const hasNext = page * pageSize < totalCount;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-3">
        <Input
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search teams..."
          className="md:col-span-2"
        />
        <Select value={sortOrder} onValueChange={(v) => onSortOrderChange(v as 'asc' | 'desc')}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="desc">Win Rate: High-Low</SelectItem>
            <SelectItem value="asc">Win Rate: Low-High</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {teams.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-border py-16 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-secondary/50">
            <Users className="h-8 w-8 text-muted-foreground" />
          </div>
          <h3 className="mb-2 text-lg font-semibold text-foreground">No teams found</h3>
          <p className="text-muted-foreground">Try changing search or sorting filters.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-border">
          <Table>
            <TableHeader>
              <TableRow className="bg-secondary/30 hover:bg-secondary/30">
                <TableHead className="w-16 text-center">Rank</TableHead>
                <TableHead>Team</TableHead>
                <TableHead className="text-center">Win Rate</TableHead>
                <TableHead className="text-center">Games Played</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {teams.map((team) => (
                <TableRow
                  key={team.id}
                  className={cn(
                    'cursor-pointer transition-all hover:bg-secondary/20',
                    team.rank === 1 && 'bg-accent/5 hover:bg-accent/10'
                  )}
                  onClick={() => router.push(`/teams/${encodeURIComponent(String(team.id))}`)}
                >
                  <TableCell className="text-center">
                    <Badge className={cn('border-0 font-bold', getRankBadge(team.rank))}>#{team.rank}</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar
                        className={cn(
                          'h-10 w-10 border-2',
                          team.rank === 1
                            ? 'border-accent/50 shadow-[0_0_10px_rgba(251,191,36,0.2)]'
                            : 'border-border'
                        )}
                      >
                        <AvatarImage src={team.logo} />
                        <AvatarFallback className="bg-secondary text-sm font-medium">
                          {team.name.substring(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <span className={cn('font-semibold', team.rank === 1 ? 'text-accent' : 'text-foreground')}>
                        {team.name}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge className={cn('border-0 font-mono font-semibold', getWinRateColor(team.winRate))}>
                      {team.winRate.toFixed(1)}%
                    </Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    <span className="text-muted-foreground">{team.gamesPlayed}</span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Page {page} • {totalCount} teams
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
