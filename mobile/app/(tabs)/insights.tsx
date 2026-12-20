import { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { MoodCharacter } from '@/components/MoodCharacter';
import { SoulBackground } from '@/components/SoulBackground';
import { SurfaceCard } from '@/components/SurfaceCard';
import { useEntriesStore } from '@/store/entriesStore';
import { colors, getMoodTheme, MOOD_LIST, radii, spacing, typography } from '@/theme';
import type { MoodScore } from '@/types/entries';
import { toLocalDateString } from '@/utils/date';

export default function InsightsScreen() {
  const moods = useEntriesStore((state) => state.moods);
  const journals = useEntriesStore((state) => state.journals);
  const activeThemeMood = useEntriesStore((state) => state.activeThemeMood);

  const summary = useMemo(() => {
    const counts: Record<MoodScore, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let totalScore = 0;

    for (const m of moods) {
      counts[m.score] += 1;
      totalScore += m.score;
    }

    const total = moods.length;
    const avg = total > 0 ? totalScore / total : null;
    const avgRounded = avg
      ? (Math.max(1, Math.min(5, Math.round(avg))) as MoodScore)
      : activeThemeMood;

    let dominant: MoodScore | null = null;
    let maxCount = 0;
    for (const item of MOOD_LIST) {
      if (counts[item.score] > maxCount) {
        maxCount = counts[item.score];
        dominant = item.score;
      }
    }

    return { counts, total, avg, avgRounded, dominant };
  }, [moods, activeThemeMood]);

  // Last 7 local days rhythm
  const last7Days = useMemo(() => {
    const days: Array<{ key: string; label: string; avg: number | null; score: MoodScore | null }> = [];
    const today = new Date();

    for (let offset = 6; offset >= 0; offset -= 1) {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset);
      const key = toLocalDateString(d);
      const label = d.toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 2);
      const dayEntries = moods.filter((m) => m.entryDate === key);
      if (dayEntries.length === 0) {
        days.push({ key, label, avg: null, score: null });
      } else {
        const avg = dayEntries.reduce((acc, e) => acc + e.score, 0) / dayEntries.length;
        const score = Math.max(1, Math.min(5, Math.round(avg))) as MoodScore;
        days.push({ key, label, avg, score });
      }
    }
    return days;
  }, [moods]);

  const dominantTheme = summary.dominant ? getMoodTheme(summary.dominant) : null;

  return (
    <SoulBackground moodScore={summary.avgRounded}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.overline}>Personal patterns</Text>
          <Text style={styles.title}>Insights</Text>
          <Text style={styles.subtitle}>
            Quiet observations drawn from your recorded moods and reflections.
          </Text>
        </View>

        {summary.total === 0 ? (
          <SurfaceCard style={styles.emptyCard}>
            <MoodCharacter score={4} size={88} animated />
            <Text style={styles.emptyTitle}>Patterns emerge gently</Text>
            <Text style={styles.emptyBody}>
              Record a few mood check-ins on Home and your emotional balance, 7-day
              rhythm, and reflections will appear here automatically.
            </Text>
          </SurfaceCard>
        ) : (
          <>
            {/* Snapshot Card */}
            <SurfaceCard style={styles.card}>
              <View style={styles.snapshotRow}>
                <MoodCharacter score={summary.avgRounded} size={74} animated />
                <View style={styles.snapshotText}>
                  <Text style={styles.overline}>Overall balance</Text>
                  <Text style={styles.snapshotTitle}>
                    {getMoodTheme(summary.avgRounded).label}
                  </Text>
                  <Text style={styles.snapshotSub}>
                    {summary.avg?.toFixed(1)} / 5.0 across {summary.total}{' '}
                    {summary.total === 1 ? 'check-in' : 'check-ins'}
                  </Text>
                </View>
              </View>

              {dominantTheme ? (
                <View
                  style={[
                    styles.observationBox,
                    { backgroundColor: dominantTheme.accentSoft },
                  ]}
                >
                  <Text style={[styles.observationText, { color: dominantTheme.accent }]}>
                    Your most frequent state has been {dominantTheme.label.toLowerCase()},
                    alongside {journals.length}{' '}
                    {journals.length === 1 ? 'journal reflection' : 'journal reflections'}.
                  </Text>
                </View>
              ) : null}
            </SurfaceCard>

            {/* 7-Day Rhythm */}
            <SurfaceCard style={styles.card}>
              <Text style={styles.cardTitle}>Last 7 days</Text>
              <Text style={styles.cardSubtitle}>Daily emotional rhythm</Text>

              <View style={styles.barsContainer}>
                {last7Days.map((day) => {
                  const heightPercent = day.avg ? Math.max(18, (day.avg / 5) * 100) : 10;
                  const barColor = day.score
                    ? getMoodTheme(day.score).accent
                    : colors.borderStrong;
                  return (
                    <View key={day.key} style={styles.barColumn}>
                      <View style={styles.barTrack}>
                        <View
                          style={[
                            styles.barFill,
                            {
                              height: `${heightPercent}%`,
                              backgroundColor: barColor,
                              opacity: day.avg ? 0.9 : 0.35,
                            },
                          ]}
                        />
                      </View>
                      <Text style={styles.barLabel}>{day.label}</Text>
                    </View>
                  );
                })}
              </View>
            </SurfaceCard>

            {/* Emotional Distribution */}
            <SurfaceCard style={styles.card}>
              <Text style={styles.cardTitle}>Emotional landscape</Text>
              <Text style={styles.cardSubtitle}>Share of all recorded check-ins</Text>

              <View style={styles.distList}>
                {[...MOOD_LIST].reverse().map((item) => {
                  const count = summary.counts[item.score];
                  const pct = summary.total > 0 ? Math.round((count / summary.total) * 100) : 0;
                  return (
                    <View key={item.score} style={styles.distRow}>
                      <View style={styles.distHeader}>
                        <Text style={styles.distLabel}>{item.label}</Text>
                        <Text style={styles.distValue}>
                          {count} ({pct}%)
                        </Text>
                      </View>
                      <View style={styles.distTrack}>
                        <View
                          style={[
                            styles.distFill,
                            {
                              width: `${pct}%`,
                              backgroundColor: item.accent,
                            },
                          ]}
                        />
                      </View>
                    </View>
                  );
                })}
              </View>
            </SurfaceCard>
          </>
        )}
      </ScrollView>
    </SoulBackground>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxl,
  },
  header: {
    marginBottom: spacing.md,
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
  emptyCard: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  emptyTitle: {
    ...typography.title,
    color: colors.ink,
    marginTop: spacing.sm,
  },
  emptyBody: {
    ...typography.body,
    color: colors.inkMuted,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  card: {
    marginBottom: spacing.md,
  },
  snapshotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  snapshotText: {
    flex: 1,
  },
  snapshotTitle: {
    ...typography.title,
    color: colors.ink,
    marginTop: 2,
  },
  snapshotSub: {
    ...typography.caption,
    color: colors.inkMuted,
    marginTop: 2,
  },
  observationBox: {
    marginTop: spacing.md,
    padding: spacing.sm,
    borderRadius: radii.md,
  },
  observationText: {
    ...typography.caption,
    lineHeight: 19,
  },
  cardTitle: {
    ...typography.subtitle,
    color: colors.ink,
    fontWeight: '600',
  },
  cardSubtitle: {
    ...typography.caption,
    color: colors.inkSubtle,
    marginTop: 2,
    marginBottom: spacing.md,
  },
  barsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 120,
    gap: spacing.xs,
  },
  barColumn: {
    flex: 1,
    alignItems: 'center',
    height: '100%',
  },
  barTrack: {
    flex: 1,
    width: '62%',
    borderRadius: radii.full,
    backgroundColor: colors.surfaceMuted,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: {
    width: '100%',
    borderRadius: radii.full,
  },
  barLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.inkMuted,
    marginTop: spacing.xs,
  },
  distList: {
    gap: spacing.sm,
  },
  distRow: {
    gap: 6,
  },
  distHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  distLabel: {
    ...typography.caption,
    color: colors.ink,
  },
  distValue: {
    ...typography.caption,
    color: colors.inkSubtle,
  },
  distTrack: {
    height: 8,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceMuted,
    overflow: 'hidden',
  },
  distFill: {
    height: '100%',
    borderRadius: radii.full,
  },
});
