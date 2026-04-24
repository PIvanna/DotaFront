'use client';

import type { ReactNode } from 'react';
import { useAuth } from '@/lib/auth-context';
import { AdminUserRouteNotice } from '@/components/layout/admin-user-route-notice';

export function UserRouteShell({ children }: { children: ReactNode }) {
  const { isAdmin } = useAuth();
  return (
    <>
      {isAdmin ? <AdminUserRouteNotice /> : null}
      {children}
    </>
  );
}
