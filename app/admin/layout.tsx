import { AuthLayout } from '@/components/layout/auth-layout';
import { AdminHubGate } from '@/app/admin/hub-gate';

export default function AdminDashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <AuthLayout mode="admin">
      <AdminHubGate>{children}</AdminHubGate>
    </AuthLayout>
  );
}
