import type { MoodScore } from '@/types/entries';

export const colors = {
  background: '#FAF6F0',
  surface: '#FFFDFA',
  surfaceMuted: '#F3EDE4',
  ink: '#241D18',
  inkMuted: '#75685E',
  inkSubtle: '#A4988E',
  border: 'rgba(60, 44, 34, 0.09)',
  borderStrong: 'rgba(60, 44, 34, 0.16)',
  // Keep legacy aliases so existing references remain compatible
  primary: '#4F7D63',
  primarySoft: '#EBF3EC',
  text: '#241D18',
  textMuted: '#75685E',
  success: '#4F7D63',
  warning: '#C97B36',
  danger: '#B85C4F',
} as const;

export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 40,
} as const;

export const radii = {
  sm: 10,
  md: 16,
  lg: 24,
  xl: 32,
  full: 9999,
} as const;

export const typography = {
  hero: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '700' as const,
    letterSpacing: -0.6,
  },
  title: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '600' as const,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 23,
    fontWeight: '500' as const,
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '400' as const,
  },
  caption: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500' as const,
  },
  overline: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '600' as const,
    letterSpacing: 1.1,
    textTransform: 'uppercase' as const,
  },
} as const;

export const shadows = {
  soft: {
    shadowColor: '#2B2018',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 20,
    elevation: 3,
  },
  subtle: {
    shadowColor: '#2B2018',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 1,
  },
} as const;

export interface MoodTheme {
  score: MoodScore;
  label: string;
  shortLabel: string;
  tagline: string;
  accent: string;
  accentSoft: string;
  characterFill: string;
  characterShade: string;
  cheekColor: string;
  auraColor: string;
  gradient: readonly [string, string, string];
}

export const MOOD_THEMES: Record<MoodScore, MoodTheme> = {
  1: {
    score: 1,
    label: 'Overwhelmed',
    shortLabel: 'Rough',
    tagline: 'Heavy moments deserve gentleness and space.',
    accent: '#B85C4F',
    accentSoft: '#F5E4E0',
    characterFill: '#E6B2A6',
    characterShade: '#D79586',
    cheekColor: '#CD796C',
    auraColor: 'rgba(184, 92, 79, 0.14)',
    gradient: ['#F6E6E1', '#FAF2EE', '#FAF6F0'],
  },
  2: {
    score: 2,
    label: 'Low',
    shortLabel: 'Low',
    tagline: 'Quiet energy — take today one slow breath at a time.',
    accent: '#5E7593',
    accentSoft: '#E6EDF5',
    characterFill: '#BDD0E4',
    characterShade: '#A2BAD4',
    cheekColor: '#98AFC9',
    auraColor: 'rgba(94, 117, 147, 0.14)',
    gradient: ['#E7EEF6', '#F3F6FA', '#FAF6F0'],
  },
  3: {
    score: 3,
    label: 'Steady',
    shortLabel: 'Steady',
    tagline: 'Grounded and present, right in the middle.',
    accent: '#9A7B56',
    accentSoft: '#F3EBDD',
    characterFill: '#E5D3B8',
    characterShade: '#D4BC9A',
    cheekColor: '#CFA986',
    auraColor: 'rgba(154, 123, 86, 0.14)',
    gradient: ['#F5EDE1', '#FAF5EC', '#FAF6F0'],
  },
  4: {
    score: 4,
    label: 'Calm',
    shortLabel: 'Calm',
    tagline: 'A warm, clear mind with room to breathe.',
    accent: '#4F7D63',
    accentSoft: '#E5F1E9',
    characterFill: '#BBD9C6',
    characterShade: '#A0C6AE',
    cheekColor: '#8FB99E',
    auraColor: 'rgba(79, 125, 99, 0.14)',
    gradient: ['#E8F2EB', '#F3F8F4', '#FAF6F0'],
  },
  5: {
    score: 5,
    label: 'Radiant',
    shortLabel: 'Radiant',
    tagline: 'Light, grateful, and deeply alive today.',
    accent: '#C97B36',
    accentSoft: '#FBEEDB',
    characterFill: '#F4CE9B',
    characterShade: '#E8B87A',
    cheekColor: '#E49B6B',
    auraColor: 'rgba(201, 123, 54, 0.16)',
    gradient: ['#FBEED9', '#FDF6EA', '#FAF6F0'],
  },
};

export const MOOD_LIST: MoodTheme[] = [
  MOOD_THEMES[1],
  MOOD_THEMES[2],
  MOOD_THEMES[3],
  MOOD_THEMES[4],
  MOOD_THEMES[5],
];

export function getMoodTheme(score: MoodScore): MoodTheme {
  return MOOD_THEMES[score] ?? MOOD_THEMES[3];
}
