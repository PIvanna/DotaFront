import type {
  AuthUser,
  ChangePasswordParams,
  LoginParams,
  RegisterParams,
  UpdateProfileParams,
} from '@/lib/api/models/auth';
import { parseAuthLoginRegisterPayload, parseUserPayload } from '@/lib/api/auth/services/parsers';

type ApiResponseLike<T> = {
  success: boolean;
  data?: T;
  error?: string;
  httpStatus?: number;
};
type RequestLike = <T>(endpoint: string, options?: RequestInit) => Promise<ApiResponseLike<T>>;

export async function loginApi(request: RequestLike, payload: LoginParams) {
  const res = await request<unknown>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  if (!res.success || res.data === undefined) {
    return res as ApiResponseLike<{ token: string; user: AuthUser }>;
  }
  const parsed = parseAuthLoginRegisterPayload(res.data);
  if (!parsed) {
    return {
      success: false,
      error: 'Неочікувана відповідь сервера під час входу.',
    } as ApiResponseLike<{ token: string; user: AuthUser }>;
  }
  return {
    success: true,
    data: parsed,
    httpStatus: res.httpStatus,
  } as ApiResponseLike<{ token: string; user: AuthUser }>;
}

export async function registerApi(request: RequestLike, payload: RegisterParams) {
  const res = await request<unknown>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  if (!res.success || res.data === undefined) {
    return res as ApiResponseLike<{ token: string; user: AuthUser }>;
  }
  const parsed = parseAuthLoginRegisterPayload(res.data);
  if (parsed) {
    return {
      success: true,
      data: parsed,
      httpStatus: res.httpStatus,
    } as ApiResponseLike<{ token: string; user: AuthUser }>;
  }

  if (res.data && typeof res.data === 'object') {
    const d = res.data as Record<string, unknown>;
    const message = d.message ?? d.Message;
    if (typeof message === 'string' && message.trim()) {
      return {
        success: true,
        data: { message: message.trim() },
        httpStatus: res.httpStatus,
      } as ApiResponseLike<{ token: string; user: AuthUser } | { message: string }>;
    }
  }

  return {
    success: false,
    error: 'Unexpected server response during registration.',
  } as ApiResponseLike<{ token: string; user: AuthUser } | { message: string }>;
}

export async function getCurrentUserApi(request: RequestLike) {
  const res = await request<unknown>('/auth/me', { method: 'GET' });
  if (!res.success || res.data === undefined) {
    return res as ApiResponseLike<AuthUser>;
  }
  const user = parseUserPayload(res.data);
  if (!user) {
    return {
      success: false,
      error: 'Не вдалося розпізнати профіль користувача.',
    } as ApiResponseLike<AuthUser>;
  }
  return {
    success: true,
    data: user,
    httpStatus: res.httpStatus,
  } as ApiResponseLike<AuthUser>;
}

export async function updateProfileApi(request: RequestLike, params: UpdateProfileParams) {
  return request<{ message: string; username: string; email: string }>('/auth/profile', {
    method: 'PUT',
    body: JSON.stringify(params),
  });
}

export async function changePasswordApi(request: RequestLike, params: ChangePasswordParams) {
  return request<{ message: string }>('/auth/change-password', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export async function logoutApi(request: RequestLike) {
  return request('/auth/logout', {
    method: 'POST',
  });
}
