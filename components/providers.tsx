'use client';

import { ReactNode } from 'react';
import { AuthProvider } from '@/lib/auth-context';
import { AppChrome } from '@/components/layout/app-chrome';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <AppChrome>{children}</AppChrome>
    </AuthProvider>
  );
}
