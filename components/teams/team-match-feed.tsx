'use client';

import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import type { TeamMatch } from '@/lib/api-service';
import { Swords, Clock, Trophy } from 'lucide-react';

interface TeamMatchFeedProps {
  matches: TeamMatch[];
  teamName: string;
}

function formatDuration(minutes: number): string {
  if (!minutes || minutes <= 0) return '—';
  const hours = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  if (hours > 0) {
    return `${hours}h ${mins}m`;
  }
  return `${mins}m`;
}

function getRelativeTime(dateString: string): string {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime()) || date.getTime() <= 0) return '—';
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));

  if (diffHours < 1) return 'Just now';
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  return new Date(dateString).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function opponentHref(opponentId: string): string | null {
  const id = opponentId.trim();
  if (!id || id === '0') return null;
  if (/^\d+$/.test(id)) return `/teams/${encodeURIComponent(id)}`;
  return null;
}

export function TeamMatchFeed({ matches, teamName }: TeamMatchFeedProps) {
  const recentWins = matches.filter((m) => m.isWin).length;
  const recentLosses = matches.filter((m) => !m.isWin).length;

  return (
    <Card className="border-border bg-card/50 backdrop-blur-sm">
      <CardHeader className="border-b border-border/50 pb-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <Swords className="h-5 w-5 text-primary" />
            </div>
            <div>
              <CardTitle className="text-foreground">Recent matches</CardTitle>
              <p className="text-sm text-muted-foreground">
                Last {matches.length} games for {teamName}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1">
              {matches.slice(0, 5).map((match) => (
                <div
                  key={match.id}
                  className={cn(
                    'h-3 w-3 rounded-full',
                    match.isWin
                      ? 'bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.5)]'
                      : 'bg-rose-400 shadow-[0_0_8px_rgba(239,68,68,0.5)]',
                  )}
                  title={match.isWin ? 'Win' : 'Loss'}
                />
              ))}
            </div>
            <Badge variant="outline" className="border-emerald-500/30 text-emerald-400">
              {recentWins}W
            </Badge>
            <Badge variant="outline" className="border-rose-500/30 text-rose-400">
              {recentLosses}L
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow className="border-border/50 hover:bg-transparent">
              <TableHead className="text-muted-foreground">Opponent</TableHead>
              <TableHead className="text-center text-muted-foreground">Result</TableHead>
              <TableHead className="text-center text-muted-foreground">Score</TableHead>
              <TableHead className="text-center text-muted-foreground">Duration</TableHead>
              <TableHead className="text-right text-muted-foreground">Tournament</TableHead>
              <TableHead className="text-right text-muted-foreground">Date</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {matches.map((match) => {
              const oppLink = opponentHref(match.opponent.id);
              const rowTint = match.isWin ? 'bg-emerald-500/[0.06]' : 'bg-rose-500/[0.06]';

              const opponentCell = (
                <div className="flex items-center gap-3">
                  <Avatar className="h-10 w-10 border border-border transition-all group-hover:border-primary/50">
                    <AvatarImage src={match.opponent.logo} alt={match.opponent.name} />
                    <AvatarFallback className="bg-secondary text-xs font-bold text-foreground">
                      {match.opponent.tag}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-semibold text-foreground transition-colors group-hover:text-primary">
                      {match.opponent.name}
                    </p>
                    <p className="text-xs text-muted-foreground">{match.opponent.tag}</p>
                  </div>
                </div>
              );

              return (
                <TableRow
                  key={match.id}
                  className={cn(
                    'border-border/30 transition-colors hover:bg-secondary/30',
                    rowTint,
                  )}
                >
                  <TableCell>
                    {oppLink ? (
                      <Link href={oppLink} className="group inline-block">
                        {opponentCell}
                      </Link>
                    ) : (
                      <div className="group inline-block">{opponentCell}</div>
                    )}
                  </TableCell>

                  <TableCell className="text-center">
                    <Badge
                      className={cn(
                        'border-0 px-4 font-bold',
                        match.isWin
                          ? 'bg-emerald-500/20 text-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.3)]'
                          : 'bg-rose-500/20 text-rose-400 shadow-[0_0_10px_rgba(239,68,68,0.3)]',
                      )}
                    >
                      {match.isWin ? 'Victory' : 'Defeat'}
                    </Badge>
                  </TableCell>

                  <TableCell className="text-center">
                    <span className="text-lg font-bold">
                      <span className={match.isWin ? 'text-emerald-400' : 'text-foreground'}>
                        {match.teamScore}
                      </span>
                      <span className="mx-1 text-muted-foreground">:</span>
                      <span className={!match.isWin ? 'text-rose-400' : 'text-foreground'}>
                        {match.opponentScore}
                      </span>
                    </span>
                  </TableCell>

                  <TableCell className="text-center">
                    <div className="flex items-center justify-center gap-1 text-muted-foreground">
                      <Clock className="h-4 w-4" />
                      <span>{formatDuration(match.duration)}</span>
                    </div>
                  </TableCell>

                  <TableCell className="text-right">
                    {match.tournamentName ? (
                      <div className="flex items-center justify-end gap-1.5">
                        <Trophy className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                        <span className="max-w-[140px] truncate text-sm text-muted-foreground">
                          {match.tournamentName}
                        </span>
                      </div>
                    ) : (
                      <span className="text-sm text-muted-foreground/50">—</span>
                    )}
                  </TableCell>

                  <TableCell className="text-right">
                    <span className="text-sm text-muted-foreground">{getRelativeTime(match.playedAt)}</span>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
