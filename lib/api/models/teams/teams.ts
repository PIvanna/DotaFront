export interface TeamLookup {
  id: number;
  name: string;
  logo?: string;
  externalId: number;
}

export interface Team {
  id: string;
  name: string;
  tag: string;
  logo?: string;
  rating: number;
  worldRank: number;
  wins: number;
  losses: number;
  winRate: number;
  lastPlayedAt: string;
  region: string;
  playersCount?: number;
}

export interface GetTeamsParams {
  page?: number;
  search?: string;
  minRating?: number;
  sortBy?: 'rating' | 'wins' | 'recent';
}

export interface TeamsPageResponse {
  items: Team[];
  total: number;
  top5: Team[];
}

export type TeamRosterRole = 'Carry' | 'Mid' | 'Offlane' | 'Support' | 'Hard Support';

export interface TeamRosterPlayer {
  id: string;
  nickname: string;
  realName?: string;
  avatar?: string;
  country: string;
  countryCode: string;
  role: TeamRosterRole;
  avgKda: number;
  avgGpm: number;
  teamContribution: number;
}

export interface TeamMatch {
  id: string;
  opponent: { id: string; name: string; tag: string; logo?: string };
  isWin: boolean;
  teamScore: number;
  opponentScore: number;
  duration: number;
  playedAt: string;
  tournamentName?: string;
}

export interface TeamActiveTournament {
  id: string;
  name: string;
  tier: number;
  tierLabel?: string;
  placement?: number;
}

export interface TeamDetail extends Team {
  roster: TeamRosterPlayer[];
  recentMatches: TeamMatch[];
  activeTournaments: TeamActiveTournament[];
  avgMatchDuration: number;
  totalGames: number;
}

export interface TeamAnalyticsMatrixPoint {
  name: string;
  duration: number;
  kpm: number;
  isTarget: boolean;
}

export interface TeamAnalyticsSignature {
  heroId: string;
  heroName: string;
  games: number;
  winRate: number;
}

export interface TeamAnalyticsObjectives {
  towerDamagePerMinute: number;
  comebackRate: number;
  totalLongGames: number;
}

export interface TeamAnalytics {
  matrix: TeamAnalyticsMatrixPoint[];
  signatures: TeamAnalyticsSignature[];
  objectives: TeamAnalyticsObjectives;
}

export interface OracleTeam {
  id: string;
  externalId: number;
  name: string;
  tag: string;
  logo?: string;
  worldRank: number;
  wins?: number;
  losses?: number;
}
