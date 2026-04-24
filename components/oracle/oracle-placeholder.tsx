'use client';

import { motion } from 'framer-motion';
import { Sparkles, Eye, Zap } from 'lucide-react';

export function OraclePlaceholder() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="relative bg-card/20 backdrop-blur-xl border border-border/50 rounded-2xl p-12 overflow-hidden"
    >
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(16)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-1 h-1 bg-primary/30 rounded-full"
            style={{
              left: `${(i * 17) % 100}%`,
              top: `${(i * 23) % 100}%`,
            }}
            animate={{
              y: [0, -24, 0],
              opacity: [0.3, 1, 0.3],
            }}
            transition={{
              duration: 3 + (i % 4) * 0.4,
              repeat: Infinity,
              delay: (i % 5) * 0.3,
            }}
          />
        ))}
        <motion.div
          className="absolute top-1/2 left-1/4 w-64 h-64 bg-primary/5 rounded-full blur-3xl"
          animate={{
            scale: [1, 1.15, 1],
            opacity: [0.3, 0.5, 0.3],
          }}
          transition={{
            duration: 4,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />
        <motion.div
          className="absolute top-1/2 right-1/4 w-64 h-64 bg-accent/5 rounded-full blur-3xl"
          animate={{
            scale: [1.15, 1, 1.15],
            opacity: [0.3, 0.5, 0.3],
          }}
          transition={{
            duration: 4,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />
      </div>

      <div className="relative text-center">
        <motion.div
          animate={{
            scale: [1, 1.06, 1],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          className="w-24 h-24 mx-auto mb-6 rounded-full bg-secondary/30 border border-primary/30 flex items-center justify-center"
          style={{
            boxShadow: '0 0 40px rgba(0,212,255,0.2), inset 0 0 20px rgba(0,212,255,0.1)',
          }}
        >
          <Eye className="w-12 h-12 text-primary/70" />
        </motion.div>

        <motion.h2
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12 }}
          className="text-2xl font-bold text-foreground mb-3"
        >
          The oracle awaits
        </motion.h2>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.18 }}
          className="text-muted-foreground mb-6 max-w-md mx-auto"
        >
          Choose two teams from the live directory, then invoke the model. Results include win
          chances and recent head-to-head from the prediction service.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.24 }}
          className="flex items-center justify-center gap-6 text-sm"
        >
          <div className="flex items-center gap-2 text-muted-foreground">
            <Sparkles className="w-4 h-4 text-accent" />
            <span>ML-backed</span>
          </div>
          <div className="w-px h-4 bg-border" />
          <div className="flex items-center gap-2 text-muted-foreground">
            <Zap className="w-4 h-4 text-primary" />
            <span>Live team list</span>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}
