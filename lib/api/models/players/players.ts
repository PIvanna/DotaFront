import type { TournamentPageResponse } from '@/lib/api/models/tournaments';

export interface Player {
  id: number;
  nickname: string;
  countryCode: string;
  avatar?: string;
  teamId?: number;
  teamName?: string;
  teamLogo?: string;
  avgGpm: number;
  avgKda: number;
  totalMatches: number;
  winRate?: number;
  lastMatchDate?: string;
}

export interface PlayerDashboard {
  totalPlayers: number;
  gpmKing?: { name: string; value: number } | null;
  countryDistribution: Array<{ country: string; countryCode: string; count: number; name?: string; value?: number }>;
  summary?: { totalPlayers: number; withTeam: number; withoutTeam: number; countriesCount: number };
  topGpm?: Array<{ name: string; avgGpm: number; matches: number; playerId?: number }>;
  topKda?: Array<{ name: string; kda: number; matches: number; playerId?: number }>;
  mostActive?: { nickname: string; photoPath?: string; matches: number; playerId?: number } | null;
  roleDistribution?: Array<{ name: string; value: number }>;
  activityTrend?: Array<{ date: string; uniquePlayers: number }>;
}

export interface RegionalIndexRow { country: string; playerCount: number; avgKda: number; winRate: number }
export interface RoleBenchmarkRow { role: string; avgGpm: number; avgXpm: number }
export interface ScatterDataPoint { name: string; gpm: number; kda: number; matches: number; playerId?: number }
export interface OutlierStat { name: string; value: number; count?: number; matches?: number; playerId?: number }

export interface AdvancedPlayerAnalytics {
  regionalIndex: RegionalIndexRow[];
  roleBenchmarks: RoleBenchmarkRow[];
  scatterData: ScatterDataPoint[];
  outliers: {
    greediest: OutlierStat | null;
    survivor: OutlierStat | null;
    heroOcean: OutlierStat | null;
    highestKda: OutlierStat | null;
    mostMatches: OutlierStat | null;
  };
}

export interface PlayerSignatureHero {
  heroId: string; heroName: string; heroIcon?: string; matches: number; winRate: number; games?: number;
  avgGpm?: number; avgKda?: number; avgKills?: number; avgDeaths?: number; avgAssists?: number;
}
export interface PlayerRecentMatch {
  matchId: number; hero: string; heroName: string; heroIcon?: string; kills: number; deaths: number; assists: number;
  gpm: number; xpm: number; duration: number; playedAt: string; isWin: boolean; result: 'Win' | 'Loss';
  side?: string; opponentTeam?: string; matchDate?: string; tournamentId?: number; tournamentName?: string; opponentTeamId?: number;
}
export interface PlayerDetail {
  id: number; nickname: string; realName?: string; countryCode: string; avatar?: string;
  teamId?: number; teamName?: string; teamLogo?: string;
  avgGpm: number; avgXpm: number; avgKills: number; avgDeaths: number; avgAssists: number; avgKda: number;
  careerTotalGames: number; winRate: number; totalMatches: number; wins: number; losses: number;
  formStreak: string[];
  performanceTrend: Array<{ label: string; games: number; wins: number; winRate: number; avgGpm: number; avgKda: number }>;
  avgHeroDmg?: number; avgTowerDmg?: number; avgNetWorth?: number; avgLastHits?: number;
  signatureHeroes: PlayerSignatureHero[]; recentMatches: PlayerRecentMatch[];
}
export interface PlayerAnalyticsData {
  gpmDurationScatter: Array<{ gpm: number; duration: number; result: string }>;
  roleBreakdown: Array<{ role: string; count: number }>;
  radarComparison: Array<{ stat: string; player: number; global: number }>;
  bestGames: Array<{
    matchId: number; hero: string; kills: number; deaths: number; assists: number; gpm: number; duration: number;
    matchDate: string; result: string; tournamentId?: number; tournamentName?: string; opponentTeam?: string; opponentTeamId?: number;
  }>;
  sidePerformance: {
    radiantGames: number; radiantWins: number; radiantWinRate: number; direGames: number; direWins: number; direWinRate: number; preferredSide: string;
  };
  heroBreadth: { uniqueHeroes: number; totalGames: number; diversityScore: number };
}

export interface PlayerLookupItem {
  id: number; nickname: string; teamName?: string; avatar?: string; countryCode?: string; worldRank?: number;
}
export interface PlayerMyStatsRadar { gpm: number; kda: number; tower: number; heroDmg: number }
export interface PlayerMyStatsRole { name: string; value: number }
export interface PlayerMyStatsGamePhase { phase: 'Early' | 'Mid' | 'Late'; winRate: number }
export interface PlayerMyStatsData { radar: PlayerMyStatsRadar; roles: PlayerMyStatsRole[]; gamePhases: PlayerMyStatsGamePhase[] }

export interface GetPlayersParams {
  page: number; pageSize?: number; search?: string; teamId?: number; country?: string;
  sortBy?: 'nickname' | 'gpm' | 'kills' | 'kda' | 'wins' | 'activity' | 'winrate' | 'winRate';
}

export interface PlayerProfileResponse {
  playerId: number; nickname: string; country?: string; photoPath?: string; steamId?: number | string; lastMatchTime?: string;
  team?: { teamId: number; teamName: string; acronym?: string; teamRank?: number; teamLogoPath?: string; teamWins: number; teamLosses: number } | null;
  totalMatches: number; totalWins: number; winratePct: number;
}
export interface StatsMetrics {
  avgKda: number; avgKills: number; avgDeaths: number; avgAssists: number; avgGpm: number; avgXpm: number; avgNetWorth: number; avgLastHits: number; avgDenies: number; avgHeroDamage: number; avgTowerDamage: number; matchesCount: number;
}
export interface StatsSummaryResponse { current: StatsMetrics; delta: Record<string, number> }
export interface MatchTimelineItem {
  matchId: number; matchDate: string; durationMinutes: number; heroName: string; primaryAttr?: string; kills: number; deaths: number; assists: number; kda: number; gpm: number; xpm: number; netWorth: number; lastHits: number; heroDamage: number; towerDamage: number; isWinner: boolean; side?: string; tournamentName?: string; tournamentTier?: string;
}
export interface WeeklyWinrateItem { weekStart: string; totalMatches: number; wins: number; winratePct: number }
export interface PlayerTrendsResponse { matchTimeline: MatchTimelineItem[]; weeklyWinrate: WeeklyWinrateItem[] }
export interface HeroStatItem { heroId: number; heroName: string; localizedName?: string; primaryAttr?: string; roles: string[]; gamesPlayed: number; wins: number; winratePct: number; avgKda: number; avgGpm: number; avgNetWorth: number }
export interface RoleDistributionItem { roleName: string; gamesInRole: number }
export interface HeroPoolResponse { heroPool: HeroStatItem[]; roleDistribution: RoleDistributionItem[] }
export interface RadarInsightItem { axis: string; pct: number; severity: string; tip: string }
export interface RadarResponse { radar: Record<string, number>; insights: RadarInsightItem[] }
export interface PaginatedMatchesResponse { pagination: { page: number; perPage: number; total: number }; matches: MatchTimelineItem[] }
export interface TeamPlayerStatItem { playerId: number; nickname: string; photoPath?: string; isCurrentPlayer: boolean; avgGpm: number; avgXpm: number; avgNetWorth: number; avgLastHits: number; avgKda: number; gamesPlayed: number }
export interface TeamCompareResponse { teamName: string; comparison: TeamPlayerStatItem[] }

export type PlayersPageResponse = TournamentPageResponse<Player>;
