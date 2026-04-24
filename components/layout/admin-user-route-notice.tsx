'use client';

import Link from 'next/link';
import { AlertTriangle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

export function AdminUserRouteNotice() {
  return (
    <Alert className="mb-6 border-accent/40 bg-accent/5">
      <AlertTriangle className="h-4 w-4 text-accent" />
      <AlertTitle className="text-foreground">Admin account</AlertTitle>
      <AlertDescription className="flex flex-col gap-3 text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <span>
          You are viewing the user area as an administrator. Actions here may be limited. Switch to the admin console
          for full tools.
        </span>
        <Button asChild size="sm" variant="outline" className="shrink-0 border-accent/50">
          <Link href="/admin/ml">Open admin console</Link>
        </Button>
      </AlertDescription>
    </Alert>
  );
}
