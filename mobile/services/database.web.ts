// Web storage bootstrap (native iOS/Android uses services/database.ts with expo-sqlite).

export async function initDatabase(): Promise<void> {
  if (typeof window === 'undefined' || !window.localStorage) {
    throw new Error('Browser localStorage is unavailable in this environment.');
  }
}

export async function getDatabase(): Promise<void> {
  return initDatabase();
}
