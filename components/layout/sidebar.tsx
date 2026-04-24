'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { RefreshCw, Database, User, Gamepad2, Brain } from 'lucide-react';
import { cn } from '@/lib/utils';

const navItems = [
  {
    title: 'Data Sync',
    href: '/admin/sync',
    icon: RefreshCw,
  },
  {
    title: 'AI Engine',
    href: '/admin/ml',
    icon: Brain,
  },
  {
    title: 'Database Tools',
    href: '/admin/database',
    icon: Database,
  },
  {
    title: 'Admin Account',
    href: '/admin',
    icon: User,
  },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed left-0 top-0 z-40 h-screen w-64 border-r border-border bg-card">
      <div className="flex h-full flex-col">
        {/* Logo */}
        <div className="flex h-16 items-center gap-3 border-b border-border px-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
            <Gamepad2 className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-foreground">Dota 2</h1>
            <p className="text-xs text-muted-foreground">Analytics Admin</p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 p-4">
          {navItems.map((item) => {
            const isActive =
              item.href === '/admin'
                ? pathname === '/admin'
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-all duration-200',
                  isActive
                    ? 'bg-primary/10 text-primary shadow-[0_0_15px_rgba(0,212,255,0.2)]'
                    : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                )}
              >
                <item.icon className={cn('h-5 w-5', isActive && 'text-primary')} />
                {item.title}
                {isActive && (
                  <div className="ml-auto h-2 w-2 rounded-full bg-primary shadow-[0_0_10px_rgba(0,212,255,0.5)]" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="border-t border-border p-4">
          <div className="rounded-lg bg-secondary/50 p-3">
            <p className="text-xs text-muted-foreground">API Status</p>
            <div className="mt-1 flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-success animate-pulse" />
              <span className="text-sm text-foreground">Connected</span>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
