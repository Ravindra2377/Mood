export type MoodScore = 1 | 2 | 3 | 4 | 5;

export type SyncStatus = 'pending' | 'synced' | 'conflict';

export interface LocalMoodEntry {
  localId: string;
  serverId: number | null;
  score: MoodScore;
  note: string;
  entryDate: string; // YYYY-MM-DD in local time
  createdAt: string; // ISO-8601 UTC timestamp
  updatedAt: string; // ISO-8601 UTC timestamp
  syncStatus: SyncStatus;
}

export interface LocalJournalEntry {
  localId: string;
  serverId: number | null;
  title: string;
  content: string;
  moodScore: MoodScore | null;
  entryDate: string; // YYYY-MM-DD in local time
  createdAt: string;
  updatedAt: string;
  syncStatus: SyncStatus;
}
