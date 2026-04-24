'use client';

import { motion, useSpring, useTransform } from 'framer-motion';
import { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { TrendingUp, TrendingDown } from 'lucide-react';

export interface Metric {
  label: string;
  value: number;
  suffix?: string;
  delta: number;
  deltaSuffix?: string;
}

interface KeyMetricsGridProps {
  metrics: Metric[];
}

function AnimatedNumber({ value, suffix = '' }: { value: number; suffix?: string }) {
  const spring = useSpring(0, { stiffness: 100, damping: 30 });
  const display = useTransform(spring, (v) => {
    if (suffix === 'k') return (v / 1000).toFixed(1) + 'k';
    if (value % 1 !== 0) return v.toFixed(2);
    return Math.floor(v).toString();
  });
  const [displayValue, setDisplayValue] = useState('0');

  useEffect(() => {
    spring.set(value);
    const unsubscribe = display.on('change', (v) => setDisplayValue(v));
    return () => unsubscribe();
  }, [value, spring, display]);

  return <span>{displayValue}</span>;
}

function MetricCard({ metric, index }: { metric: Metric; index: number }) {
  const isPositive = metric.delta >= 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1, duration: 0.4 }}
    >
      <Card className="bg-slate-900/60 rounded-xl border border-slate-700 p-4 hover:border-cyan-500/50 transition-all duration-300">
        <p className="text-xs text-slate-400 uppercase tracking-wider mb-1">{metric.label}</p>
        <div className="text-2xl font-bold font-mono text-white">
          <AnimatedNumber value={metric.value} suffix={metric.suffix} />
        </div>
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: index * 0.1 + 0.3, type: 'spring', stiffness: 500, damping: 25 }}
          className={`inline-flex items-center gap-1 mt-2 px-2 py-0.5 rounded-full text-xs font-medium ${
            isPositive
              ? 'bg-emerald-500/20 text-emerald-400'
              : 'bg-rose-500/20 text-rose-400'
          }`}
        >
          {isPositive ? (
            <TrendingUp className="w-3 h-3" />
          ) : (
            <TrendingDown className="w-3 h-3" />
          )}
          {isPositive ? '+' : ''}{metric.delta}{metric.deltaSuffix ?? ''}
        </motion.div>
      </Card>
    </motion.div>
  );
}

export function KeyMetricsGrid({ metrics }: KeyMetricsGridProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.1 }}
    >
      <h2 className="text-xl font-bold text-white mb-1">
        Performance <span className="text-cyan-400">Metrics</span>
      </h2>
      <p className="text-slate-400 text-xs mb-4">
        Current month averages; delta is compared to previous month.
      </p>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {metrics.map((metric, index) => (
          <MetricCard key={metric.label} metric={metric} index={index} />
        ))}
      </div>
    </motion.div>
  );
}
