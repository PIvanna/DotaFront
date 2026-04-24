import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface FeatureCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  accentColor?: 'blue' | 'gold' | 'green';
}

export function FeatureCard({
  icon: Icon,
  title,
  description,
  accentColor = 'blue',
}: FeatureCardProps) {
  const colorClasses = {
    blue: {
      bg: 'bg-primary/10',
      text: 'text-primary',
      shadow: 'shadow-[0_0_20px_rgba(0,212,255,0.15)]',
      border: 'hover:border-primary/30',
    },
    gold: {
      bg: 'bg-accent/10',
      text: 'text-accent',
      shadow: 'shadow-[0_0_20px_rgba(251,191,36,0.15)]',
      border: 'hover:border-accent/30',
    },
    green: {
      bg: 'bg-success/10',
      text: 'text-success',
      shadow: 'shadow-[0_0_20px_rgba(16,185,129,0.15)]',
      border: 'hover:border-success/30',
    },
  };

  const colors = colorClasses[accentColor];

  return (
    <div
      className={cn(
        'group relative rounded-2xl border border-border bg-card p-6 transition-all duration-300',
        colors.border,
        'hover:-translate-y-1 hover:shadow-lg'
      )}
    >
      <div
        className={cn(
          'mb-4 flex h-14 w-14 items-center justify-center rounded-xl transition-all duration-300',
          colors.bg,
          colors.shadow,
          'group-hover:scale-110'
        )}
      >
        <Icon className={cn('h-7 w-7', colors.text)} />
      </div>
      <h3 className="mb-2 text-lg font-semibold text-foreground">{title}</h3>
      <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
    </div>
  );
}
