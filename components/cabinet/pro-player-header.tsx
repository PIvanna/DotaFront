'use client';

import { Crown } from 'lucide-react';
import { Line, LineChart, ResponsiveContainer } from 'recharts';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';

interface ProPlayerHeaderProps {
  player: {
    nickname: string;
    avatar?: string;
    teamName?: string;
    teamLogo?: string;
    countryCode?: string;
    worldRank?: number;
  };
  formData: number[];
}

export function ProPlayerHeader({ player, formData }: ProPlayerHeaderProps) {
  const normalizedForm = formData.length > 0 ? formData : [0];
  const currentForm = normalizedForm[normalizedForm.length - 1] ?? 0;
  const sparklineData = normalizedForm.map((value, index) => ({ index, value }));

  return (
    <Card className="border-[#1e293b] bg-[#0f172a]/80 backdrop-blur-xl overflow-hidden relative p-6">
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-cyan-500 via-purple-500 to-amber-500" />
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
        <div className="relative">
          <Avatar className="h-20 w-20 border-2 border-amber-500 shadow-[0_0_30px_rgba(251,191,36,0.3)]">
            <AvatarImage src={player.avatar || ''} alt={player.nickname} />
            <AvatarFallback className="bg-amber-500/20 text-amber-400 font-bold">
              {player.nickname.slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          {(player.worldRank ?? 0) > 0 && (player.worldRank ?? 9999) <= 10 ? (
            <div className="absolute -top-2 -right-2 h-7 w-7 rounded-full bg-amber-400 text-slate-900 flex items-center justify-center">
              <Crown className="h-4 w-4" />
            </div>
          ) : null}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-2xl font-bold text-slate-100">{player.nickname}</h2>
            <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/30">PRO PLAYER</Badge>
          </div>
          <div className="mt-2 text-sm text-slate-400 flex flex-wrap items-center gap-3">
            <span>{player.teamName || 'No Team'}</span>
            {player.countryCode ? <span>{player.countryCode}</span> : null}
            {player.worldRank ? <span className="text-amber-400 font-semibold">#{player.worldRank}</span> : null}
          </div>
        </div>
        <div className="w-full sm:w-44">
          <p className="text-xs text-slate-400 mb-1">Current Form</p>
          <div className="h-12">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={sparklineData}>
                <Line type="monotone" dataKey="value" stroke="#00d4ff" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="text-right text-cyan-400 font-semibold">{currentForm.toFixed(1)}%</p>
        </div>
      </div>
    </Card>
  );
}
