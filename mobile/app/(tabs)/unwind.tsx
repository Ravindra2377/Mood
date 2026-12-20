import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { PageContainer } from '@/components/PageContainer';
import { SoulBackground } from '@/components/SoulBackground';
import { SurfaceCard } from '@/components/SurfaceCard';
import { UnwindIllustration } from '@/components/UnwindIllustration';
import {
  getRecommendedExerciseForMood,
  UNWIND_EXERCISES,
  UPCOMING_EXERCISES,
  type UnwindExercise,
} from '@/features/unwind/exercises';
import { useEntriesStore } from '@/store/entriesStore';
import { colors, fonts, getMoodTheme, radii, spacing, typography } from '@/theme';
import { selectionHaptic } from '@/utils/haptics';

function openExercise(exercise: UnwindExercise) {
  selectionHaptic();
  router.push({
    pathname: exercise.route,
    params: exercise.params,
  });
}

export default function UnwindTabScreen() {
  const activeThemeMood = useEntriesStore((state) => state.activeThemeMood);
  const moodTheme = getMoodTheme(activeThemeMood);
  const recommended = getRecommendedExerciseForMood(activeThemeMood);

  return (
    <SoulBackground moodScore={activeThemeMood}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <PageContainer>
          <View style={styles.header}>
            <Text style={styles.overline}>Restore & settle</Text>
            <Text style={styles.title}>Unwind</Text>
            <Text style={styles.subtitle}>
              Immersive breathing, grounding, and calming rituals whenever you need space.
            </Text>
          </View>

          {/* Featured recommendation tailored to current mood */}
          <Pressable onPress={() => openExercise(recommended)}>
            <SurfaceCard
              style={[
                styles.featuredCard,
                {
                  backgroundColor: moodTheme.accentSoft,
                  borderColor: moodTheme.accent,
                },
              ]}
            >
              <View style={styles.featuredTop}>
                <Text style={[styles.featuredTag, { color: moodTheme.accent }]}>
                  Tailored for {moodTheme.label.toLowerCase()} moments
                </Text>
                <Text style={[styles.durationPill, { color: moodTheme.accent }]}>
                  {recommended.durationLabel}
                </Text>
              </View>

              <View style={styles.featuredRow}>
                <UnwindIllustration id={recommended.id} size={74} />
                <View style={styles.featuredCopy}>
                  <Text style={styles.featuredTitle}>{recommended.title}</Text>
                  <Text style={styles.featuredSubtitle}>{recommended.subtitle}</Text>
                </View>
              </View>

              <View style={[styles.startBanner, { backgroundColor: moodTheme.accent }]}>
                <Ionicons name="play" size={16} color="#FFFFFF" />
                <Text style={styles.startBannerText}>Begin now</Text>
              </View>
            </SurfaceCard>
          </Pressable>

          {/* Exercise Grid */}
          <Text style={styles.sectionTitle}>All practices</Text>
          <View style={styles.list}>
            {UNWIND_EXERCISES.map((exercise) => (
              <Pressable key={exercise.id} onPress={() => openExercise(exercise)}>
                <SurfaceCard style={styles.exerciseCard}>
                  <UnwindIllustration id={exercise.id} size={62} />
                  <View style={styles.exerciseCopy}>
                    <View style={styles.exerciseTitleRow}>
                      <Text style={styles.exerciseTitle}>{exercise.title}</Text>
                      <Text style={[styles.exerciseDuration, { color: exercise.accent }]}>
                        {exercise.durationLabel}
                      </Text>
                    </View>
                    <Text style={styles.exerciseSubtitle}>{exercise.subtitle}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={colors.inkSubtle} />
                </SurfaceCard>
              </Pressable>
            ))}
          </View>

          {/* Quiet upcoming practices */}
          <Text style={styles.sectionTitle}>Growing gently</Text>
          <View style={styles.upcomingRow}>
            {UPCOMING_EXERCISES.map((item) => (
              <SurfaceCard key={item.title} muted style={styles.upcomingCard}>
                <Text style={styles.upcomingTitle}>{item.title}</Text>
                <Text style={styles.upcomingSubtitle}>{item.subtitle}</Text>
                <Text style={styles.upcomingBadge}>{item.durationLabel}</Text>
              </SurfaceCard>
            ))}
          </View>
        </PageContainer>
      </ScrollView>
    </SoulBackground>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: spacing.md,
    paddingBottom: spacing.xxl,
  },
  header: {
    marginBottom: spacing.lg,
  },
  overline: {
    ...typography.overline,
    color: colors.inkMuted,
  },
  title: {
    ...typography.hero,
    color: colors.ink,
    marginTop: spacing.xxs,
  },
  subtitle: {
    ...typography.body,
    color: colors.inkMuted,
    marginTop: spacing.xxs,
  },
  featuredCard: {
    marginBottom: spacing.xl,
  },
  featuredTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  featuredTag: {
    ...typography.overline,
    fontSize: 10,
  },
  durationPill: {
    fontFamily: fonts.bodyBold,
    fontSize: 12,
  },
  featuredRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  featuredCopy: {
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
  startBanner: {
    marginTop: spacing.md,
    paddingVertical: 13,
    borderRadius: radii.full,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  startBannerText: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 15,
    color: '#FFFFFF',
  },
  sectionTitle: {
    ...typography.title,
    fontSize: 20,
    color: colors.ink,
    marginBottom: spacing.sm,
  },
  list: {
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  exerciseCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    gap: spacing.md,
  },
  exerciseCopy: {
    flex: 1,
  },
  exerciseTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: spacing.xs,
  },
  exerciseTitle: {
    ...typography.subtitle,
    color: colors.ink,
  },
  exerciseDuration: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 12,
  },
  exerciseSubtitle: {
    ...typography.caption,
    color: colors.inkMuted,
    marginTop: 3,
  },
  upcomingRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  upcomingCard: {
    flex: 1,
    padding: spacing.md,
    justifyContent: 'space-between',
  },
  upcomingTitle: {
    ...typography.subtitle,
    fontSize: 15,
    color: colors.ink,
  },
  upcomingSubtitle: {
    ...typography.caption,
    color: colors.inkMuted,
    marginTop: 4,
  },
  upcomingBadge: {
    ...typography.overline,
    fontSize: 10,
    color: colors.inkSubtle,
    marginTop: spacing.sm,
  },
});
