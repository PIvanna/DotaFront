'use client';

import { useEffect, useMemo, useState } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { ChangePasswordModal } from '@/components/auth/change-password-modal';
import { LinkProAccount } from '@/components/cabinet';
import { useAuth } from '@/lib/auth-context';
import {
  getPlayerLookup,
  linkPlayerAccount,
  updateProfile,
  type PlayerLookupItem,
} from '@/lib/api-service';
import { Key, Save, Settings, Shield } from 'lucide-react';

export default function ProfilePage() {
  const { user, refreshUser, patchUser } = useAuth();
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isLinking, setIsLinking] = useState(false);
  const [isLoadingPlayers, setIsLoadingPlayers] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');

  const [players, setPlayers] = useState<PlayerLookupItem[]>([]);

  const isPlayerLinked = Boolean(user?.playerId);

  useEffect(() => {
    setUsername(user?.username ?? '');
    setEmail(user?.email ?? '');
  }, [user?.username, user?.email]);

  useEffect(() => {
    if (!user || isPlayerLinked) return;
    let disposed = false;
    (async () => {
      setIsLoadingPlayers(true);
      const res = await getPlayerLookup();
      if (disposed) return;
      setPlayers(res.success && res.data ? res.data : []);
      setIsLoadingPlayers(false);
    })();
    return () => {
      disposed = true;
    };
  }, [user, isPlayerLinked]);

  if (!user) return null;

  const initials = useMemo(
    () =>
      user.username
        .split(/\s+/)
        .filter(Boolean)
        .map((x) => x[0])
        .join('')
        .slice(0, 2)
        .toUpperCase() || 'U',
    [user.username],
  );

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setIsSaving(true);
    const res = await updateProfile({ username: username.trim(), email: email.trim() });
    if (!res.success) {
      setError(res.error || 'Failed to update profile.');
    } else {
      await refreshUser();
      setSuccess('Profile updated.');
    }
    setIsSaving(false);
  };

  const handleLinkPlayer = async (playerId: number) => {
    setError(null);
    setSuccess(null);
    setIsLinking(true);
    const res = await linkPlayerAccount(playerId);
    if (!res.success) {
      setError(res.error || 'Failed to link player account.');
      setIsLinking(false);
      return;
    }

    const newToken = res.data?.token ?? res.data?.Token;
    if (typeof newToken === 'string' && newToken.length > 0) {
      localStorage.setItem('auth_token', newToken);
    }

    patchUser({ role: 'Player', playerId });
    setSuccess(
      newToken
        ? res.data?.message || 'Account linked. Updating session…'
        : res.data?.message ||
            'Account linked. If the player dashboard returns 403, log out and log in again (JWT needs a player_id claim).'
    );
    setIsLinking(false);
    window.location.reload();
  };

  return (
    <div className="p-8 space-y-6">
      <header>
        <h1 className="text-3xl font-bold text-foreground">Personal Cabinet</h1>
        <p className="mt-2 text-muted-foreground">
          Manage your account and link a pro player profile.
        </p>
      </header>

      {error ? (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{error}</div>
      ) : null}
      {success ? (
        <div className="rounded-lg border border-success/30 bg-success/10 p-3 text-sm text-success">{success}</div>
      ) : null}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-6">
          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="text-lg">Profile Information</CardTitle>
              <CardDescription>Edit your username and email</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col sm:flex-row gap-6">
                <div className="flex flex-col items-center gap-3">
                  <Avatar className="h-24 w-24 border-2 border-primary shadow-[0_0_20px_rgba(0,212,255,0.25)]">
                    <AvatarImage src="" alt={user.username} />
                    <AvatarFallback className="bg-primary/10 text-primary text-2xl font-bold">{initials}</AvatarFallback>
                  </Avatar>
                  <Badge variant="outline" className="border-primary/30 bg-primary/10 text-primary">
                    <Shield className="mr-1 h-3 w-3" />
                    {user.role}
                  </Badge>
                </div>
                <form onSubmit={handleSaveProfile} className="flex-1 space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="username">Username</Label>
                    <Input id="username" value={username} onChange={(e) => setUsername(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                  </div>
                  <Button type="submit" disabled={isSaving}>
                    {isSaving ? (
                      <>
                        <Spinner className="mr-2 h-4 w-4" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="mr-2 h-4 w-4" />
                        Update Profile
                      </>
                    )}
                  </Button>
                </form>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          {!isPlayerLinked && (
            <LinkProAccount
              players={players}
              isLoadingPlayers={isLoadingPlayers}
              isLinking={isLinking}
              onLink={handleLinkPlayer}
            />
          )}
          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Settings className="h-5 w-5 text-primary" />
                Security
              </CardTitle>
              <CardDescription>Password and access settings</CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                variant="outline"
                onClick={() => setIsChangePasswordOpen(true)}
                className="w-full h-auto flex-col gap-2 py-4 border-border bg-secondary/30 hover:bg-secondary/50"
              >
                <Key className="h-5 w-5 text-primary" />
                <span>Change Password</span>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      <ChangePasswordModal isOpen={isChangePasswordOpen} onClose={() => setIsChangePasswordOpen(false)} />
    </div>
  );
}
