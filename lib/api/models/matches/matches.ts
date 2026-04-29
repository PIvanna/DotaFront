export interface MatchTeamInfo {
  id: string;
  name: string;
  tag: string;
  logo?: string;
  isWinner?: boolean;
}

export interface MatchListItem {
  id: string;
  radiantTeam: MatchTeamInfo;
  direTeam: MatchTeamInfo;
  radiantScore: number;
  direScore: number;
  winner: 'radiant' | 'dire';
  duration: number;
  playedAt: string;
  tournamentId?: string;
  tournamentName?: string;
  tournamentTier?: number;
}

export interface MatchPlayerStats {
  playerId: string;
  playerName: string;
  heroId: string;
  heroName: string;
  heroIcon?: string;
  kills: number;
  deaths: number;
  assists: number;
  gpm: number;
  xpm: number;
  netWorth: number;
  heroDamage: number;
  towerDamage: number;
  healing: number;
  lastHits: number;
  denies: number;
}

export interface GoldAdvantagePoint {
  minute: number;
  advantage: number;
}

export interface MatchNetWorthComparison {
  radiantTotal: number;
  direTotal: number;
  diff: number;
  leader: 'Radiant' | 'Dire';
  leaderAmount: number;
  leadMatchesWinner: boolean;
}

export interface MatchGoldXpComparison {
  radiantNetWorth: number;
  direNetWorth: number;
  radiantTotalXp: number;
  direTotalXp: number;
}

export interface MatchDetail {
  id: string;
  radiantTeam: MatchTeamInfo;
  direTeam: MatchTeamInfo;
  radiantScore: number;
  direScore: number;
  winner: 'radiant' | 'dire';
  duration: number;
  playedAt: string;
  tournamentId?: string;
  tournamentName?: string;
  tournamentTier?: number;
  radiantPlayers: MatchPlayerStats[];
  direPlayers: MatchPlayerStats[];
  goldAdvantage?: GoldAdvantagePoint[];
  firstBlood?: { team: 'radiant' | 'dire'; time: number };
  firstTower?: { team: 'radiant' | 'dire'; time: number };
  radiantTotalGold?: number;
  direTotalGold?: number;
  netWorthComparison?: MatchNetWorthComparison;
  goldXpComparison?: MatchGoldXpComparison;
}

export interface MatchFeedStats {
  globalRadiantWinRate: number;
  avgMatchLength: number;
  recordKillsGame: { matchId: string; totalKills: number; teams: string };
  totalMatches?: number;
}

export interface MatchHubActivityPoint {
  date: string;
  count: number;
}

export interface MatchHubTournamentRow {
  name: string;
  matchCount: number;
  tournamentId?: string;
}

export interface MatchHubTopTeam {
  name: string;
  logo?: string;
  teamId?: string;
  wins: number;
}

export interface MatchHubFactionBlock {
  avgGpm: number;
  avgTowerDmg: number;
  avgHeroDmg: number;
  winRate: number;
}

export interface MatchHubRecordSlot {
  id: string;
  valueSec: number;
  valueMin: number;
  label: string;
  value?: number;
}

export interface MatchHubDashboard extends MatchFeedStats {
  kpm: number;
  direWinRate: number;
  activityTrend: MatchHubActivityPoint[];
  hubDistribution: { range: string; count: number }[];
  topTournaments: MatchHubTournamentRow[];
  topTeams: MatchHubTopTeam[];
  hubFaction: { radiant: MatchHubFactionBlock; dire: MatchHubFactionBlock } | null;
  hubRecords: {
    longest: MatchHubRecordSlot | null;
    shortest: MatchHubRecordSlot | null;
    bloodiest: MatchHubRecordSlot | null;
  };
}

export interface GetMatchesParams {
  page?: number;
  pageSize?: number;
  teamId?: number;
  tournamentId?: number;
  from?: string;
  to?: string;
}

export interface MatchesPagedResponse {
  items: MatchListItem[];
  total: number;
}

export interface MatchAnalyticsMetaPulse {
  avgDuration: number;
  kpm: number;
  radiantWinRate: number;
  direWinRate: number;
}

export interface MatchAnalyticsDistributionBucket {
  range: string;
  count: number;
  percentage: number;
}

export interface MatchAnalyticsRecordCard {
  matchId: string;
  rawValue: number;
  displayValue: string;
  teams: string;
  playedAt: string;
  label: string;
}

export interface MatchAnalyticsData {
  totalMatches: number;
  metaPulse: MatchAnalyticsMetaPulse;
  distribution: MatchAnalyticsDistributionBucket[];
  records: {
    marathon: MatchAnalyticsRecordCard;
    stomp: MatchAnalyticsRecordCard;
    bloodbath: MatchAnalyticsRecordCard;
  };
  sideComparison: Array<{ metric: string; radiant: number; dire: number }>;
  nwWinCorrelation?: number;
}
