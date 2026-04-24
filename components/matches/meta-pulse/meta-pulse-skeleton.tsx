'use client';

import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

function ShimmerBlock({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-lg bg-zinc-800/90 ring-1 ring-zinc-700/50',
        className,
      )}
    >
      <div className="absolute inset-0 animate-pulse bg-zinc-700/40" />
      <div
        className="pointer-events-none absolute inset-0 opacity-50"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.14) 45%, transparent 90%)',
          backgroundSize: '200% 100%',
          animation: 'metaPulseShine 1.6s ease-in-out infinite',
        }}
      />
    </div>
  );
}

export function MetaPulseSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading match analytics">
      <style>{`
        @keyframes metaPulseShine {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
      `}</style>
      <Card className="overflow-hidden border-zinc-800 bg-zinc-950/60">
        <CardContent className="p-6">
          <ShimmerBlock className="h-14 w-2/3 max-w-md" />
          <ShimmerBlock className="mt-3 h-4 w-1/2 max-w-sm" />
        </CardContent>
      </Card>
      <div className="grid gap-4 md:grid-cols-3">
        <ShimmerBlock className="h-36" />
        <ShimmerBlock className="h-36" />
        <ShimmerBlock className="h-36" />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <ShimmerBlock className="h-[260px]" />
        <ShimmerBlock className="h-[260px]" />
      </div>
      <ShimmerBlock className="h-[320px]" />
    </div>
  );
}
