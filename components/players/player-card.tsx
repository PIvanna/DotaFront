'use client';

import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import type { Player } from '@/lib/api-service';
import { TrendingUp, Coins } from 'lucide-react';
import { CountryFlag } from '@/components/players/country-flag';

interface PlayerCardProps {
  player: Player;
  rank?: number;
}

export function PlayerCard({ player, rank }: PlayerCardProps) {
  const isTopRanked = rank !== undefined && rank <= 3;

  return (
    <Link href={`/players/${player.id}`}>
      <Card
        className={cn(
          'group relative overflow-hidden border-border bg-card transition-all duration-300 hover:border-primary/50 hover:shadow-[0_0_20px_rgba(0,212,255,0.15)]',
          isTopRanked && rank === 1 && 'border-amber-500/50 shadow-[0_0_15px_rgba(251,191,36,0.2)]'
        )}
      >
        {rank !== undefined && (
          <div className="absolute left-3 top-3 z-10">
            <Badge className={cn('border-0 font-bold text-sm px-2.5 py-0.5', rank === 1 ? 'bg-amber-500/20 text-amber-400' : 'bg-secondary text-muted-foreground')}>
              #{rank}
            </Badge>
          </div>
        )}

        <CardContent className="p-5">
          <div className="flex items-start gap-4">
            <Avatar className={cn('h-16 w-16 border-2 transition-all', isTopRanked && rank === 1 ? 'border-amber-400' : 'border-border group-hover:border-primary/50')}>
              <AvatarImage src={player.avatar} alt={player.nickname} />
              <AvatarFallback className="bg-secondary text-foreground font-bold text-lg">
                {player.nickname.substring(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="font-bold text-foreground group-hover:text-primary transition-colors truncate">
                  {player.nickname}
                </h3>
                <CountryFlag countryCode={player.countryCode} className="text-lg leading-none text-muted-foreground" />
              </div>

              {player.teamName && (
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-sm text-muted-foreground">{player.teamName}</span>
                </div>
              )}

              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5">
                  <Coins className="h-4 w-4 text-amber-400" />
                  <span className="text-sm">
                    <span className="font-semibold text-amber-400">{player.avgGpm.toFixed(0)}</span>
                    <span className="text-muted-foreground ml-1">GPM</span>
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <TrendingUp className="h-4 w-4 text-primary" />
                  <span className="text-sm">
                    <span className="font-semibold text-primary">{player.avgKda.toFixed(2)}</span>
                    <span className="text-muted-foreground ml-1">KDA</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

