'use client';

import { useRouter, usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { useAuth } from '@/lib/auth-context';
import { AdminSidebar } from '@/components/layout/admin-sidebar';
import { UserNavbar } from '@/components/layout/user-navbar';
import { Spinner } from '@/components/ui/spinner';

export type AuthLayoutMode = 'admin' | 'user';

type AuthLayoutProps = {
  children: React.ReactNode;
  mode: AuthLayoutMode;
};

/**
 * mode="admin": only admins; sidebar only on `/admin/*` routes (this layout wraps those routes).
 * mode="user": any authenticated user; admins see a banner in `UserRouteShell` but stay in read-only user UI.
 */
export function AuthLayout({ children, mode }: AuthLayoutProps) {
  const { isLoading, isAuthenticated, isAdmin } = useAuth();
  const router = useRouter();
  const pathname = usePathname() ?? '';

  useEffect(() => {
    if (isLoading) return;

    if (!isAuthenticated) {
      const returnUrl =
        pathname && pathname !== '/login'
          ? `?returnUrl=${encodeURIComponent(pathname)}`
          : '';
      router.replace(`/login${returnUrl}`);
      return;
    }

    if (mode === 'admin' && !isAdmin) {
      router.replace('/matches');
      return;
    }
  }, [isLoading, isAuthenticated, isAdmin, mode, pathname, router]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Spinner className="h-10 w-10 text-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  if (mode === 'admin' && !isAdmin) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      {mode === 'admin' ? (
        <>
          <AdminSidebar />
          <main className="min-h-screen pl-64">
            <div className="p-8 pr-10">{children}</div>
          </main>
        </>
      ) : (
        <>
          <UserNavbar />
          <main className="min-h-screen pt-20">
            <div className="p-8">{children}</div>
          </main>
        </>
      )}
    </div>
  );
}
