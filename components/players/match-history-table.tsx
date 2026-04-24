'use client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { PlayerRecentMatch } from '@/lib/api-service';

interface MatchHistoryTableProps {
  matches: PlayerRecentMatch[];
}

export function MatchHistoryTable({ matches }: MatchHistoryTableProps) {
  return (
    <Card className="border-border bg-card/50">
      <CardHeader>
        <CardTitle>Recent Matches</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {matches.map((match) => {
          const kda = match.deaths > 0 ? (match.kills + match.assists) / match.deaths : match.kills + match.assists;
          return (
            <div key={match.matchId} className="flex items-center justify-between rounded border border-border/60 px-3 py-2">
              <div>
                <p className="text-foreground">
                  {match.heroName} • {match.kills}/{match.deaths}/{match.assists}
                </p>
                <p className="text-xs text-muted-foreground">KDA {kda.toFixed(2)} • {match.result}</p>
              </div>
              <p className="text-xs text-muted-foreground">Match #{match.matchId}</p>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

