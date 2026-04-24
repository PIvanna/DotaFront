'use client';

import { useState } from 'react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { TrainModelCard } from '@/components/ml/train-model-card';
import { ModelHistoryTable } from '@/components/ml/model-history-table';
import { Brain, Cpu, BarChart3 } from 'lucide-react';

export default function MLPage() {
  const [historyRefreshKey, setHistoryRefreshKey] = useState(0);

  const handleTrainingComplete = () => {
    setHistoryRefreshKey((prev) => prev + 1);
  };

  return (
    <DashboardLayout
    title="AI Engine"
    description="Train and manage Machine Learning models for match predictions"
  >
    <div className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-3">
      <div className="rounded-lg border border-border bg-card p-4 transition-all duration-300 hover:shadow-[0_0_20px_rgba(0,212,255,0.1)]">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
            <Brain className="h-5 w-5 text-primary" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Model Type</p>
            <p className="text-2xl font-bold text-foreground">Random Forest</p>
          </div>
        </div>
      </div>
      <div className="rounded-lg border border-border bg-card p-4 transition-all duration-300 hover:shadow-[0_0_20px_rgba(251,191,36,0.1)]">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent/10">
            <Cpu className="h-5 w-5 text-accent" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Data Engine</p>
            <p className="text-2xl font-bold text-foreground">Data from OpenAPI</p>
          </div>
        </div>
      </div>
      <div className="rounded-lg border border-border bg-card p-4 transition-all duration-300 hover:shadow-[0_0_20px_rgba(16,185,129,0.1)]">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-success/10">
            <BarChart3 className="h-5 w-5 text-success" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Target</p>
            <p className="text-2xl font-bold text-foreground">Win Probability</p>
          </div>
        </div>
      </div>
    </div>

    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="lg:col-span-1">
        <TrainModelCard onTrainingComplete={handleTrainingComplete} />
      </div>
      <div className="lg:col-span-2">
        <ModelHistoryTable refreshKey={historyRefreshKey} />
      </div>
    </div>
  </DashboardLayout>

  );
}