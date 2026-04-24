'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Clock, Flame, Scale } from 'lucide-react';

interface MetabolicPulseProps {
  avgDuration: number;
  bloodinessIndex: number;
  radiantWinRate: number;
  direWinRate: number;
}

export function MetabolicPulse({
  avgDuration,
  bloodinessIndex,
  radiantWinRate,
  direWinRate,
}: MetabolicPulseProps) {
  const formatDuration = (minutes: number) => {
    const hrs = Math.floor(minutes / 60);
    const mins = Math.round(minutes % 60);
    return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
  };

  const getBloodinessLabel = (kpm: number) => {
    if (kpm >= 1.5) return 'Bloodbath';
    if (kpm >= 1.2) return 'Chaotic';
    if (kpm >= 0.9) return 'Active';
    return 'Strategic';
  };

  return (
    <div className="grid gap-4 md:grid-cols-3">
      <Card className="group relative overflow-hidden border-border/50 bg-gradient-to-br from-cyan-500/10 via-card/50 to-card/30 backdrop-blur-xl transition-all duration-500 hover:border-cyan-500/40 hover:shadow-[0_0_40px_rgba(0,212,255,0.15)]">
        <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
        <div className="absolute -right-16 -top-16 h-32 w-32 rounded-full bg-cyan-500/20 blur-3xl transition-transform duration-500 group-hover:scale-150" />
        <CardContent className="relative p-6">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 animate-pulse rounded-full bg-cyan-400" />
                <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400/80">
                  Avg duration
                </p>
              </div>
              <p className="mt-3 text-5xl font-black tracking-tight text-cyan-400 drop-shadow-[0_0_20px_rgba(0,212,255,0.5)]">
                {formatDuration(avgDuration)}
              </p>
              <p className="mt-2 text-sm text-muted-foreground">Average match length</p>
            </div>
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-500/20 bg-cyan-500/10 shadow-[0_0_20px_rgba(0,212,255,0.2)]">
              <Clock className="h-7 w-7 text-cyan-400" />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="group relative overflow-hidden border-border/50 bg-gradient-to-br from-rose-500/10 via-card/50 to-card/30 backdrop-blur-xl transition-all duration-500 hover:border-rose-500/40 hover:shadow-[0_0_40px_rgba(244,63,94,0.15)]">
        <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
        <div className="absolute -right-16 -top-16 h-32 w-32 rounded-full bg-rose-500/20 blur-3xl transition-transform duration-500 group-hover:scale-150" />
        <CardContent className="relative p-6">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 animate-pulse rounded-full bg-rose-400" />
                <p className="text-xs font-semibold uppercase tracking-widest text-rose-400/80">
                  Bloodiness index
                </p>
              </div>
              <p className="mt-3 text-5xl font-black tracking-tight text-rose-400 drop-shadow-[0_0_20px_rgba(244,63,94,0.5)]">
                {bloodinessIndex.toFixed(2)}
              </p>
              <div className="mt-2 flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Kills / min</span>
                <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-xs font-semibold text-rose-400">
                  {getBloodinessLabel(bloodinessIndex)}
                </span>
              </div>
            </div>
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-500/20 bg-rose-500/10 shadow-[0_0_20px_rgba(244,63,94,0.2)]">
              <Flame className="h-7 w-7 text-rose-400" />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="group relative overflow-hidden border-border/50 bg-gradient-to-br from-amber-500/10 via-card/50 to-card/30 backdrop-blur-xl transition-all duration-500 hover:border-amber-500/40 hover:shadow-[0_0_40px_rgba(245,158,11,0.15)]">
        <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
        <div className="absolute -right-16 -top-16 h-32 w-32 rounded-full bg-amber-500/20 blur-3xl transition-transform duration-500 group-hover:scale-150" />
        <CardContent className="relative p-6">
          <div className="mb-4 flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-400" />
                <p className="text-xs font-semibold uppercase tracking-widest text-amber-400/80">
                  Faction balance
                </p>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">Radiant vs Dire</p>
            </div>
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-500/20 bg-amber-500/10 shadow-[0_0_20px_rgba(245,158,11,0.2)]">
              <Scale className="h-7 w-7 text-amber-400" />
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-sm font-bold">
              <span className="text-emerald-400 drop-shadow-[0_0_10px_rgba(16,185,129,0.5)]">
                {radiantWinRate.toFixed(1)}%
              </span>
              <span className="text-rose-400 drop-shadow-[0_0_10px_rgba(244,63,94,0.5)]">
                {direWinRate.toFixed(1)}%
              </span>
            </div>
            <div className="relative h-4 overflow-hidden rounded-full border border-border/50 bg-secondary/50">
              <div
                className="absolute inset-y-0 left-0 bg-gradient-to-r from-emerald-600 to-emerald-400 transition-all duration-500"
                style={{ width: `${Math.min(100, Math.max(0, radiantWinRate))}%` }}
              >
                <div className="absolute inset-0 bg-gradient-to-b from-white/20 to-transparent" />
              </div>
              <div
                className="absolute inset-y-0 right-0 bg-gradient-to-l from-rose-600 to-rose-400 transition-all duration-500"
                style={{ width: `${Math.min(100, Math.max(0, direWinRate))}%` }}
              >
                <div className="absolute inset-0 bg-gradient-to-b from-white/20 to-transparent" />
              </div>
              <div
                className="absolute bottom-0 top-0 w-px bg-white/80 shadow-[0_0_10px_rgba(255,255,255,0.8)]"
                style={{ left: `${Math.min(100, Math.max(0, radiantWinRate))}%`, transform: 'translateX(-50%)' }}
              />
            </div>
            <div className="flex justify-between text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                Radiant
              </span>
              <span className="flex items-center gap-1">
                Dire
                <span className="h-2 w-2 rounded-full bg-rose-400" />
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
