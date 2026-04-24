'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { Footer } from '@/components/layout/footer';

/**
 * Renders global chrome: footer on all routes except the admin dashboard (`/admin/*`).
 */
export function AppChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? '';
  const isAdminDashboard = pathname === '/admin' || pathname.startsWith('/admin/');

  return (
    <>
      {children}
      {!isAdminDashboard && <Footer />}
    </>
  );
}
