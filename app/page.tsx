'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { Spinner } from '@/components/ui/spinner';
import { LandingPage } from '@/components/landing/landing-page';
import { UserNavbar } from '@/components/layout/user-navbar';
import { UserDashboard } from '@/components/user/user-dashboard';

export default function HomePage() {
  const { isLoading, isAuthenticated, isAdmin, user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoading || !isAuthenticated || !user) return;
    if (isAdmin) {
      router.replace('/admin/ml');
    }
  }, [isLoading, isAuthenticated, isAdmin, user, router]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Spinner className="h-10 w-10 text-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LandingPage />;
  }

  if (isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Spinner className="h-10 w-10 text-primary" />
      </div>
    );
  }

  const role = (user?.role ?? 'user').toLowerCase();
  const canUseUserHome = ['spectator', 'player', 'user'].includes(role);
  if (!canUseUserHome) {
    return <LandingPage />;
  }

  return (
    <>
      <UserNavbar />
      <main className="min-h-screen bg-background pt-16">
        <div className="mx-auto max-w-7xl px-6 py-8">
          <UserDashboard />
        </div>
      </main>
    </>
  );
}
