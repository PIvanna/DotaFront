'use client';

import { Swords } from 'lucide-react';

/** Home dashboard for Spectator / Player / User — matches feed placeholder until API is wired. */
export function UserDashboard() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
          <Swords className="h-6 w-6 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Matches feed</h1>
          <p className="text-muted-foreground">Recent and upcoming matches tailored to your account.</p>
        </div>
      </div>
      <div className="rounded-xl border border-border bg-card/50 p-8 text-center text-muted-foreground">
        Match list will appear here after you connect your matches API.
      </div>
    </div>
  );
}
