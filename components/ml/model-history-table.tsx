'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Spinner } from '@/components/ui/spinner';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { History, CheckCircle, Power, RefreshCw, Gauge, ListFilter } from 'lucide-react';
import { getMlHistory, setActiveModel, type MlHistoryItem } from '@/lib/api-service';
import { cn } from '@/lib/utils';

interface ModelHistoryTableProps {
  refreshKey?: number;
}

export function ModelHistoryTable({ refreshKey }: ModelHistoryTableProps) {
  const [history, setHistory] = useState<MlHistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activatingId, setActivatingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [pageSize] = useState(10);
  const [onlyMine, setOnlyMine] = useState(false);

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

  const fetchHistory = useCallback(async (page = currentPage, mineOnly = onlyMine) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await getMlHistory(page, pageSize, mineOnly);

      if (response.success && response.data) {
        setHistory(response.data.items ?? []);
        setTotalItems(response.data.total ?? 0);

        const safePage = Math.max(1, response.data.page ?? page);
        if (safePage !== currentPage) {
          setCurrentPage(safePage);
        }
      } else {
        setError(response.error || 'Failed to fetch history.');
      }
    } catch (err) {
      setError('An unexpected error occurred while fetching history.');
    } finally {
      setIsLoading(false);
    }
  }, [onlyMine, pageSize]);

  useEffect(() => {
    void fetchHistory(currentPage, onlyMine);
  }, [fetchHistory, currentPage, onlyMine]);

  // Training completion bumps `refreshKey`. If the user is already on page 1, `setCurrentPage(1)` is
  // a no-op, so the fetch effect above never re-runs — we must refetch here. Slight delay + second
  // pass helps when the history row is persisted shortly after the SignalR "100%" event.
  useEffect(() => {
    if (refreshKey == null || refreshKey < 1) return;
    setCurrentPage(1);
    const id1 = window.setTimeout(() => {
      void fetchHistory(1, onlyMine);
    }, 400);
    const id2 = window.setTimeout(() => {
      void fetchHistory(1, onlyMine);
    }, 2000);
    return () => {
      window.clearTimeout(id1);
      window.clearTimeout(id2);
    };
  }, [refreshKey, fetchHistory, onlyMine]);

  const handleActivate = async (sessionId: number) => {
    setActivatingId(sessionId);
    setError(null);
    try {
      const response = await setActiveModel(sessionId);
      if (response.success) {
        await fetchHistory(currentPage, onlyMine);
      } else {
        setError(response.error || 'Failed to activate model.');
      }
    } catch (err) {
      setError('An unexpected error occurred.');
    } finally {
      setActivatingId(null);
    }
  };

  const handlePreviousPage = () => {
    setCurrentPage((prev) => Math.max(1, prev - 1));
  };

  const handleNextPage = () => {
    setCurrentPage((prev) => Math.min(totalPages, prev + 1));
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('uk-UA', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const activeModel = history.find((item) => item.isActive);

  return (
    <Card className="border-border bg-card">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <History className="h-6 w-6 text-primary" />
            </div>
            <div>
              <CardTitle className="text-lg text-foreground">Model History</CardTitle>
              <CardDescription className="text-muted-foreground">
                Manage your trained neural networks
              </CardDescription>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void fetchHistory(currentPage, onlyMine)}
            disabled={isLoading}
          >
            <RefreshCw className={cn('h-4 w-4 mr-2', isLoading && 'animate-spin')} />
            Refresh
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="mb-4 flex items-center gap-3">
          <Switch
            id="my-models-toggle"
            checked={onlyMine}
            onCheckedChange={(checked) => {
              setOnlyMine(Boolean(checked));
              setCurrentPage(1);
            }}
          />
          <Label htmlFor="my-models-toggle" className="text-sm text-foreground">
            My Models
          </Label>
        </div>

        {error && (
          <div className="mb-4 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </div>
        )}

        {activeModel && (
          <div className="mb-4 rounded-lg border border-primary/30 bg-primary/5 p-4">
            <div className="mb-3 flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-primary" />
              <p className="text-sm font-semibold text-primary">Current Active Model</p>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-lg bg-card p-3">
                <p className="text-xs text-muted-foreground">Session</p>
                <p className="text-sm font-semibold text-foreground">#{activeModel.sessionId}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Trained: {formatDate(activeModel.trainedAt)}
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-lg bg-card p-3 text-center">
                  <Gauge className="mx-auto mb-1 h-4 w-4 text-primary" />
                  <p className="text-[10px] text-muted-foreground">Accuracy</p>
                  <p className="text-sm font-bold text-primary">
                    {(activeModel.accuracy * 100).toFixed(1)}%
                  </p>
                </div>
                <div className="rounded-lg bg-card p-3 text-center">
                  <Gauge className="mx-auto mb-1 h-4 w-4 text-accent" />
                  <p className="text-[10px] text-muted-foreground">Precision</p>
                  <p className="text-sm font-bold text-accent">
                    {(activeModel.precisionScore * 100).toFixed(1)}%
                  </p>
                </div>
                <div className="rounded-lg bg-card p-3 text-center">
                  <Gauge className="mx-auto mb-1 h-4 w-4 text-green-500" />
                  <p className="text-[10px] text-muted-foreground">F1</p>
                  <p className="text-sm font-bold text-green-500">
                    {(activeModel.f1Score * 100).toFixed(1)}%
                  </p>
                </div>
              </div>
            </div>
            <div className="mt-3 rounded-lg bg-card p-3">
              <div className="mb-2 flex items-center gap-2">
                <ListFilter className="h-4 w-4 text-muted-foreground" />
                <p className="text-xs text-muted-foreground">Features</p>
              </div>
              <div className="flex flex-wrap gap-1">
                {activeModel.featuresList?.split(',').map((f) => (
                  <Badge key={f} variant="secondary" className="text-[10px]">
                    {f}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="flex justify-center py-12"><Spinner className="h-8 w-8 text-primary" /></div>
        ) : (
          <div className="rounded-lg border border-border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-secondary/50">
                  <TableHead>ID</TableHead>
                  <TableHead>Trainer</TableHead>
                  <TableHead>Trained At</TableHead>
                  <TableHead className="text-center">Matches</TableHead>
                  <TableHead className="text-center">Accuracy</TableHead>
                  <TableHead className="text-center">Precision</TableHead>
                  <TableHead className="text-center">F1-Score</TableHead>
                  <TableHead>Features</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead className="text-center">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {history.map((item) => (
                  <TableRow
                    key={item.sessionId}
                    className={cn(item.isActive && 'border-l-4 border-l-accent bg-accent/5')}
                  >
                    {/* 1. ЗМІНЕНО: Використовуємо sessionId замість id */}
                    <TableCell className="font-mono text-xs">#{item.sessionId}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {item.trainerName?.trim() || '—'}
                    </TableCell>
                    <TableCell className="text-xs">{formatDate(item.trainedAt)}</TableCell>

                    <TableCell className="text-center font-bold text-gray-300">
    {item.datasetSize}
  </TableCell>
                    
                    <TableCell className="text-center">
                      <Badge variant="outline" className="text-primary">{(item.accuracy * 100).toFixed(1)}%</Badge>
                    </TableCell>

                    {/* 2. ЗМІНЕНО: назва поля в C# - precisionScore */}
                    <TableCell className="text-center">
                      <Badge variant="outline" className="text-accent">{(item.precisionScore * 100).toFixed(1)}%</Badge>
                    </TableCell>

                    <TableCell className="text-center">
                      <Badge variant="outline" className="text-green-500">{(item.f1Score * 100).toFixed(1)}%</Badge>
                    </TableCell>

                    {/* 3. ЗМІНЕНО: featuresList у нас в базі це рядок, тому робимо .split(',') */}
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {item.featuresList?.split(',').map((f: string) => (
                          <Badge key={f} variant="secondary" className="text-[10px]">{f}</Badge>
                        ))}
                      </div>
                    </TableCell>

                    <TableCell className="text-center">
                      {item.isActive ? (
                        <Badge className="bg-primary animate-pulse">Active</Badge>
                      ) : (
                        <Badge variant="outline" className="opacity-50">Inactive</Badge>
                      )}
                    </TableCell>

                    <TableCell className="text-center">
                      {!item.isActive && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleActivate(item.sessionId)}
                          disabled={activatingId === item.sessionId}
                        >
                          {activatingId === item.sessionId ? <Spinner className="h-3 w-3" /> : "Activate"}
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
                {!history.length && (
                  <TableRow>
                    <TableCell colSpan={10} className="py-8 text-center text-sm text-muted-foreground">
                      No model history found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        )}
        <div className="mt-4 flex items-center justify-between">
          <Button
            variant="outline"
            size="sm"
            onClick={handlePreviousPage}
            disabled={isLoading || currentPage <= 1}
          >
            Previous
          </Button>
          <p className="text-sm text-muted-foreground">
            Page {Math.min(currentPage, totalPages)} of {totalPages}
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={handleNextPage}
            disabled={isLoading || currentPage >= totalPages}
          >
            Next
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}