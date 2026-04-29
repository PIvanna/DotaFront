export interface SyncTournamentsParams {
  count: number;
  tiers: string[];
}

export interface SyncTeamsParams {
  count: number;
  minRating: number;
  activeDays: number;
}

export interface SyncPlayersParams {
  count: number;
  daysInactive: number;
  mustHaveTeam: boolean;
}

export interface SyncMatchesParams {
  count: number;
  daysAgo: number;
  minDuration: number;
}
