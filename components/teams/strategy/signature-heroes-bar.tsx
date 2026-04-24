'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Swords, Trophy } from 'lucide-react';
import type { TeamAnalyticsSignature } from '@/lib/api-service';

interface SignatureHeroesBarProps {
  heroes: TeamAnalyticsSignature[];
  /** Optional global meta WR for same hero pool — shows delta when both present. */
  metaWinRates?: Record<string, number>;
}

const getHeroGradient = (heroName: string) => {
  const strengthHeroes = ['Mars', 'Axe', 'Pudge', 'Tidehunter', 'Earthshaker', 'Magnus', 'Primal Beast'];
  const agilityHeroes = ['Terrorblade', 'Morphling', 'Anti-Mage', 'Phantom Assassin', 'Juggernaut', 'Slark'];
  const intelligenceHeroes = ['Storm Spirit', 'Invoker', 'Puck', 'Queen of Pain', 'Lina', 'Zeus'];

  if (strengthHeroes.some((h) => heroName.includes(h))) return 'from-red-500 to-red-700';
  if (agilityHeroes.some((h) => heroName.includes(h))) return 'from-emerald-500 to-emerald-700';
  if (intelligenceHeroes.some((h) => heroName.includes(h))) return 'from-blue-500 to-blue-700';
  return 'from-purple-500 to-purple-700';
};

function initials(heroName: string): string {
  const words = heroName.trim().split(/\s+/);
  if (words.length > 1) return (words[0]![0] + words[1]![0]).toUpperCase();
  return heroName.slice(0, 2).toUpperCase();
}

export function SignatureHeroesBar({ heroes, metaWinRates }: SignatureHeroesBarProps) {
  if (heroes.length === 0) {
    return (
      <Card className="overflow-hidden border-border bg-card/50 backdrop-blur-sm">
        <CardHeader className="pb-4">
          <CardTitle className="text-foreground">Signature heroes</CardTitle>
          <p className="text-xs text-muted-foreground">No signature data (min games threshold).</p>
        </CardHeader>
      </Card>
    );
  }

  const maxGames = Math.max(...heroes.map((h) => h.games), 1);

  return (
    <Card className="overflow-hidden border-border bg-card/50 backdrop-blur-sm">
      <CardHeader className="pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-accent/20 bg-accent/10">
            <Swords className="h-5 w-5 text-accent" />
          </div>
          <div>
            <CardTitle className="text-foreground">Signature heroes</CardTitle>
            <p className="mt-0.5 text-xs text-muted-foreground">Team win rate on signature picks</p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {heroes.map((hero, index) => {
          const meta = metaWinRates?.[hero.heroName] ?? metaWinRates?.[hero.heroName.toLowerCase()];
          const metaDiff =
            meta != null && Number.isFinite(meta) ? Math.round((hero.winRate - meta) * 10) / 10 : null;

          return (
            <div
              key={hero.heroId}
              className="group relative rounded-xl border border-border bg-secondary/20 p-4 transition-all duration-300 hover:border-primary/30 hover:bg-secondary/40 hover:shadow-[0_0_20px_rgba(0,212,255,0.1)]"
            >
              <div className="flex items-center gap-4">
                <div className="relative shrink-0">
                  <div
                    className={`flex h-14 w-14 items-center justify-center rounded-lg bg-gradient-to-br ${getHeroGradient(hero.heroName)} shadow-lg transition-shadow group-hover:shadow-[0_0_15px_rgba(0,212,255,0.3)]`}
                  >
                    <span className="text-lg font-bold text-white">{initials(hero.heroName)}</span>
                  </div>
                  {index === 0 ? (
                    <div className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-accent shadow-[0_0_10px_rgba(251,191,36,0.5)]">
                      <Trophy className="h-3 w-3 text-amber-950" />
                    </div>
                  ) : null}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <h4 className="truncate font-semibold text-foreground">{hero.heroName}</h4>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs text-muted-foreground">{hero.games} games</span>
                      <span
                        className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold tabular-nums text-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.35)]"
                        style={{ textShadow: '0 0 8px rgba(52,211,153,0.45)' }}
                      >
                        {hero.winRate.toFixed(1)}% WR
                      </span>
                      {metaDiff != null ? (
                        <span
                          className={`text-[11px] font-medium tabular-nums ${
                            metaDiff >= 0 ? 'text-emerald-300/90' : 'text-rose-400/90'
                          }`}
                        >
                          Meta {metaDiff >= 0 ? '+' : ''}
                          {metaDiff}%
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className="relative h-3 overflow-hidden rounded-full bg-secondary/50">
                    <div
                      className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-primary to-primary/60 transition-all duration-500 ease-out"
                      style={{ width: `${(hero.games / maxGames) * 100}%` }}
                    />
                    <div
                      className="absolute inset-y-0 left-0 rounded-full bg-primary/30 blur-sm"
                      style={{ width: `${(hero.games / maxGames) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
