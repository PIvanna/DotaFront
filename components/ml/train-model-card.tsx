'use client';

import { useEffect, useRef, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { Brain, Zap, Target, Activity } from 'lucide-react';
import { trainModel } from '@/lib/api-service';
import { useSyncHub } from '@/components/sync/sync-hub-provider';
import {
  hasImmediateTrainResult,
  type TrainResultState,
} from '@/lib/ml-train-live';

const AVAILABLE_FEATURES = [
  { id: 'gpm', label: 'Economy (GPM)' },
  { id: 'kda', label: 'Combat Aggression (KDA)' },
  { id: 'tower', label: 'Building Damage' },
  { id: 'rank', label: 'Global Team Rank' },
  { id: 'winrate', label: 'Win Rate and Current Form' },
];

interface TrainModelCardProps {
  onTrainingComplete?: () => void;
}

export function TrainModelCard({ onTrainingComplete }: TrainModelCardProps) {
  const { mlTrain, setMlTrainFromClient } = useSyncHub();
  const [epochs, setEpochs] = useState<number>(100);
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>(['gpm', 'kda']);
  const [error, setError] = useState<string | null>(null);
  const hasNotifiedCompletionRef = useRef(false);

  const hubError = typeof mlTrain?.error === 'string' ? mlTrain.error : null;
  const inProgress = Boolean(
    mlTrain && !mlTrain.error && mlTrain.percent < 100
  );
  const result: TrainResultState | null =
    !hubError && mlTrain && mlTrain.percent >= 100 ? mlTrain.result ?? null : null;
  const displayError = error ?? hubError;
  const live = mlTrain;

  useEffect(() => {
    if (!mlTrain || mlTrain.error) return;
    if (mlTrain.percent < 100) return;
    if (!hasNotifiedCompletionRef.current) {
      hasNotifiedCompletionRef.current = true;
      onTrainingComplete?.();
    }
  }, [mlTrain, onTrainingComplete]);

  const handleFeatureToggle = (featureId: string) => {
    setSelectedFeatures((prev) =>
      prev.includes(featureId)
        ? prev.filter((f) => f !== featureId)
        : [...prev, featureId]
    );
  };

  const handleStartTraining = async () => {
    if (selectedFeatures.length === 0) {
      setError('Please select at least one feature.');
      return;
    }

    hasNotifiedCompletionRef.current = false;
    setError(null);
    setMlTrainFromClient({ percent: 0, statusLine: 'Starting model training...' });

    try {
      const response = await trainModel({
        epochs,
        features: selectedFeatures,
        userId: 1,
      });

      if (!response.success) {
        setError(response.error || 'Training failed.');
        setMlTrainFromClient(null);
        return;
      }

      if (hasImmediateTrainResult(response.data)) {
        setMlTrainFromClient({
          percent: 100,
          statusLine: 'Training complete',
          result: response.data,
        });
        if (!hasNotifiedCompletionRef.current) {
          hasNotifiedCompletionRef.current = true;
          onTrainingComplete?.();
        }
        return;
      }

      if (response.httpStatus !== 202) {
        setMlTrainFromClient((prev) => ({
          percent: prev?.percent ?? 5,
          statusLine: 'Training started. Waiting for live progress...',
        }));
      } else {
        setMlTrainFromClient({ percent: 0, statusLine: 'Request accepted. Waiting for updates...' });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred.');
      setMlTrainFromClient(null);
    }
  };

  return (
    <Card className="border-border bg-card transition-all duration-300 hover:shadow-[0_0_20px_rgba(251,191,36,0.1)]">
      <CardHeader className="pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent/10">
            <Brain className="h-6 w-6 text-accent" />
          </div>
          <div>
            <CardTitle className="text-lg text-foreground">Train Model</CardTitle>
            <CardDescription className="text-muted-foreground">
              Configure and train a new ML model
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="epochs" className="text-sm font-medium text-foreground">
            Epochs (n_estimators)
          </Label>
          <Input
            id="epochs"
            type="number"
            value={epochs}
            onChange={(e) => setEpochs(parseInt(e.target.value) || 100)}
            className="bg-secondary border-border"
          />
        </div>

        <div className="space-y-3">
          <Label className="text-sm font-medium text-foreground">Features to Include</Label>
          <div className="space-y-2">
            {AVAILABLE_FEATURES.map((feature) => (
              <div key={feature.id} className="flex items-center space-x-3 rounded-lg bg-secondary/50 p-3">
                <Checkbox
                  id={feature.id}
                  checked={selectedFeatures.includes(feature.id)}
                  onCheckedChange={() => handleFeatureToggle(feature.id)}
                />
                <Label htmlFor={feature.id} className="flex-1 cursor-pointer text-sm text-foreground">
                  {feature.label}
                </Label>
              </div>
            ))}
          </div>
        </div>

        {displayError && (
          <div className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{displayError}</div>
        )}

        <Button
          onClick={handleStartTraining}
          disabled={inProgress || selectedFeatures.length === 0}
          className="w-full bg-accent text-accent-foreground hover:bg-accent/90"
        >
          {inProgress ? (
            <>
              <Spinner className="mr-2 h-4 w-4" />
              Training... {live?.percent ?? 0}%
            </>
          ) : (
            <>
              <Zap className="mr-2 h-4 w-4" />
              Start Training
            </>
          )}
        </Button>

        {inProgress && live && (
          <div className="space-y-2 rounded-lg border border-accent/30 bg-accent/5 p-3">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{live.statusLine || 'Waiting for updates...'}</span>
              <span className="font-semibold text-accent">{live.percent ?? 0}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full rounded-full bg-accent transition-all duration-300"
                style={{ width: `${live.percent ?? 0}%` }}
              />
            </div>
          </div>
        )}

        {result && result.metrics && !displayError && (
          <div className="space-y-3 rounded-lg border border-primary/30 bg-primary/5 p-4">
            <h4 className="text-sm font-semibold text-primary">Training Complete</h4>
            <div className="grid grid-cols-3 gap-3">
              <div className="flex flex-col items-center rounded-lg bg-card p-3">
                <Target className="mb-1 h-4 w-4 text-primary" />
                <span className="text-[10px] text-muted-foreground uppercase">Accuracy</span>
                <span className="text-lg font-bold text-primary">
                  {(result.metrics.acc * 100).toFixed(1)}%
                </span>
              </div>
              <div className="flex flex-col items-center rounded-lg bg-card p-3">
                <Activity className="mb-1 h-4 w-4 text-accent" />
                <span className="text-[10px] text-muted-foreground uppercase">Precision</span>
                <span className="text-lg font-bold text-accent">
                  {(result.metrics.prec * 100).toFixed(1)}%
                </span>
              </div>
              <div className="flex flex-col items-center rounded-lg bg-card p-3">
                <Zap className="mb-1 h-4 w-4 text-green-500" />
                <span className="text-[10px] text-muted-foreground uppercase">F1-Score</span>
                <span className="text-lg font-bold text-green-500">
                  {(result.metrics.f1 * 100).toFixed(1)}%
                </span>
              </div>
            </div>
            <p className="text-[10px] text-center text-muted-foreground">
              Dataset size: {result.datasetSize} matches
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
