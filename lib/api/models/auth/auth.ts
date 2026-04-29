export interface AuthUser {
  id: number | string;
  username: string;
  email: string;
  role: string;
  playerId?: number | null;
}

export interface LoginParams {
  email: string;
  password: string;
}

export interface RegisterParams {
  username: string;
  email: string;
  password: string;
}

export interface UpdateProfileParams {
  username: string;
  email: string;
}

export interface ChangePasswordParams {
  currentPassword: string;
  newPassword: string;
}
