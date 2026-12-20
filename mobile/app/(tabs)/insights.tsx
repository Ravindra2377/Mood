import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import Svg, { Circle, Defs, LinearGradient as SvgLinearGradient, Path, Stop } from 'react-native-svg';
import { MoodCharacter } from '@/components/MoodCharacter';
import { PageContainer } from '@/components/PageContainer';
import { SoulBackground } from '@/components/SoulBackground';
import { SurfaceCard } from '@/components/SurfaceCard';
import { useEntriesStore } from '@/store/entriesStore';
import { colors, fonts, getMoodTheme, MOOD_LIST, radii, spacing, typography } from '@/theme';
import type { MoodScore } from '@/types/entries';
import { toLocalDateString } from '@/utils/date';
import { selectionHaptic } from '@/utils/haptics';

type TimeBucketKey = 'morning' | 'afternoon' | 'evening' | 'night';

const TIME_BUCKETS: Array<{ key: TimeBucketKey; label: string; range: string }> = [
  { key: 'morning', label: 'Morning', range: '5am – 12pm' },
  { key: 'afternoon', label: 'Afternoon', range: '12pm – 5pm' },
  { key: 'evening', label: 'Evening', range: '5pm – 9pm' },
  { key: 'night', label: 'Night', range: '9pm – 5am' },
];

function getBucketForHour(hour: number): TimeBucketKey {
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'night';
}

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

  // 14-day emotional trend points for smooth SVG curve
  const trend14Days = useMemo(() => {
    const today = new Date();
    const pts: Array<{ key: string; label: string; avg: number | null; score: MoodScore | null }> = [];
    for (let offset = 13; offset >= 0; offset -= 1) {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset);
      const key = toLocalDateString(d);
      const label = d.toLocaleDateString(undefined, { day: 'numeric' });
      const dayEntries = moods.filter((m) => m.entryDate === key);
      if (dayEntries.length === 0) {
        pts.push({ key, label, avg: null, score: null });
      } else {
        const avg = dayEntries.reduce((acc, e) => acc + e.score, 0) / dayEntries.length;
        const score = Math.max(1, Math.min(5, Math.round(avg))) as MoodScore;
        pts.push({ key, label, avg, score });
      }
    }
    return pts;
  }, [moods]);

  // Time-of-day pattern averages
  const timeOfDay = useMemo(() => {
    const buckets: Record<TimeBucketKey, number[]> = {
      morning: [],
      afternoon: [],
      evening: [],
      night: [],
    };
    for (const m of moods) {
      const dt = new Date(m.createdAt);
      if (!Number.isNaN(dt.getTime())) {
        buckets[getBucketForHour(dt.getHours())].push(m.score);
      }
    }
    return TIME_BUCKETS.map((b) => {
      const arr = buckets[b.key];
      const avg = arr.length > 0 ? arr.reduce((a, c) => a + c, 0) / arr.length : null;
      const rounded = avg
        ? (Math.max(1, Math.min(5, Math.round(avg))) as MoodScore)
        : null;
      return { ...b, count: arr.length, avg, rounded };
    });
  }, [moods]);

  const brightestBucket = useMemo(() => {
    const withData = timeOfDay.filter((t) => t.avg !== null);
    if (withData.length === 0) return null;
    return withData.reduce((best, cur) =>
      (cur.avg ?? 0) > (best.avg ?? 0) ? cur : best
    );
  }, [timeOfDay]);

  const theme = getMoodTheme(summary.avgRounded);

  // Build SVG trend curve geometry (width 300, height 120)
  const chartGeometry = useMemo(() => {
    const W = 300;
    const H = 112;
    const padX = 14;
    const padY = 16;
    const usableW = W - padX * 2;
    const usableH = H - padY * 2;

    const coords = trend14Days
      .map((pt, idx) => {
        if (pt.avg === null) return null;
        const x = padX + (idx / (trend14Days.length - 1)) * usableW;
        const y = padY + ((5 - pt.avg) / 4) * usableH;
        return { x, y, score: pt.score ?? 3, key: pt.key };
      })
      .filter((p): p is { x: number; y: number; score: MoodScore; key: string } => p !== null);

    if (coords.length === 0) return { coords, linePath: '', areaPath: '' };

    let linePath = `M ${coords[0].x} ${coords[0].y}`;
    for (let i = 1; i < coords.length; i += 1) {
      const prev = coords[i - 1];
      const curr = coords[i];
      const cx = (prev.x + curr.x) / 2;
      linePath += ` C ${cx} ${prev.y}, ${cx} ${curr.y}, ${curr.x} ${curr.y}`;
    }

    const last = coords[coords.length - 1];
    const first = coords[0];
    const areaPath = `${linePath} L ${last.x} ${H} L ${first.x} ${H} Z`;

    return { coords, linePath, areaPath };
  }, [trend14Days]);

  return (
    <SoulBackground moodScore={summary.avgRounded}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <PageContainer>
          <View style={styles.header}>
            <Text style={styles.overline}>Personal reflections</Text>
            <Text style={styles.title}>Insights</Text>
            <Text style={styles.subtitle}>
              Quiet patterns in your emotional rhythm, uncovered gently over time.
            </Text>
          </View>

          {summary.total === 0 ? (
            <>
              {/* Rich, inviting empty state */}
              <SurfaceCard style={styles.emptyHeroCard}>
                <View style={styles.trioRow}>
                  <MoodCharacter score={2} size={56} animated={false} />
                  <MoodCharacter score={4} size={78} selected animated />
                  <MoodCharacter score={5} size={56} animated={false} />
                </View>
                <Text style={styles.emptyTitle}>Your patterns will bloom here</Text>
                <Text style={styles.emptyBody}>
                  After just a few check-ins, SOUL gently highlights your emotional waves,
                  time-of-day rhythm, and weekly summaries — never judgemental, always private.
                </Text>
                <Pressable
                  onPress={() => {
                    selectionHaptic();
                    router.push('/(tabs)');
                  }}
                  style={[styles.emptyButton, { backgroundColor: theme.accent }]}
                >
                  <Text style={styles.emptyButtonText}>Record your first check-in</Text>
                </Pressable>
              </SurfaceCard>

              {/* Preview of what Insights reveals */}
              <View style={styles.previewGrid}>
                <SurfaceCard style={[styles.previewTile, { backgroundColor: '#ECE9FA' }]}>
                  <Text style={[styles.previewTag, { color: '#675B9E' }]}>Trend wave</Text>
                  <Text style={styles.previewDesc}>
                    A 14-day curve showing how your emotional energy shifts day to day.
                  </Text>
                </SurfaceCard>
                <SurfaceCard style={[styles.previewTile, { backgroundColor: '#FDF3D3' }]}>
                  <Text style={[styles.previewTag, { color: '#B88224' }]}>Time of day</Text>
                  <Text style={styles.previewDesc}>
                    Discover whether mornings, afternoons, or evenings feel lightest.
                  </Text>
                </SurfaceCard>
              </View>
            </>
          ) : (
            <>
              {/* Personalised Weekly Summary */}
              <SurfaceCard style={styles.card}>
                <View style={styles.summaryTop}>
                  <MoodCharacter score={summary.avgRounded} size={76} selected animated />
                  <View style={styles.summaryTextWrap}>
                    <Text style={[styles.overline, { color: theme.accent }]}>
                      Weekly reflection
                    </Text>
                    <Text style={styles.summaryHeadline}>
                      Mostly {getMoodTheme(summary.dominant ?? summary.avgRounded).label.toLowerCase()}
                    </Text>
                    <Text style={styles.summarySub}>
                      {summary.total} {summary.total === 1 ? 'check-in' : 'check-ins'} ·{' '}
                      {journals.length} {journals.length === 1 ? 'journal page' : 'journal pages'}
                    </Text>
                  </View>
                </View>
                <View
                  style={[
                    styles.narrativeBox,
                    { backgroundColor: theme.accentSoft },
                  ]}
                >
                  <Text style={[styles.narrativeText, { color: colors.ink }]}>
                    {brightestBucket
                      ? `Your emotional balance averaged ${summary.avg?.toFixed(1)} out of 5, with your brightest moments tending to appear in the ${brightestBucket.label.toLowerCase()}.`
                      : `Your emotional balance averaged ${summary.avg?.toFixed(1)} out of 5 across your recorded moments.`}
                  </Text>
                </View>
              </SurfaceCard>

              {/* 14-Day Smooth Emotional Trend Graph */}
              <SurfaceCard style={styles.card}>
                <Text style={styles.cardTitle}>Emotional trend</Text>
                <Text style={styles.cardSubtitle}>Last 14 days</Text>

                <View style={styles.chartWrap}>
                  <Svg width="100%" height={124} viewBox="0 0 300 124">
                    <Defs>
                      <SvgLinearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                        <Stop offset="0%" stopColor={theme.accent} stopOpacity="0.28" />
                        <Stop offset="100%" stopColor={theme.accent} stopOpacity="0.01" />
                      </SvgLinearGradient>
                    </Defs>

                    {/* Soft guide lines */}
                    {[20, 56, 92].map((y) => (
                      <Path
                        key={y}
                        d={`M 10 ${y} L 290 ${y}`}
                        stroke="rgba(37,41,34,0.07)"
                        strokeWidth="1"
                        strokeDasharray="4 4"
                      />
                    ))}

                    {chartGeometry.areaPath ? (
                      <Path d={chartGeometry.areaPath} fill="url(#trendFill)" />
                    ) : null}
                    {chartGeometry.linePath ? (
                      <Path
                        d={chartGeometry.linePath}
                        stroke={theme.accent}
                        strokeWidth="3"
                        fill="none"
                        strokeLinecap="round"
                      />
                    ) : null}

                    {chartGeometry.coords.map((pt) => (
                      <Circle
                        key={pt.key}
                        cx={pt.x}
                        cy={pt.y}
                        r="5"
                        fill={getMoodTheme(pt.score).accent}
                        stroke="#FFFFFF"
                        strokeWidth="2"
                      />
                    ))}
                  </Svg>
                </View>
                <View style={styles.chartAxisLabels}>
                  <Text style={styles.axisText}>2 weeks ago</Text>
                  <Text style={styles.axisText}>Today</Text>
                </View>
              </SurfaceCard>

              {/* Time-of-Day Patterns */}
              <SurfaceCard style={styles.card}>
                <Text style={styles.cardTitle}>Time-of-day patterns</Text>
                <Text style={styles.cardSubtitle}>How your energy shifts across the day</Text>

                <View style={styles.todGrid}>
                  {timeOfDay.map((bucket) => {
                    const bTheme = bucket.rounded ? getMoodTheme(bucket.rounded) : null;
                    return (
                      <View
                        key={bucket.key}
                        style={[
                          styles.todTile,
                          bTheme
                            ? { backgroundColor: bTheme.accentSoft }
                            : { backgroundColor: colors.background },
                        ]}
                      >
                        <Text style={styles.todLabel}>{bucket.label}</Text>
                        <Text style={styles.todRange}>{bucket.range}</Text>
                        <View style={styles.todCenter}>
                          {bucket.rounded ? (
                            <MoodCharacter
                              score={bucket.rounded}
                              size={36}
                              animated={false}
                            />
                          ) : (
                            <Text style={styles.todDash}>—</Text>
                          )}
                        </View>
                        <Text
                          style={[
                            styles.todValue,
                            bTheme && { color: bTheme.accent },
                          ]}
                        >
                          {bTheme ? bTheme.shortLabel : 'No data yet'}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </SurfaceCard>

              {/* Mood Distribution */}
              <SurfaceCard style={styles.card}>
                <Text style={styles.cardTitle}>Mood distribution</Text>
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
    marginTop: 2,
  },
  subtitle: {
    ...typography.body,
    color: colors.inkMuted,
    marginTop: 4,
  },
  emptyHeroCard: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
    marginBottom: spacing.md,
  },
  trioRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  emptyTitle: {
    ...typography.title,
    color: colors.ink,
    textAlign: 'center',
  },
  emptyBody: {
    ...typography.body,
    color: colors.inkMuted,
    textAlign: 'center',
    marginTop: 6,
  },
  emptyButton: {
    marginTop: spacing.lg,
    paddingHorizontal: spacing.xl,
    paddingVertical: 14,
    borderRadius: radii.full,
  },
  emptyButtonText: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 15,
    color: '#FFFFFF',
  },
  previewGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  previewTile: {
    flex: 1,
    padding: spacing.md,
    borderWidth: 0,
  },
  previewTag: {
    ...typography.overline,
    fontSize: 10,
    marginBottom: 6,
  },
  previewDesc: {
    ...typography.caption,
    color: colors.ink,
    lineHeight: 19,
  },
  card: {
    marginBottom: spacing.md,
  },
  summaryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  summaryTextWrap: {
    flex: 1,
  },
  summaryHeadline: {
    ...typography.title,
    color: colors.ink,
    marginTop: 2,
  },
  summarySub: {
    ...typography.caption,
    color: colors.inkMuted,
    marginTop: 2,
  },
  narrativeBox: {
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: radii.md,
  },
  narrativeText: {
    fontFamily: fonts.headingItalic,
    fontSize: 16,
    lineHeight: 23,
  },
  cardTitle: {
    ...typography.title,
    fontSize: 20,
    color: colors.ink,
  },
  cardSubtitle: {
    ...typography.caption,
    color: colors.inkSubtle,
    marginTop: 2,
    marginBottom: spacing.md,
  },
  chartWrap: {
    width: '100%',
    height: 124,
  },
  chartAxisLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  axisText: {
    ...typography.caption,
    fontSize: 11,
    color: colors.inkSubtle,
  },
  todGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  todTile: {
    width: '47.5%',
    borderRadius: radii.md,
    padding: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  todLabel: {
    ...typography.subtitle,
    fontSize: 14,
    color: colors.ink,
  },
  todRange: {
    fontFamily: fonts.bodyRegular,
    fontSize: 11,
    color: colors.inkSubtle,
    marginTop: 2,
  },
  todCenter: {
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 4,
  },
  todDash: {
    fontFamily: fonts.headingRegular,
    fontSize: 22,
    color: colors.inkSubtle,
  },
  todValue: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 12,
    color: colors.inkMuted,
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
    fontFamily: fonts.bodySemiBold,
  },
  distValue: {
    ...typography.caption,
    color: colors.inkSubtle,
  },
  distTrack: {
    height: 9,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceMuted,
    overflow: 'hidden',
  },
  distFill: {
    height: '100%',
    borderRadius: radii.full,
  },
});
