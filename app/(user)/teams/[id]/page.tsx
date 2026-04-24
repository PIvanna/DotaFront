'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Spinner } from '@/components/ui/spinner';
import { apiService } from '@/lib/api-service';
import {
  ArrowLeft,
  ChevronRight,
  BarChart3,
  Brain,
  Building2,
  Calendar,
  Check,
  Clock,
  Crown,
  Crosshair,
  LayoutDashboard,
  Shield,
  Sparkles,
  Swords,
  Target,
  Timer,
  TrendingUp,
  Trophy,
  Users,
  X,
} from 'lucide-react';

type TeamInfo = {
  teamId: number;
  teamName: string;
  acronym: string;
  logoPath?: string;
  currentRank: number;
  wins: number;
  losses: number;
  totalGames: number;
  winRate: number;
  avgDuration: number;
  lastMatch?: string;
};

type TeamRosterItem = {
  playerId: number;
  nickname: string;
  country?: string;
  photoPath?: string;
  kda: number;
  gamesPlayed: number;
};

type TeamMatchItem = {
  matchId: number;
  matchDate: string;
  duration: number;
  myScore: number;
  isWinner: boolean;
  side?: string;
  tournamentName?: string;
  tournamentId?: number;
  opponentName: string;
  opponentLogo?: string;
  opponentScore: number;
  opponentTeamId?: number;
};

type TeamTournamentItem = {
  tournamentId: number;
  name: string;
  tier: string;
};

type TeamDetailPayload = {
  info: TeamInfo;
  roster: TeamRosterItem[];
  tournaments: TeamTournamentItem[];
  recentMatches: TeamMatchItem[];
  formStreak: string[];
};

type TeamAnalyticsPayload = {
  matrix: Array<{ name: string; isTarget: boolean; duration: number; kpm: number }>;
  signatures: Array<{ heroName: string; games: number; wins: number; winRate: number }>;
  heroBreadth?: { uniqueHeroes: number; totalHeroPicks: number; diversityScore: number };
  objectives?: {
    towerDamagePerMinute: number;
    pressureIndex: number;
    comebackRate: number;
    totalLongGames: number;
  };
  sidePreference?: {
    radiantGames: number;
    radiantWins: number;
    radiantWinRate: number;
    direGames: number;
    direWins: number;
    direWinRate: number;
    preferredSide: string;
  };
  performanceTrend: Array<{ month: string; label: string; games: number; wins: number; winRate: number }>;
  topOpponents: Array<{
    name: string;
    logo?: string;
    teamId?: number;
    games: number;
    ourWins: number;
    theirWins: number;
    ourWinRate: number;
  }>;
  playerPerformance: Array<{
    nickname: string;
    avgKills: number;
    avgDeaths: number;
    avgAssists: number;
    avgGpm: number;
    avgXpm: number;
    kda: number;
  }>;
};

const tooltipStyle = {
  contentStyle: {
    background: 'rgba(15, 23, 42, 0.95)',
    border: '1px solid #334155',
    borderRadius: '8px',
    color: '#f1f5f9',
    backdropFilter: 'blur(8px)',
    fontSize: '13px',
  },
  labelStyle: { color: '#f1f5f9', fontWeight: 500 },
  itemStyle: { color: '#f1f5f9' },
  cursor: { fill: 'rgba(0, 212, 255, 0.05)' },
};

const sectionVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

const TeamAvatar = ({ logo, name, size = 32 }: { logo?: string; name?: string; size?: number }) => {
  const [imgError, setImgError] = useState(false);
  const initials = (name ?? '??').split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  const colors = ['bg-cyan-500/20', 'bg-purple-500/20', 'bg-emerald-500/20', 'bg-amber-500/20'];
  const bg = colors[(name?.charCodeAt(0) ?? 0) % colors.length];

  if (logo && !imgError) {
    return (
      <img
        src={logo}
        alt={name}
        width={size}
        height={size}
        className="rounded-full object-cover border border-slate-600/50 flex-shrink-0"
        onError={() => setImgError(true)}
      />
    );
  }
  return (
    <div
      className={`rounded-full ${bg} border border-slate-600/50 flex items-center justify-center text-white font-bold flex-shrink-0`}
      style={{ width: size, height: size, fontSize: size * 0.35 }}
    >
      {initials}
    </div>
  );
};

const PlayerAvatar = ({ photo, name, size = 32 }: { photo?: string; name?: string; size?: number }) => {
  const [imgError, setImgError] = useState(false);
  const initials = (name ?? '??').split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();

  if (photo && !imgError) {
    return (
      <img
        src={photo}
        alt={name}
        width={size}
        height={size}
        className="rounded-full object-cover border border-slate-600/50 flex-shrink-0"
        onError={() => setImgError(true)}
      />
    );
  }
  return (
    <div
      className="rounded-full bg-gradient-to-br from-purple-500/30 to-cyan-500/30 border border-slate-600/50 flex items-center justify-center text-white font-bold flex-shrink-0"
      style={{ width: size, height: size, fontSize: size * 0.35 }}
    >
      {initials}
    </div>
  );
};

const formatDuration = (seconds: number): string => {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
};

const formatRelativeTime = (dateStr: string | null | undefined): string => {
  if (!dateStr) return 'Never';
  const diff = Date.now() - new Date(dateStr).getTime();
  const h = Math.floor(diff / 3_600_000);
  if (h < 1) return 'Just now';
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d} day${d > 1 ? 's' : ''} ago`;
  if (d < 30) {
    const w = Math.floor(d / 7);
    return `${w} week${w > 1 ? 's' : ''} ago`;
  }
  return new Date(dateStr).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};

const formatDate = (dateStr: string): string =>
  new Date(dateStr).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

function parseTeamDetail(raw: unknown): TeamDetailPayload | null {
  const root = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const infoRaw = ((root.info ?? root.Info ?? root) as Record<string, unknown>);
  const teamId = Number(infoRaw.teamId ?? infoRaw.TeamId ?? root.teamId ?? root.TeamId ?? 0);
  if (!teamId) return null;

  const wins = Number(infoRaw.wins ?? infoRaw.Wins ?? 0) || 0;
  const losses = Number(infoRaw.losses ?? infoRaw.Losses ?? 0) || 0;
  const totalGames = Number(infoRaw.totalGames ?? infoRaw.TotalGames ?? wins + losses) || wins + losses;
  const winRate = Number(infoRaw.winRate ?? infoRaw.WinRate ?? (totalGames > 0 ? (wins / totalGames) * 100 : 0)) || 0;

  const rosterRaw = Array.isArray(root.roster) ? root.roster : Array.isArray(root.Roster) ? root.Roster : [];
  const tournamentsRaw = Array.isArray(root.tournaments) ? root.tournaments : Array.isArray(root.Tournaments) ? root.Tournaments : [];
  const matchesRaw = Array.isArray(root.recentMatches) ? root.recentMatches : Array.isArray(root.RecentMatches) ? root.RecentMatches : [];
  const formRaw = Array.isArray(root.formStreak) ? root.formStreak : Array.isArray(root.FormStreak) ? root.FormStreak : [];

  return {
    info: {
      teamId,
      teamName: String(infoRaw.teamName ?? infoRaw.TeamName ?? 'Unknown'),
      acronym: String(infoRaw.acronym ?? infoRaw.Acronym ?? '—'),
      logoPath: String(infoRaw.logoPath ?? infoRaw.LogoPath ?? '').trim() || undefined,
      currentRank: Number(infoRaw.currentRank ?? infoRaw.CurrentRank ?? 0) || 0,
      wins,
      losses,
      totalGames,
      winRate: Number(winRate.toFixed(1)),
      avgDuration: Number(infoRaw.avgDuration ?? infoRaw.AvgDuration ?? 0) || 0,
      lastMatch: String(infoRaw.lastMatch ?? infoRaw.LastMatch ?? '').trim() || undefined,
    },
    roster: (rosterRaw as Record<string, unknown>[]).map((p) => ({
      playerId: Number(p.playerId ?? p.PlayerId ?? 0) || 0,
      nickname: String(p.nickname ?? p.Nickname ?? 'Unknown'),
      country: String(p.country ?? p.Country ?? '').trim() || undefined,
      photoPath: String(p.photoPath ?? p.PhotoPath ?? '').trim() || undefined,
      kda: Number(p.kda ?? p.Kda ?? 0) || 0,
      gamesPlayed: Number(p.gamesPlayed ?? p.GamesPlayed ?? 0) || 0,
    })),
    tournaments: (tournamentsRaw as Record<string, unknown>[]).map((t, i) => ({
      tournamentId: Number(t.tournamentId ?? t.TournamentId ?? 0) || i + 1,
      name: String(t.name ?? t.Name ?? 'Tournament'),
      tier: String(t.tier ?? t.Tier ?? 'unknown'),
    })),
    recentMatches: (matchesRaw as Record<string, unknown>[]).map((m) => {
      const opp = m.opponent && typeof m.opponent === 'object' ? (m.opponent as Record<string, unknown>) : null;
      const oppTid = Number(
        m.opponentTeamId ?? m.OpponentTeamId ?? opp?.teamId ?? opp?.TeamId ?? 0,
      ) || 0;
      const tourId = Number(m.tournamentId ?? m.TournamentId ?? 0) || 0;
      return {
        matchId: Number(m.matchId ?? m.MatchId ?? 0) || 0,
        matchDate: String(m.matchDate ?? m.MatchDate ?? new Date().toISOString()),
        duration: Number(m.duration ?? m.Duration ?? 0) || 0,
        myScore: Number(m.myScore ?? m.MyScore ?? m.score ?? m.Score ?? 0) || 0,
        isWinner: Boolean(m.isWinner ?? m.IsWinner),
        side: String(m.side ?? m.Side ?? '').trim() || undefined,
        tournamentName: String(m.tournamentName ?? m.TournamentName ?? '').trim() || undefined,
        ...(tourId > 0 ? { tournamentId: tourId } : {}),
        opponentName: String(m.opponentName ?? m.OpponentName ?? opp?.name ?? opp?.Name ?? 'Opponent'),
        opponentLogo: String(
          m.opponentLogo ?? m.OpponentLogo ?? opp?.logoPath ?? opp?.LogoPath ?? '',
        ).trim() || undefined,
        opponentScore: Number(m.opponentScore ?? m.OpponentScore ?? 0) || 0,
        ...(oppTid > 0 ? { opponentTeamId: oppTid } : {}),
      };
    }),
    formStreak: (formRaw as unknown[]).map((x) => String(x)).slice(0, 10),
  };
}

function parseTeamAnalytics(raw: unknown): TeamAnalyticsPayload {
  const root = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const matrixRaw = Array.isArray(root.matrix) ? root.matrix : Array.isArray(root.Matrix) ? root.Matrix : [];
  const signaturesRaw = Array.isArray(root.signatures) ? root.signatures : Array.isArray(root.Signatures) ? root.Signatures : [];
  const trendRaw = Array.isArray(root.performanceTrend) ? root.performanceTrend : Array.isArray(root.PerformanceTrend) ? root.PerformanceTrend : [];
  const topOppRaw = Array.isArray(root.topOpponents) ? root.topOpponents : Array.isArray(root.TopOpponents) ? root.TopOpponents : [];
  const playerRaw = Array.isArray(root.playerPerformance) ? root.playerPerformance : Array.isArray(root.PlayerPerformance) ? root.PlayerPerformance : [];

  const heroBreadthRaw = ((root.heroBreadth ?? root.HeroBreadth ?? null) as Record<string, unknown> | null);
  const objectivesRaw = ((root.objectives ?? root.Objectives ?? null) as Record<string, unknown> | null);
  const sideRaw = ((root.sidePreference ?? root.SidePreference ?? null) as Record<string, unknown> | null);

  return {
    matrix: (matrixRaw as Record<string, unknown>[]).map((m) => ({
      name: String(m.name ?? m.Name ?? 'Team'),
      isTarget: Boolean(m.isTarget ?? m.IsTarget),
      duration: Number(m.duration ?? m.Duration ?? 0) || 0,
      kpm: Number(m.kpm ?? m.Kpm ?? 0) || 0,
    })),
    signatures: (signaturesRaw as Record<string, unknown>[]).map((s) => ({
      heroName: String(s.heroName ?? s.HeroName ?? 'Unknown'),
      games: Number(s.games ?? s.Games ?? 0) || 0,
      wins: Number(s.wins ?? s.Wins ?? 0) || 0,
      winRate: Number(s.winRate ?? s.WinRate ?? 0) || 0,
    })),
    heroBreadth: heroBreadthRaw
      ? {
          uniqueHeroes: Number(heroBreadthRaw.uniqueHeroes ?? heroBreadthRaw.UniqueHeroes ?? 0) || 0,
          totalHeroPicks: Number(heroBreadthRaw.totalHeroPicks ?? heroBreadthRaw.TotalHeroPicks ?? 0) || 0,
          diversityScore: Number(heroBreadthRaw.diversityScore ?? heroBreadthRaw.DiversityScore ?? 0) || 0,
        }
      : undefined,
    objectives: objectivesRaw
      ? {
          towerDamagePerMinute: Number(objectivesRaw.towerDamagePerMinute ?? objectivesRaw.TowerDamagePerMinute ?? 0) || 0,
          pressureIndex: Number(objectivesRaw.pressureIndex ?? objectivesRaw.PressureIndex ?? 0) || 0,
          comebackRate: Number(objectivesRaw.comebackRate ?? objectivesRaw.ComebackRate ?? 0) || 0,
          totalLongGames: Number(objectivesRaw.totalLongGames ?? objectivesRaw.TotalLongGames ?? 0) || 0,
        }
      : undefined,
    sidePreference: sideRaw
      ? {
          radiantGames: Number(sideRaw.radiantGames ?? sideRaw.RadiantGames ?? 0) || 0,
          radiantWins: Number(sideRaw.radiantWins ?? sideRaw.RadiantWins ?? 0) || 0,
          radiantWinRate: Number(sideRaw.radiantWinRate ?? sideRaw.RadiantWinRate ?? 0) || 0,
          direGames: Number(sideRaw.direGames ?? sideRaw.DireGames ?? 0) || 0,
          direWins: Number(sideRaw.direWins ?? sideRaw.DireWins ?? 0) || 0,
          direWinRate: Number(sideRaw.direWinRate ?? sideRaw.DireWinRate ?? 0) || 0,
          preferredSide: String(sideRaw.preferredSide ?? sideRaw.PreferredSide ?? '—'),
        }
      : undefined,
    performanceTrend: (trendRaw as Record<string, unknown>[]).map((t) => ({
      month: String(t.month ?? t.Month ?? ''),
      label: String(t.label ?? t.Label ?? ''),
      games: Number(t.games ?? t.Games ?? 0) || 0,
      wins: Number(t.wins ?? t.Wins ?? 0) || 0,
      winRate: Number(t.winRate ?? t.WinRate ?? 0) || 0,
    })),
    topOpponents: (topOppRaw as Record<string, unknown>[]).map((o) => {
      const tid = Number(o.teamId ?? o.TeamId ?? o.opponentTeamId ?? o.OpponentTeamId ?? 0) || 0;
      return {
        name: String(o.name ?? o.Name ?? 'Opponent'),
        logo: String(o.logo ?? o.Logo ?? '').trim() || undefined,
        ...(tid > 0 ? { teamId: tid } : {}),
        games: Number(o.games ?? o.Games ?? 0) || 0,
        ourWins: Number(o.ourWins ?? o.OurWins ?? 0) || 0,
        theirWins: Number(o.theirWins ?? o.TheirWins ?? 0) || 0,
        ourWinRate: Number(o.ourWinRate ?? o.OurWinRate ?? 0) || 0,
      };
    }),
    playerPerformance: (playerRaw as Record<string, unknown>[]).map((p) => ({
      nickname: String(p.nickname ?? p.Nickname ?? 'Player'),
      avgKills: Number(p.avgKills ?? p.AvgKills ?? 0) || 0,
      avgDeaths: Number(p.avgDeaths ?? p.AvgDeaths ?? 0) || 0,
      avgAssists: Number(p.avgAssists ?? p.AvgAssists ?? 0) || 0,
      avgGpm: Number(p.avgGpm ?? p.AvgGpm ?? 0) || 0,
      avgXpm: Number(p.avgXpm ?? p.AvgXpm ?? 0) || 0,
      kda: Number(p.kda ?? p.Kda ?? 0) || 0,
    })),
  };
}

export default function TeamDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = String(params.id);
  const [team, setTeam] = useState<TeamDetailPayload | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'roster' | 'matches' | 'strategy'>('overview');
  const [analytics, setAnalytics] = useState<TeamAnalyticsPayload | null>(null);
  const [isLoadingAnalytics, setIsLoadingAnalytics] = useState(false);
  const [matchesSort, setMatchesSort] = useState<'date' | 'duration' | 'score'>('date');

  useEffect(() => {
    let disposed = false;
    setIsLoading(true);
    setError(null);
    void (async () => {
      const res = await apiService.request(`/team/${encodeURIComponent(id)}`, { method: 'GET' });
      if (disposed) return;
      setIsLoading(false);
      if (!res.success) {
        setError(res.error ?? 'Team not found.');
        return;
      }
      const parsed = parseTeamDetail(res.data);
      if (!parsed) {
        setError('Team not found.');
        return;
      }
      setTeam(parsed);
    })();
    return () => {
      disposed = true;
    };
  }, [id]);

  useEffect(() => {
    let disposed = false;
    setIsLoadingAnalytics(true);
    setAnalytics(null);
    void (async () => {
      const res = await apiService.request(`/team/${encodeURIComponent(id)}/analytics`, { method: 'GET' });
      if (disposed) return;
      if (res.success) {
        setAnalytics(parseTeamAnalytics(res.data));
      } else {
        setAnalytics(null);
      }
      setIsLoadingAnalytics(false);
    })();
    return () => {
      disposed = true;
    };
  }, [id]);

  const tabs = [
    { id: 'overview' as const, label: 'Overview', icon: LayoutDashboard },
    { id: 'roster' as const, label: 'Roster', icon: Users },
    { id: 'matches' as const, label: 'Recent Matches', icon: Swords },
    { id: 'strategy' as const, label: 'Strategy DNA', icon: Brain },
  ];

  const handleTabChange = (tab: 'overview' | 'roster' | 'matches' | 'strategy') => {
    setActiveTab(tab);
  };

  const sortedMatches = useMemo(() => {
    if (!team) return [];
    const arr = [...team.recentMatches];
    if (matchesSort === 'duration') {
      arr.sort((a, b) => b.duration - a.duration);
    } else if (matchesSort === 'score') {
      arr.sort((a, b) => (b.myScore - b.opponentScore) - (a.myScore - a.opponentScore));
    } else {
      arr.sort((a, b) => +new Date(b.matchDate) - +new Date(a.matchDate));
    }
    return arr;
  }, [team, matchesSort]);

  if (isLoading) {
    return <div className="flex justify-center py-32"><Spinner className="h-12 w-12 text-[#00d4ff]" /></div>;
  }

  if (!team || error) {
    return (
      <div className="flex flex-col items-center justify-center py-32 text-center">
        <h2 className="mb-2 text-2xl font-bold text-white">Team not found</h2>
        <p className="mb-4 text-slate-400">{error ?? "The team you're looking for doesn't exist."}</p>
        <button
          onClick={() => router.push('/teams')}
          className="border border-slate-600 hover:border-[#00d4ff]/50 text-slate-300 hover:text-white px-4 py-2 rounded-lg transition-all"
        >
          Back to teams
        </button>
      </div>
    );
  }

  const info = team.info;
  const formStreak = team.formStreak.length ? team.formStreak : ['W', 'L', 'W', 'W', 'L', 'W', 'L', 'L', 'W', 'W'];

  return (
    <div className="bg-[#0f172a] min-h-screen">
      <button
        onClick={() => router.push('/teams')}
        className="flex items-center gap-2 text-slate-400 hover:text-white mb-6 transition-colors group text-sm"
      >
        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
        Back to Teams
      </button>

      <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6 mb-4 backdrop-blur-sm">
        <div className="flex items-start gap-5 mb-6">
          <TeamAvatar logo={info.logoPath} name={info.teamName} size={72} />
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-2xl font-bold text-white">{info.teamName}</h1>
              <span className="text-slate-500 text-sm font-mono">{info.acronym}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 bg-amber-500/10 border border-amber-500/20 rounded-full px-3 py-1">
                <Crown className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-amber-400 text-sm font-mono font-bold">#{info.currentRank}</span>
                <span className="text-amber-600 text-xs">Rank</span>
              </div>
              <span className="text-slate-500 text-xs flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {formatRelativeTime(info.lastMatch)}
              </span>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {[
            { icon: TrendingUp, color: '#10b981', value: `${info.winRate}%`, label: 'Win Rate' },
            { icon: Check, color: '#10b981', value: info.wins, label: 'Wins' },
            { icon: X, color: '#ef4444', value: info.losses, label: 'Losses' },
            { icon: Swords, color: '#00d4ff', value: info.totalGames, label: 'Total Games' },
            { icon: Clock, color: '#fbbf24', value: `${info.avgDuration}m`, label: 'Avg Duration' },
          ].map(({ icon: Icon, color, value, label }) => (
            <div key={label} className="bg-slate-900/50 rounded-lg p-3 border border-slate-700/50 text-center">
              <Icon className="w-4 h-4 mx-auto mb-1" style={{ color }} />
              <div className="text-lg font-mono font-bold text-white">{value}</div>
              <div className="text-slate-500 text-xs">{label}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-slate-800/50 border border-slate-700 rounded-xl px-5 py-3 mb-4 flex items-center gap-4 backdrop-blur-sm">
        <span className="text-slate-400 text-sm flex-shrink-0">Recent form</span>
        <div className="flex gap-1.5 flex-wrap">
          {formStreak.map((result, i) => (
            <div
              key={`${result}-${i}`}
              className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border transition-all ${
                result === 'W'
                  ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.3)]'
                  : 'bg-rose-500/20 border-rose-500/50 text-rose-400 shadow-[0_0_8px_rgba(239,68,68,0.2)]'
              }`}
            >
              {result}
            </div>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-3 text-xs">
          <span className="text-emerald-400 font-mono">{formStreak.filter((r) => r === 'W').length}W</span>
          <span className="text-rose-400 font-mono">{formStreak.filter((r) => r === 'L').length}L</span>
        </div>
      </div>

      <div className="flex gap-1 bg-slate-800/50 border border-slate-700 rounded-xl p-1 mb-6">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => handleTabChange(tab.id)}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-sm font-medium transition-all ${
              activeTab === tab.id
                ? 'bg-[#00d4ff]/20 text-[#00d4ff] border border-[#00d4ff]/30 shadow-[0_0_15px_rgba(0,212,255,0.1)]'
                : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            <span className="hidden sm:inline">{tab.label}</span>
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, x: 10 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -10 }}
          transition={{ duration: 0.2 }}
        >
          {activeTab === 'overview' && (
            <div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-5">
                  <div className="flex items-center gap-2 mb-5">
                    <Swords className="w-4 h-4 text-[#00d4ff]" />
                    <span className="text-white font-bold">Side Performance</span>
                  </div>
                  {isLoadingAnalytics && !analytics?.sidePreference ? (
                    <p className="text-slate-500 text-sm mb-4">Loading analytics…</p>
                  ) : null}
                  <div className="mb-4">
                    <div className="flex justify-between text-sm mb-1.5">
                      <span className="text-emerald-400 font-medium flex items-center gap-1.5"><Shield className="w-3.5 h-3.5" /> Radiant</span>
                      <span className="font-mono font-bold text-emerald-400">{analytics?.sidePreference?.radiantWinRate ?? '—'}%</span>
                    </div>
                    <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-[#10b981] to-[#059669] rounded-full transition-all duration-700" style={{ width: `${analytics?.sidePreference?.radiantWinRate ?? 0}%` }} />
                    </div>
                    <div className="text-slate-500 text-xs mt-1">
                      {analytics?.sidePreference?.radiantWins ?? 0}W / {analytics?.sidePreference?.radiantGames ?? 0} games
                    </div>
                  </div>
                  <div className="mb-5">
                    <div className="flex justify-between text-sm mb-1.5">
                      <span className="text-rose-400 font-medium flex items-center gap-1.5"><Shield className="w-3.5 h-3.5" /> Dire</span>
                      <span className="font-mono font-bold text-rose-400">{analytics?.sidePreference?.direWinRate ?? '—'}%</span>
                    </div>
                    <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-[#ef4444] to-[#dc2626] rounded-full transition-all duration-700" style={{ width: `${analytics?.sidePreference?.direWinRate ?? 0}%` }} />
                    </div>
                    <div className="text-slate-500 text-xs mt-1">
                      {analytics?.sidePreference?.direWins ?? 0}W / {analytics?.sidePreference?.direGames ?? 0} games
                    </div>
                  </div>
                  <div className="bg-slate-900/50 rounded-lg p-3 flex items-center justify-between border border-slate-700/50">
                    <span className="text-slate-400 text-sm">Preferred side</span>
                    <span className={`font-semibold text-sm px-3 py-1 rounded-full border ${
                      analytics?.sidePreference?.preferredSide === 'Radiant'
                        ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                        : 'bg-rose-500/20 text-rose-400 border-rose-500/30'
                    }`}>{analytics?.sidePreference?.preferredSide ?? '—'}</span>
                  </div>
                </div>

                <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-5">
                  <div className="flex items-center gap-2 mb-4">
                    <TrendingUp className="w-4 h-4 text-[#00d4ff]" />
                    <span className="text-white font-bold">Performance Trend</span>
                    <span className="text-slate-500 text-xs ml-auto">last 3 months</span>
                  </div>
                  {isLoadingAnalytics && (!analytics?.performanceTrend || analytics.performanceTrend.length === 0) ? (
                    <p className="text-slate-500 text-sm mb-2">Loading trend…</p>
                  ) : null}
                  <ResponsiveContainer width="100%" height={160}>
                    <AreaChart data={analytics?.performanceTrend ?? []}>
                      <defs>
                        <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#00d4ff" stopOpacity={0.2} />
                          <stop offset="95%" stopColor="#00d4ff" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                      <XAxis dataKey="label" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                      <YAxis domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}%`} />
                      <Area type="monotone" dataKey="winRate" stroke="#00d4ff" strokeWidth={2} fill="url(#trendGrad)" dot={{ fill: '#00d4ff', r: 3 }} activeDot={{ r: 5, fill: '#00d4ff' }} />
                      <Tooltip {...tooltipStyle} formatter={(v) => [`${v}%`, 'Win Rate']} />
                    </AreaChart>
                  </ResponsiveContainer>
                  <div className="flex gap-3 mt-3">
                    {(analytics?.performanceTrend ?? []).map((m) => (
                      <div key={m.month} className="flex-1 text-center">
                        <div className={`text-sm font-mono font-bold ${m.winRate >= 55 ? 'text-emerald-400' : m.winRate >= 45 ? 'text-[#00d4ff]' : 'text-rose-400'}`}>{m.winRate}%</div>
                        <div className="text-slate-600 text-xs">{m.label}</div>
                        <div className="text-slate-500 text-xs">{m.games}g</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4">
                <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-5">
                  <div className="flex items-center gap-2 mb-4"><Trophy className="w-4 h-4 text-[#fbbf24]" /><span className="text-white font-bold">Tournaments</span></div>
                  <div className="space-y-2">
                    {team.tournaments.map((t) => (
                      t.tournamentId > 0 ? (
                        <Link
                          key={t.tournamentId}
                          href={`/tournaments/${t.tournamentId}`}
                          className="group bg-slate-900/50 rounded-lg p-3 border border-slate-700/40 flex items-center justify-between gap-2 transition-colors hover:border-[#00d4ff]/40 hover:bg-slate-800/50"
                        >
                          <span className="text-slate-200 text-sm group-hover:text-[#00d4ff] flex items-center gap-1 min-w-0">
                            {t.name}
                            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-500 group-hover:text-[#00d4ff]" />
                          </span>
                          <span className="text-xs px-2 py-0.5 rounded-full border bg-[#00d4ff]/10 text-[#00d4ff] border-[#00d4ff]/20 shrink-0">{t.tier}</span>
                        </Link>
                      ) : (
                        <div key={t.name} className="bg-slate-900/50 rounded-lg p-3 border border-slate-700/40 flex items-center justify-between">
                          <span className="text-slate-200 text-sm">{t.name}</span>
                          <span className="text-xs px-2 py-0.5 rounded-full border bg-[#00d4ff]/10 text-[#00d4ff] border-[#00d4ff]/20">{t.tier}</span>
                        </div>
                      )
                    ))}
                  </div>
                </div>
                <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-5">
                  <div className="flex items-center gap-2 mb-4"><Users className="w-4 h-4 text-[#00d4ff]" /><span className="text-white font-bold">Top Opponents</span></div>
                  {isLoadingAnalytics && !analytics ? <p className="text-slate-500 text-sm">Loading…</p> : null}
                  {(analytics?.topOpponents ?? []).map((opp) => {
                    const body = (
                      <>
                        <div className="flex items-center gap-3 mb-2">
                          <TeamAvatar logo={opp.logo} name={opp.name} size={24} />
                          <span className="text-slate-200 text-sm flex-1 min-w-0 truncate group-hover:text-[#00d4ff] flex items-center gap-1">
                            {opp.name}
                            {opp.teamId != null && opp.teamId > 0 ? <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-500 group-hover:text-[#00d4ff]" /> : null}
                          </span>
                          <span className={`text-sm font-mono font-bold shrink-0 ${opp.ourWinRate >= 50 ? 'text-emerald-400' : 'text-rose-400'}`}>{opp.ourWinRate}%</span>
                        </div>
                        <div className="flex h-1.5 rounded-full overflow-hidden">
                          <div className="bg-emerald-500 transition-all duration-700" style={{ width: `${opp.games > 0 ? (opp.ourWins / opp.games) * 100 : 0}%` }} />
                          <div className="bg-rose-500 flex-1" />
                        </div>
                        <div className="flex justify-between text-xs text-slate-600 mt-1">
                          <span className="text-emerald-500">{opp.ourWins}W</span>
                          <span className="text-slate-600">{opp.games} games</span>
                          <span className="text-rose-500">{opp.theirWins}L</span>
                        </div>
                      </>
                    );
                    return opp.teamId != null && opp.teamId > 0 ? (
                      <Link
                        key={`${opp.teamId}-${opp.name}`}
                        href={`/teams/${opp.teamId}`}
                        className="block bg-slate-900/50 rounded-lg p-3 border border-slate-700/30 mb-2 last:mb-0 transition-colors hover:border-[#00d4ff]/40 group"
                      >
                        {body}
                      </Link>
                    ) : (
                      <div key={opp.name} className="bg-slate-900/50 rounded-lg p-3 border border-slate-700/30 mb-2 last:mb-0">
                        {body}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-4 bg-slate-800/50 border border-slate-700 rounded-xl p-5">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-2">
                    <Swords className="w-4 h-4 text-[#00d4ff]" />
                    <span className="text-white font-bold">Recent matches</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleTabChange('matches')}
                    className="text-xs text-[#00d4ff] hover:underline"
                  >
                    View all
                  </button>
                </div>
                <div className="space-y-2">
                  {team.recentMatches.slice(0, 5).map((m) => (
                    <div
                      key={m.matchId}
                      className="flex items-center gap-3 rounded-lg border border-slate-700/40 bg-slate-900/50 px-3 py-2 text-sm"
                    >
                      <Link
                        href={`/matches/${m.matchId}`}
                        className="font-mono text-[#00d4ff] hover:underline shrink-0"
                      >
                        #{m.matchId}
                      </Link>
                      <span className={m.isWinner ? 'text-emerald-400 shrink-0' : 'text-rose-400 shrink-0'}>{m.isWinner ? 'W' : 'L'}</span>
                      <span className="text-slate-300 font-mono shrink-0">
                        {m.myScore}:{m.opponentScore}
                      </span>
                      {m.opponentTeamId != null && m.opponentTeamId > 0 ? (
                        <Link
                          href={`/teams/${m.opponentTeamId}`}
                          className="text-slate-200 truncate min-w-0 flex-1 hover:text-[#00d4ff] hover:underline"
                        >
                          vs {m.opponentName}
                        </Link>
                      ) : (
                        <span className="text-slate-200 truncate min-w-0 flex-1">vs {m.opponentName}</span>
                      )}
                      <Link
                        href={`/matches/${m.matchId}`}
                        className="shrink-0 text-slate-500 hover:text-white"
                        aria-label="Open match"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Link>
                    </div>
                  ))}
                </div>
                {team.recentMatches.length === 0 ? <p className="text-slate-500 text-sm">No recent matches.</p> : null}
              </div>
            </div>
          )}

          {activeTab === 'roster' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {team.roster.map((player) => (
                <Link
                  key={player.playerId}
                  href={`/players/${player.playerId}`}
                  className="bg-slate-800/50 border border-slate-700 rounded-xl p-4 cursor-pointer hover:border-[#00d4ff]/30 group transition-all block"
                >
                  <div className="flex items-center gap-3 mb-4">
                    <PlayerAvatar photo={player.photoPath} name={player.nickname} size={40} />
                    <div>
                      <div className="text-white font-semibold group-hover:text-[#00d4ff] transition-colors flex items-center gap-1">
                        {player.nickname}
                        <ChevronRight className="h-3.5 w-3.5 text-slate-500 group-hover:text-[#00d4ff] opacity-0 group-hover:opacity-100" />
                      </div>
                      <div className="text-slate-500 text-xs">{player.country ?? 'Unknown'}</div>
                    </div>
                    <span className="ml-auto text-slate-500 text-xs font-mono">{player.gamesPlayed}g</span>
                  </div>
                  <div className="bg-slate-900/50 rounded-lg p-3 border border-slate-700/50 text-center">
                    <div className={`text-2xl font-mono font-bold ${
                      player.kda >= 4 ? 'text-emerald-400' : player.kda >= 2.5 ? 'text-[#00d4ff]' : 'text-slate-300'
                    }`}>{player.kda.toFixed(2)}</div>
                    <div className="text-slate-500 text-xs mt-0.5">KDA Ratio</div>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {activeTab === 'matches' && (
            <div>
              <div className="flex justify-end mb-3">
                <select
                  value={matchesSort}
                  onChange={(e) => setMatchesSort(e.target.value as 'date' | 'duration' | 'score')}
                  className="appearance-none bg-slate-800/50 border border-slate-700 rounded-lg pl-3 pr-8 py-2.5 text-slate-300 text-sm outline-none focus:border-[#00d4ff]/50 cursor-pointer"
                >
                  <option value="date">Sort: Date</option>
                  <option value="duration">Sort: Duration</option>
                  <option value="score">Sort: Score</option>
                </select>
              </div>
              {sortedMatches.map((match) => (
                <div
                  key={match.matchId}
                  role="button"
                  tabIndex={0}
                  onClick={() => router.push(`/matches/${match.matchId}`)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      router.push(`/matches/${match.matchId}`);
                    }
                  }}
                  className="bg-slate-800/50 border border-slate-700 rounded-xl overflow-hidden mb-2 hover:border-[#00d4ff]/30 transition-all group cursor-pointer"
                >
                  <div className={`h-0.5 ${match.isWinner ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                  <div className="p-4">
                    <div className="flex items-center gap-4">
                      <div className={`w-16 text-center text-xs font-bold px-2 py-1 rounded-full border flex-shrink-0 ${
                        match.isWinner ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' : 'bg-rose-500/20 text-rose-400 border-rose-500/30'
                      }`}>
                        {match.isWinner ? 'Victory' : 'Defeat'}
                      </div>
                      <div className="flex items-center gap-2 flex-1 justify-end min-w-0">
                        <span className="text-slate-400 text-xs">{match.side}</span>
                        <Link href={`/teams/${info.teamId}`} onClick={(e) => e.stopPropagation()} className="shrink-0">
                          <TeamAvatar logo={info.logoPath} name={info.teamName} size={24} />
                        </Link>
                      </div>
                      <div className="font-mono font-bold text-xl flex items-center gap-2 min-w-[90px] justify-center">
                        <span className={match.isWinner ? 'text-emerald-400' : 'text-rose-400'}>{match.myScore}</span>
                        <span className="text-slate-600 text-base">:</span>
                        <span className={!match.isWinner ? 'text-emerald-400' : 'text-rose-400'}>{match.opponentScore}</span>
                      </div>
                      <div
                        className="flex items-center gap-2 flex-1 min-w-0"
                        onClick={(e) => {
                          e.stopPropagation();
                        }}
                        role="presentation"
                      >
                        {match.opponentTeamId != null && match.opponentTeamId > 0 ? (
                          <Link
                            href={`/teams/${match.opponentTeamId}`}
                            className="flex min-w-0 items-center gap-2 rounded-md pr-1 text-slate-300 hover:text-[#00d4ff] transition-colors"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <TeamAvatar logo={match.opponentLogo} name={match.opponentName} size={24} />
                            <span className="text-sm font-medium truncate">{match.opponentName}</span>
                            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                          </Link>
                        ) : (
                          <div className="flex min-w-0 items-center gap-2">
                            <TeamAvatar logo={match.opponentLogo} name={match.opponentName} size={24} />
                            <span className="text-slate-300 text-sm font-medium truncate">{match.opponentName}</span>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center flex-wrap gap-x-5 gap-y-1 mt-3 text-xs text-slate-500">
                      <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {formatDuration(match.duration)}</span>
                      <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {formatDate(match.matchDate)}</span>
                      <Link
                        href={`/matches/${match.matchId}`}
                        onClick={(e) => e.stopPropagation()}
                        className="text-[#00d4ff] hover:underline"
                      >
                        Open match
                      </Link>
                      {match.tournamentName &&
                        (match.tournamentId != null && match.tournamentId > 0 ? (
                          <Link
                            href={`/tournaments/${match.tournamentId}`}
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center gap-1 truncate text-slate-400 hover:text-[#00d4ff] max-w-full"
                          >
                            <Trophy className="w-3 h-3 shrink-0 text-amber-500/60" />
                            {match.tournamentName}
                          </Link>
                        ) : (
                          <span className="flex items-center gap-1 truncate max-w-full">
                            <Trophy className="w-3 h-3 text-amber-500/60" />
                            {match.tournamentName}
                          </span>
                        ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'strategy' && (
            isLoadingAnalytics ? (
              <div className="flex justify-center py-20"><Spinner className="h-10 w-10 text-[#00d4ff]" /></div>
            ) : !analytics ? (
              <div className="rounded-lg border border-slate-700 bg-slate-800/50 px-4 py-3 text-sm text-slate-300">
                Strategy analytics are unavailable.
              </div>
            ) : (
              <motion.div variants={sectionVariants} initial="hidden" animate="visible">
                <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-5 mb-4 backdrop-blur-sm">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-purple-500/20 border border-purple-500/30 flex items-center justify-center">
                        <Brain className="w-5 h-5 text-purple-400" />
                      </div>
                      <div>
                        <h2 className="text-white font-bold text-lg">Strategy DNA</h2>
                        <p className="text-slate-400 text-xs">Tactical readout for {info.teamName}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-3 py-1.5 text-xs text-emerald-400">
                      <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
                      Live from API
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 mb-4">
                  <div className="lg:col-span-3 bg-slate-800/50 border border-slate-700 rounded-xl p-5">
                    <div className="flex items-center gap-2 mb-1"><Crosshair className="w-4 h-4 text-[#00d4ff]" /><span className="text-white font-bold">Playstyle Matrix</span></div>
                    <p className="text-slate-500 text-xs mb-4">Avg duration (min) vs KPM · <span className="text-amber-400">●</span> = this team</p>
                    <ResponsiveContainer width="100%" height={300}>
                      <ScatterChart margin={{ top: 10, right: 20, bottom: 20, left: 10 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                        <XAxis dataKey="duration" name="Duration" type="number" domain={['auto', 'auto']} tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                        <YAxis dataKey="kpm" name="KPM" type="number" domain={['auto', 'auto']} tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                        <Scatter data={analytics.matrix.filter((d) => !d.isTarget)} fill="#00d4ff" fillOpacity={0.5} />
                        <Scatter data={analytics.matrix.filter((d) => d.isTarget)} fill="#fbbf24" />
                        <Tooltip {...tooltipStyle} formatter={(v, n) => [typeof v === 'number' ? v.toFixed(2) : v, n]} cursor={{ strokeDasharray: '3 3', stroke: '#334155' }} />
                      </ScatterChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="lg:col-span-2 bg-slate-800/50 border border-slate-700 rounded-xl p-5">
                    <div className="flex items-center gap-2 mb-4"><Sparkles className="w-4 h-4 text-purple-400" /><span className="text-white font-bold">Signature Heroes</span></div>
                    <p className="text-slate-500 text-xs mb-4">Team win rate on signature picks (min 3 games)</p>
                    {(analytics.signatures ?? []).map((hero) => (
                      <div key={hero.heroName} className="mb-3 last:mb-0">
                        <div className="flex items-center gap-3 mb-1.5">
                          <div className="w-9 h-9 rounded-lg bg-purple-500/20 border border-purple-500/30 flex items-center justify-center text-purple-300 text-xs font-bold flex-shrink-0">
                            {hero.heroName.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()}
                          </div>
                          <span className="text-slate-200 text-sm flex-1 font-medium">{hero.heroName}</span>
                          <span className="text-slate-500 text-xs">{hero.games} games</span>
                          <span className={`text-sm font-mono font-bold ${hero.winRate >= 70 ? 'text-emerald-400' : hero.winRate >= 50 ? 'text-[#00d4ff]' : 'text-rose-400'}`}>{hero.winRate}% WR</span>
                        </div>
                        <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden ml-12">
                          <div className="h-full bg-gradient-to-r from-[#00d4ff] to-[#a855f7] rounded-full transition-all duration-700 shadow-[0_0_6px_rgba(168,85,247,0.4)]" style={{ width: `${hero.winRate}%` }} />
                        </div>
                      </div>
                    ))}
                    {analytics.heroBreadth && (
                      <div className="mt-5 pt-4 border-t border-slate-700/50">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-slate-400">Hero pool breadth</span>
                          <span className="text-[#00d4ff] font-mono font-bold">{analytics.heroBreadth.uniqueHeroes} unique heroes</span>
                        </div>
                        <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden mt-2">
                          <div className="h-full bg-gradient-to-r from-[#a855f7] to-[#00d4ff] rounded-full" style={{ width: `${Math.min(analytics.heroBreadth.diversityScore * 2, 100)}%` }} />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
                  <div className="lg:col-span-2 flex items-center gap-2"><Target className="w-4 h-4 text-[#00d4ff]" /><span className="text-white font-bold text-lg">Objective DNA</span><span className="text-slate-500 text-sm ml-1">Tower pressure and late-game resilience</span></div>
                  <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-5">
                    <div className="flex items-center gap-2 mb-4"><Building2 className="w-4 h-4 text-[#00d4ff]" /><span className="text-white font-semibold">Tower Crusher</span></div>
                    <div className="text-slate-400 text-xs uppercase tracking-wider mb-1">Tower Damage / Min</div>
                    <div className="text-4xl font-mono font-bold text-[#00d4ff] mb-1">{analytics.objectives?.towerDamagePerMinute}<span className="text-lg text-slate-400 ml-1">dmg</span></div>
                    <div className="mt-4">
                      <div className="flex justify-between text-xs mb-1.5"><span className="text-slate-500">Pressure Index</span><span className="text-[#00d4ff] font-mono">{analytics.objectives?.pressureIndex}%</span></div>
                      <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-[#00d4ff] to-[#a855f7] rounded-full shadow-[0_0_8px_rgba(0,212,255,0.4)] transition-all duration-1000" style={{ width: `${analytics.objectives?.pressureIndex ?? 0}%` }} />
                      </div>
                    </div>
                  </div>
                  <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-5">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2"><Timer className="w-4 h-4 text-amber-400" /><span className="text-white font-semibold">Endurance</span></div>
                      <span className="text-slate-500 text-xs">{analytics.objectives?.totalLongGames} games over 40 min</span>
                    </div>
                    <div className="text-slate-400 text-xs uppercase tracking-wider mb-1">Comeback Rate</div>
                    <div className="text-4xl font-mono font-bold text-amber-400 mb-1">{analytics.objectives?.comebackRate}%<span className="text-lg text-slate-400 ml-1">wins in long games</span></div>
                    <div className="mt-4">
                      <div className="flex justify-between text-xs mb-1.5">
                        <span className="text-slate-500">Long-game edge</span>
                        <span className="text-amber-400 font-mono">
                          {(analytics.objectives?.comebackRate ?? 0) >= 60 ? 'Strong' : (analytics.objectives?.comebackRate ?? 0) >= 50 ? 'Average' : 'Weak'}
                        </span>
                      </div>
                      <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-[#fbbf24] to-[#f97316] rounded-full shadow-[0_0_8px_rgba(251,191,36,0.3)] transition-all duration-1000" style={{ width: `${analytics.objectives?.comebackRate ?? 0}%` }} />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-5">
                  <div className="flex items-center gap-2 mb-4"><BarChart3 className="w-4 h-4 text-[#00d4ff]" /><span className="text-white font-bold">Player Performance</span><span className="text-slate-500 text-xs ml-1">Average stats per player</span></div>
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={analytics.playerPerformance} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                      <XAxis dataKey="nickname" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                      <Bar dataKey="avgKills" name="Avg Kills" fill="#ef4444" radius={[3, 3, 0, 0]} />
                      <Bar dataKey="avgAssists" name="Avg Assists" fill="#00d4ff" radius={[3, 3, 0, 0]} />
                      <Bar dataKey="avgDeaths" name="Avg Deaths" fill="#94a3b8" radius={[3, 3, 0, 0]} />
                      <Tooltip {...tooltipStyle} />
                      <Legend wrapperStyle={{ color: '#94a3b8', fontSize: '12px' }} />
                    </BarChart>
                  </ResponsiveContainer>
                  <div className="mt-4 grid grid-cols-[1fr_80px_80px_60px] gap-2 text-xs">
                    <div className="text-slate-500 font-medium">Player</div>
                    <div className="text-slate-500 text-right">Avg GPM</div>
                    <div className="text-slate-500 text-right">Avg XPM</div>
                    <div className="text-slate-500 text-right">KDA</div>
                    {analytics.playerPerformance.map((p) => {
                      const linkedId = team.roster.find((r) => r.nickname === p.nickname)?.playerId;
                      return (
                      <div key={p.nickname} className="contents">
                        <div className="text-slate-300">
                          {linkedId != null && linkedId > 0 ? (
                            <Link href={`/players/${linkedId}`} className="text-[#00d4ff] hover:underline">
                              {p.nickname}
                            </Link>
                          ) : (
                            p.nickname
                          )}
                        </div>
                        <div className="text-amber-400 font-mono text-right">{p.avgGpm}</div>
                        <div className="text-purple-400 font-mono text-right">{p.avgXpm}</div>
                        <div className={`font-mono text-right ${p.kda >= 4 ? 'text-emerald-400' : p.kda >= 2.5 ? 'text-[#00d4ff]' : 'text-slate-400'}`}>{p.kda}</div>
                      </div>
                    );
                    })}
                  </div>
                </div>
              </motion.div>
            )
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
