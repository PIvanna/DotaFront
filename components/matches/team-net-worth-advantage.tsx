'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Coins, TrendingUp } from 'lucide-react';
import { cn } from '@/lib/utils';

function formatGold(n: number) {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(
    Math.round(n),
  );
}

interface TeamNetWorthAdvantageProps {
  radiantTotal: number;
  direTotal: number;
  radiantTeamName: string;
  direTeamName: string;
  /** Хто виграв матч (для підсвітки, якщо збіг з лідером за NW). */
  winner: 'radiant' | 'dire';
}

export function TeamNetWorthAdvantage({
  radiantTotal,
  direTotal,
  radiantTeamName,
  direTeamName,
  winner,
}: TeamNetWorthAdvantageProps) {
  const diff = radiantTotal - direTotal;
  const ahead: 'radiant' | 'dire' | 'even' =
    diff > 0 ? 'radiant' : diff < 0 ? 'dire' : 'even';
  const abs = Math.abs(diff);

  const advantageLine =
    ahead === 'even' ?
      'Рівний сумарний net worth.'
    : ahead === 'radiant' ?
      `${radiantTeamName} +${formatGold(abs)}`
    : `${direTeamName} +${formatGold(abs)}`;

  const leaderMatchesWinner = ahead !== 'even' && ahead === winner;

  return (
    <Card className="border-amber-500/25 bg-gradient-to-br from-amber-500/10 via-card/80 to-card/50">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-lg text-amber-100">
          <Coins className="h-5 w-5 text-amber-400" />
          Перевага команд за Net Worth
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">
              {radiantTeamName}
            </p>
            <p className="text-2xl font-bold tabular-nums text-emerald-400">
              {formatGold(radiantTotal)}
            </p>
          </div>
          <div className="text-center text-muted-foreground">проти</div>
          <div className="text-right">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">
              {direTeamName}
            </p>
            <p className="text-2xl font-bold tabular-nums text-rose-400">
              {formatGold(direTotal)}
            </p>
          </div>
        </div>
        <div
          className={cn(
            'flex flex-wrap items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-950/40 px-4 py-3',
          )}
        >
          <TrendingUp className="h-5 w-5 shrink-0 text-amber-400" />
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-amber-200/80">
              Перевага
            </p>
            <p className="text-lg font-bold tracking-tight text-amber-100">{advantageLine}</p>
            {leaderMatchesWinner ?
              <p className="mt-1 text-xs text-amber-300/90">
                Лідер за net worth збігся з переможцем матчу.
              </p>
            : ahead !== 'even' && ahead !== winner ?
              <p className="mt-1 text-xs text-muted-foreground">
                Переможець не мав більшого сумарного net worth.
              </p>
            : null}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
