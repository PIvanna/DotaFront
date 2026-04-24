'use client';

import { useState, useEffect } from 'react';
import { Swords, TrendingUp } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TeamData {
  name: string;
  logo: string;
  winRate: number;
}

const mockTeams: TeamData[] = [
  { name: 'Team Liquid', logo: 'TL', winRate: 67 },
  { name: 'OG', logo: 'OG', winRate: 71 },
];

export function MatchPredictionCard() {
  const [prediction, setPrediction] = useState(58);
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setIsAnimating(true);
      setPrediction((prev) => {
        const change = Math.random() > 0.5 ? 1 : -1;
        const newValue = prev + change;
        return Math.max(45, Math.min(75, newValue));
      });
      window.setTimeout(() => setIsAnimating(false), 500);
    }, 3000);

    return () => window.clearInterval(interval);
  }, []);

  return (
    <div className="relative w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-[0_0_40px_rgba(0,212,255,0.1)]">
      <div className="absolute -inset-px rounded-2xl bg-gradient-to-r from-primary/20 via-transparent to-accent/20 blur-sm" />

      <div className="relative">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 animate-pulse rounded-full bg-success" />
            <span className="text-xs font-medium text-success">LIVE PREDICTION</span>
          </div>
          <span className="text-xs text-muted-foreground">Match ID: #2847291</span>
        </div>

        <div className="mb-6 flex items-center justify-between gap-4">
          <div className="flex flex-col items-center gap-2">
            <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-primary/10 text-xl font-bold text-primary shadow-[0_0_20px_rgba(0,212,255,0.2)]">
              {mockTeams[0].logo}
            </div>
            <span className="text-sm font-medium text-foreground">{mockTeams[0].name}</span>
            <span className="text-xs text-muted-foreground">{mockTeams[0].winRate}% WR</span>
          </div>

          <div className="flex flex-col items-center gap-2">
            <Swords className="h-6 w-6 text-accent" />
            <span className="text-xs font-bold text-muted-foreground">VS</span>
          </div>

          <div className="flex flex-col items-center gap-2">
            <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-accent/10 text-xl font-bold text-accent shadow-[0_0_20px_rgba(251,191,36,0.2)]">
              {mockTeams[1].logo}
            </div>
            <span className="text-sm font-medium text-foreground">{mockTeams[1].name}</span>
            <span className="text-xs text-muted-foreground">{mockTeams[1].winRate}% WR</span>
          </div>
        </div>

        <div className="mb-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs text-muted-foreground">AI Prediction</span>
            <div className="flex items-center gap-1">
              <TrendingUp
                className={cn('h-4 w-4', isAnimating ? 'animate-pulse text-success' : 'text-primary')}
              />
              <span
                className={cn(
                  'text-sm font-bold transition-all',
                  isAnimating ? 'scale-110 text-success' : 'text-primary'
                )}
              >
                {prediction}%
              </span>
            </div>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-secondary">
            <div
              className="h-full rounded-full bg-gradient-to-r from-primary to-primary/70 transition-all duration-500 ease-out"
              style={{ width: `${prediction}%` }}
            />
          </div>
          <div className="mt-1 flex justify-between">
            <span className="text-xs text-primary">{mockTeams[0].name}</span>
            <span className="text-xs text-muted-foreground">{100 - prediction}%</span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 border-t border-border pt-4">
          <div className="text-center">
            <p className="text-lg font-bold text-foreground">89%</p>
            <p className="text-xs text-muted-foreground">Accuracy</p>
          </div>
          <div className="text-center">
            <p className="text-lg font-bold text-accent">2.1x</p>
            <p className="text-xs text-muted-foreground">Odds</p>
          </div>
          <div className="text-center">
            <p className="text-lg font-bold text-primary">HIGH</p>
            <p className="text-xs text-muted-foreground">Confidence</p>
          </div>
        </div>
      </div>
    </div>
  );
}
