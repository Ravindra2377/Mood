import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { SoulBackground } from '@/components/SoulBackground';
import { SurfaceCard } from '@/components/SurfaceCard';
import { AMBIENT_SOUNDS, type AmbientSoundId } from '@/features/unwind/exercises';
import { useEntriesStore } from '@/store/entriesStore';
import { colors, getMoodTheme, radii, spacing, typography } from '@/theme';
import { selectionHaptic, successHaptic } from '@/utils/haptics';

const MEDITATION_DURATIONS = [5, 10, 15] as const;

const MINDFUL_CUES = [
  'Let your shoulders drop slightly away from your ears.',
  'Notice the natural rhythm of your breath without forcing it.',
  'When thoughts drift in, acknowledge them gently and return to the breath.',
  'Soften your jaw and rest your hands comfortably.',
  'There is nowhere you need to rush in the next few minutes.',
];

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function MeditationScreen() {
  const activeThemeMood = useEntriesStore((state) => state.activeThemeMood);
  const theme = getMoodTheme(activeThemeMood);

  const [durationMin, setDurationMin] = useState<number>(5);
  const [remainingSec, setRemainingSec] = useState<number>(5 * 60);
  const [selectedSound, setSelectedSound] = useState<AmbientSoundId>('rain');
  const [isPlaying, setIsPlaying] = useState(false);
  const [completed, setCompleted] = useState(false);

  const pulse = useSharedValue(0);

  useEffect(() => {
    if (!isPlaying) {
      pulse.value = withTiming(0, { duration: 600 });
      return;
    }
    pulse.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 4000, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 4000, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );
  }, [isPlaying, pulse]);

  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          setIsPlaying(false);
          setCompleted(true);
          successHaptic();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isPlaying]);

  const haloStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 0.94 + 0.16 * pulse.value }],
    opacity: 0.55 + 0.35 * pulse.value,
  }));

  const coreStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 0.96 + 0.08 * pulse.value }],
  }));

  const elapsed = durationMin * 60 - remainingSec;
  const cueIndex = Math.floor(elapsed / 30) % MINDFUL_CUES.length;
  const activeSoundObj =
    AMBIENT_SOUNDS.find((s) => s.id === selectedSound) ?? AMBIENT_SOUNDS[0];

  const selectDuration = (mins: number) => {
    selectionHaptic();
    setDurationMin(mins);
    setRemainingSec(mins * 60);
    setIsPlaying(false);
    setCompleted(false);
  };

  const togglePlay = () => {
    selectionHaptic();
    if (remainingSec === 0) {
      setRemainingSec(durationMin * 60);
      setCompleted(false);
    }
    setIsPlaying((prev) => !prev);
  };

  const handleReset = () => {
    selectionHaptic();
    setIsPlaying(false);
    setCompleted(false);
    setRemainingSec(durationMin * 60);
  };

  return (
    <SoulBackground moodScore={activeThemeMood}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Top bar */}
        <View style={styles.topBar}>
          <Pressable
            onPress={() => router.back()}
            hitSlop={10}
            style={styles.backButton}
            accessibilityLabel="Back"
          >
            <Ionicons name="arrow-back" size={20} color={colors.ink} />
          </Pressable>
          <Text style={styles.topLabel}>Unwind</Text>
          <View style={styles.topSpacer} />
        </View>

        <Text style={styles.title}>Guided Meditation</Text>
        <Text style={styles.subtitle}>
          A quiet breathing space inspired by SOUL’s original 5-minute timer.
        </Text>

        {/* Animated Breathing Halo */}
        <View style={styles.stage}>
          <Animated.View
            style={[styles.haloRing, { backgroundColor: theme.auraColor }, haloStyle]}
          />
          <Animated.View
            style={[
              styles.coreCircle,
              { backgroundColor: theme.characterFill, borderColor: theme.accent },
              coreStyle,
            ]}
          >
            <Ionicons name="moon-outline" size={24} color={theme.accent} />
            <Text style={styles.bigTimer}>{formatTimer(remainingSec)}</Text>
            <Text style={styles.soundCaption}>{activeSoundObj.label}</Text>
          </Animated.View>
        </View>

        <Text style={styles.cueText}>
          {completed
            ? 'Session complete. Carry this calm slowly back into your day.'
            : MINDFUL_CUES[cueIndex]}
        </Text>

        {/* Duration & Play Controls */}
        <SurfaceCard style={styles.card}>
          <Text style={styles.sectionLabel}>Session length</Text>
          <View style={styles.durationRow}>
            {MEDITATION_DURATIONS.map((mins) => {
              const selected = durationMin === mins;
              return (
                <Pressable
                  key={mins}
                  onPress={() => selectDuration(mins)}
                  style={[
                    styles.durationPill,
                    selected && {
                      backgroundColor: theme.accentSoft,
                      borderColor: theme.accent,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.durationText,
                      selected && { color: theme.accent, fontWeight: '700' },
                    ]}
                  >
                    {mins} min
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.actionRow}>
            <Pressable
              onPress={togglePlay}
              style={({ pressed }) => [
                styles.primaryButton,
                { backgroundColor: theme.accent },
                pressed && { opacity: 0.9 },
              ]}
            >
              <Ionicons
                name={isPlaying ? 'pause' : 'play'}
                size={18}
                color="#FFFFFF"
              />
              <Text style={styles.primaryButtonText}>
                {isPlaying ? 'Pause' : completed ? 'Restart session' : 'Begin meditation'}
              </Text>
            </Pressable>
            <Pressable
              onPress={handleReset}
              style={styles.resetButton}
              accessibilityLabel="Reset meditation timer"
            >
              <Ionicons name="refresh" size={20} color={colors.inkMuted} />
            </Pressable>
          </View>
        </SurfaceCard>

        {/* Ambient Sound Selector UI */}
        <SurfaceCard style={styles.card}>
          <View style={styles.soundHeader}>
            <Ionicons name="musical-notes-outline" size={18} color={colors.ink} />
            <Text style={styles.sectionLabel}>Ambient soundscape</Text>
          </View>
          <View style={styles.soundList}>
            {AMBIENT_SOUNDS.map((sound) => {
              const selected = sound.id === selectedSound;
              return (
                <Pressable
                  key={sound.id}
                  onPress={() => {
                    selectionHaptic();
                    setSelectedSound(sound.id);
                  }}
                  style={[
                    styles.soundRow,
                    selected && {
                      backgroundColor: theme.accentSoft,
                      borderColor: theme.accent,
                    },
                  ]}
                >
                  <View>
                    <Text
                      style={[
                        styles.soundName,
                        selected && { color: theme.accent, fontWeight: '700' },
                      ]}
                    >
                      {sound.label}
                    </Text>
                    <Text style={styles.soundDesc}>{sound.description}</Text>
                  </View>
                  {selected ? (
                    <Ionicons name="checkmark-circle" size={20} color={theme.accent} />
                  ) : (
                    <Ionicons name="ellipse-outline" size={18} color={colors.inkSubtle} />
                  )}
                </Pressable>
              );
            })}
          </View>
          <Text style={styles.audioNote}>
            Visual breathing guidance runs offline now; bundled ambient audio tracks will
            connect here once sound assets are added.
          </Text>
        </SurfaceCard>
      </ScrollView>
    </SoulBackground>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topLabel: {
    ...typography.overline,
    color: colors.inkMuted,
  },
  topSpacer: {
    width: 38,
  },
  title: {
    ...typography.hero,
    color: colors.ink,
  },
  subtitle: {
    ...typography.body,
    color: colors.inkMuted,
    marginTop: spacing.xxs,
  },
  stage: {
    height: 236,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
  },
  haloRing: {
    position: 'absolute',
    width: 214,
    height: 214,
    borderRadius: 107,
  },
  coreCircle: {
    width: 162,
    height: 162,
    borderRadius: 81,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  bigTimer: {
    fontSize: 30,
    fontWeight: '700',
    color: colors.ink,
    letterSpacing: -0.5,
  },
  soundCaption: {
    ...typography.caption,
    color: colors.inkMuted,
  },
  cueText: {
    ...typography.body,
    color: colors.inkMuted,
    textAlign: 'center',
    paddingHorizontal: spacing.md,
    marginBottom: spacing.lg,
    minHeight: 44,
  },
  card: {
    marginBottom: spacing.md,
  },
  sectionLabel: {
    ...typography.subtitle,
    color: colors.ink,
    fontWeight: '600',
  },
  durationRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  durationPill: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: radii.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  durationText: {
    ...typography.caption,
    color: colors.inkMuted,
  },
  actionRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
  },
  primaryButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: radii.full,
  },
  primaryButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  resetButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  soundHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  soundList: {
    gap: spacing.xs,
  },
  soundRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  soundName: {
    ...typography.caption,
    fontSize: 14,
    color: colors.ink,
  },
  soundDesc: {
    fontSize: 12,
    color: colors.inkSubtle,
    marginTop: 2,
  },
  audioNote: {
    ...typography.caption,
    color: colors.inkSubtle,
    marginTop: spacing.sm,
  },
});
