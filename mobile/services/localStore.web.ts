import type { LocalJournalEntry, LocalMoodEntry, MoodScore } from '@/types/entries';
import { generateLocalId, toLocalDateString } from '@/utils/date';

const MOODS_KEY = 'soul_local_mood_entries_v1';
const JOURNALS_KEY = 'soul_local_journal_entries_v1';

function readList<T>(key: string): T[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function writeList<T>(key: string, items: T[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  window.localStorage.setItem(key, JSON.stringify(items));
}

export async function listLocalMoods(): Promise<LocalMoodEntry[]> {
  return readList<LocalMoodEntry>(MOODS_KEY).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
}

export async function saveLocalMood(input: {
  score: MoodScore;
  note?: string;
  entryDate?: string;
}): Promise<LocalMoodEntry> {
  const nowIso = new Date().toISOString();
  const entry: LocalMoodEntry = {
    localId: generateLocalId('mood'),
    serverId: null,
    score: input.score,
    note: (input.note ?? '').trim(),
    entryDate: input.entryDate ?? toLocalDateString(),
    createdAt: nowIso,
    updatedAt: nowIso,
    syncStatus: 'pending',
  };
  const existing = readList<LocalMoodEntry>(MOODS_KEY);
  writeList(MOODS_KEY, [entry, ...existing]);
  return entry;
}

export async function deleteLocalMood(localId: string): Promise<void> {
  const existing = readList<LocalMoodEntry>(MOODS_KEY);
  writeList(
    MOODS_KEY,
    existing.filter((item) => item.localId !== localId)
  );
}

export async function listLocalJournals(): Promise<LocalJournalEntry[]> {
  return readList<LocalJournalEntry>(JOURNALS_KEY).sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt)
  );
}

export async function saveLocalJournal(input: {
  localId?: string;
  title?: string;
  content: string;
  moodScore?: MoodScore | null;
  entryDate?: string;
}): Promise<LocalJournalEntry> {
  const nowIso = new Date().toISOString();
  const title = (input.title ?? '').trim();
  const content = input.content.trim();
  const entryDate = input.entryDate ?? toLocalDateString();
  const moodScore = input.moodScore ?? null;

  const existing = readList<LocalJournalEntry>(JOURNALS_KEY);
  const current = input.localId
    ? existing.find((item) => item.localId === input.localId)
    : undefined;

  const saved: LocalJournalEntry = current
    ? {
        ...current,
        title,
        content,
        moodScore,
        entryDate,
        updatedAt: nowIso,
        syncStatus: 'pending',
      }
    : {
        localId: input.localId ?? generateLocalId('journal'),
        serverId: null,
        title,
        content,
        moodScore,
        entryDate,
        createdAt: nowIso,
        updatedAt: nowIso,
        syncStatus: 'pending',
      };

  const remaining = existing.filter((item) => item.localId !== saved.localId);
  writeList(JOURNALS_KEY, [saved, ...remaining]);
  return saved;
}

export async function deleteLocalJournal(localId: string): Promise<void> {
  const existing = readList<LocalJournalEntry>(JOURNALS_KEY);
  writeList(
    JOURNALS_KEY,
    existing.filter((item) => item.localId !== localId)
  );
}

export async function clearAllLocalData(): Promise<void> {
  if (typeof window === 'undefined' || !window.localStorage) return;
  window.localStorage.removeItem(MOODS_KEY);
  window.localStorage.removeItem(JOURNALS_KEY);
}
