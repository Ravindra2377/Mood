import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SoulBackground } from '@/components/SoulBackground';
import { SurfaceCard } from '@/components/SurfaceCard';
import {
  getRecommendedExerciseForMood,
  UNWIND_EXERCISES,
  UPCOMING_EXERCISES,
  type UnwindExercise,
} from '@/features/unwind/exercises';
import { useEntriesStore } from '@/store/entriesStore';
import { colors, getMoodTheme, radii, spacing, typography } from '@/theme';
import { selectionHaptic } from '@/utils/haptics';

function openExercise(exercise: UnwindExercise) {
  selectionHaptic();
  router.push({
    pathname: exercise.route,
    params: exercise.params,
  });
}

export default function UnwindHubScreen() {
  const activeThemeMood = useEntriesStore((state) => state.activeThemeMood);
  const moodTheme = getMoodTheme(activeThemeMood);
  const recommended = getRecommendedExerciseForMood(activeThemeMood);

  return (
    <SoulBackground moodScore={activeThemeMood}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topBar}>
          <Pressable
            onPress={() => router.back()}
            hitSlop={10}
            style={styles.backButton}
            accessibilityLabel="Back"
          >
            <Ionicons name="arrow-back" size={20} color={colors.ink} />
          </Pressable>
          <Text style={styles.topLabel}>SOUL</Text>
          <View style={styles.topSpacer} />
        </View>

        <Text style={styles.title}>Unwind</Text>
        <Text style={styles.subtitle}>
          Gentle, grounded exercises to help you breathe, settle, and reset.
        </Text>

        {/* Recommended for current mood */}
        <Pressable onPress={() => openExercise(recommended)}>
          <SurfaceCard
            style={[
              styles.featuredCard,
              { borderColor: moodTheme.accent, backgroundColor: moodTheme.accentSoft },
            ]}
          >
            <Text style={[styles.overline, { color: moodTheme.accent }]}>
              Suggested for {moodTheme.label.toLowerCase()} moments
            </Text>
            <View style={styles.featuredRow}>
              <View style={styles.featuredText}>
                <Text style={styles.featuredTitle}>{recommended.title}</Text>
                <Text style={styles.featuredSubtitle}>{recommended.subtitle}</Text>
              </View>
              <View style={[styles.playCircle, { backgroundColor: moodTheme.accent }]}>
                <Ionicons name="play" size={18} color="#FFFFFF" />
              </View>
            </View>
            <Text style={[styles.durationTag, { color: moodTheme.accent }]}>
              {recommended.durationLabel}
            </Text>
          </SurfaceCard>
        </Pressable>

        {/* All active exercises */}
        <Text style={styles.sectionTitle}>Available now</Text>
        <View style={styles.list}>
          {UNWIND_EXERCISES.map((exercise) => (
            <Pressable
              key={exercise.id}
              onPress={() => openExercise(exercise)}
            >
              <SurfaceCard style={styles.exerciseCard}>
                <View
                  style={[
                    styles.iconBadge,
                    { backgroundColor: exercise.accentSoft },
                  ]}
                >
                  <Ionicons name={exercise.icon} size={22} color={exercise.accent} />
                </View>
                <View style={styles.exerciseBody}>
                  <View style={styles.exerciseHeaderRow}>
                    <Text style={styles.exerciseTitle}>{exercise.title}</Text>
                    <Text style={styles.exerciseDuration}>{exercise.durationLabel}</Text>
                  </View>
                  <Text style={styles.exerciseSubtitle}>{exercise.subtitle}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.inkSubtle} />
              </SurfaceCard>
            </Pressable>
          ))}
        </View>

        {/* Gradual expansion preview */}
        <Text style={styles.sectionTitle}>Expanding gradually</Text>
        <View style={styles.list}>
          {UPCOMING_EXERCISES.map((item) => (
            <SurfaceCard key={item.title} muted style={styles.upcomingCard}>
              <View style={styles.exerciseHeaderRow}>
                <Text style={styles.upcomingTitle}>{item.title}</Text>
                <Text style={styles.upcomingBadge}>{item.durationLabel}</Text>
              </View>
              <Text style={styles.exerciseSubtitle}>{item.subtitle}</Text>
            </SurfaceCard>
          ))}
        </View>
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
    marginBottom: spacing.lg,
  },
  featuredCard: {
    marginBottom: spacing.lg,
  },
  overline: {
    ...typography.overline,
  },
  featuredRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginTop: spacing.xs,
  },
  featuredText: {
    flex: 1,
  },
  featuredTitle: {
    ...typography.title,
    color: colors.ink,
  },
  featuredSubtitle: {
    ...typography.body,
    color: colors.inkMuted,
    marginTop: 2,
  },
  playCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  durationTag: {
    ...typography.caption,
    fontWeight: '700',
    marginTop: spacing.sm,
  },
  sectionTitle: {
    ...typography.subtitle,
    color: colors.ink,
    fontWeight: '600',
    marginBottom: spacing.sm,
  },
  list: {
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  exerciseCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    gap: spacing.sm,
  },
  iconBadge: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exerciseBody: {
    flex: 1,
  },
  exerciseHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: spacing.xs,
  },
  exerciseTitle: {
    ...typography.subtitle,
    color: colors.ink,
    fontWeight: '600',
  },
  exerciseDuration: {
    ...typography.caption,
    color: colors.inkSubtle,
  },
  exerciseSubtitle: {
    ...typography.caption,
    color: colors.inkMuted,
    marginTop: 2,
  },
  upcomingCard: {
    padding: spacing.md,
  },
  upcomingTitle: {
    ...typography.subtitle,
    color: colors.inkMuted,
    fontWeight: '600',
  },
  upcomingBadge: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.inkSubtle,
  },
});
