export interface Tournament {
  tournamentId: number;
  name: string;
  tier: string;
  tierId: number;
  matchCount: number;
  lastMatchDate: string | null;
}

export interface TournamentListResponse {
  items: Tournament[];
  totalCount: number;
}

export interface TournamentPageResponse<T> {
  items: T[];
  totalCount: number;
}

export interface TournamentTeam {
  id: string | number;
  name: string;
  logo?: string;
  rank: number;
  wins: number;
  gamesPlayed: number;
  winRate: number;
}

export interface TournamentMatchTeamRef {
  id?: string | number;
  name: string;
  logo?: string;
}

export interface TournamentMatch {
  id?: string;
  radiantTeam: TournamentMatchTeamRef;
  direTeam: TournamentMatchTeamRef;
  radiantScore: number;
  direScore: number;
  winner: 'radiant' | 'dire';
  duration: number;
  playedAt?: string;
}

export interface TournamentDetail {
  tournamentId: number;
  name: string;
  tier: number;
  tierLabel?: string;
  totalMatches: number;
  teamsCount?: number;
  avgDurationMinutes?: number;
  teams: TournamentTeam[];
  matches: TournamentMatch[];
  analytics?: TournamentAnalytics;
  pagination?: {
    totalMatches: number;
  };
}

export interface TournamentAnalytics {
  radiantWinRate: number;
  direWinRate: number;
  avgGameDuration: number;
  avgDuration?: number;
  avgKillsPerGame?: number;
  records?: TournamentRecords;
  teamPlaystyles?: TeamPlaystyle[];
  mostPickedHeroes: { name: string; count?: number; wins?: number; pickRate: number; winRate?: number }[];
  mostSuccessfulHeroes: { name: string; count?: number; wins: number; pickRate?: number; winRate: number }[];
  activityTrend?: Array<{ date: string; count: number }>;
  durationDistribution?: Array<{ range: string; count: number }>;
  killsDistribution?: Array<{ range: string; count: number }>;
  topHeadToHead?: Array<{ team1: string; team2: string; total: number; team1Wins: number; team2Wins: number }>;
  scoreStats?: { avgWinnerScore: number; avgLoserScore: number; avgScoreDiff: number };
  mostBannedHeroes?: { name: string; banRate: number }[];
}

export interface TournamentRecords {
  longestGame: TournamentRecordMatchValue;
  shortestGame: TournamentRecordMatchValue;
  maxKills: TournamentRecordPlayerValue;
  highestGpm: TournamentRecordPlayerValue;
  maxTowerDamage: TournamentRecordPlayerValue;
  bloodiestMatch: TournamentRecordMatchValue;
  maxAssists?: TournamentRecordPlayerValue;
  highestXpm?: TournamentRecordPlayerValue;
}

export interface TournamentRecordMatchValue {
  value: number;
  matchId?: string | number;
}

export interface TournamentRecordPlayerValue extends TournamentRecordMatchValue {
  player?: string;
  hero?: string;
}

export interface TeamPlaystyle {
  teamName: string;
  tag: string;
  kpm: number;
  avgGpm: number;
  avgXpm?: number;
  avgHeroDmg?: number;
  avgTowerDmg?: number;
  avgDurMin?: number;
  winRate?: number;
  games?: number;
}

export interface TournamentTeamRow {
  id: string;
  name: string;
  winRate: number;
  rank: number;
  gamesPlayed: number;
  logo?: string;
}

export interface TournamentHeaderModel {
  id: string;
  name: string;
  tier: number;
  tierLabel?: string;
  totalGames: number;
  avgDurationMinutes: number;
  matchesTracked: number;
  teamsCount: number;
  startDate?: string;
  endDate?: string;
  prizePool?: string;
  location?: string;
  mostSuccessfulTeam?: {
    id: string;
    name: string;
    winRate: number;
    rank: number;
    gamesPlayed: number;
    logo?: string;
  };
}

export interface TournamentDashboardTierPoint {
  name: string;
  value: number;
}

export interface TournamentDashboardActivityPoint {
  date: string;
  count: number;
}

export interface TournamentDashboardTopTeamPoint {
  name: string;
  wins: number;
}

export interface TournamentDashboardData {
  tierDistribution: TournamentDashboardTierPoint[];
  activityTrend: TournamentDashboardActivityPoint[];
  topTournamentsByMatches?: Array<{ name: string; matchCount: number; tier?: string; tierId?: number }>;
  topTeams: TournamentDashboardTopTeamPoint[];
  durationDistribution?: Array<{ range: string; count: number }>;
  weekdayActivity?: Array<{ day: string; count: number }>;
  summary?: {
    totalTournaments: number;
    totalMatches: number;
    avgDurationMin: number;
    radiantWinRate: number;
    direWinRate: number;
    recentTournamentsCount: number;
  };
  sideStats: {
    radiantWinRate: number;
    direWinRate: number;
  };
  totalMatches: number;
}

export interface GetTournamentsParams {
  page: number;
  pageSize: number;
  search?: string;
  tier?: number | null;
  fromDate?: string | null;
  toDate?: string | null;
  sortOrder?: 'asc' | 'desc';
}

export interface GetTournamentTeamsParams {
  search?: string;
  sortOrder?: 'asc' | 'desc';
  page: number;
  pageSize: number;
}

export interface GetTournamentMatchesParams {
  from?: string;
  to?: string;
  sortOrder?: 'asc' | 'desc';
  page: number;
  pageSize: number;
}
