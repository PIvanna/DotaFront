'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { MatchDetailView } from '@/components/matches/match-detail-view';
import { Spinner } from '@/components/ui/spinner';
import Link from 'next/link';
import { getMatchDetails, type MatchDetail } from '@/lib/api-service';

export default function MatchDetailPage() {
  const params = useParams();
  const id = typeof params?.id === 'string' ? params.id : '';
  const [match, setMatch] = useState<MatchDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      setIsLoading(false);
      setMatch(null);
      return;
    }
    let cancelled = false;
    setIsLoading(true);
    setError(null);
    (async () => {
      const res = await getMatchDetails(id);
      if (cancelled) return;
      if (res.success && res.data) {
        setMatch(res.data);
      } else {
        setMatch(null);
        setError(res.error ?? 'Failed to load match');
      }
      setIsLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (isLoading) {
    return (
      <div
        className="flex min-h-screen items-center justify-center"
        style={{ background: '#0f172a' }}
      >
        <Spinner className="h-12 w-12 text-[#00d4ff]" />
      </div>
    );
  }

  if (!match) {
    return (
      <div
        className="flex min-h-screen flex-col items-center justify-center"
        style={{ background: '#0f172a' }}
      >
        <h2 className="mb-4 text-2xl font-bold text-slate-100">Match not found</h2>
        {error ?
          <p className="mb-4 max-w-md text-center text-sm text-slate-500">{error}</p>
        : null}
        <Link href="/matches" scroll={false} className="text-[#00d4ff] hover:underline">
          Back to matches
        </Link>
      </div>
    );
  }

  return <MatchDetailView match={match} />;
}
