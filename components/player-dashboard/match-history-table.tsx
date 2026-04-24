'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const ATTR_COLORS: Record<string, string> = {
  agi: '#10b981',
  str: '#ef4444',
  int: '#3b82f6',
  uni: '#a78bfa',
  agility: '#10b981',
  strength: '#ef4444',
  intelligence: '#3b82f6',
  universal: '#a78bfa',
};

const TIER_STYLES: Record<string, string> = {
  TI: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  Major: 'bg-slate-500/20 text-slate-300 border-slate-500/30',
  Minor: 'bg-slate-700/50 text-slate-400 border-slate-600',
};

export interface MatchData {
  id: string | number;
  result: 'win' | 'loss';
  hero: string;
  heroAttr: string;
  kills: number;
  deaths: number;
  assists: number;
  gpm: number;
  netWorth: number;
  tournament?: string;
  tournamentTier?: string;
  duration: number;
  date: string;
}

interface MatchHistoryTableProps {
  matches: MatchData[];
  heroes: string[];
  tournaments: string[];
  onMatchClick?: (matchId: string | number) => void;
}

export function MatchHistoryTable({ matches, heroes, tournaments, onMatchClick }: MatchHistoryTableProps) {
  const [resultFilter, setResultFilter] = useState('all');
  const [heroFilter, setHeroFilter] = useState('all');
  const [tournamentFilter, setTournamentFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  const filteredMatches = matches.filter((match) => {
    if (resultFilter !== 'all' && match.result !== resultFilter) return false;
    if (heroFilter !== 'all' && match.hero !== heroFilter) return false;
    if (tournamentFilter !== 'all' && match.tournament !== tournamentFilter) return false;
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filteredMatches.length / itemsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedMatches = filteredMatches.slice(
    (safePage - 1) * itemsPerPage,
    safePage * itemsPerPage
  );

  const handleFilterChange = (setter: (v: string) => void) => (val: string) => {
    setter(val);
    setCurrentPage(1);
  };

  const formatDuration = (minutes: number) => `${minutes}m`;
  const formatNetWorth = (value: number) => `${(value / 1000).toFixed(1)}k`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.5 }}
    >
      <h2 className="text-xl font-bold text-white mb-4">
        Recent <span className="text-cyan-400">Matches</span>
      </h2>

      <Card className="rounded-xl border border-slate-700 bg-slate-800/50 backdrop-blur-sm overflow-hidden">
        {/* Filters */}
        <div className="flex flex-wrap gap-2 p-4 border-b border-slate-700">
          <Select value={resultFilter} onValueChange={handleFilterChange(setResultFilter)}>
            <SelectTrigger className="w-[140px] bg-slate-900/60 border-slate-700 text-slate-300">
              <SelectValue placeholder="All Results" />
            </SelectTrigger>
            <SelectContent className="bg-slate-900 border-slate-700">
              <SelectItem value="all">All Results</SelectItem>
              <SelectItem value="win">Wins</SelectItem>
              <SelectItem value="loss">Losses</SelectItem>
            </SelectContent>
          </Select>

          <Select value={heroFilter} onValueChange={handleFilterChange(setHeroFilter)}>
            <SelectTrigger className="w-[140px] bg-slate-900/60 border-slate-700 text-slate-300">
              <SelectValue placeholder="All Heroes" />
            </SelectTrigger>
            <SelectContent className="bg-slate-900 border-slate-700">
              <SelectItem value="all">All Heroes</SelectItem>
              {heroes.map((hero) => (
                <SelectItem key={hero} value={hero}>{hero}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {tournaments.length > 0 && (
            <Select value={tournamentFilter} onValueChange={handleFilterChange(setTournamentFilter)}>
              <SelectTrigger className="w-[160px] bg-slate-900/60 border-slate-700 text-slate-300">
                <SelectValue placeholder="All Tournaments" />
              </SelectTrigger>
              <SelectContent className="bg-slate-900 border-slate-700">
                <SelectItem value="all">All Tournaments</SelectItem>
                {tournaments.map((t) => (
                  <SelectItem key={t} value={t}>{t}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-900/80">
              <tr className="text-xs uppercase text-slate-400 tracking-wider">
                <th className="px-4 py-3 text-left">Result</th>
                <th className="px-4 py-3 text-left">Hero</th>
                <th className="px-4 py-3 text-left">K/D/A</th>
                <th className="px-4 py-3 text-left">GPM</th>
                <th className="px-4 py-3 text-left">Net Worth</th>
                <th className="px-4 py-3 text-left">Tournament</th>
                <th className="px-4 py-3 text-left">Duration</th>
                <th className="px-4 py-3 text-left">Date</th>
              </tr>
            </thead>
            <tbody>
              {paginatedMatches.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-400 text-sm">
                    No matches found
                  </td>
                </tr>
              ) : (
                paginatedMatches.map((match, index) => (
                  <motion.tr
                    key={match.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="border-b border-slate-700/50 hover:bg-slate-700/30 transition-colors cursor-pointer"
                    onClick={() => onMatchClick?.(match.id)}
                  >
                    <td className="px-4 py-3">
                      <Badge
                        className={
                          match.result === 'win'
                            ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                            : 'bg-rose-500/20 text-rose-400 border-rose-500/30'
                        }
                      >
                        {match.result === 'win' ? 'WIN' : 'LOSS'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: ATTR_COLORS[match.heroAttr.toLowerCase()] ?? '#94a3b8' }}
                        />
                        <span className="text-white text-sm">{match.hero}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-sm">
                      <span className="text-white">{match.kills}</span>
                      <span className="text-slate-500"> / </span>
                      <span className="text-rose-400">{match.deaths}</span>
                      <span className="text-slate-500"> / </span>
                      <span className="text-white">{match.assists}</span>
                    </td>
                    <td className="px-4 py-3 font-mono text-sm text-cyan-400">{match.gpm}</td>
                    <td className="px-4 py-3 font-mono text-sm text-cyan-400">{formatNetWorth(match.netWorth)}</td>
                    <td className="px-4 py-3">
                      {match.tournament ? (
                        <Badge className={TIER_STYLES[match.tournamentTier ?? 'Minor'] ?? TIER_STYLES.Minor}>
                          {match.tournament}
                        </Badge>
                      ) : (
                        <span className="text-slate-500 text-sm">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-400 text-sm">{formatDuration(match.duration)}</td>
                    <td className="px-4 py-3 text-slate-400 text-sm">{match.date}</td>
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-700">
            <span className="text-slate-400 text-sm">
              Showing {(safePage - 1) * itemsPerPage + 1}–{Math.min(safePage * itemsPerPage, filteredMatches.length)} of {filteredMatches.length}
            </span>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={safePage === 1}
                className="bg-slate-900/60 border-slate-700 text-slate-300 hover:bg-slate-700"
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <Button
                  key={page}
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(page)}
                  className={
                    page === safePage
                      ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-400 shadow-[0_0_10px_rgba(0,212,255,0.3)]'
                      : 'bg-slate-900/60 border-slate-700 text-slate-300 hover:bg-slate-700'
                  }
                >
                  {page}
                </Button>
              ))}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={safePage === totalPages}
                className="bg-slate-900/60 border-slate-700 text-slate-300 hover:bg-slate-700"
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </Card>
    </motion.div>
  );
}
