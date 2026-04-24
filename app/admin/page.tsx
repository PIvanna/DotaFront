'use client';

import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Spinner } from '@/components/ui/spinner';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { User, Mail, Shield, LogOut, Settings, Key } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { updateProfile } from '@/lib/api-service';
import { ChangePasswordModal } from '@/components/auth/change-password-modal';
import { useRouter } from 'next/navigation';

export default function AdminPage() {
  const { user, logout, refreshUser } = useAuth();
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [username, setUsername] = useState(user?.username ?? '');
  const [email, setEmail] = useState(user?.email ?? '');

  useEffect(() => {
    setUsername(user?.username ?? '');
    setEmail(user?.email ?? '');
  }, [user?.username, user?.email]);

  const displayName = user?.username || user?.email || 'Admin';
  const displayEmail = user?.email ?? '—';
  const displayRole = user?.role ?? 'Admin';

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      router.push('/login');
    } catch (error) {
      console.error('Logout failed:', error);
      setIsLoggingOut(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    setProfileSuccess(null);

    const trimmedUsername = username.trim();
    const trimmedEmail = email.trim();
    if (!trimmedUsername || !trimmedEmail) {
      setProfileError('Username and email are required.');
      return;
    }

    setIsSavingProfile(true);
    try {
      const response = await updateProfile({
        username: trimmedUsername,
        email: trimmedEmail,
      });

      if (!response.success) {
        setProfileError(response.error || 'Failed to update profile.');
        return;
      }

      await refreshUser();
      setProfileSuccess('Profile updated successfully.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  return (
    <DashboardLayout
      title="Admin Account"
      description="Manage your admin profile and settings"
    >
      <div className="space-y-6">
        <Card className="border-border bg-card">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent/10">
                <User className="h-5 w-5 text-accent" />
              </div>
              <div>
                <CardTitle className="text-lg text-foreground">Profile Information</CardTitle>
                <CardDescription className="text-muted-foreground">
                  Your account details and role
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
              {/* Avatar */}
              <div className="flex flex-col items-center gap-3">
                <Avatar className="h-24 w-24 border-2 border-primary shadow-[0_0_20px_rgba(0,212,255,0.3)]">
                  <AvatarFallback className="bg-primary/10 text-primary text-2xl font-bold">
                    {displayName
                      .split(/\s+/)
                      .filter(Boolean)
                      .map((n) => n[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase() || 'A'}
                  </AvatarFallback>
                </Avatar>
                <Badge className="bg-accent text-accent-foreground shadow-[0_0_10px_rgba(251,191,36,0.3)]">
                  <Shield className="mr-1 h-3 w-3" />
                  {displayRole}
                </Badge>
              </div>

              <div className="flex-1 space-y-4">
                <form onSubmit={handleSaveProfile} className="space-y-4 rounded-lg bg-secondary/50 p-4">
                  {profileError && (
                    <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                      {profileError}
                    </div>
                  )}
                  {profileSuccess && (
                    <div className="rounded-lg border border-success/30 bg-success/10 p-3 text-sm text-success">
                      {profileSuccess}
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="admin-username" className="flex items-center gap-2 text-xs text-muted-foreground">
                      <User className="h-4 w-4" />
                      Username
                    </Label>
                    <Input
                      id="admin-username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Username"
                      className="bg-card"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="admin-email" className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Mail className="h-4 w-4" />
                      Email
                    </Label>
                    <Input
                      id="admin-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Email"
                      className="bg-card"
                    />
                  </div>

                  <div className="flex items-center justify-between rounded-md border border-border/50 bg-card/50 px-3 py-2">
                    <span className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Shield className="h-4 w-4" />
                      Account type
                    </span>
                    <span className="text-sm font-medium text-foreground">{displayRole}</span>
                  </div>

                  <Button type="submit" disabled={isSavingProfile} className="w-full">
                    {isSavingProfile ? (
                      <>
                        <Spinner className="mr-2 h-4 w-4" />
                        Saving...
                      </>
                    ) : (
                      'Save Profile'
                    )}
                  </Button>
                </form>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <Settings className="h-5 w-5 text-primary" />
              </div>
              <div>
                <CardTitle className="text-lg text-foreground">Quick Actions</CardTitle>
                <CardDescription className="text-muted-foreground">
                  Account management actions
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-2">

              <Button
                variant="outline"
                onClick={() => setIsChangePasswordOpen(true)}
                className="h-auto flex-col gap-2 py-4 border-border bg-secondary/30 hover:bg-secondary/50 text-foreground"
              >
                <Key className="h-5 w-5 text-primary" />
                <span>Change Password</span>
              </Button>

              <Button
                variant="outline"
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="h-auto flex-col gap-2 py-4 border-destructive/50 bg-destructive/10 hover:bg-destructive/20 text-destructive"
              >
                {isLoggingOut ? (
                  <>
                    <Spinner className="h-5 w-5" />
                    <span>Logging out...</span>
                  </>
                ) : (
                  <>
                    <LogOut className="h-5 w-5" />
                    <span>Logout</span>
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
      <ChangePasswordModal
        isOpen={isChangePasswordOpen}
        onClose={() => setIsChangePasswordOpen(false)}
      />
    </DashboardLayout>
  );
}
