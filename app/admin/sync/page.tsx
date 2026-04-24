import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Clock3 } from 'lucide-react';
import { AutoSyncHeader } from '@/components/sync/auto-sync-header';
import { TournamentsSyncCard } from '@/components/sync/tournaments-sync-card';
import { TeamsSyncCard } from '@/components/sync/teams-sync-card';
import { PlayersSyncCard } from '@/components/sync/players-sync-card';
import { MatchesSyncCard } from '@/components/sync/matches-sync-card';
import { HeroesSyncCard } from '@/components/sync/heroes-sync-card';

export default function SyncPage() {
  return (
    <DashboardLayout
      title="Data Sync"
      description="Sync data from external APIs to your database"
    >
      <div className="mb-6 space-y-3">
        <div className="flex items-center gap-2">
          <Clock3 className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-semibold uppercase tracking-wide text-foreground">
            System Automation
          </h2>
        </div>
        <AutoSyncHeader />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <TournamentsSyncCard />
        <TeamsSyncCard />
        <PlayersSyncCard />
        <MatchesSyncCard />
        <HeroesSyncCard />
      </div>
    </DashboardLayout>
  );
}
