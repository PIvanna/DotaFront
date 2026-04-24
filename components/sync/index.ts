// Export all sync card components
// Add new sync cards here to make them available throughout the app

export { SyncCard } from './sync-card';
export type { SyncStatus } from './sync-card';

export { TournamentsSyncCard } from './tournaments-sync-card';
export { TeamsSyncCard } from './teams-sync-card';
export { PlayersSyncCard } from './players-sync-card';
export { MatchesSyncCard } from './matches-sync-card';
export { HeroesSyncCard } from './heroes-sync-card';
export { AutoSyncHeader } from './auto-sync-header';
export { AutoSyncManager } from './auto-sync-manager';
export {
  SyncHubProvider,
  useSyncHub,
  useSyncHubOptional,
} from './sync-hub-provider';
export type { ManualSyncLiveState } from './sync-hub-provider';

// To add a new sync card:
// 1. Create a new file (e.g., heroes-sync-card.tsx)
// 2. Use the SyncCard wrapper component
// 3. Export it from this file
// 4. Add it to the SyncPage grid
