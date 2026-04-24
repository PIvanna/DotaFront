'use client';

import { motion } from 'framer-motion';
import { Swords, Trophy, ExternalLink } from 'lucide-react';
import Link from 'next/link';
import type { OracleTeam, PredictionH2HRow } from '@/lib/api-service';

interface HeadToHeadProps {
  team1: OracleTeam;
  team2: OracleTeam;
  matches: PredictionH2HRow[];
}

function normName(s: string) {
  return s.trim().toLowerCase().replace(/\s+/g, ' ');
}

/** Який слот (команда 1 або 2) відповідає вигравшій стороні Radiant/Dire. */
function winnerSlot(row: PredictionH2HRow, t1: OracleTeam, t2: OracleTeam): 1 | 2 | null {
  const winName = row.winner === 'Radiant' ? row.radiantName : row.direName;
  const n = normName(winName);
  if (n === normName(t1.name)) return 1;
  if (n === normName(t2.name)) return 2;
  return null;
}

export function HeadToHead({ team1, team2, matches }: HeadToHeadProps) {
  const team1Wins = matches.filter((m) => winnerSlot(m, team1, team2) === 1).length;
  const team2Wins = matches.filter((m) => winnerSlot(m, team1, team2) === 2).length;
  const unknown = matches.length - team1Wins - team2Wins;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2, duration: 0.45 }}
      className="bg-card/30 backdrop-blur-xl border border-border rounded-xl overflow-hidden"
    >
      <div className="p-4 border-b border-border bg-secondary/20">
        <div className="flex items-center justify-center gap-3">
          <Swords className="w-5 h-5 text-accent" />
          <h3 className="text-sm font-semibold text-foreground uppercase tracking-wider">
            Head-to-head history
          </h3>
        </div>
      </div>

      <div className="p-6 border-b border-border">
        <div className="flex items-center justify-between">
          <motion.div
            initial={{ scale: 0.9 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.25, type: 'spring' }}
            className="text-center flex-1"
          >
            <p
              className="text-4xl font-black text-primary"
              style={{ textShadow: '0 0 20px rgba(0,212,255,0.5)' }}
            >
              {team1Wins}
            </p>
            <p className="text-sm text-muted-foreground mt-1">{team1.tag} wins</p>
          </motion.div>

          <div className="flex flex-col items-center px-8">
            <div className="w-12 h-12 rounded-full bg-secondary/50 border border-border flex items-center justify-center">
              <Trophy className="w-6 h-6 text-accent" />
            </div>
            <p className="text-xs text-muted-foreground mt-2">{matches.length} matches</p>
          </div>

          <motion.div
            initial={{ scale: 0.9 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.25, type: 'spring' }}
            className="text-center flex-1"
          >
            <p
              className="text-4xl font-black text-accent"
              style={{ textShadow: '0 0 20px rgba(251,191,36,0.5)' }}
            >
              {team2Wins}
            </p>
            <p className="text-sm text-muted-foreground mt-1">{team2.tag} wins</p>
          </motion.div>
        </div>

        {unknown > 0 && (
          <p className="text-xs text-center text-muted-foreground mt-2">
            {unknown} match{unknown === 1 ? '' : 'es'} could not be mapped to your selected teams by
            name.
          </p>
        )}

        <div className="mt-4">
          <div className="h-2 bg-secondary/50 rounded-full overflow-hidden flex">
            <motion.div
              initial={{ width: 0 }}
              animate={{
                width: matches.length > 0 ? `${(team1Wins / matches.length) * 100}%` : '50%',
              }}
              transition={{ delay: 0.35, duration: 0.65 }}
              className="h-full bg-gradient-to-r from-primary to-primary/70"
            />
            <motion.div
              initial={{ width: 0 }}
              animate={{
                width: matches.length > 0 ? `${(team2Wins / matches.length) * 100}%` : '50%',
              }}
              transition={{ delay: 0.35, duration: 0.65 }}
              className="h-full bg-gradient-to-l from-accent to-accent/70"
            />
          </div>
        </div>
      </div>

      <div className="divide-y divide-border">
        {matches.length > 0 ? (
          matches.map((match, index) => {
            const radiantWon = match.winner === 'Radiant';
            const slot = winnerSlot(match, team1, team2);
            return (
              <motion.div
                key={`${match.matchId}-${index}`}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.22 + index * 0.05 }}
                className="p-4 hover:bg-secondary/10 transition-colors"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-sm font-semibold truncate max-w-[42%] ${radiantWon ? 'text-emerald-400' : 'text-muted-foreground'}`}
                      >
                        {match.radiantName}
                      </span>
                      <span className="text-muted-foreground text-xs">vs</span>
                      <span
                        className={`text-sm font-semibold truncate max-w-[42%] ${!radiantWon ? 'text-emerald-400' : 'text-muted-foreground'}`}
                      >
                        {match.direName}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      Winner:{' '}
                      <span className="text-foreground">{match.winner}</span>
                      {slot === 1 && (
                        <span className="ml-2 text-primary">({team1.tag})</span>
                      )}
                      {slot === 2 && (
                        <span className="ml-2 text-accent">({team2.tag})</span>
                      )}
                    </p>
                  </div>
                  <Link
                    href={`/matches/${encodeURIComponent(String(match.matchId))}`}
                    className="shrink-0 p-2 hover:bg-secondary/50 rounded-lg transition-colors group"
                  >
                    <ExternalLink className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
                  </Link>
                </div>
              </motion.div>
            );
          })
        ) : (
          <div className="p-8 text-center">
            <Swords className="w-8 h-8 text-muted-foreground/50 mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">No head-to-head rows returned for this pair.</p>
          </div>
        )}
      </div>
    </motion.div>
  );
}
