import type { ApiSyncStatus } from '@/lib/api/models/admin';

type ApiResponseLike<T> = {
  success: boolean;
  data?: T;
  error?: string;
  httpStatus?: number;
};
type RequestLike = <T>(endpoint: string, options?: RequestInit) => Promise<ApiResponseLike<T>>;

export async function getSyncStatusesApi(request: RequestLike) {
  return request<ApiSyncStatus[]>('/admin/sync/status', { method: 'GET' });
}

export async function toggleAutoSyncApi(
  request: RequestLike,
  type: string,
  enabled: boolean
) {
  return request<{ message: string }>(`/admin/sync/toggle/${type}?enabled=${enabled}`, {
    method: 'POST',
  });
}
