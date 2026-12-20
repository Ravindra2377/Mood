export interface HealthResponse {
  status: string;
  db: boolean;
  redis: boolean;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  refresh_token?: string;
}

export interface MoodEntry {
  id: number;
  user_id: number;
  score: number;
  note?: string | null;
  created_at: string;
}

export interface MoodCreateInput {
  score: number;
  note?: string;
}

export interface JournalEntry {
  id: number;
  user_id: number;
  title?: string | null;
  content: string;
  entry_date?: string | null;
  progress?: number | null;
  created_at: string;
}

export interface JournalCreateInput {
  title?: string;
  content: string;
  entry_date?: string;
  progress?: number;
}

export interface MoodAnalyticsSummary {
  average_mood: number | null;
  entries_count: number;
  most_common_symptoms: string[];
}

export interface DailyMoodPoint {
  day: string;
  average: number | null;
  count: number;
}
