import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { PageContainer } from '@/components/PageContainer';
import { SoulBackground } from '@/components/SoulBackground';
import { SurfaceCard } from '@/components/SurfaceCard';
import { GROUNDING_STEPS } from '@/features/unwind/exercises';
import { useEntriesStore } from '@/store/entriesStore';
import { colors, getMoodTheme, radii, spacing, typography } from '@/theme';
import { selectionHaptic, softImpactHaptic, successHaptic } from '@/utils/haptics';

export default function GroundingScreen() {
  const activeThemeMood = useEntriesStore((state) => state.activeThemeMood);
  const theme = getMoodTheme(activeThemeMood);

  const [stepIndex, setStepIndex] = useState(0);
  const [checkedItems, setCheckedItems] = useState<number[]>([]);
  const [finished, setFinished] = useState(false);

  const step = GROUNDING_STEPS[stepIndex] ?? GROUNDING_STEPS[0];
  const allChecked = checkedItems.length >= step.count;

  const toggleItem = (idx: number) => {
    softImpactHaptic();
    setCheckedItems((prev) =>
      prev.includes(idx) ? prev.filter((item) => item !== idx) : [...prev, idx]
    );
  };

  const handleNext = () => {
    if (stepIndex + 1 >= GROUNDING_STEPS.length) {
      successHaptic();
      setFinished(true);
    } else {
      selectionHaptic();
      setStepIndex((prev) => prev + 1);
      setCheckedItems([]);
    }
  };

  const handleRestart = () => {
    selectionHaptic();
    setStepIndex(0);
    setCheckedItems([]);
    setFinished(false);
  };

  return (
    <SoulBackground moodScore={activeThemeMood}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <PageContainer>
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

        <Text style={styles.title}>5-4-3-2-1 Grounding</Text>
        <Text style={styles.subtitle}>
          Gently bring your attention out of anxious thoughts and back into your senses.
        </Text>

        {/* Progress dots */}
        <View style={styles.progressRow}>
          {GROUNDING_STEPS.map((s, idx) => {
            const done = finished || idx < stepIndex;
            const current = !finished && idx === stepIndex;
            return (
              <View
                key={s.sense}
                style={[
                  styles.progressBar,
                  {
                    backgroundColor: done || current ? theme.accent : colors.borderStrong,
                    opacity: done ? 0.55 : current ? 1 : 0.35,
                  },
                ]}
              />
            );
          })}
        </View>

        {finished ? (
          <SurfaceCard style={styles.card}>
            <View style={[styles.badgeCircle, { backgroundColor: theme.accentSoft }]}>
              <Ionicons name="checkmark" size={32} color={theme.accent} />
            </View>
            <Text style={styles.doneTitle}>Grounded in the present</Text>
            <Text style={styles.doneBody}>
              You noticed 5 sights, 4 sensations, 3 sounds, 2 scents, and 1 quiet anchor.
              Take one slow breath before moving on.
            </Text>

            <View style={styles.doneActions}>
              <Pressable
                onPress={() => router.back()}
                style={[styles.primaryButton, { backgroundColor: theme.accent }]}
              >
                <Text style={styles.primaryButtonText}>Done</Text>
              </Pressable>
              <Pressable onPress={handleRestart} style={styles.secondaryButton}>
                <Text style={styles.secondaryButtonText}>Practice again</Text>
              </Pressable>
            </View>
          </SurfaceCard>
        ) : (
          <SurfaceCard style={styles.card}>
            <View style={[styles.countBadge, { backgroundColor: theme.accentSoft }]}>
              <Text style={[styles.countNumber, { color: theme.accent }]}>
                {step.count}
              </Text>
              <Text style={[styles.countSense, { color: theme.accent }]}>
                Things you {step.sense.toLowerCase()}
              </Text>
            </View>

            <Text style={styles.promptText}>{step.prompt}</Text>
            <Text style={styles.examplesText}>{step.examples}</Text>

            {/* Tap each circle as you notice it */}
            <Text style={styles.tapHint}>Tap a circle as you notice each one</Text>
            <View style={styles.circlesRow}>
              {Array.from({ length: step.count }, (_, idx) => {
                const isChecked = checkedItems.includes(idx);
                return (
                  <Pressable
                    key={idx}
                    onPress={() => toggleItem(idx)}
                    accessibilityRole="button"
                    accessibilityLabel={`Acknowledge item ${idx + 1} of ${step.count}`}
                    style={[
                      styles.checkCircle,
                      isChecked
                        ? { backgroundColor: theme.accent, borderColor: theme.accent }
                        : { backgroundColor: colors.background, borderColor: colors.borderStrong },
                    ]}
                  >
                    {isChecked ? (
                      <Ionicons name="checkmark" size={20} color="#FFFFFF" />
                    ) : (
                      <Text style={styles.circleIndex}>{idx + 1}</Text>
                    )}
                  </Pressable>
                );
              })}
            </View>

            <Pressable
              onPress={handleNext}
              style={({ pressed }) => [
                styles.primaryButton,
                {
                  backgroundColor: theme.accent,
                  opacity: allChecked ? (pressed ? 0.9 : 1) : 0.72,
                },
              ]}
            >
              <Text style={styles.primaryButtonText}>
                {stepIndex + 1 === GROUNDING_STEPS.length
                  ? 'Finish grounding'
                  : `Continue to ${GROUNDING_STEPS[stepIndex + 1].count} ${GROUNDING_STEPS[stepIndex + 1].sense}`}
              </Text>
            </Pressable>
          </SurfaceCard>
        )}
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
  progressRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: spacing.lg,
    marginBottom: spacing.lg,
  },
  progressBar: {
    flex: 1,
    height: 6,
    borderRadius: radii.full,
  },
  card: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  countBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.full,
  },
  countNumber: {
    fontSize: 18,
    fontWeight: '700',
  },
  countSense: {
    ...typography.caption,
    fontWeight: '700',
  },
  promptText: {
    ...typography.title,
    color: colors.ink,
    textAlign: 'center',
    marginTop: spacing.md,
  },
  examplesText: {
    ...typography.body,
    color: colors.inkMuted,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  tapHint: {
    ...typography.caption,
    color: colors.inkSubtle,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  circlesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  checkCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleIndex: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.inkMuted,
  },
  primaryButton: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: radii.full,
    alignItems: 'center',
  },
  primaryButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  badgeCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneTitle: {
    ...typography.title,
    color: colors.ink,
    marginTop: spacing.md,
    textAlign: 'center',
  },
  doneBody: {
    ...typography.body,
    color: colors.inkMuted,
    textAlign: 'center',
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  doneActions: {
    width: '100%',
    gap: spacing.sm,
  },
  secondaryButton: {
    width: '100%',
    paddingVertical: 13,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
  },
  secondaryButtonText: {
    ...typography.caption,
    color: colors.ink,
    fontWeight: '600',
  },
});
