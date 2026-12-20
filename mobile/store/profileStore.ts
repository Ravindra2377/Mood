import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';

const NAME_KEY = 'soul_display_name';

async function loadDisplayName(): Promise<string> {
  try {
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined' || !window.localStorage) return '';
      return window.localStorage.getItem(NAME_KEY) ?? '';
    }
    return (await SecureStore.getItemAsync(NAME_KEY)) ?? '';
  } catch {
    return '';
  }
}

async function persistDisplayName(name: string): Promise<void> {
  try {
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined' || !window.localStorage) return;
      if (name) {
        window.localStorage.setItem(NAME_KEY, name);
      } else {
        window.localStorage.removeItem(NAME_KEY);
      }
      return;
    }
    if (name) {
      await SecureStore.setItemAsync(NAME_KEY, name);
    } else {
      await SecureStore.deleteItemAsync(NAME_KEY);
    }
  } catch {
    // Non-fatal preference storage error
  }
}

interface ProfileState {
  displayName: string;
  isHydrated: boolean;
  hydrate: () => Promise<void>;
  setDisplayName: (name: string) => Promise<void>;
}

export const useProfileStore = create<ProfileState>((set) => ({
  displayName: '',
  isHydrated: false,

  hydrate: async () => {
    const name = await loadDisplayName();
    set({ displayName: name, isHydrated: true });
  },

  setDisplayName: async (raw) => {
    const trimmed = raw.trim();
    await persistDisplayName(trimmed);
    set({ displayName: trimmed });
  },
}));
