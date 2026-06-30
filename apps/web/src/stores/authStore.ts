import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User } from '@lotto/shared';
import { configureApiClient } from '@lotto/api-client';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  setAuth: (user: User, accessToken: string, refreshToken: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      setAuth: (user, accessToken) => {
        localStorage.setItem('access_token', accessToken);
        set({ user, accessToken });
        configureApiClient(
          import.meta.env.VITE_API_URL ?? 'http://localhost:3000',
          () => localStorage.getItem('access_token'),
        );
      },
      logout: () => {
        localStorage.removeItem('access_token');
        set({ user: null, accessToken: null });
      },
    }),
    { name: 'lotto-auth' },
  ),
);
