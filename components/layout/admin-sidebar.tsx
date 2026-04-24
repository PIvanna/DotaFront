'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  RefreshCw,
  Database,
  User,
  Gamepad2,
  Brain,
  LogOut,
  Shield,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/lib/auth-context';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { useState } from 'react';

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

export function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    await logout();
    router.push('/login');
  };

  return (
    <aside className="fixed left-0 top-0 z-40 h-screen w-64 border-r border-border bg-card">
      <div className="flex h-full flex-col">
        <div className="flex h-16 items-center gap-3 border-b border-border px-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
            <Gamepad2 className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-foreground">Dota 2</h1>
            <p className="text-xs text-muted-foreground">Analytics Admin</p>
          </div>
        </div>

        {user && (
          <div className="border-b border-border px-4 py-3">
            <div className="flex items-center gap-2 rounded-lg bg-accent/10 px-3 py-2">
              <Shield className="h-4 w-4 text-accent" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">{user.username}</p>
                <p className="text-xs text-accent">{user.role}</p>
              </div>
            </div>
          </div>
        )}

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

        <div className="border-t border-border p-4">
          <Button
            variant="outline"
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="w-full justify-start gap-3 border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive/20 hover:text-destructive"
          >
            {isLoggingOut ? (
              <>
                <Spinner className="h-4 w-4" />
                Logging out...
              </>
            ) : (
              <>
                <LogOut className="h-4 w-4" />
                Logout
              </>
            )}
          </Button>
        </div>

        <div className="border-t border-border p-4">
          <div className="rounded-lg bg-secondary/50 p-3">
            <p className="text-xs text-muted-foreground">API Status</p>
            <div className="mt-1 flex items-center gap-2">
              <div className="h-2 w-2 animate-pulse rounded-full bg-success" />
              <span className="text-sm text-foreground">Connected</span>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
