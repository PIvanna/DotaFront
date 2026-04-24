'use client';

import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { Swords, AlertCircle, User, Users, Trophy } from 'lucide-react';
import {
  MatchFilters,
  type MatchFiltersState,
} from '@/components/matches';
import { MatchHubBody, MatchFeedRow, containerVariants, rowVariants } from '@/components/matches/match-hub-body';
import { Spinner } from '@/components/ui/spinner';
import {
  getMatches,
  getMatchDashboard,
  getMatchAnalytics,
  getTeamLookup,
  getTournaments,
  type MatchAnalyticsData,
  type MatchHubDashboard,
  type MatchListItem,
  type TeamLookup,
} from '@/lib/api-service';

const PAGE_SIZE = 20;

export default function UserMatchesPage() {
  const [matches, setMatches] = useState<MatchListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [listLoading, setListLoading] = useState(true);
  const [hub, setHub] = useState<MatchHubDashboard | null>(null);
  const [hubLoading, setHubLoading] = useState(true);
  const [teamLookup, setTeamLookup] = useState<TeamLookup[]>([]);
  const [tournaments, setTournaments] = useState<{ id: number; name: string }[]>([]);
  const [filters, setFilters] = useState<MatchFiltersState>({});
  const [analytics, setAnalytics] = useState<MatchAnalyticsData | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [analyticsError, setAnalyticsError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setHubLoading(true);
    (async () => {
      const [dash, teams, tour] = await Promise.all([
        getMatchDashboard(),
        getTeamLookup(),
        getTournaments({ page: 1, pageSize: 100 }),
      ]);
      if (cancelled) return;
      if (dash.success && dash.data) setHub(dash.data);
      if (teams.success && teams.data) setTeamLookup(teams.data);
      if (tour.success && tour.data?.items?.length) {
        setTournaments(
          tour.data.items.map((t) => ({
            id: t.tournamentId,
            name: t.name,
          })),
        );
      }
      setHubLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setAnalyticsLoading(true);
    setAnalyticsError(null);
    (async () => {
      const res = await getMatchAnalytics();
      if (cancelled) return;
      if (res.success && res.data) {
        setAnalytics(res.data);
      } else {
        setAnalytics(null);
        setAnalyticsError(res.error ?? 'Failed to load match analytics.');
      }
      setAnalyticsLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const fetchList = useCallback(
    async (p: number, f: MatchFiltersState) => {
      const from =
        f.startDate?.trim() ? `${f.startDate.trim()}T00:00:00` : undefined;
      const to = f.endDate?.trim() ? `${f.endDate.trim()}T23:59:59` : undefined;
      return getMatches({
        page: p,
        pageSize: PAGE_SIZE,
        teamId: f.teamId,
        tournamentId: f.tournamentId,
        from,
        to,
      });
    },
    [],
  );

  useEffect(() => {
    setPage(1);
  }, [filters]);

  useEffect(() => {
    let cancelled = false;
    setListLoading(true);
    (async () => {
      const res = await fetchList(page, filters);
      if (cancelled) return;
      if (res.success && res.data) {
        setMatches(res.data.items);
        setTotal(res.data.total);
      } else {
        setMatches([]);
        setTotal(0);
      }
      setListLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [page, filters, fetchList]);

  const handleApplyFilters = (next: MatchFiltersState) => {
    setFilters(next);
  };

  return (
    <div className="min-h-screen text-slate-100" style={{ background: '#0f172a' }}>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-8">
          <div className="mb-2 flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-xl
                border border-[#a855f7]/20 bg-[#a855f7]/10"
            >
              <Swords className="h-5 w-5 text-[#a855f7]" />
            </div>
            <h1 className="text-3xl font-bold text-white">
              Matches <span className="text-[#00d4ff]">Hub</span>
            </h1>
          </div>
          <p className="text-slate-400">Dota 2 match analytics and live results</p>
        </div>

        <nav
          className="mb-6 flex flex-wrap gap-2 text-sm"
          aria-label="Open players, teams, or tournaments"
        >
          {(
            [
              { href: '/players', label: 'Players', icon: User },
              { href: '/teams', label: 'Teams', icon: Users },
              { href: '/tournaments', label: 'Tournaments', icon: Trophy },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                scroll={false}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700
                  bg-slate-800/50 px-3 py-1.5 text-slate-300 transition-colors
                  hover:border-[#00d4ff]/40 hover:text-[#00d4ff]"
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <MatchHubBody
          hub={hub}
          hubLoading={hubLoading}
          analytics={analytics}
          analyticsLoading={analyticsLoading}
          analyticsError={analyticsError}
        />

        <div className="mb-6">
          <MatchFilters
            teamLookup={teamLookup}
            tournaments={tournaments}
            onApply={handleApplyFilters}
          />
          <p className="mt-2 text-right text-sm font-mono text-slate-500">{total} matches</p>
        </div>

        {listLoading ?
          <div className="flex items-center justify-center py-20">
            <Spinner className="h-8 w-8 text-[#00d4ff]" />
          </div>
        : matches.length > 0 ?
          <motion.div
            className="space-y-0"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            {matches.map((match) => (
              <MatchFeedRow key={match.id} match={match} variants={rowVariants} />
            ))}
          </motion.div>
        : <div className="flex flex-col items-center justify-center py-20 text-center">
            <AlertCircle className="mb-4 h-12 w-12 text-slate-500" />
            <h3 className="mb-2 text-lg font-semibold text-white">No matches found</h3>
            <p className="text-slate-500">Try adjusting filters or check the API.</p>
          </div>
        }

        <div className="mt-8 flex items-center justify-between">
          <span className="text-sm text-slate-500">
            Page {page} of {Math.max(1, Math.ceil(total / PAGE_SIZE))} · {total} matches
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1 || listLoading}
              className="rounded-lg border border-slate-700 bg-slate-800/50 px-4 py-2 text-sm
                text-slate-300 transition-all hover:border-[#00d4ff]/50
                disabled:cursor-not-allowed disabled:opacity-40"
            >
              ← Previous
            </button>
            <button
              type="button"
              onClick={() => setPage((p) => p + 1)}
              disabled={listLoading || page * PAGE_SIZE >= total}
              className="rounded-lg border border-slate-700 bg-slate-800/50 px-4 py-2 text-sm
                text-slate-300 transition-all hover:border-[#00d4ff]/50
                disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
