import type {
  MlHistoryPagedResponse,
  TrainModelParams,
  TrainModelResult,
} from '@/lib/api/models/admin';

type ApiResponseLike<T> = {
  success: boolean;
  data?: T;
  error?: string;
  httpStatus?: number;
};
type RequestLike = <T>(
  endpoint: string,
  options?: RequestInit
) => Promise<ApiResponseLike<T>>;

export async function trainModelApi(
  request: RequestLike,
  params: TrainModelParams
) {
  return request<TrainModelResult>('/admin/ml/train', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export async function getMlHistoryApi(
  request: RequestLike,
  page = 1,
  pageSize = 10,
  onlyMine = false
) {
  const query = new URLSearchParams({
    page: String(Math.max(1, page)),
    pageSize: String(Math.max(1, pageSize)),
  });
  if (onlyMine) {
    query.set('onlyMine', 'true');
  }
  return request<MlHistoryPagedResponse>(`/admin/ml/history?${query.toString()}`, {
    method: 'GET',
  });
}

export async function setActiveModelApi(
  request: RequestLike,
  sessionId: string | number
) {
  return request<{ message: string }>(`/admin/ml/set-active/${sessionId}`, {
    method: 'POST',
  });
}
