import type { LocalJournalEntry, LocalMoodEntry, MoodScore, SyncStatus } from '@/types/entries';
import { generateLocalId, toLocalDateString } from '@/utils/date';
import { getDatabase } from './database';

interface MoodRow {
  local_id: string;
  server_id: number | null;
  score: number;
  note: string | null;
  entry_date: string | null;
  created_at: string;
  updated_at: string | null;
  sync_status: string;
}

interface JournalRow {
  local_id: string;
  server_id: number | null;
  title: string | null;
  content: string;
  mood_score: number | null;
  entry_date: string | null;
  created_at: string;
  updated_at: string;
  sync_status: string;
}

function clampMoodScore(value: number): MoodScore {
  if (value <= 1) return 1;
  if (value >= 5) return 5;
  return Math.round(value) as MoodScore;
}

function normalizeSyncStatus(status: string | null | undefined): SyncStatus {
  if (status === 'synced' || status === 'conflict') return status;
  return 'pending';
}

function mapMoodRow(row: MoodRow): LocalMoodEntry {
  const createdAt = row.created_at;
  const fallbackDate = createdAt ? createdAt.slice(0, 10) : toLocalDateString();
  return {
    localId: row.local_id,
    serverId: row.server_id,
    score: clampMoodScore(row.score),
    note: row.note ?? '',
    entryDate: row.entry_date && row.entry_date.length === 10 ? row.entry_date : fallbackDate,
    createdAt,
    updatedAt: row.updated_at || createdAt,
    syncStatus: normalizeSyncStatus(row.sync_status),
  };
}

function mapJournalRow(row: JournalRow): LocalJournalEntry {
  const fallbackDate = row.created_at ? row.created_at.slice(0, 10) : toLocalDateString();
  return {
    localId: row.local_id,
    serverId: row.server_id,
    title: row.title ?? '',
    content: row.content,
    moodScore: row.mood_score ? clampMoodScore(row.mood_score) : null,
    entryDate: row.entry_date && row.entry_date.length === 10 ? row.entry_date : fallbackDate,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    syncStatus: normalizeSyncStatus(row.sync_status),
  };
}

export async function listLocalMoods(): Promise<LocalMoodEntry[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<MoodRow>(
    `SELECT local_id, server_id, score, note, entry_date, created_at, updated_at, sync_status
     FROM local_mood_entries
     ORDER BY created_at DESC;`
  );
  return rows.map(mapMoodRow);
}

export async function saveLocalMood(input: {
  score: MoodScore;
  note?: string;
  entryDate?: string;
}): Promise<LocalMoodEntry> {
  const db = await getDatabase();
  const nowIso = new Date().toISOString();
  const localId = generateLocalId('mood');
  const entryDate = input.entryDate ?? toLocalDateString();
  const note = (input.note ?? '').trim();

  await db.runAsync(
    `INSERT INTO local_mood_entries
      (local_id, server_id, score, note, entry_date, created_at, updated_at, sync_status)
     VALUES (?, NULL, ?, ?, ?, ?, ?, 'pending');`,
    [localId, input.score, note, entryDate, nowIso, nowIso]
  );

  return {
    localId,
    serverId: null,
    score: input.score,
    note,
    entryDate,
    createdAt: nowIso,
    updatedAt: nowIso,
    syncStatus: 'pending',
  };
}

export async function deleteLocalMood(localId: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM local_mood_entries WHERE local_id = ?;', [localId]);
}

export async function listLocalJournals(): Promise<LocalJournalEntry[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<JournalRow>(
    `SELECT local_id, server_id, title, content, mood_score, entry_date, created_at, updated_at, sync_status
     FROM local_journal_entries
     ORDER BY updated_at DESC;`
  );
  return rows.map(mapJournalRow);
}

export async function saveLocalJournal(input: {
  localId?: string;
  title?: string;
  content: string;
  moodScore?: MoodScore | null;
  entryDate?: string;
}): Promise<LocalJournalEntry> {
  const db = await getDatabase();
  const nowIso = new Date().toISOString();
  const title = (input.title ?? '').trim();
  const content = input.content.trim();
  const entryDate = input.entryDate ?? toLocalDateString();
  const moodScore = input.moodScore ?? null;

  if (input.localId) {
    const existing = await db.getFirstAsync<JournalRow>(
      `SELECT local_id, server_id, title, content, mood_score, entry_date, created_at, updated_at, sync_status
       FROM local_journal_entries
       WHERE local_id = ?;`,
      [input.localId]
    );
    if (existing) {
      await db.runAsync(
        `UPDATE local_journal_entries
         SET title = ?, content = ?, mood_score = ?, entry_date = ?, updated_at = ?, sync_status = 'pending'
         WHERE local_id = ?;`,
        [title, content, moodScore, entryDate, nowIso, input.localId]
      );
      return {
        localId: existing.local_id,
        serverId: existing.server_id,
        title,
        content,
        moodScore,
        entryDate,
        createdAt: existing.created_at,
        updatedAt: nowIso,
        syncStatus: 'pending',
      };
    }
  }

  const localId = input.localId ?? generateLocalId('journal');
  await db.runAsync(
    `INSERT INTO local_journal_entries
      (local_id, server_id, title, content, mood_score, entry_date, created_at, updated_at, sync_status)
     VALUES (?, NULL, ?, ?, ?, ?, ?, ?, 'pending');`,
    [localId, title, content, moodScore, entryDate, nowIso, nowIso]
  );

  return {
    localId,
    serverId: null,
    title,
    content,
    moodScore,
    entryDate,
    createdAt: nowIso,
    updatedAt: nowIso,
    syncStatus: 'pending',
  };
}

export async function deleteLocalJournal(localId: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM local_journal_entries WHERE local_id = ?;', [localId]);
}

export async function clearAllLocalData(): Promise<void> {
  const db = await getDatabase();
  await db.execAsync(`
    DELETE FROM local_mood_entries;
    DELETE FROM local_journal_entries;
  `);
}
