'use client';

import { Card, CardContent } from '@/components/ui/card';
import type { PlayerSignatureHero } from '@/lib/api-service';

interface SignatureHeroesProps {
  heroes: PlayerSignatureHero[];
}

export function SignatureHeroes({ heroes }: SignatureHeroesProps) {
  return (
    <div className="mb-8">
      <h2 className="text-xl font-bold text-foreground mb-4">Signature Heroes</h2>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {heroes.slice(0, 3).map((hero, index) => (
          <Card key={`${hero.heroId}-${index}`} className="border-border bg-card/50">
            <CardContent className="p-4">
              <p className="font-semibold text-foreground">{hero.heroName}</p>
              <p className="text-sm text-muted-foreground">{hero.matches} matches</p>
              <p className="text-sm text-primary mt-1">{hero.winRate.toFixed(1)}% WR</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

