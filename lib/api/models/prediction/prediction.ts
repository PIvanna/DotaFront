import type { OracleTeam } from '@/lib/api/models/teams';

export interface PredictionH2HRow {
  matchId: string;
  radiantName: string;
  direName: string;
  radiantLogo?: string;
  direLogo?: string;
  winner: 'Radiant' | 'Dire';
  radiantTeamId?: number;
  direTeamId?: number;
  radiantWin?: 0 | 1;
}

export interface PredictionOracleData {
  team1: OracleTeam;
  team2: OracleTeam;
  team1WinProbability: number;
  team2WinProbability: number;
  confidence: number;
  model?: string;
  h2h: PredictionH2HRow[];
  predictedAt?: string;
}

export interface PredictWinnerParams {
  team1ExternalId: number;
  team2ExternalId: number;
}

export interface TeamsComparisonSnapshot {
  team1: {
    name: string;
    acronym: string;
    rank: number;
    wins: number;
    losses: number;
    totalGames: number;
    winRate: number;
    logoPath?: string;
  };
  team2: {
    name: string;
    acronym: string;
    rank: number;
    wins: number;
    losses: number;
    totalGames: number;
    winRate: number;
    logoPath?: string;
  };
}

export type PredictionResultDisplayTeams = {
  team1?: OracleTeam;
  team2?: OracleTeam;
};

export interface MlPredictSyncEvent {
  status: string;
  progress: number;
  result: unknown | null;
}
