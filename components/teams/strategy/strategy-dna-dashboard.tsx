'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { PlaystyleMatrix } from './playstyle-matrix';
import { SignatureHeroesBar } from './signature-heroes-bar';
import { ObjectiveMastery } from './objective-mastery';
import { getTeamAnalytics, type TeamAnalytics } from '@/lib/api-service';
import { Brain, Dna, Lock } from 'lucide-react';
import { Spinner } from '@/components/ui/spinner';

interface StrategyDNADashboardProps {
  teamId: string;
  teamName: string;
  teamTag: string;
}

export function StrategyDNADashboard({ teamId, teamName, teamTag }: StrategyDNADashboardProps) {
  const [data, setData] = useState<TeamAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setData(null);
    void (async () => {
      const res = await getTeamAnalytics(teamId);
      if (cancelled) return;
      setLoading(false);
      if (!res.success || !res.data) {
        setError(res.error ?? 'Analytics unavailable.');
        return;
      }
      setData(res.data);
    })();
    return () => {
      cancelled = true;
    };
  }, [teamId]);

  if (loading) {
    return (
      <Card className="overflow-hidden border-primary/25 bg-gradient-to-br from-card via-card to-primary/5">
        <CardContent className="flex min-h-[280px] flex-col items-center justify-center gap-6 py-16">
          <div className="relative">
            <div className="absolute inset-0 animate-ping rounded-full bg-primary/20 blur-xl" />
            <div className="relative flex h-20 w-20 items-center justify-center rounded-2xl border border-primary/40 bg-primary/10 shadow-[0_0_40px_rgba(0,212,255,0.25)]">
              <Dna className="h-10 w-10 animate-pulse text-primary" />
            </div>
          </div>
          <Spinner className="h-8 w-8 text-primary" />
          <div className="text-center">
            <p className="text-lg font-semibold tracking-tight text-foreground">Calculating DNA…</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Synthesizing matrix, signatures, and objectives for {teamName}
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error || !data) {
    return (
      <Card className="border-amber-500/25 bg-amber-500/5">
        <CardContent className="py-8 text-center">
          <Brain className="mx-auto mb-3 h-10 w-10 text-amber-500/80" />
          <p className="font-medium text-foreground">Strategy DNA unavailable</p>
          <p className="mt-1 text-sm text-muted-foreground">{error ?? 'No analytics payload.'}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="overflow-hidden border-border bg-gradient-to-r from-card/90 to-card/50 backdrop-blur-sm">
        <CardContent className="p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-primary/30 bg-gradient-to-br from-primary/20 to-accent/10 shadow-[0_0_30px_rgba(0,212,255,0.2)]">
                <Brain className="h-7 w-7 text-primary" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-foreground">
                  Strategy <span className="text-primary">DNA</span>
                </h2>
                <p className="text-sm text-muted-foreground">
                  Tactical readout for {teamName} <span className="text-muted-foreground/80">({teamTag})</span>
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant="outline" className="gap-1.5 border-accent/30 bg-accent/5 px-3 py-1 text-accent">
                <Lock className="h-3 w-3" />
                Live from API
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <PlaystyleMatrix matrix={data.matrix} />
        <SignatureHeroesBar heroes={data.signatures} />
      </div>

      <ObjectiveMastery objectives={data.objectives} />

      <Card className="border-primary/20 bg-primary/5 backdrop-blur-sm">
        <CardContent className="flex items-start gap-3 p-4">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/20">
            <Brain className="h-4 w-4 text-primary" />
          </div>
          <div>
            <h4 className="mb-1 text-sm font-semibold text-foreground">How to read this</h4>
            <p className="text-xs leading-relaxed text-muted-foreground">
              The matrix compares average game length and kills per minute across teams; your roster is
              highlighted. Signatures list heroes with enough games on this team—win rate is shown in neon.
              Objectives map tower damage per minute to <span className="text-primary">Tower crusher</span> and
              win rate in 40+ minute games to <span className="text-amber-300">Endurance</span>.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
