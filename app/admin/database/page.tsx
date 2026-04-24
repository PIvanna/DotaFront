'use client';

import { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { useAuth } from '@/lib/auth-context';
import { useSyncHub } from '@/components/sync/sync-hub-provider';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Spinner } from '@/components/ui/spinner';
import { AlertTriangle, Database, Trash2, Sprout, CheckCircle, XCircle } from 'lucide-react';
import { clearDatabase, seedDatabase } from '@/lib/api-service';
import { percentFromTaskPrefix, taskTextWithoutLeadingPercent } from '@/lib/seed-hub-live';
import { cn } from '@/lib/utils';

type Status = 'idle' | 'loading' | 'success' | 'error';

export default function DatabasePage() {
  const router = useRouter();
  const { logout } = useAuth();
  const {
    databaseClear: clearState,
    databaseSeed: seedState,
    beginDatabaseClear,
    completeDatabaseClear,
    beginDatabaseSeed,
    completeDatabaseSeed,
  } = useSyncHub();

  const barPercent = useMemo(() => {
    const fromTask = percentFromTaskPrefix(seedState.currentTask);
    return Math.min(
      100,
      Math.max(0, seedState.progress, fromTask ?? 0)
    );
  }, [seedState.progress, seedState.currentTask]);

  const handleClearDatabase = async () => {
    await beginDatabaseClear();

    try {
      const result = await clearDatabase();
      if (result.success) {
        const msg =
          typeof result.data === 'string' && result.data.trim()
            ? result.data
            : 'Базу очищено.';
        await completeDatabaseClear(true, msg);
        await logout();
        router.replace('/login');
        return;
      } else {
        await completeDatabaseClear(false, result.error || 'Failed to clear database.');
      }
    } catch (error) {
      await completeDatabaseClear(
        false,
        error instanceof Error ? error.message : 'An unexpected error occurred.'
      );
    }
  };

  const handleSeedDatabase = async () => {
    beginDatabaseSeed();

    try {
      const result = await seedDatabase();
      if (result.success) {
        const msg =
          typeof result.data === 'string' && result.data.trim()
            ? result.data
            : 'Base data loaded.';
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            completeDatabaseSeed(true, msg);
          });
        });
      } else {
        completeDatabaseSeed(false, result.error || 'Failed to seed database.');
      }
    } catch (error) {
      completeDatabaseSeed(
        false,
        error instanceof Error ? error.message : 'An unexpected error occurred.'
      );
    }
  };

  const StatusMessage = ({ type, message }: { type: Status; message: string }) => {
    if (type === 'idle' || type === 'loading' || !message) return null;

    return (
      <div
        className={cn(
          'flex items-center gap-2 text-sm mt-3',
          type === 'success' ? 'text-success' : 'text-destructive'
        )}
      >
        {type === 'success' ? (
          <CheckCircle className="h-4 w-4" />
        ) : (
          <XCircle className="h-4 w-4" />
        )}
        <span>{message}</span>
      </div>
    );
  };

  return (
    <DashboardLayout
      title="Database Tools"
      description="Manage your database with caution"
    >
      <div className="space-y-6">
        <Card className="border-destructive/50 bg-card">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-destructive/10">
                <AlertTriangle className="h-5 w-5 text-destructive" />
              </div>
              <div>
                <CardTitle className="text-lg text-foreground">Danger Zone</CardTitle>
                <CardDescription className="text-muted-foreground">
                  Destructive actions that cannot be undone
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="font-medium text-foreground">Clear Database</h3>
                  <p className="text-sm text-muted-foreground">
                    This will permanently delete all data from the database.
                  </p>
                </div>

                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="destructive"
                      disabled={clearState.status === 'loading' || seedState.status === 'loading'}
                      className="shadow-[0_0_15px_rgba(239,68,68,0.3)]"
                    >
                      {clearState.status === 'loading' ? (
                        <>
                          <Spinner className="mr-2 h-4 w-4" />
                          Clearing...
                        </>
                      ) : (
                        <>
                          <Trash2 className="mr-2 h-4 w-4" />
                          Clear Database
                        </>
                      )}
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent className="bg-card border-border">
                    <AlertDialogHeader>
                      <AlertDialogTitle className="text-foreground">
                        Are you absolutely sure?
                      </AlertDialogTitle>
                      <AlertDialogDescription className="text-muted-foreground">
                        This action cannot be undone. This will permanently delete all data
                        from the database including tournaments, teams, players, and matches.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel className="bg-secondary text-foreground hover:bg-secondary/80">
                        Cancel
                      </AlertDialogCancel>
                      <AlertDialogAction
                        onClick={handleClearDatabase}
                        disabled={seedState.status === 'loading' || clearState.status === 'loading'}
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      >
                        Yes, clear database
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
              <StatusMessage type={clearState.status} message={clearState.message} />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-success/10">
                <Database className="h-5 w-5 text-success" />
              </div>
              <div>
                <CardTitle className="text-lg text-foreground">Seed Data</CardTitle>
                <CardDescription className="text-muted-foreground">
                  Populate the database with initial data
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="rounded-lg border border-success/30 bg-success/5 p-4">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="font-medium text-foreground">Seed Initial Data</h3>
                  <p className="text-sm text-muted-foreground">
                    Populate the database with sample tournaments, teams, players, and matches.
                  </p>
                </div>

                <Button
                  onClick={handleSeedDatabase}
                  disabled={seedState.status === 'loading' || clearState.status === 'loading'}
                  className="bg-success text-white hover:bg-success/90 shadow-[0_0_15px_rgba(16,185,129,0.3)]"
                >
                  {seedState.status === 'loading' ? (
                    <>
                      <Spinner className="mr-2 h-4 w-4" />
                      Seeding...
                    </>
                  ) : (
                    <>
                      <Sprout className="mr-2 h-4 w-4" />
                      Seed Initial
                    </>
                  )}
                </Button>
              </div>

              {(seedState.status === 'loading' ||
                seedState.status === 'success' ||
                barPercent > 0 ||
                seedState.currentTask) && (
                <div className="mt-4 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span className="truncate">
                      {seedState.currentTask
                        ? taskTextWithoutLeadingPercent(seedState.currentTask)
                        : 'Очікування оновлень…'}
                    </span>
                    <span className="shrink-0 font-mono text-foreground">
                      {Math.round(barPercent)}%
                    </span>
                  </div>
                  <Progress value={barPercent} className="bg-secondary/80" />
                </div>
              )}

              <StatusMessage type={seedState.status} message={seedState.message} />
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
