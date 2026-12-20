import { create } from 'zustand';
import { clearTokens, getAccessToken, setTokens } from '@/services/tokenStorage';

interface AuthState {
  isAuthenticated: boolean;
  isHydrated: boolean;
  hydrate: () => Promise<void>;
  signIn: (accessToken: string, refreshToken?: string) => Promise<void>;
  signOut: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  isAuthenticated: false,
  isHydrated: false,

  hydrate: async () => {
    try {
      const token = await getAccessToken();
      set({ isAuthenticated: Boolean(token), isHydrated: true });
    } catch {
      set({ isAuthenticated: false, isHydrated: true });
    }
  },

  signIn: async (accessToken, refreshToken) => {
    await setTokens(accessToken, refreshToken);
    set({ isAuthenticated: true, isHydrated: true });
  },

  signOut: async () => {
    await clearTokens();
    set({ isAuthenticated: false, isHydrated: true });
  },
}));
