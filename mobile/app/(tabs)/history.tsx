import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { MoodCharacter } from '@/components/MoodCharacter';
import { PageContainer } from '@/components/PageContainer';
import { SoulBackground } from '@/components/SoulBackground';
import { SurfaceCard } from '@/components/SurfaceCard';
import { useEntriesStore } from '@/store/entriesStore';
import { colors, fonts, getMoodTheme, MOOD_LIST, radii, spacing, typography } from '@/theme';
import type { MoodScore } from '@/types/entries';
import { formatShortDate, formatTime, toLocalDateString } from '@/utils/date';
import { selectionHaptic } from '@/utils/haptics';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

function buildMonthCells(year: number, monthIndex: number): Array<string | null> {
  const firstDay = new Date(year, monthIndex, 1).getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells: Array<string | null> = [];

  for (let i = 0; i < firstDay; i += 1) {
    cells.push(null);
  }
  for (let day = 1; day <= daysInMonth; day += 1) {
    const mm = String(monthIndex + 1).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    cells.push(`${year}-${mm}-${dd}`);
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }
  return cells;
}

export default function HistoryScreen() {
  const moods = useEntriesStore((state) => state.moods);
  const journals = useEntriesStore((state) => state.journals);
  const activeThemeMood = useEntriesStore((state) => state.activeThemeMood);

  const today = new Date();
  const todayKey = toLocalDateString(today);

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDate, setSelectedDate] = useState(todayKey);

  const monthPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`;
  const monthLabel = useMemo(
    () =>
      new Date(viewYear, viewMonth, 1).toLocaleDateString(undefined, {
        month: 'long',
        year: 'numeric',
      }),
    [viewYear, viewMonth]
  );

  const cells = useMemo(() => buildMonthCells(viewYear, viewMonth), [viewYear, viewMonth]);

  // Average rounded mood per day
  const moodByDay = useMemo(() => {
    const grouped = new Map<string, number[]>();
    for (const m of moods) {
      const arr = grouped.get(m.entryDate) ?? [];
      arr.push(m.score);
      grouped.set(m.entryDate, arr);
    }
    const result = new Map<string, MoodScore>();
    grouped.forEach((scores, dateKey) => {
      const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
      const rounded = Math.max(1, Math.min(5, Math.round(avg))) as MoodScore;
      result.set(dateKey, rounded);
    });
    return result;
  }, [moods]);

  // Monthly heatmap counts
  const monthStats = useMemo(() => {
    const counts: Record<MoodScore, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let totalDays = 0;
    moodByDay.forEach((score, dateKey) => {
      if (dateKey.startsWith(monthPrefix)) {
        counts[score] += 1;
        totalDays += 1;
      }
    });
    return { counts, totalDays };
  }, [moodByDay, monthPrefix]);

  // Last 7 days weekly strip
  const weeklyStrip = useMemo(() => {
    const items: Array<{ key: string; weekday: string; dayNum: number; score: MoodScore | null }> = [];
    for (let offset = 6; offset >= 0; offset -= 1) {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset);
      const key = toLocalDateString(d);
      items.push({
        key,
        weekday: d.toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 2),
        dayNum: d.getDate(),
        score: moodByDay.get(key) ?? null,
      });
    }
    return items;
  }, [moodByDay, today]);

  const selectedDayMoods = useMemo(
    () => moods.filter((m) => m.entryDate === selectedDate),
    [moods, selectedDate]
  );

  const selectedDayJournals = useMemo(
    () => journals.filter((j) => j.entryDate === selectedDate),
    [journals, selectedDate]
  );

  const selectedDayMoodScore = moodByDay.get(selectedDate) ?? activeThemeMood;
  const activeTheme = getMoodTheme(selectedDayMoodScore);

  const shiftMonth = (delta: number) => {
    selectionHaptic();
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  return (
    <SoulBackground moodScore={selectedDayMoodScore}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <PageContainer>
          <View style={styles.header}>
            <Text style={styles.overline}>Emotional calendar</Text>
            <Text style={styles.title}>History</Text>
            <Text style={styles.subtitle}>
              See how your days unfolded — each recorded day holds its own expression.
            </Text>
          </View>

          {/* Weekly Mood Summary Strip */}
          <SurfaceCard style={styles.weekCard}>
            <View style={styles.weekCardHeader}>
              <Text style={styles.weekCardTitle}>This week at a glance</Text>
              <Text style={styles.weekCardMeta}>
                {weeklyStrip.filter((d) => d.score !== null).length} / 7 days
              </Text>
            </View>
            <View style={styles.weekStripRow}>
              {weeklyStrip.map((item) => {
                const isSelected = item.key === selectedDate;
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => {
                      selectionHaptic();
                      setSelectedDate(item.key);
                    }}
                    style={[
                      styles.weekDayItem,
                      isSelected && {
                        backgroundColor: activeTheme.accentSoft,
                        borderColor: activeTheme.accent,
                      },
                    ]}
                  >
                    <Text style={styles.weekDayLetter}>{item.weekday}</Text>
                    {item.score ? (
                      <MoodCharacter score={item.score} size={32} animated={false} />
                    ) : (
                      <View style={styles.emptyWeekDot}>
                        <Text style={styles.emptyWeekNum}>{item.dayNum}</Text>
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </View>
          </SurfaceCard>

          {/* Emotional Month Calendar */}
          <SurfaceCard style={styles.calendarCard}>
            <View style={styles.monthRow}>
              <Pressable
                onPress={() => shiftMonth(-1)}
                hitSlop={10}
                style={styles.navButton}
                accessibilityLabel="Previous month"
              >
                <Ionicons name="chevron-back" size={18} color={colors.ink} />
              </Pressable>
              <Text style={styles.monthTitle}>{monthLabel}</Text>
              <Pressable
                onPress={() => shiftMonth(1)}
                hitSlop={10}
                style={styles.navButton}
                accessibilityLabel="Next month"
              >
                <Ionicons name="chevron-forward" size={18} color={colors.ink} />
              </Pressable>
            </View>

            <View style={styles.weekRow}>
              {WEEKDAYS.map((day) => (
                <Text key={day} style={styles.weekdayLabel}>
                  {day}
                </Text>
              ))}
            </View>

            <View style={styles.grid}>
              {cells.map((dateKey, idx) => {
                if (!dateKey) {
                  return <View key={`blank-${idx}`} style={styles.dayCell} />;
                }
                const dayNum = Number(dateKey.slice(8, 10));
                const dayMood = moodByDay.get(dateKey);
                const dayTheme = dayMood ? getMoodTheme(dayMood) : null;
                const isSelected = dateKey === selectedDate;
                const isToday = dateKey === todayKey;

                return (
                  <Pressable
                    key={dateKey}
                    onPress={() => {
                      selectionHaptic();
                      setSelectedDate(dateKey);
                    }}
                    style={[
                      styles.dayCell,
                      isSelected && {
                        backgroundColor: dayTheme ? dayTheme.accentSoft : activeTheme.accentSoft,
                        borderRadius: radii.sm,
                      },
                    ]}
                  >
                    {dayMood ? (
                      <>
                        <MoodCharacter score={dayMood} size={30} animated={false} />
                        <Text
                          style={[
                            styles.dayNumTiny,
                            isSelected && { color: dayTheme?.accent, fontFamily: fonts.bodyBold },
                          ]}
                        >
                          {dayNum}
                        </Text>
                      </>
                    ) : (
                      <View
                        style={[
                          styles.emptyDayCircle,
                          isToday && {
                            borderWidth: 1.5,
                            borderColor: activeTheme.accent,
                          },
                          isSelected && {
                            backgroundColor: activeTheme.accent,
                            borderWidth: 0,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.dayNumber,
                            isSelected && styles.dayNumberSelected,
                          ]}
                        >
                          {dayNum}
                        </Text>
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </View>

            {/* Monthly Emotional Heatmap Bar */}
            <View style={styles.heatmapSection}>
              <View style={styles.heatmapHeader}>
                <Text style={styles.heatmapTitle}>Monthly emotional blend</Text>
                <Text style={styles.heatmapMeta}>
                  {monthStats.totalDays} {monthStats.totalDays === 1 ? 'day' : 'days'} recorded
                </Text>
              </View>
              {monthStats.totalDays > 0 ? (
                <View style={styles.heatmapTrack}>
                  {MOOD_LIST.map((item) => {
                    const count = monthStats.counts[item.score];
                    if (count === 0) return null;
                    return (
                      <View
                        key={item.score}
                        style={{
                          flex: count,
                          height: '100%',
                          backgroundColor: item.accent,
                        }}
                      />
                    );
                  })}
                </View>
              ) : (
                <View style={styles.heatmapTrackEmpty} />
              )}
            </View>
          </SurfaceCard>

          {/* Interactive Selected Day Timeline */}
          <View style={styles.dayHeader}>
            <Text style={styles.sectionTitle}>
              {selectedDate === todayKey ? 'Today' : formatShortDate(selectedDate)}
            </Text>
            <Text style={styles.sectionMeta}>
              {selectedDayMoods.length + selectedDayJournals.length}{' '}
              {selectedDayMoods.length + selectedDayJournals.length === 1 ? 'moment' : 'moments'}
            </Text>
          </View>

          {selectedDayMoods.length === 0 && selectedDayJournals.length === 0 ? (
            <SurfaceCard muted style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>A quiet, unrecorded day</Text>
              <Text style={styles.emptyBody}>
                No check-ins or reflections saved for {formatShortDate(selectedDate)}.
              </Text>
              {selectedDate === todayKey ? (
                <Pressable
                  onPress={() => {
                    selectionHaptic();
                    router.push('/(tabs)');
                  }}
                  style={[styles.emptyCta, { backgroundColor: activeTheme.accent }]}
                >
                  <Text style={styles.emptyCtaText}>Check in now</Text>
                </Pressable>
              ) : null}
            </SurfaceCard>
          ) : (
            <View style={styles.timelineList}>
              {selectedDayMoods.map((entry) => {
                const entryTheme = getMoodTheme(entry.score);
                return (
                  <SurfaceCard key={entry.localId} style={styles.timelineCard}>
                    <View style={styles.timelineTop}>
                      <MoodCharacter score={entry.score} size={40} animated={false} />
                      <View style={styles.timelineMeta}>
                        <Text style={[styles.timelineLabel, { color: entryTheme.accent }]}>
                          {entryTheme.label}
                        </Text>
                        <Text style={styles.timelineTime}>
                          Check-in · {formatTime(entry.createdAt)}
                        </Text>
                      </View>
                    </View>
                    {entry.note ? (
                      <Text style={styles.timelineBody}>{entry.note}</Text>
                    ) : null}
                  </SurfaceCard>
                );
              })}

              {selectedDayJournals.map((journal) => {
                const jTheme = getMoodTheme(journal.moodScore ?? 3);
                return (
                  <View
                    key={journal.localId}
                    style={[
                      styles.timelineJournal,
                      { backgroundColor: jTheme.accentSoft },
                    ]}
                  >
                    <View style={styles.journalHeaderRow}>
                      <Ionicons name="book-outline" size={15} color={jTheme.accent} />
                      <Text style={[styles.timelineTime, { color: jTheme.accent }]}>
                        Journal page · {formatTime(journal.updatedAt)}
                      </Text>
                    </View>
                    {journal.title ? (
                      <Text style={styles.journalTitle}>{journal.title}</Text>
                    ) : null}
                    <Text style={styles.timelineBody}>{journal.content}</Text>
                  </View>
                );
              })}
            </View>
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
  weekCard: {
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  weekCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: spacing.sm,
  },
  weekCardTitle: {
    ...typography.subtitle,
    color: colors.ink,
  },
  weekCardMeta: {
    ...typography.caption,
    color: colors.inkSubtle,
  },
  weekStripRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 4,
  },
  weekDayItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: 'transparent',
    gap: 6,
  },
  weekDayLetter: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 11,
    color: colors.inkSubtle,
  },
  emptyWeekDot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyWeekNum: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
    color: colors.inkMuted,
  },
  calendarCard: {
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  navButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  monthTitle: {
    ...typography.title,
    fontSize: 20,
    color: colors.ink,
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: spacing.xs,
  },
  weekdayLabel: {
    flex: 1,
    textAlign: 'center',
    fontFamily: fonts.bodySemiBold,
    fontSize: 11,
    color: colors.inkSubtle,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.285%',
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  emptyDayCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayNumber: {
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
    color: colors.ink,
  },
  dayNumberSelected: {
    color: '#FFFFFF',
    fontFamily: fonts.bodyBold,
  },
  dayNumTiny: {
    fontFamily: fonts.bodyMedium,
    fontSize: 10,
    color: colors.inkMuted,
    marginTop: 1,
  },
  heatmapSection: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  heatmapHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  heatmapTitle: {
    ...typography.caption,
    color: colors.ink,
    fontFamily: fonts.bodySemiBold,
  },
  heatmapMeta: {
    ...typography.caption,
    color: colors.inkSubtle,
  },
  heatmapTrack: {
    height: 10,
    borderRadius: radii.full,
    overflow: 'hidden',
    flexDirection: 'row',
    gap: 2,
  },
  heatmapTrackEmpty: {
    height: 10,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceMuted,
  },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: spacing.sm,
  },
  sectionTitle: {
    ...typography.title,
    fontSize: 20,
    color: colors.ink,
  },
  sectionMeta: {
    ...typography.caption,
    color: colors.inkSubtle,
  },
  emptyCard: {
    alignItems: 'flex-start',
  },
  emptyTitle: {
    ...typography.subtitle,
    color: colors.ink,
  },
  emptyBody: {
    ...typography.body,
    color: colors.inkMuted,
    marginTop: 4,
  },
  emptyCta: {
    marginTop: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: 11,
    borderRadius: radii.full,
  },
  emptyCtaText: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    color: '#FFFFFF',
  },
  timelineList: {
    gap: spacing.sm,
  },
  timelineCard: {
    padding: spacing.md,
  },
  timelineTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  timelineMeta: {
    gap: 2,
  },
  timelineLabel: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 15,
  },
  timelineTime: {
    ...typography.caption,
    color: colors.inkSubtle,
  },
  timelineBody: {
    ...typography.body,
    color: colors.ink,
    marginTop: spacing.xs,
  },
  timelineJournal: {
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  journalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  journalTitle: {
    ...typography.title,
    fontSize: 19,
    color: colors.ink,
    marginTop: spacing.xs,
  },
});
