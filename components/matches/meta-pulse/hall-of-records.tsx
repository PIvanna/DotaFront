'use client';

import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Clock, Zap, Skull, ExternalLink, Trophy } from 'lucide-react';

export interface RecordMatch {
  matchId: string;
  /** Вже відформатовано (HH:mm:ss або kills). */
  displayValue: string;
  teams: string;
  playedAt: string;
}

interface HallOfRecordsProps {
  marathon: RecordMatch;
  stomp: RecordMatch;
  bloodbath: RecordMatch;
}

export function HallOfRecords({ marathon, stomp, bloodbath }: HallOfRecordsProps) {
  const records = [
    {
      id: 'marathon',
      title: 'The Marathon',
      subtitle: 'Longest match',
      icon: Clock,
      match: marathon,
      gradient: 'from-amber-500/20 via-amber-500/5 to-transparent',
      borderGlow: 'hover:border-amber-500/50 hover:shadow-[0_0_40px_rgba(245,158,11,0.2)]',
      iconBg: 'border-amber-500/30 bg-amber-500/10',
      iconColor: 'text-amber-400',
      valueColor: 'text-amber-400',
      glowColor: 'rgba(245,158,11,0.5)',
    },
    {
      id: 'stomp',
      title: 'The Stomp',
      subtitle: 'Shortest match',
      icon: Zap,
      match: stomp,
      gradient: 'from-cyan-500/20 via-cyan-500/5 to-transparent',
      borderGlow: 'hover:border-cyan-500/50 hover:shadow-[0_0_40px_rgba(0,212,255,0.2)]',
      iconBg: 'border-cyan-500/30 bg-cyan-500/10',
      iconColor: 'text-cyan-400',
      valueColor: 'text-cyan-400',
      glowColor: 'rgba(0,212,255,0.5)',
    },
    {
      id: 'bloodbath',
      title: 'The Bloodbath',
      subtitle: 'Highest kills',
      icon: Skull,
      match: bloodbath,
      gradient: 'from-rose-500/20 via-rose-500/5 to-transparent',
      borderGlow: 'hover:border-rose-500/50 hover:shadow-[0_0_40px_rgba(244,63,94,0.2)]',
      iconBg: 'border-rose-500/30 bg-rose-500/10',
      iconColor: 'text-rose-400',
      valueColor: 'text-rose-400',
      glowColor: 'rgba(244,63,94,0.5)',
    },
  ];

  return (
    <Card className="relative overflow-hidden border-border/50 bg-gradient-to-br from-amber-500/5 via-card/50 to-card/30 backdrop-blur-xl">
      <div className="absolute inset-0 opacity-5">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, rgba(255,255,255,0.3) 1px, transparent 0)`,
            backgroundSize: '24px 24px',
          }}
        />
      </div>
      <div className="absolute right-4 top-4 opacity-5">
        <Trophy className="h-32 w-32 text-amber-500" />
      </div>
      <CardContent className="relative p-6">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/10">
            <Trophy className="h-5 w-5 text-amber-400" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-foreground">Hall of Records</h3>
            <p className="text-xs text-muted-foreground">Notable matches from your data</p>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {records.map((record) => {
            const canLink = record.match.matchId && record.match.matchId !== '0';
            return (
              <div
                key={record.id}
                className={`group relative overflow-hidden rounded-2xl border border-border/50 bg-gradient-to-br ${record.gradient} backdrop-blur-sm transition-all duration-500 ${record.borderGlow}`}
              >
                <div
                  className="absolute -right-10 -top-10 h-24 w-24 rounded-full blur-2xl transition-transform duration-500 group-hover:scale-150"
                  style={{ backgroundColor: record.glowColor, opacity: 0.15 }}
                />
                <div className="relative p-5">
                  <div className="mb-4 flex items-start justify-between">
                    <div>
                      <h4 className={`text-sm font-bold ${record.valueColor}`}>{record.title}</h4>
                      <p className="text-xs text-muted-foreground">{record.subtitle}</p>
                    </div>
                    <div className={`flex h-10 w-10 items-center justify-center rounded-xl border ${record.iconBg}`}>
                      <record.icon className={`h-5 w-5 ${record.iconColor}`} />
                    </div>
                  </div>
                  <p
                    className={`mb-1 text-4xl font-black tracking-tight ${record.valueColor}`}
                    style={{ textShadow: `0 0 20px ${record.glowColor}` }}
                  >
                    {record.match.displayValue}
                  </p>
                  <p className="mb-4 line-clamp-2 text-sm text-muted-foreground">{record.match.teams}</p>
                  {canLink ?
                    <Link href={`/matches/${record.match.matchId}`}>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="w-full justify-center gap-2 rounded-xl border border-border/50 bg-secondary/30 text-muted-foreground transition-all duration-300 hover:bg-secondary/50 hover:text-foreground"
                      >
                        View match
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  : <Button variant="ghost" size="sm" disabled className="w-full rounded-xl opacity-60">
                      No match link
                    </Button>
                  }
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
