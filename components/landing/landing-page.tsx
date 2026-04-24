'use client';

import Link from 'next/link';
import { Brain, RefreshCw, Swords, ArrowRight, Zap, Shield, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LandingHeader } from '@/components/layout/landing-header';
import { MatchPredictionCard } from '@/components/landing/match-prediction-card';
import { FeatureCard } from '@/components/landing/feature-card';

const features = [
  {
    icon: Brain,
    title: 'ML Predictions',
    description:
      'Our AI analyzes over 10,000 match variables in real-time to deliver predictions with 75%+ accuracy.',
    accentColor: 'blue' as const,
  },
  {
    icon: RefreshCw,
    title: 'Real-time Sync',
    description:
      'Live data synchronization from official Dota 2 APIs ensures you always have the latest match information.',
    accentColor: 'gold' as const,
  },
  {
    icon: Swords,
    title: 'Head-to-Head Stats',
    description:
      'Deep dive into team matchups, player histories, and historical performance data for informed decisions.',
    accentColor: 'green' as const,
  },
];

const stats = [
  { value: '75%+', label: 'Prediction Accuracy' },
  { value: '50K+', label: 'Matches Analyzed' },
  { value: '500+', label: 'Pro Teams Tracked' },
  { value: '24/7', label: 'Real-time Updates' },
];

export function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <LandingHeader />

      <section className="relative overflow-hidden pb-20 pt-32 lg:pb-32 lg:pt-40">
        <div className="absolute inset-0 -z-10">
          <div className="absolute left-1/4 top-1/4 h-96 w-96 rounded-full bg-primary/5 blur-3xl" />
          <div className="absolute bottom-1/4 right-1/4 h-96 w-96 rounded-full bg-accent/5 blur-3xl" />
        </div>

        <div className="mx-auto max-w-7xl px-6">
          <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
            <div className="text-center lg:text-left">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/5 px-4 py-2 text-sm text-primary">
                <Zap className="h-4 w-4" />
                <span>AI-Powered Analytics</span>
              </div>

              <h1 className="mb-6 text-balance text-4xl font-bold leading-tight text-foreground sm:text-5xl lg:text-6xl">
                Master the Meta with{' '}
                <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">AI</span>
              </h1>

              <p className="mb-8 max-w-lg text-pretty text-lg text-muted-foreground lg:text-xl">
                Predict Dota 2 matches with 75%+ accuracy using our Machine Learning engine. Gain the competitive edge
                with real-time analytics and insights.
              </p>

              <div className="flex flex-col gap-4 sm:flex-row sm:justify-center lg:justify-start">
                <Button
                  size="lg"
                  asChild
                  className="h-12 bg-primary px-8 text-base text-primary-foreground shadow-[0_0_30px_rgba(0,212,255,0.4)] hover:bg-primary/90"
                >
                  <Link href="/register">
                    Get Started
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Link>
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  asChild
                  className="h-12 border-border bg-transparent px-8 text-base text-foreground hover:bg-secondary"
                >
                  <a href="#features">Learn More</a>
                </Button>
              </div>

              <div className="mt-10 flex items-center justify-center gap-6 lg:justify-start">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Shield className="h-4 w-4 text-success" />
                  <span>Secure & Private</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Users className="h-4 w-4 text-primary" />
                  <span>10K+ Users</span>
                </div>
              </div>
            </div>

            <div className="flex justify-center lg:justify-end">
              <MatchPredictionCard />
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-border bg-card/30 py-12">
        <div className="mx-auto max-w-7xl px-6">
          <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
            {stats.map((stat) => (
              <div key={stat.label} className="text-center">
                <p className="text-3xl font-bold text-primary md:text-4xl">{stat.value}</p>
                <p className="mt-1 text-sm text-muted-foreground">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="features" className="py-20 lg:py-32">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mx-auto mb-16 max-w-2xl text-center">
            <h2 className="text-balance text-3xl font-bold text-foreground sm:text-4xl">
              Everything you need to dominate
            </h2>
            <p className="mt-4 text-pretty text-lg text-muted-foreground">
              Our platform combines cutting-edge machine learning with comprehensive Dota 2 data to give you the
              ultimate competitive advantage.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <FeatureCard
                key={feature.title}
                icon={feature.icon}
                title={feature.title}
                description={feature.description}
                accentColor={feature.accentColor}
              />
            ))}
          </div>
        </div>
      </section>

      <section id="about" className="bg-card/30 py-20 lg:py-32">
        <div className="mx-auto max-w-7xl px-6">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div>
              <h2 className="text-balance text-3xl font-bold text-foreground sm:text-4xl">
                Built by Dota 2 enthusiasts, for the community
              </h2>
              <p className="mt-6 text-pretty text-lg leading-relaxed text-muted-foreground">
                We&apos;re a team of data scientists and Dota 2 players who believe that competitive gaming should be
                accessible to everyone. Our ML models are trained on millions of professional and high-MMR matches to
                provide accurate predictions.
              </p>
              <p className="mt-4 text-pretty text-lg leading-relaxed text-muted-foreground">
                Whether you&apos;re a casual fan looking to make informed predictions or a pro team analyzing your
                opponents, DotaAnalytics gives you the edge you need.
              </p>
              <div className="mt-8">
                <Button
                  asChild
                  className="bg-accent text-accent-foreground shadow-[0_0_20px_rgba(251,191,36,0.3)] hover:bg-accent/90"
                >
                  <Link href="/register">Start Analyzing Free</Link>
                </Button>
              </div>
            </div>
            <div className="relative">
              <div className="aspect-square rounded-2xl border border-border bg-card p-8 shadow-[0_0_60px_rgba(0,212,255,0.1)]">
                <div className="flex h-full flex-col items-center justify-center gap-6">
                  <Brain className="h-24 w-24 text-primary opacity-50" />
                  <div className="text-center">
                    <p className="text-2xl font-bold text-foreground">Neural Network</p>
                    <p className="text-muted-foreground">Trained on 10M+ matches</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 lg:py-32">
        <div className="mx-auto max-w-4xl px-6 text-center">
          <h2 className="text-balance text-3xl font-bold text-foreground sm:text-4xl">
            Ready to predict like a pro?
          </h2>
          <p className="mt-4 text-pretty text-lg text-muted-foreground">
            Join thousands of Dota 2 players using AI to gain the competitive edge.
          </p>
          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Button
              size="lg"
              asChild
              className="h-12 bg-primary px-8 text-base text-primary-foreground shadow-[0_0_30px_rgba(0,212,255,0.4)] hover:bg-primary/90"
            >
              <Link href="/register">
                Get Started Free
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
