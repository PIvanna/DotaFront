export interface TrainModelParams {
  epochs: number;
  features: string[];
  userId: number;
}

export interface TrainModelResult {
  success: boolean;
  metrics: {
    acc: number;
    prec: number;
    f1: number;
  };
  datasetSize: number;
  featuresUsed: string[];
}

export interface MlHistoryItem {
  sessionId: number;
  trainedAt: string;
  trainerName?: string;
  accuracy: number;
  precisionScore: number;
  f1Score: number;
  datasetSize: number;
  featuresList: string;
  isActive: boolean;
  modelPath: string;
  recallScore: number;
}

export interface MlHistoryPagedResponse {
  items: MlHistoryItem[];
  total: number;
  page: number;
  pageSize: number;
}
