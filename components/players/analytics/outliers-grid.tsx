'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Coins, Shield, Waves, Sparkles } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { AdvancedPlayerAnalytics } from '@/lib/api-service';

export interface OutlierCardModel {
  id: string;
  title: string;
  description: string;
  playerName: string;
  valueLabel: string;
  icon: LucideIcon;
  color: string;
  glowColor: string;
}

interface OutliersGridProps {
  items: OutlierCardModel[];
}

function OutlierCard({ data }: { data: OutlierCardModel }) {
  const Icon = data.icon;

  return (
    <Card
      className="relative overflow-hidden border-2 bg-card/30 backdrop-blur-sm transition-all duration-300 hover:scale-[1.01]"
      style={{
        borderColor: `${data.color}40`,
        boxShadow: `0 0 30px ${data.glowColor}, inset 0 1px 0 rgba(255,255,255,0.05)`,
      }}
    >
      <div className="absolute -right-4 -top-4 opacity-5" style={{ color: data.color }}>
        <Icon className="h-32 w-32" />
      </div>
      <div
        className="absolute right-0 top-0 h-20 w-20"
        style={{
          background: `radial-gradient(circle at top right, ${data.glowColor}, transparent 70%)`,
        }}
      />
      <CardContent className="relative p-4">
        <div className="mb-4 flex items-start justify-between">
          <div>
            <h3 className="text-sm font-bold tracking-wide" style={{ color: data.color }}>
              {data.title}
            </h3>
            <p className="text-[10px] text-muted-foreground">{data.description}</p>
          </div>
          <div
            className="flex h-8 w-8 items-center justify-center rounded-lg"
            style={{
              backgroundColor: `${data.color}15`,
              boxShadow: `0 0 15px ${data.glowColor}`,
            }}
          >
            <Icon className="h-4 w-4" style={{ color: data.color }} />
          </div>
        </div>
        <div className="mb-4">
          <p
            className="text-2xl font-black tabular-nums tracking-tight sm:text-3xl"
            style={{
              color: data.color,
              textShadow: `0 0 20px ${data.glowColor}`,
            }}
          >
            {data.valueLabel}
          </p>
        </div>
        <div
          className="flex items-center gap-2 rounded-lg px-2 py-1.5"
          style={{ backgroundColor: `${data.color}10` }}
        >
          <Avatar className="h-6 w-6 border" style={{ borderColor: `${data.color}40` }}>
            <AvatarFallback
              className="text-[10px] font-semibold"
              style={{ backgroundColor: `${data.color}20`, color: data.color }}
            >
              {data.playerName.substring(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <p className="min-w-0 flex-1 truncate text-xs font-semibold text-foreground" title={data.playerName}>
            {data.playerName}
          </p>
        </div>
      </CardContent>
      <div
        className="absolute bottom-0 left-0 right-0 h-0.5"
        style={{
          background: `linear-gradient(90deg, transparent, ${data.color}, transparent)`,
          boxShadow: `0 0 10px ${data.color}`,
        }}
      />
    </Card>
  );
}

export function OutliersGrid({ items }: OutliersGridProps) {
  if (items.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/10 shadow-[0_0_10px_rgba(251,191,36,0.2)]">
          <Sparkles className="h-4 w-4 text-accent" />
        </div>
        <div>
          <h3 className="text-sm font-medium text-foreground">The Outliers</h3>
          <p className="text-xs text-muted-foreground">Record holders from your database</p>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((outlier) => (
          <OutlierCard key={outlier.id} data={outlier} />
        ))}
      </div>
    </div>
  );
}

export function buildOutlierCards(
  o: AdvancedPlayerAnalytics['outliers'] | null | undefined,
): OutlierCardModel[] {
  if (!o) return [];
  const out: OutlierCardModel[] = [];
  if (o.greediest) {
    out.push({
      id: 'greediest',
      title: 'The Greediest',
      description: 'Highest average GPM',
      playerName: o.greediest.name,
      valueLabel: `${Math.round(o.greediest.value)} GPM`,
      icon: Coins,
      color: '#fbbf24',
      glowColor: 'rgba(251, 191, 36, 0.3)',
    });
  }
  if (o.survivor) {
    out.push({
      id: 'survivor',
      title: 'The Survivor',
      description: 'Lowest average deaths per game',
      playerName: o.survivor.name,
      valueLabel: `${o.survivor.value.toFixed(1)} deaths/game`,
      icon: Shield,
      color: '#10b981',
      glowColor: 'rgba(16, 185, 129, 0.3)',
    });
  }
  if (o.heroOcean) {
    out.push({
      id: 'hero-ocean',
      title: 'Hero Ocean',
      description: 'Most unique heroes played',
      playerName: o.heroOcean.name,
      valueLabel: `${Math.round(o.heroOcean.value)} heroes`,
      icon: Waves,
      color: '#00d4ff',
      glowColor: 'rgba(0, 212, 255, 0.3)',
    });
  }
  return out;
}
