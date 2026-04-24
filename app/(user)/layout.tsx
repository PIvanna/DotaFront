import { AuthLayout } from '@/components/layout/auth-layout';
import { UserRouteShell } from '@/components/layout/user-route-shell';

export default function UserRouteLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <AuthLayout mode="user">
      <UserRouteShell>{children}</UserRouteShell>
    </AuthLayout>
  );
}
