import * as SQLite from 'expo-sqlite';

const DB_NAME = 'soul.db';

let dbInstance: SQLite.SQLiteDatabase | null = null;
let initPromise: Promise<SQLite.SQLiteDatabase> | null = null;

interface TableColumnInfo {
  name: string;
}

async function ensureColumn(
  db: SQLite.SQLiteDatabase,
  table: string,
  column: string,
  definition: string
): Promise<void> {
  const cols = await db.getAllAsync<TableColumnInfo>(`PRAGMA table_info(${table});`);
  const exists = cols.some((c) => c.name === column);
  if (!exists) {
    await db.execAsync(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition};`);
  }
}

async function runSchemaBootstrap(db: SQLite.SQLiteDatabase): Promise<void> {
  try {
    await db.execAsync('PRAGMA journal_mode = WAL;');
  } catch {
    // WAL mode is optional on some runtimes; continue with default journal mode.
  }

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS local_mood_entries (
      local_id TEXT PRIMARY KEY NOT NULL,
      server_id INTEGER,
      score INTEGER NOT NULL,
      note TEXT,
      entry_date TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT '',
      sync_status TEXT NOT NULL DEFAULT 'pending'
    );

    CREATE TABLE IF NOT EXISTS local_journal_entries (
      local_id TEXT PRIMARY KEY NOT NULL,
      server_id INTEGER,
      title TEXT,
      content TEXT NOT NULL,
      mood_score INTEGER,
      entry_date TEXT NOT NULL DEFAULT '',
      progress REAL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      sync_status TEXT NOT NULL DEFAULT 'pending'
    );
  `);

  // Safe additive migrations for databases created on earlier schema versions
  await ensureColumn(db, 'local_mood_entries', 'entry_date', "TEXT NOT NULL DEFAULT ''");
  await ensureColumn(db, 'local_mood_entries', 'updated_at', "TEXT NOT NULL DEFAULT ''");
  await ensureColumn(db, 'local_journal_entries', 'mood_score', 'INTEGER');

  await db.execAsync(`
    CREATE INDEX IF NOT EXISTS idx_moods_entry_date ON local_mood_entries(entry_date);
    CREATE INDEX IF NOT EXISTS idx_moods_created_at ON local_mood_entries(created_at);
    CREATE INDEX IF NOT EXISTS idx_journals_entry_date ON local_journal_entries(entry_date);
    CREATE INDEX IF NOT EXISTS idx_journals_updated_at ON local_journal_entries(updated_at);
  `);
}

export async function initDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (dbInstance) {
    return dbInstance;
  }
  if (!initPromise) {
    initPromise = (async () => {
      try {
        const db = await SQLite.openDatabaseAsync(DB_NAME);
        await runSchemaBootstrap(db);
        dbInstance = db;
        return db;
      } catch (err) {
        // Clear cached promise so subsequent retries can succeed cleanly
        dbInstance = null;
        initPromise = null;
        const message = err instanceof Error ? err.message : String(err);
        throw new Error(`Failed to initialize local SOUL database: ${message}`);
      }
    })();
  }
  return initPromise;
}

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  return initDatabase();
}
