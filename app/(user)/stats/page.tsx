'use client';

import { BarChart2 } from 'lucide-react';

export default function UserStatsPage() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
          <BarChart2 className="h-6 w-6 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Статистика</h1>
          <p className="text-muted-foreground">
            Графіки та показники для вашого профілю.
          </p>
        </div>
      </div>
      <div className="rounded-xl border border-border bg-card/50 p-8 text-center text-muted-foreground">
        Додайте запити до API та візуалізації за потреби.
      </div>
    </div>
  );
}
