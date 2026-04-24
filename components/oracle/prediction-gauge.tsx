'use client';

import { motion } from 'framer-motion';
import { Shield, Sparkles } from 'lucide-react';
import type { OracleTeam } from '@/lib/api-service';

interface PredictionGaugeProps {
  team1: OracleTeam;
  team2: OracleTeam;
  team1Probability: number;
  team2Probability: number;
  confidence: number;
  modelLabel?: string;
}

export function PredictionGauge({
  team1,
  team2,
  team1Probability,
  team2Probability,
  confidence,
  modelLabel,
}: PredictionGaugeProps) {
  const winner = team1Probability >= team2Probability ? 'team1' : 'team2';

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.45, ease: 'easeOut' }}
      className="w-full"
    >
      <div className="relative bg-card/30 backdrop-blur-xl border border-border rounded-2xl p-8 overflow-hidden">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -left-20 top-1/2 -translate-y-1/2 w-80 h-80 bg-primary/10 rounded-full blur-3xl" />
          <div className="absolute -right-20 top-1/2 -translate-y-1/2 w-80 h-80 bg-accent/10 rounded-full blur-3xl" />
        </div>

        <div className="relative text-center mb-8">
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
            className="flex items-center justify-center gap-2 mb-2"
          >
            <Sparkles className="w-5 h-5 text-accent" />
            <span className="text-sm font-medium text-accent uppercase tracking-widest">
              Oracle prediction
            </span>
            <Sparkles className="w-5 h-5 text-accent" />
          </motion.div>
          <p className="text-xs text-muted-foreground">
            Model confidence:{' '}
            <span className="text-primary font-medium">{confidence.toFixed(1)}%</span>
            {modelLabel ? (
              <span className="block mt-1 text-muted-foreground/80">{modelLabel}</span>
            ) : null}
          </p>
        </div>

        <div className="relative flex items-center justify-between gap-8">
          <motion.div
            initial={{ opacity: 0, x: -36 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.12 }}
            className="flex-1 text-center"
          >
            <div
              className={`
              w-20 h-20 mx-auto mb-4 rounded-full bg-secondary/50 flex items-center justify-center
              border-2 ${winner === 'team1' ? 'border-primary shadow-[0_0_30px_rgba(0,212,255,0.5)]' : 'border-border'}
              overflow-hidden transition-all duration-500
            `}
            >
              {team1.logo ? (
                <img src={team1.logo} alt={team1.name} className="w-full h-full object-cover" />
              ) : (
                <Shield className="w-10 h-10 text-muted-foreground" />
              )}
            </div>
            <h3 className="font-bold text-foreground mb-1">{team1.name}</h3>
            <motion.p
              initial={{ scale: 0.85 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.22, type: 'spring', stiffness: 220 }}
              className={`
                text-4xl font-black
                ${winner === 'team1' ? 'text-primary' : 'text-muted-foreground'}
              `}
              style={{
                textShadow: winner === 'team1' ? '0 0 30px rgba(0,212,255,0.8)' : 'none',
              }}
            >
              {team1Probability.toFixed(1)}%
            </motion.p>
            {winner === 'team1' && (
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.35 }}
                className="inline-block mt-2 px-3 py-1 bg-primary/20 border border-primary/50 rounded-full text-xs font-medium text-primary"
              >
                Predicted winner
              </motion.span>
            )}
          </motion.div>

          <div className="flex flex-col items-center">
            <div className="w-px h-16 bg-gradient-to-b from-transparent via-border to-transparent" />
            <motion.span
              initial={{ scale: 0, rotate: -120 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ delay: 0.18, type: 'spring', stiffness: 200 }}
              className="text-2xl font-black text-muted-foreground my-4"
            >
              VS
            </motion.span>
            <div className="w-px h-16 bg-gradient-to-b from-transparent via-border to-transparent" />
          </div>

          <motion.div
            initial={{ opacity: 0, x: 36 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.12 }}
            className="flex-1 text-center"
          >
            <div
              className={`
              w-20 h-20 mx-auto mb-4 rounded-full bg-secondary/50 flex items-center justify-center
              border-2 ${winner === 'team2' ? 'border-accent shadow-[0_0_30px_rgba(251,191,36,0.5)]' : 'border-border'}
              overflow-hidden transition-all duration-500
            `}
            >
              {team2.logo ? (
                <img src={team2.logo} alt={team2.name} className="w-full h-full object-cover" />
              ) : (
                <Shield className="w-10 h-10 text-muted-foreground" />
              )}
            </div>
            <h3 className="font-bold text-foreground mb-1">{team2.name}</h3>
            <motion.p
              initial={{ scale: 0.85 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.22, type: 'spring', stiffness: 220 }}
              className={`
                text-4xl font-black
                ${winner === 'team2' ? 'text-accent' : 'text-muted-foreground'}
              `}
              style={{
                textShadow: winner === 'team2' ? '0 0 30px rgba(251,191,36,0.8)' : 'none',
              }}
            >
              {team2Probability.toFixed(1)}%
            </motion.p>
            {winner === 'team2' && (
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.35 }}
                className="inline-block mt-2 px-3 py-1 bg-accent/20 border border-accent/50 rounded-full text-xs font-medium text-accent"
              >
                Predicted winner
              </motion.span>
            )}
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.28 }}
          className="relative mt-8"
        >
          <div className="h-4 bg-secondary/50 rounded-full overflow-hidden flex">
            <motion.div
              initial={{ width: '50%' }}
              animate={{ width: `${team1Probability}%` }}
              transition={{ delay: 0.35, duration: 0.9, ease: 'easeOut' }}
              className="h-full bg-gradient-to-r from-primary to-primary/70"
              style={{ boxShadow: '0 0 20px rgba(0,212,255,0.5)' }}
            />
            <motion.div
              initial={{ width: '50%' }}
              animate={{ width: `${team2Probability}%` }}
              transition={{ delay: 0.35, duration: 0.9, ease: 'easeOut' }}
              className="h-full bg-gradient-to-l from-accent to-accent/70"
              style={{ boxShadow: '0 0 20px rgba(251,191,36,0.5)' }}
            />
          </div>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1 h-6 bg-foreground/50 rounded-full" />
        </motion.div>
      </div>
    </motion.div>
  );
}
