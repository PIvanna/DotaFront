'use client';

import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import {
  type AuthUser,
  login as apiLogin,
  register as apiRegister,
  logout as apiLogout,
  getCurrentUser,
} from './api-service';

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (
    email: string,
    password: string
  ) => Promise<{
    success: boolean;
    error?: string;
    user?: AuthUser;
  }>;
  register: (
    username: string,
    email: string,
    password: string
  ) => Promise<{
    success: boolean;
    error?: string;
    user?: AuthUser;
    message?: string;
  }>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  patchUser: (patch: Partial<AuthUser>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = async () => {
    try {
      const response = await getCurrentUser();
      if (response.success && response.data) {
        setUser(response.data);
      } else {
        setUser(null);
        if (typeof window !== 'undefined') {
          localStorage.removeItem('auth_token');
        }
      }
    } catch {
      setUser(null);
    }
  };

  useEffect(() => {
    const initAuth = async () => {
      setIsLoading(true);
      const token =
        typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
      if (token) {
        await refreshUser();
      }
      setIsLoading(false);
    };
    void initAuth();
  }, []);

  const login = async (email: string, password: string) => {
    const response = await apiLogin({ email, password });
    if (response.success && response.data) {
      localStorage.setItem('auth_token', response.data.token);
      setUser(response.data.user);
      return { success: true, user: response.data.user };
    }
    return { success: false, error: response.error || 'Login failed' };
  };

  const register = async (username: string, email: string, password: string) => {
    const response = await apiRegister({ username, email, password });
    if (response.success && response.data) {
      const data = response.data as
        | { token?: string; user?: AuthUser; message?: string }
        | undefined;

      if (data?.token && data.user) {
        localStorage.setItem('auth_token', data.token);
        setUser(data.user);
        return { success: true, user: data.user };
      }

      return {
        success: true,
        ...(typeof data?.message === 'string' ? { message: data.message } : {}),
      };
    }
    return { success: false, error: response.error || 'Registration failed' };
  };

  const logout = async () => {
    try {
      await apiLogout();
    } catch {
      // сесія вже знищена / бек недоступний — так само виходимо локально
    }
    if (typeof window !== 'undefined') {
      localStorage.removeItem('auth_token');
    }
    setUser(null);
  };

  const patchUser = (patch: Partial<AuthUser>) => {
    setUser((prev) => (prev ? { ...prev, ...patch } : prev));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        isAdmin: user?.role?.toLowerCase() === 'admin',
        login,
        register,
        logout,
        refreshUser,
        patchUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
