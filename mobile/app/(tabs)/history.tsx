import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { MoodCharacter } from '@/components/MoodCharacter';
import { SoulBackground } from '@/components/SoulBackground';
import { SurfaceCard } from '@/components/SurfaceCard';
import { useEntriesStore } from '@/store/entriesStore';
import { colors, getMoodTheme, radii, spacing, typography } from '@/theme';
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

  const monthLabel = useMemo(
    () =>
      new Date(viewYear, viewMonth, 1).toLocaleDateString(undefined, {
        month: 'long',
        year: 'numeric',
      }),
    [viewYear, viewMonth]
  );

  const cells = useMemo(() => buildMonthCells(viewYear, viewMonth), [viewYear, viewMonth]);

  // Average rounded mood per day for calendar dot color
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

  const selectedDayMoods = useMemo(
    () => moods.filter((m) => m.entryDate === selectedDate),
    [moods, selectedDate]
  );

  const selectedDayJournals = useMemo(
    () => journals.filter((j) => j.entryDate === selectedDate),
    [journals, selectedDate]
  );

  const selectedDayMoodScore = moodByDay.get(selectedDate) ?? activeThemeMood;
  const activeAccent = getMoodTheme(selectedDayMoodScore).accent;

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
        <View style={styles.header}>
          <Text style={styles.overline}>Emotional timeline</Text>
          <Text style={styles.title}>History</Text>
          <Text style={styles.subtitle}>
            Revisit your days by calendar — every entry stays with you.
          </Text>
        </View>

        <SurfaceCard style={styles.calendarCard}>
          {/* Month Navigator */}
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

          {/* Weekday Headers */}
          <View style={styles.weekRow}>
            {WEEKDAYS.map((day) => (
              <Text key={day} style={styles.weekdayLabel}>
                {day}
              </Text>
            ))}
          </View>

          {/* Calendar Grid */}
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
                  style={styles.dayCell}
                >
                  <View
                    style={[
                      styles.dayCircle,
                      dayTheme && { backgroundColor: dayTheme.accentSoft },
                      isToday && { borderWidth: 1.5, borderColor: colors.borderStrong },
                      isSelected && {
                        backgroundColor: dayTheme ? dayTheme.accent : activeAccent,
                        borderWidth: 0,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayNumber,
                        dayTheme && !isSelected && { color: dayTheme.accent, fontWeight: '700' },
                        isSelected && styles.dayNumberSelected,
                      ]}
                    >
                      {dayNum}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.dayIndicator,
                      dayTheme
                        ? { backgroundColor: dayTheme.accent }
                        : { backgroundColor: 'transparent' },
                    ]}
                  />
                </Pressable>
              );
            })}
          </View>
        </SurfaceCard>

        {/* Selected Day Timeline */}
        <View style={styles.dayHeader}>
          <Text style={styles.sectionTitle}>
            {selectedDate === todayKey ? 'Today' : formatShortDate(selectedDate)}
          </Text>
          <Text style={styles.sectionMeta}>
            {selectedDayMoods.length + selectedDayJournals.length} items
          </Text>
        </View>

        {selectedDayMoods.length === 0 && selectedDayJournals.length === 0 ? (
          <SurfaceCard muted>
            <Text style={styles.emptyTitle}>Quiet day</Text>
            <Text style={styles.emptyBody}>
              No mood check-ins or reflections recorded on {formatShortDate(selectedDate)}.
            </Text>
          </SurfaceCard>
        ) : (
          <>
            {selectedDayMoods.map((entry) => {
              const entryTheme = getMoodTheme(entry.score);
              return (
                <SurfaceCard key={entry.localId} style={styles.timelineCard}>
                  <View style={styles.timelineTop}>
                    <MoodCharacter score={entry.score} size={36} animated={false} />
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

            {selectedDayJournals.map((journal) => (
              <SurfaceCard key={journal.localId} style={styles.timelineCard}>
                <View style={styles.journalHeaderRow}>
                  <Ionicons name="book-outline" size={16} color={colors.inkMuted} />
                  <Text style={styles.timelineTime}>
                    Journal · {formatTime(journal.updatedAt)}
                  </Text>
                </View>
                {journal.title ? (
                  <Text style={styles.journalTitle}>{journal.title}</Text>
                ) : null}
                <Text style={styles.timelineBody}>{journal.content}</Text>
              </SurfaceCard>
            ))}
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
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  monthTitle: {
    ...typography.subtitle,
    color: colors.ink,
    fontWeight: '600',
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: spacing.xs,
  },
  weekdayLabel: {
    flex: 1,
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '600',
    color: colors.inkSubtle,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.285%',
    alignItems: 'center',
    paddingVertical: 4,
  },
  dayCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayNumber: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.ink,
  },
  dayNumberSelected: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  dayIndicator: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    marginTop: 3,
  },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: spacing.sm,
  },
  sectionTitle: {
    ...typography.subtitle,
    color: colors.ink,
    fontWeight: '600',
  },
  sectionMeta: {
    ...typography.caption,
    color: colors.inkSubtle,
  },
  emptyTitle: {
    ...typography.subtitle,
    color: colors.ink,
  },
  emptyBody: {
    ...typography.body,
    color: colors.inkMuted,
    marginTop: spacing.xxs,
  },
  timelineCard: {
    marginBottom: spacing.sm,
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
    fontSize: 15,
    fontWeight: '600',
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
  journalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  journalTitle: {
    ...typography.subtitle,
    color: colors.ink,
    fontWeight: '600',
    marginTop: spacing.xs,
  },
});
