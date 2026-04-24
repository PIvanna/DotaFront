'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Swords, LogOut, Trophy, Users, Shield, Sparkles, UserCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/lib/auth-context';
import { Button } from '@/components/ui/button';

const links = [
  { href: '/matches', label: 'Matches', icon: Swords },
  { href: '/tournaments', label: 'Tournaments', icon: Trophy },
  { href: '/teams', label: 'Teams', icon: Shield },
  { href: '/players', label: 'Players', icon: Users },
  { href: '/predictions', label: 'Prediction', icon: Sparkles },
];

export function UserNavbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { logout, user } = useAuth();

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  return (
    <header className="fixed left-0 right-0 top-0 z-40 border-b border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
      <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-2 md:px-8 md:py-2 lg:px-10">
        <nav className="flex min-w-0 flex-1 flex-wrap items-center gap-1 md:gap-2">
          {links.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href + label}
                href={href}
                className={cn(
                  'shrink-0 flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  active
                    ? 'bg-primary/15 text-primary'
                    : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                )}
              >
                <Icon className="h-4 w-4 shrink-0 md:h-5 md:w-5" />
                <span className="hidden sm:inline">{label}</span>
              </Link>
            );
          })}
          <Link
            href="/player-dashboard"
            className={cn(
              'shrink-0 flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
              pathname === '/player-dashboard' || pathname.startsWith('/player-dashboard/')
                ? 'bg-primary/15 text-primary'
                : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
            )}
          >
            <UserCircle2 className="h-4 w-4 shrink-0 md:h-5 md:w-5" />
            <span className="hidden sm:inline">My Dashboard</span>
          </Link>
          <Link
            href="/profile"
            className={cn(
              'shrink-0 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
              pathname === '/profile' || pathname.startsWith('/profile/')
                ? 'bg-primary/15 text-primary'
                : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
            )}
          >
            Profile
          </Link>
        </nav>
        <div className="flex items-center gap-2">
          {user?.email && (
            <span className="hidden max-w-[140px] truncate text-xs text-muted-foreground md:inline">
              {user.email}
            </span>
          )}
          <Button
            variant="outline"
            size="sm"
            className="gap-2 text-muted-foreground"
            type="button"
            onClick={() => void handleLogout()}
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Вийти</span>
          </Button>
        </div>
      </div>
    </header>
  );
}
