import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { PageContainer } from '@/components/PageContainer';
import { SoulBackground } from '@/components/SoulBackground';
import { SurfaceCard } from '@/components/SurfaceCard';
import {
  BOX_BREATH_PHASES,
  GUIDED_BREATH_PHASES,
} from '@/features/unwind/exercises';
import { useEntriesStore } from '@/store/entriesStore';
import { colors, getMoodTheme, radii, spacing, typography } from '@/theme';
import { selectionHaptic, softImpactHaptic, successHaptic } from '@/utils/haptics';

type BreathMode = 'guided' | 'box';
const DURATION_OPTIONS = [2, 3, 5] as const;

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function BreathingScreen() {
  const params = useLocalSearchParams<{ mode?: string }>();
  const initialMode: BreathMode = params.mode === 'box' ? 'box' : 'guided';

  const activeThemeMood = useEntriesStore((state) => state.activeThemeMood);
  const theme = getMoodTheme(activeThemeMood);

  const [mode, setMode] = useState<BreathMode>(initialMode);
  const [durationMin, setDurationMin] = useState<number>(initialMode === 'box' ? 2 : 3);
  const [remainingSec, setRemainingSec] = useState<number>((initialMode === 'box' ? 2 : 3) * 60);
  const [isPlaying, setIsPlaying] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [phaseElapsed, setPhaseElapsed] = useState(0);

  const phases = useMemo(
    () => (mode === 'box' ? BOX_BREATH_PHASES : GUIDED_BREATH_PHASES),
    [mode]
  );
  const currentPhase = phases[phaseIndex] ?? phases[0];

  const orbScale = useSharedValue(1);

  // Sync Reanimated breathing orb with active phase
  useEffect(() => {
    if (!isPlaying) {
      orbScale.value = withTiming(1, { duration: 450 });
      return;
    }
    orbScale.value = withTiming(currentPhase.targetScale, {
      duration: currentPhase.seconds * 1000,
      easing: Easing.inOut(Easing.sin),
    });
  }, [isPlaying, phaseIndex, currentPhase, orbScale]);

  // 1-second session & phase ticker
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

      setPhaseElapsed((prevElapsed) => {
        const nextElapsed = prevElapsed + 1;
        if (nextElapsed >= currentPhase.seconds) {
          setPhaseIndex((prevIdx) => (prevIdx + 1) % phases.length);
          softImpactHaptic();
          return 0;
        }
        return nextElapsed;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isPlaying, currentPhase.seconds, phases.length]);

  const orbAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: orbScale.value }],
  }));

  const outerRingStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 0.92 + (orbScale.value - 0.86) * 0.55 }],
  }));

  const switchMode = (nextMode: BreathMode) => {
    selectionHaptic();
    const defaultMin = nextMode === 'box' ? 2 : 3;
    setMode(nextMode);
    setDurationMin(defaultMin);
    setRemainingSec(defaultMin * 60);
    setIsPlaying(false);
    setCompleted(false);
    setPhaseIndex(0);
    setPhaseElapsed(0);
  };

  const selectDuration = (minutes: number) => {
    selectionHaptic();
    setDurationMin(minutes);
    setRemainingSec(minutes * 60);
    setIsPlaying(false);
    setCompleted(false);
    setPhaseIndex(0);
    setPhaseElapsed(0);
  };

  const togglePlay = () => {
    selectionHaptic();
    if (remainingSec === 0) {
      setRemainingSec(durationMin * 60);
      setPhaseIndex(0);
      setPhaseElapsed(0);
      setCompleted(false);
    }
    setIsPlaying((prev) => !prev);
  };

  const handleReset = () => {
    selectionHaptic();
    setIsPlaying(false);
    setCompleted(false);
    setRemainingSec(durationMin * 60);
    setPhaseIndex(0);
    setPhaseElapsed(0);
  };

  const phaseSecondsLeft = Math.max(1, currentPhase.seconds - phaseElapsed);

  return (
    <SoulBackground moodScore={activeThemeMood}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <PageContainer>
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

        <Text style={styles.title}>
          {mode === 'box' ? 'Box Breathing' : 'Guided Breathing'}
        </Text>
        <Text style={styles.subtitle}>
          {mode === 'box'
            ? 'Steady 4-4-4-4 rhythm to calm a racing nervous system.'
            : 'Gentle 4-4-6 pattern with a longer exhale to release tension.'}
        </Text>

        {/* Mode toggle */}
        <View style={styles.segmentRow}>
          <Pressable
            onPress={() => switchMode('guided')}
            style={[
              styles.segmentPill,
              mode === 'guided' && { backgroundColor: theme.accentSoft, borderColor: theme.accent },
            ]}
          >
            <Text
              style={[
                styles.segmentText,
                mode === 'guided' && { color: theme.accent, fontWeight: '700' },
              ]}
            >
              Guided (4-4-6)
            </Text>
          </Pressable>
          <Pressable
            onPress={() => switchMode('box')}
            style={[
              styles.segmentPill,
              mode === 'box' && { backgroundColor: theme.accentSoft, borderColor: theme.accent },
            ]}
          >
            <Text
              style={[
                styles.segmentText,
                mode === 'box' && { color: theme.accent, fontWeight: '700' },
              ]}
            >
              Box (4-4-4-4)
            </Text>
          </Pressable>
        </View>

        {/* Animated Breathing Orb */}
        <View style={styles.orbStage}>
          <Animated.View
            style={[
              styles.outerRing,
              { backgroundColor: theme.auraColor },
              outerRingStyle,
            ]}
          />
          <Animated.View
            style={[
              styles.innerOrb,
              { backgroundColor: theme.characterFill, borderColor: theme.accent },
              orbAnimatedStyle,
            ]}
          >
            <Text style={styles.phaseLabel}>
              {completed ? 'Complete' : isPlaying ? currentPhase.label : 'Ready'}
            </Text>
            <Text style={styles.phaseCounter}>
              {completed
                ? 'Well done'
                : isPlaying
                  ? `${phaseSecondsLeft}s`
                  : formatTimer(remainingSec)}
            </Text>
          </Animated.View>
        </View>

        <Text style={styles.cueText}>
          {completed
            ? 'Take a quiet second to notice how your shoulders feel now.'
            : isPlaying
              ? currentPhase.cue
              : 'Press Start when you are settled and comfortable.'}
        </Text>

        {/* Phase progress pills */}
        <View style={styles.phaseStrip}>
          {phases.map((p, idx) => {
            const active = isPlaying && idx === phaseIndex;
            return (
              <View
                key={`${p.label}-${idx}`}
                style={[
                  styles.phaseChip,
                  active && { backgroundColor: theme.accentSoft, borderColor: theme.accent },
                ]}
              >
                <Text
                  style={[
                    styles.phaseChipText,
                    active && { color: theme.accent, fontWeight: '700' },
                  ]}
                >
                  {p.label} · {p.seconds}s
                </Text>
              </View>
            );
          })}
        </View>

        {/* Timer & Controls Card */}
        <SurfaceCard style={styles.controlsCard}>
          <View style={styles.timerRow}>
            <Text style={styles.timerCaption}>Session remaining</Text>
            <Text style={styles.timerValue}>{formatTimer(remainingSec)}</Text>
          </View>

          <View style={styles.durationRow}>
            {DURATION_OPTIONS.map((mins) => {
              const selected = durationMin === mins;
              return (
                <Pressable
                  key={mins}
                  onPress={() => selectDuration(mins)}
                  style={[
                    styles.durationChip,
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
                {isPlaying ? 'Pause' : completed ? 'Breathe again' : 'Start'}
              </Text>
            </Pressable>

            <Pressable
              onPress={handleReset}
              style={styles.resetButton}
              accessibilityLabel="Reset breathing timer"
            >
              <Ionicons name="refresh" size={20} color={colors.inkMuted} />
            </Pressable>
          </View>
        </SurfaceCard>
        </PageContainer>
      </ScrollView>
    </SoulBackground>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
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
  segmentRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginTop: spacing.md,
  },
  segmentPill: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: radii.full,
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  segmentText: {
    ...typography.caption,
    color: colors.inkMuted,
  },
  orbStage: {
    height: 250,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
  },
  outerRing: {
    position: 'absolute',
    width: 214,
    height: 214,
    borderRadius: 107,
  },
  innerOrb: {
    width: 156,
    height: 156,
    borderRadius: 78,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  phaseLabel: {
    ...typography.title,
    color: colors.ink,
  },
  phaseCounter: {
    ...typography.subtitle,
    color: colors.inkMuted,
    marginTop: 4,
  },
  cueText: {
    ...typography.body,
    color: colors.inkMuted,
    textAlign: 'center',
    paddingHorizontal: spacing.md,
    minHeight: 44,
  },
  phaseStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.xs,
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
  },
  phaseChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  phaseChipText: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.inkMuted,
  },
  controlsCard: {
    gap: spacing.md,
  },
  timerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  timerCaption: {
    ...typography.caption,
    color: colors.inkMuted,
  },
  timerValue: {
    ...typography.title,
    color: colors.ink,
  },
  durationRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  durationChip: {
    flex: 1,
    paddingVertical: 9,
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
});
