import { create } from 'zustand';
import { initDatabase } from '@/services/database';
import {
  clearAllLocalData,
  deleteLocalJournal,
  deleteLocalMood,
  listLocalJournals,
  listLocalMoods,
  saveLocalJournal,
  saveLocalMood,
} from '@/services/localStore';
import type { LocalJournalEntry, LocalMoodEntry, MoodScore } from '@/types/entries';

interface EntriesState {
  moods: LocalMoodEntry[];
  journals: LocalJournalEntry[];
  activeThemeMood: MoodScore;
  isReady: boolean;
  isLoading: boolean;
  dbError: string | null;
  initialize: () => Promise<void>;
  setActiveThemeMood: (score: MoodScore) => void;
  addMood: (input: { score: MoodScore; note?: string; entryDate?: string }) => Promise<LocalMoodEntry>;
  removeMood: (localId: string) => Promise<void>;
  saveJournal: (input: {
    localId?: string;
    title?: string;
    content: string;
    moodScore?: MoodScore | null;
    entryDate?: string;
  }) => Promise<LocalJournalEntry>;
  removeJournal: (localId: string) => Promise<void>;
  clearLocalData: () => Promise<void>;
}

export const useEntriesStore = create<EntriesState>((set) => ({
  moods: [],
  journals: [],
  activeThemeMood: 4,
  isReady: false,
  isLoading: false,
  dbError: null,

  initialize: async () => {
    set({ isLoading: true, dbError: null });
    try {
      await initDatabase();
      const [moods, journals] = await Promise.all([
        listLocalMoods(),
        listLocalJournals(),
      ]);
      const latestMood = moods[0]?.score ?? 4;
      set({
        moods,
        journals,
        activeThemeMood: latestMood,
        isReady: true,
        isLoading: false,
        dbError: null,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to open local storage.';
      set({
        isReady: false,
        isLoading: false,
        dbError: message,
      });
    }
  },

  setActiveThemeMood: (score) => set({ activeThemeMood: score }),

  addMood: async (input) => {
    const saved = await saveLocalMood(input);
    set((state) => ({
      moods: [saved, ...state.moods],
      activeThemeMood: saved.score,
    }));
    return saved;
  },

  removeMood: async (localId) => {
    await deleteLocalMood(localId);
    set((state) => ({
      moods: state.moods.filter((m) => m.localId !== localId),
    }));
  },

  saveJournal: async (input) => {
    const saved = await saveLocalJournal(input);
    set((state) => {
      const filtered = state.journals.filter((j) => j.localId !== saved.localId);
      return { journals: [saved, ...filtered] };
    });
    return saved;
  },

  removeJournal: async (localId) => {
    await deleteLocalJournal(localId);
    set((state) => ({
      journals: state.journals.filter((j) => j.localId !== localId),
    }));
  },

  clearLocalData: async () => {
    await clearAllLocalData();
    set({ moods: [], journals: [], activeThemeMood: 4 });
  },
}));
