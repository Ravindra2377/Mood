import type { MoodScore } from '@/types/entries';

export const fonts = {
  headingRegular: 'Fraunces_500Medium',
  headingSemiBold: 'Fraunces_600SemiBold',
  headingBold: 'Fraunces_700Bold',
  headingItalic: 'Fraunces_400Regular_Italic',
  bodyRegular: 'PlusJakartaSans_400Regular',
  bodyMedium: 'PlusJakartaSans_500Medium',
  bodySemiBold: 'PlusJakartaSans_600SemiBold',
  bodyBold: 'PlusJakartaSans_700Bold',
} as const;

export const palette = {
  background: '#F8F7F2',
  primaryGreen: '#357A60',
  lavender: '#DCD6F7',
  peach: '#F7D1BE',
  softYellow: '#F8E5A6',
  text: '#252922',
} as const;

export const colors = {
  background: palette.background,
  surface: '#FFFFFF',
  surfaceWarm: '#FDFCF8',
  surfaceMuted: '#EFECE3',
  ink: palette.text,
  inkMuted: '#63685F',
  inkSubtle: '#93988E',
  border: 'rgba(37, 41, 34, 0.08)',
  borderStrong: 'rgba(37, 41, 34, 0.16)',
  primary: palette.primaryGreen,
  primarySoft: '#E3F0EA',
  lavender: palette.lavender,
  peach: palette.peach,
  softYellow: palette.softYellow,
  text: palette.text,
  textMuted: '#63685F',
  success: palette.primaryGreen,
  warning: '#B88224',
  danger: '#C4634C',
} as const;

export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 44,
} as const;

export const radii = {
  sm: 14,
  md: 24,
  lg: 28,
  xl: 32,
  full: 9999,
} as const;

export const typography = {
  hero: {
    fontFamily: fonts.headingSemiBold,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.6,
  },
  title: {
    fontFamily: fonts.headingSemiBold,
    fontSize: 23,
    lineHeight: 29,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 16,
    lineHeight: 22,
  },
  body: {
    fontFamily: fonts.bodyRegular,
    fontSize: 15,
    lineHeight: 23,
  },
  caption: {
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
    lineHeight: 18,
  },
  overline: {
    fontFamily: fonts.bodyBold,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 1.2,
    textTransform: 'uppercase' as const,
  },
} as const;

export const shadows = {
  soft: {
    shadowColor: '#252922',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.06,
    shadowRadius: 24,
    elevation: 3,
  },
  subtle: {
    shadowColor: '#252922',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 12,
    elevation: 1,
  },
} as const;

export interface MoodTheme {
  score: MoodScore;
  label: string;
  shortLabel: string;
  tagline: string;
  whisper: string;
  accent: string;
  accentSoft: string;
  coverTint: string;
  characterFill: string;
  characterShade: string;
  cheekColor: string;
  auraColor: string;
  orbSecondary: string;
  gradient: readonly [string, string, string];
}

export const MOOD_THEMES: Record<MoodScore, MoodTheme> = {
  1: {
    score: 1,
    label: 'Overwhelmed',
    shortLabel: 'Rough',
    tagline: 'Heavy moments deserve gentleness and breathing room.',
    whisper: 'You do not have to carry everything at once.',
    accent: '#C4634C',
    accentSoft: '#FBE8DF',
    coverTint: '#F7D1BE',
    characterFill: '#F7D1BE',
    characterShade: '#E8B59B',
    cheekColor: '#DC8B72',
    auraColor: 'rgba(247, 209, 190, 0.55)',
    orbSecondary: 'rgba(220, 214, 247, 0.35)',
    gradient: ['#FCE7DC', '#FAF1EC', '#F8F7F2'],
  },
  2: {
    score: 2,
    label: 'Low',
    shortLabel: 'Low',
    tagline: 'Quiet, softer energy — move gently today.',
    whisper: 'Slow days are still meaningful days.',
    accent: '#675B9E',
    accentSoft: '#ECE9FA',
    coverTint: '#DCD6F7',
    characterFill: '#DCD6F7',
    characterShade: '#C4BBE8',
    cheekColor: '#B5A8DF',
    auraColor: 'rgba(220, 214, 247, 0.6)',
    orbSecondary: 'rgba(247, 209, 190, 0.28)',
    gradient: ['#EAE6FA', '#F3F1FC', '#F8F7F2'],
  },
  3: {
    score: 3,
    label: 'Steady',
    shortLabel: 'Steady',
    tagline: 'Grounded and present, right in the calm middle.',
    whisper: 'Balance is a quiet kind of strength.',
    accent: '#8C7046',
    accentSoft: '#F4EDDF',
    coverTint: '#EFE4CE',
    characterFill: '#EFE1C4',
    characterShade: '#DEC9A0',
    cheekColor: '#D6AE89',
    auraColor: 'rgba(248, 229, 166, 0.45)',
    orbSecondary: 'rgba(247, 209, 190, 0.3)',
    gradient: ['#F5EEDD', '#F8F4EA', '#F8F7F2'],
  },
  4: {
    score: 4,
    label: 'Calm',
    shortLabel: 'Calm',
    tagline: 'A clear, unhurried mind with room to breathe.',
    whisper: 'Let this stillness linger a little longer.',
    accent: '#357A60',
    accentSoft: '#E2F1EA',
    coverTint: '#CBE6D8',
    characterFill: '#C5E3D4',
    characterShade: '#A2CEB8',
    cheekColor: '#91C0A9',
    auraColor: 'rgba(53, 122, 96, 0.16)',
    orbSecondary: 'rgba(248, 229, 166, 0.34)',
    gradient: ['#E2F0E9', '#EFF6F1', '#F8F7F2'],
  },
  5: {
    score: 5,
    label: 'Radiant',
    shortLabel: 'Radiant',
    tagline: 'Warm, sunlit, and deeply alive today.',
    whisper: 'Savour what feels bright right now.',
    accent: '#B88224',
    accentSoft: '#FDF3D3',
    coverTint: '#F8E5A6',
    characterFill: '#F8E5A6',
    characterShade: '#ECD17B',
    cheekColor: '#E9AA78',
    auraColor: 'rgba(248, 229, 166, 0.65)',
    orbSecondary: 'rgba(247, 209, 190, 0.4)',
    gradient: ['#FBF0CB', '#FDF7E5', '#F8F7F2'],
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
  return MOOD_THEMES[score] ?? MOOD_THEMES[4];
}
