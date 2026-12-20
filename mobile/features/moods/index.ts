export const MOOD_SCALE = [
  { score: 1, label: 'Angry' },
  { score: 2, label: 'Sad' },
  { score: 3, label: 'Neutral' },
  { score: 4, label: 'Happy' },
  { score: 5, label: 'Very Happy' },
] as const;

export type MoodScore = (typeof MOOD_SCALE)[number]['score'];
