import type { MoodScore } from '@/types/entries';

export type UnwindExerciseId =
  | 'guided-breathing'
  | 'box-breathing'
  | 'grounding'
  | 'bubbles'
  | 'meditation';

export interface UnwindExercise {
  id: UnwindExerciseId;
  title: string;
  subtitle: string;
  durationLabel: string;
  icon: 'leaf-outline' | 'square-outline' | 'hand-left-outline' | 'ellipse-outline' | 'moon-outline';
  route:
    | '/unwind/breathing'
    | '/unwind/grounding'
    | '/unwind/bubbles'
    | '/unwind/meditation';
  params?: Record<string, string>;
  accent: string;
  accentSoft: string;
}

export interface BreathPhase {
  label: string;
  cue: string;
  seconds: number;
  targetScale: number;
}

export const GUIDED_BREATH_PHASES: BreathPhase[] = [
  { label: 'Inhale', cue: 'Breathe in gently through your nose', seconds: 4, targetScale: 1.24 },
  { label: 'Hold', cue: 'Rest softly at the top of your breath', seconds: 4, targetScale: 1.24 },
  { label: 'Exhale', cue: 'Release slowly through your mouth', seconds: 6, targetScale: 0.86 },
];

export const BOX_BREATH_PHASES: BreathPhase[] = [
  { label: 'Inhale', cue: 'Draw air in steadily for 4 seconds', seconds: 4, targetScale: 1.24 },
  { label: 'Hold', cue: 'Pause with full, soft lungs', seconds: 4, targetScale: 1.24 },
  { label: 'Exhale', cue: 'Let the breath flow out evenly', seconds: 4, targetScale: 0.86 },
  { label: 'Hold', cue: 'Rest quietly before the next breath', seconds: 4, targetScale: 0.86 },
];

export const AMBIENT_SOUNDS = [
  { id: 'rain', label: 'Soft Rain', description: 'Gentle rainfall ambiance' },
  { id: 'ocean', label: 'Ocean Waves', description: 'Slow coastal tide rhythm' },
  { id: 'forest', label: 'Forest Wind', description: 'Quiet leaves and breeze' },
  { id: 'bowl', label: 'Warm Drone', description: 'Soft meditative hum' },
  { id: 'silence', label: 'Silence', description: 'Pure quiet focus' },
] as const;

export type AmbientSoundId = (typeof AMBIENT_SOUNDS)[number]['id'];

export const GROUNDING_STEPS = [
  {
    count: 5,
    sense: 'See',
    prompt: 'Notice five things around you right now.',
    examples: 'Light on a wall, a texture, a colour, a shape nearby.',
  },
  {
    count: 4,
    sense: 'Feel',
    prompt: 'Notice four physical sensations you can feel.',
    examples: 'Your feet on the floor, fabric on skin, air temperature.',
  },
  {
    count: 3,
    sense: 'Hear',
    prompt: 'Listen for three distinct sounds.',
    examples: 'Distant hum, birds, wind, your own breathing.',
  },
  {
    count: 2,
    sense: 'Smell',
    prompt: 'Notice two scents in the air around you.',
    examples: 'Fresh air, coffee, soap, paper, or neutral stillness.',
  },
  {
    count: 1,
    sense: 'Taste',
    prompt: 'Notice one taste or take one slow sip of water.',
    examples: 'A quiet pause to anchor yourself fully in this moment.',
  },
] as const;

export const UNWIND_EXERCISES: UnwindExercise[] = [
  {
    id: 'guided-breathing',
    title: 'Guided Breathing',
    subtitle: '4-4-6 inhale, hold & slow exhale cycle',
    durationLabel: '2–5 min',
    icon: 'leaf-outline',
    route: '/unwind/breathing',
    params: { mode: 'guided' },
    accent: '#4F7D63',
    accentSoft: '#E5F1E9',
  },
  {
    id: 'box-breathing',
    title: 'Box Breathing',
    subtitle: 'Steady 4-4-4-4 rhythm to settle tension',
    durationLabel: '2 min',
    icon: 'square-outline',
    route: '/unwind/breathing',
    params: { mode: 'box' },
    accent: '#5E7593',
    accentSoft: '#E6EDF5',
  },
  {
    id: 'grounding',
    title: '5-4-3-2-1 Grounding',
    subtitle: 'Gentle sensory reset to return to the present',
    durationLabel: '3 min',
    icon: 'hand-left-outline',
    route: '/unwind/grounding',
    accent: '#9A7B56',
    accentSoft: '#F3EBDD',
  },
  {
    id: 'bubbles',
    title: 'Bubble Popping',
    subtitle: 'Tactile sensory release at your own pace',
    durationLabel: 'Unlimited',
    icon: 'ellipse-outline',
    route: '/unwind/bubbles',
    accent: '#B85C4F',
    accentSoft: '#F5E4E0',
  },
  {
    id: 'meditation',
    title: 'Guided Meditation',
    subtitle: 'Quiet breathing timer with ambient soundscapes',
    durationLabel: '5–15 min',
    icon: 'moon-outline',
    route: '/unwind/meditation',
    accent: '#C97B36',
    accentSoft: '#FBEEDB',
  },
];

export const UPCOMING_EXERCISES = [
  {
    title: 'Zen Garden',
    subtitle: 'Slow sand-raking patterns for calm focus',
    durationLabel: 'Coming soon',
  },
  {
    title: 'Colour Therapy Drawing',
    subtitle: 'Freeform soothing colour canvas',
    durationLabel: 'Coming soon',
  },
] as const;

export function getRecommendedExerciseForMood(score: MoodScore): UnwindExercise {
  switch (score) {
    case 1:
      return UNWIND_EXERCISES[1]; // Box Breathing for Overwhelmed
    case 2:
      return UNWIND_EXERCISES[2]; // 5-4-3-2-1 Grounding for Low
    case 3:
      return UNWIND_EXERCISES[0]; // Guided Breathing for Steady
    case 4:
      return UNWIND_EXERCISES[4]; // Guided Meditation for Calm
    case 5:
      return UNWIND_EXERCISES[4]; // Guided Meditation for Radiant
  }
}
