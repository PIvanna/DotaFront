'use client';

import { motion } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Trophy } from 'lucide-react';
import { CountryFlag } from '@/components/players/country-flag';

interface PlayerData {
  nickname: string;
  avatar?: string;
  country?: string;
  countryCode?: string;
  steamId?: string | number;
  lastMatch?: string;
  isActive?: boolean;
  winrate: number;
}

interface TeamData {
  id?: number;
  name: string;
  tag?: string;
  logo?: string;
  rank?: number;
  wins?: number;
  losses?: number;
}

interface PlayerHeroHeaderProps {
  player: PlayerData;
  team?: TeamData | null;
  onTeamClick?: (teamId: number) => void;
}

export function PlayerHeroHeader({ player, team, onTeamClick }: PlayerHeroHeaderProps) {
  const initials = player.nickname.substring(0, 2).toUpperCase();

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="space-y-4"
    >
      <Card className="rounded-xl border border-slate-700 bg-slate-800/50 backdrop-blur-sm p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="flex items-center gap-4">
            <Avatar className="h-[72px] w-[72px] border-2 border-cyan-400 shadow-[0_0_20px_rgba(0,212,255,0.4)]">
              <AvatarImage src={player.avatar} alt={player.nickname} />
              <AvatarFallback className="bg-slate-900 text-cyan-400 text-xl font-bold">
                {initials}
              </AvatarFallback>
            </Avatar>

            <div>
              <h1 className="text-2xl font-bold text-white">
                Player <span className="text-cyan-400">{player.nickname}</span>
              </h1>

              {player.countryCode && (
                <div className="flex items-center gap-2 mt-1">
                  <Badge variant="outline" className="bg-slate-900/60 border-slate-600 text-slate-300 flex items-center gap-1.5">
                    <CountryFlag countryCode={player.countryCode} />
                    {player.countryCode}
                  </Badge>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 mt-3">
                <Badge
                  variant="outline"
                  className={player.isActive !== false
                    ? 'border-emerald-500/50 text-emerald-400'
                    : 'border-slate-600 text-slate-400'}
                >
                  <span className={`w-2 h-2 rounded-full mr-1.5 ${player.isActive !== false ? 'bg-emerald-400' : 'bg-slate-500'}`} />
                  {player.isActive !== false ? 'Active Player' : 'Inactive'}
                </Badge>
                {player.steamId && (
                  <Badge variant="outline" className="bg-slate-900/60 border-slate-700 text-slate-400 font-mono text-xs">
                    Steam ID: {player.steamId}
                  </Badge>
                )}
                {player.lastMatch && (
                  <Badge variant="outline" className="bg-slate-900/60 border-slate-700 text-slate-400 text-xs">
                    Last match: {player.lastMatch}
                  </Badge>
                )}
              </div>
            </div>
          </div>

          <div className="text-right">
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.3, type: 'spring', stiffness: 200 }}
              className="text-5xl font-bold text-cyan-400 font-mono"
              style={{ textShadow: '0 0 30px rgba(0,212,255,0.5)' }}
            >
              {player.winrate.toFixed(1)}%
            </motion.div>
            <p className="text-slate-400 text-sm mt-1">All-time winrate</p>
          </div>
        </div>
      </Card>

      {team && (
        <Card
          className={`rounded-xl border border-slate-700 bg-slate-800/50 backdrop-blur-sm p-4 ${team.id ? 'cursor-pointer hover:border-cyan-500/40 transition-colors' : ''}`}
          onClick={() => (team.id ? onTeamClick?.(team.id) : undefined)}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-9 h-9 rounded-lg bg-cyan-500/20 border border-cyan-500/30 flex items-center justify-center overflow-hidden">
                {team.logo ? (
                  <img src={team.logo} alt={team.name} className="w-full h-full object-contain" />
                ) : (
                  <span className="text-cyan-400 font-bold text-sm">{team.tag ?? team.name.slice(0, 2).toUpperCase()}</span>
                )}
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-white">{team.name}</span>
                  {team.rank != null && (
                    <>
                      <span className="text-slate-500">•</span>
                      <span className="text-slate-400">Rank #{team.rank}</span>
                    </>
                  )}
                </div>
                {(team.wins != null || team.losses != null) && (
                  <div className="flex items-center gap-1 text-sm mt-0.5">
                    <span className="text-emerald-400 font-bold">{team.wins ?? 0}W</span>
                    <span className="text-slate-500">/</span>
                    <span className="text-rose-400 font-bold">{team.losses ?? 0}L</span>
                  </div>
                )}
              </div>
            </div>

            {team.rank != null && (
              <Badge
                className={`px-3 py-1.5 ${
                  team.rank <= 3
                    ? 'bg-amber-500/20 text-amber-400 border-amber-500/30 shadow-[0_0_15px_rgba(251,191,36,0.3)]'
                    : 'bg-slate-700/50 text-slate-300 border-slate-600'
                }`}
              >
                <Trophy className={`w-3.5 h-3.5 mr-1.5 ${team.rank <= 3 ? 'text-amber-400' : 'text-slate-400'}`} />
                #{team.rank} World
              </Badge>
            )}
          </div>
          {team.id && (
            <div className="mt-3 text-xs text-cyan-400/80">
              Tap to open team page
            </div>
          )}
        </Card>
      )}
    </motion.div>
  );
}
