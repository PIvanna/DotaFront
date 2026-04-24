'use client';

import Link from 'next/link';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import type { PlayerDetail } from '@/lib/api-service';
import { CountryFlag } from '@/components/players/country-flag';

interface PlayerHeroSectionProps {
  player: PlayerDetail;
}

export function PlayerHeroSection({ player }: PlayerHeroSectionProps) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-card to-card/50 mb-8 p-8">
      <Link href="/players">
        <Button variant="ghost" size="sm" className="mb-6 text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Players
        </Button>
      </Link>
      <div className="flex flex-col md:flex-row items-start md:items-center gap-8">
        <Avatar className="h-32 w-32 border-4 border-primary/50">
          <AvatarImage src={player.avatar} alt={player.nickname} />
          <AvatarFallback className="bg-primary/10 text-primary text-4xl font-bold">
            {player.nickname.substring(0, 2).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1">
          <h1 className="text-4xl font-bold text-foreground">{player.nickname}</h1>
          <p className="text-sm text-muted-foreground mt-1">
            <CountryFlag countryCode={player.countryCode} className="inline" />
          </p>
          {player.realName && <p className="text-lg text-muted-foreground">{player.realName}</p>}
          {player.teamName && <Badge className="mt-3 bg-secondary text-foreground border border-border">{player.teamName}</Badge>}
        </div>
        <div className="flex flex-col items-center justify-center p-6 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
          <span className="text-4xl font-bold text-emerald-400">{player.winRate.toFixed(1)}%</span>
          <span className="text-sm text-emerald-400/80">Win Rate</span>
        </div>
      </div>
    </div>
  );
}

