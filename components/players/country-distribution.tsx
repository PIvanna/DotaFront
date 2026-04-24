'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Globe } from 'lucide-react';
import { CountryFlag } from '@/components/players/country-flag';

interface CountryData {
  country: string;
  countryCode: string;
  count: number;
}

interface CountryDistributionProps {
  data: CountryData[];
}

export function CountryDistribution({ data }: CountryDistributionProps) {
  const totalPlayers = data.reduce((acc, curr) => acc + curr.count, 0);
  const topCountries = data.slice(0, 6);
  return (
    <Card className="border-border bg-card/50 backdrop-blur-sm">
      <CardHeader className="border-b border-border/50 pb-4">
        <CardTitle className="flex items-center gap-3 text-lg">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
            <Globe className="h-5 w-5 text-primary" />
          </div>
          <span className="text-foreground">Player Origins</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-4 space-y-2">
        {topCountries.map((country) => (
          <div key={`${country.countryCode}-${country.country}`} className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2 text-muted-foreground">
              <CountryFlag countryCode={country.countryCode} className="text-base leading-none" />
              <span>{country.country}</span>
            </span>
            <span className="font-semibold text-foreground">{country.count}</span>
          </div>
        ))}
        <div className="pt-2 text-sm">
          <span className="text-muted-foreground">Total: </span>
          <span className="font-bold text-primary">{totalPlayers.toLocaleString()}</span>
        </div>
      </CardContent>
    </Card>
  );
}

