'use client';

import { useMemo, useState } from 'react';
import { Link2, Search } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { CountryFlag } from '@/components/players/country-flag';
import type { PlayerLookupItem } from '@/lib/api-service';

interface LinkProAccountProps {
  players: PlayerLookupItem[];
  isLoadingPlayers: boolean;
  isLinking: boolean;
  onLink: (playerId: number) => void;
}

export function LinkProAccount({ players, isLoadingPlayers, isLinking, onLink }: LinkProAccountProps) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<PlayerLookupItem | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return players.slice(0, 20);
    return players
      .filter(
        (p) =>
          p.nickname.toLowerCase().includes(q) ||
          (p.teamName ?? '').toLowerCase().includes(q),
      )
      .slice(0, 20);
  }, [players, query]);

  return (
    <Card className="border-[#1e293b] bg-[#0f172a]/80 backdrop-blur-xl">
      <CardHeader>
        <CardTitle className="text-slate-100 flex items-center gap-2">
          <Link2 className="h-5 w-5 text-amber-400" />
          Link Pro Account
        </CardTitle>
        <CardDescription className="text-slate-400">
          Find your pro player profile and link it to this account.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by nickname or team..."
            className="pl-9 bg-slate-900/50 border-slate-700 text-slate-100"
          />
        </div>
        <div className="max-h-72 overflow-auto rounded-md border border-slate-700">
          {isLoadingPlayers ? (
            <div className="p-4 text-sm text-slate-400">Loading players...</div>
          ) : filtered.length === 0 ? (
            <div className="p-4 text-sm text-slate-400">No players found.</div>
          ) : (
            filtered.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelected(p)}
                className={`w-full p-3 text-left border-b last:border-b-0 border-slate-700 hover:bg-slate-800/60 transition ${
                  selected?.id === p.id ? 'bg-slate-800/80' : ''
                }`}
              >
                <div className="flex items-center gap-3">
                  <Avatar className="h-9 w-9">
                    <AvatarImage src={p.avatar || ''} alt={p.nickname} />
                    <AvatarFallback>{p.nickname.slice(0, 2).toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium text-slate-100 flex items-center gap-2">
                      <span>{p.nickname}</span>
                      <CountryFlag countryCode={p.countryCode} className="inline-block" />
                    </p>
                    <p className="text-xs text-slate-400">{p.teamName || 'No team'}</p>
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
        <Button
          type="button"
          disabled={!selected || isLinking}
          onClick={() => selected && onLink(selected.id)}
          className="w-full bg-amber-500 text-slate-900 hover:bg-amber-400 font-semibold"
        >
          {isLinking ? 'Linking...' : selected ? `Link ${selected.nickname}` : 'Select player'}
        </Button>
      </CardContent>
    </Card>
  );
}
