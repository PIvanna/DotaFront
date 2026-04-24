'use client';

import Link from 'next/link';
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
import { Sword, Skull, Users, Coins, Zap, Crosshair } from 'lucide-react';
import type { MatchPlayerStats } from '@/lib/api-service';
import { heroPortraitUrl } from '@/lib/hero-image';
import { cn } from '@/lib/utils';

interface PlayerStatsTableProps {
  players: MatchPlayerStats[];
  side: 'radiant' | 'dire';
  totalGold?: number;
}

export function PlayerStatsTable({ players, side, totalGold }: PlayerStatsTableProps) {
  const isRadiant = side === 'radiant';
  const sideName = isRadiant ? 'Radiant' : 'Dire';

  const formatNumber = (num: number) => {
    if (num >= 1000) {
      return `${(num / 1000).toFixed(1)}k`;
    }
    return num.toString();
  };

  const computedTotal =
    totalGold ??
    players.reduce((acc, p) => acc + (Number(p.netWorth) || 0), 0);

  const getKdaColor = (kda: number) => {
    if (kda >= 5) return 'text-emerald-400';
    if (kda >= 3) return 'text-amber-400';
    if (kda >= 1) return 'text-foreground';
    return 'text-rose-400';
  };

  const mvpIndex = players.reduce((maxIdx, player, idx, arr) => {
    const currentKda = (player.kills + player.assists) / Math.max(player.deaths, 1);
    const maxKda =
      (arr[maxIdx]!.kills + arr[maxIdx]!.assists) / Math.max(arr[maxIdx]!.deaths, 1);
    return currentKda > maxKda ? idx : maxIdx;
  }, 0);

  const rowHighlight = isRadiant ? 'bg-emerald-500/5' : 'bg-rose-500/5';

  return (
    <div
      className={cn(
        'overflow-hidden rounded-xl border',
        isRadiant ? 'border-emerald-500/30' : 'border-rose-500/30',
      )}
    >
      <div
        className={cn(
          'flex items-center justify-between px-4 py-3',
          isRadiant ? 'bg-emerald-500/10' : 'bg-rose-500/10',
        )}
      >
        <div className="flex items-center gap-3">
          <Badge className={isRadiant ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'}>
            {sideName}
          </Badge>
          <span className="text-sm text-muted-foreground">{players.length} Players</span>
        </div>
        <div className="flex items-center gap-2">
          <Coins className={cn('h-4 w-4', isRadiant ? 'text-emerald-400' : 'text-rose-400')} />
          <span
            className={cn(
              'font-semibold',
              isRadiant ? 'text-emerald-400' : 'text-rose-400',
            )}
          >
            {formatNumber(computedTotal)} Gold
          </span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="border-border/30 hover:bg-transparent">
              <TableHead className="w-[200px] text-muted-foreground">Player</TableHead>
              <TableHead className="text-center text-muted-foreground">
                <div className="flex items-center justify-center gap-1">
                  <Sword className="h-3 w-3" /> K
                </div>
              </TableHead>
              <TableHead className="text-center text-muted-foreground">
                <div className="flex items-center justify-center gap-1">
                  <Skull className="h-3 w-3" /> D
                </div>
              </TableHead>
              <TableHead className="text-center text-muted-foreground">
                <div className="flex items-center justify-center gap-1">
                  <Users className="h-3 w-3" /> A
                </div>
              </TableHead>
              <TableHead className="text-center text-muted-foreground">KDA</TableHead>
              <TableHead className="text-center text-muted-foreground">
                <div className="flex items-center justify-center gap-1">
                  <Coins className="h-3 w-3" /> GPM
                </div>
              </TableHead>
              <TableHead className="text-center text-muted-foreground">
                <div className="flex items-center justify-center gap-1">
                  <Zap className="h-3 w-3" /> XPM
                </div>
              </TableHead>
              <TableHead className="bg-amber-500/15 text-center font-bold text-amber-200 ring-1 ring-amber-500/25">
                Net Worth
              </TableHead>
              <TableHead className="text-center text-muted-foreground">
                <div className="flex items-center justify-center gap-1">
                  <Crosshair className="h-3 w-3" /> Hero DMG
                </div>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {players.map((player, index) => {
              const kda = (player.kills + player.assists) / Math.max(player.deaths, 1);
              const isMvp = index === mvpIndex;
              const portrait = heroPortraitUrl(player.heroIcon);
              const nameCell =
                player.playerId && player.playerId !== '0' ? (
                  <Link
                    href={`/players/${encodeURIComponent(player.playerId)}`}
                    className="font-semibold text-foreground underline-offset-4 hover:text-primary hover:underline"
                  >
                    {player.playerName}
                  </Link>
                ) : (
                  <span className="font-semibold text-foreground">{player.playerName}</span>
                );

              return (
                <TableRow
                  key={`${player.playerName}-${player.heroName}-${index}`}
                  className={cn(
                    'border-border/20 transition-colors hover:bg-secondary/30',
                    isMvp ? rowHighlight : '',
                  )}
                >
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <Avatar
                          className={cn(
                            'h-10 w-10 border-2',
                            isRadiant ? 'border-emerald-500/50' : 'border-rose-500/50',
                          )}
                        >
                          <AvatarImage src={portrait} alt={player.heroName} />
                          <AvatarFallback
                            className={cn(
                              'text-xs',
                              isRadiant
                                ? 'bg-emerald-500/10 text-emerald-400'
                                : 'bg-rose-500/10 text-rose-400',
                            )}
                          >
                            {player.heroName.slice(0, 2)}
                          </AvatarFallback>
                        </Avatar>
                        {isMvp && (
                          <div
                            className={cn(
                              'absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full',
                              isRadiant ? 'bg-emerald-500' : 'bg-rose-500',
                            )}
                          >
                            <span className="text-[8px] font-bold text-white">MVP</span>
                          </div>
                        )}
                      </div>
                      <div>
                        {nameCell}
                        <p className="text-xs text-muted-foreground">{player.heroName}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <span className="font-semibold text-emerald-400">{player.kills}</span>
                  </TableCell>
                  <TableCell className="text-center">
                    <span className="font-semibold text-rose-400">{player.deaths}</span>
                  </TableCell>
                  <TableCell className="text-center">
                    <span className="font-semibold text-muted-foreground">{player.assists}</span>
                  </TableCell>
                  <TableCell className="text-center">
                    <span className={cn('font-bold', getKdaColor(kda))}>{kda.toFixed(2)}</span>
                  </TableCell>
                  <TableCell className="text-center">
                    <span className="font-semibold text-amber-400">{player.gpm}</span>
                  </TableCell>
                  <TableCell className="text-center">
                    <span className="font-semibold text-cyan-400">{player.xpm}</span>
                  </TableCell>
                  <TableCell className="bg-amber-500/10 text-center ring-1 ring-amber-500/15">
                    <span className="font-bold tabular-nums text-yellow-200 drop-shadow-[0_0_8px_rgba(250,204,21,0.35)]">
                      {formatNumber(player.netWorth)}
                    </span>
                  </TableCell>
                  <TableCell className="text-center">
                    <span className="font-semibold text-orange-400">
                      {formatNumber(player.heroDamage)}
                    </span>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
