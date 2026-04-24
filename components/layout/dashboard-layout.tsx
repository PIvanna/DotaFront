'use client';

import { ReactNode } from 'react';

interface DashboardLayoutProps {
  children: ReactNode;
  title: string;
  description?: string;
}

/** Обгортка контенту сторінки (заголовок + діти). Навігацію задає AuthLayout / окремі шаблони. */
export function DashboardLayout({ children, title, description }: DashboardLayoutProps) {
  return (
    <>
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-foreground">{title}</h1>
        {description && (
          <p className="mt-2 text-muted-foreground">{description}</p>
        )}
      </header>
      {children}
    </>
  );
}
