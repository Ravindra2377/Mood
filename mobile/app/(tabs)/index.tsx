import { useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { MoodCharacter } from '@/components/MoodCharacter';
import { SoulBackground } from '@/components/SoulBackground';
import { StorageErrorBanner } from '@/components/StorageErrorBanner';
import { SurfaceCard } from '@/components/SurfaceCard';
import {
  getRecommendedExerciseForMood,
  UNWIND_EXERCISES,
  type UnwindExercise,
} from '@/features/unwind/exercises';
import { useEntriesStore } from '@/store/entriesStore';
import { colors, getMoodTheme, MOOD_LIST, radii, spacing, typography } from '@/theme';
import type { MoodScore } from '@/types/entries';
import { formatLongDate, formatTime, getGreeting, toLocalDateString } from '@/utils/date';
import { selectionHaptic, successHaptic } from '@/utils/haptics';

function openExercise(exercise: UnwindExercise) {
  selectionHaptic();
  router.push({
    pathname: exercise.route,
    params: exercise.params,
  });
}

export default function HomeScreen() {
  const moods = useEntriesStore((state) => state.moods);
  const activeThemeMood = useEntriesStore((state) => state.activeThemeMood);
  const dbError = useEntriesStore((state) => state.dbError);
  const initialize = useEntriesStore((state) => state.initialize);
  const setActiveThemeMood = useEntriesStore((state) => state.setActiveThemeMood);
  const addMood = useEntriesStore((state) => state.addMood);
  const removeMood = useEntriesStore((state) => state.removeMood);

  const [selectedScore, setSelectedScore] = useState<MoodScore>(activeThemeMood);
  const [note, setNote] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [lastSavedScore, setLastSavedScore] = useState<MoodScore | null>(null);

  const todayKey = toLocalDateString();
  const moodTheme = getMoodTheme(selectedScore);

  const todaysMoods = useMemo(
    () => moods.filter((m) => m.entryDate === todayKey),
    [moods, todayKey]
  );

  const suggestedExercise = useMemo(
    () => getRecommendedExerciseForMood(lastSavedScore ?? selectedScore),
    [lastSavedScore, selectedScore]
  );

  const handleSelectMood = (score: MoodScore) => {
    selectionHaptic();
    setSelectedScore(score);
    setActiveThemeMood(score);
    setLastSavedScore(null);
  };

  const handleSave = async () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      await addMood({
        score: selectedScore,
        note,
        entryDate: todayKey,
      });
      successHaptic();
      setNote('');
      setLastSavedScore(selectedScore);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not save your check-in.';
      Alert.alert('Save failed', msg);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = (localId: string) => {
    Alert.alert('Remove check-in?', 'This entry will be removed from your timeline.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          void removeMood(localId);
        },
      },
    ]);
  };

  return (
    <SoulBackground moodScore={selectedScore}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.overline}>{formatLongDate()}</Text>
            <Text style={styles.greeting}>{getGreeting()}</Text>
            <Text style={styles.prompt}>How does your mind feel right now?</Text>
          </View>

          {dbError ? (
            <StorageErrorBanner message={dbError} onRetry={() => void initialize()} />
          ) : null}

          {/* Hero Expressive Mood Character */}
          <View style={styles.heroSection}>
            <MoodCharacter score={selectedScore} size={132} selected animated />
            <Text style={[styles.moodLabel, { color: moodTheme.accent }]}>
              {moodTheme.label}
            </Text>
            <Text style={styles.moodTagline}>{moodTheme.tagline}</Text>
          </View>

          {/* 5-Mood Selector Strip */}
          <View style={styles.selectorRow}>
            {MOOD_LIST.map((item) => {
              const isSelected = item.score === selectedScore;
              return (
                <Pressable
                  key={item.score}
                  onPress={() => handleSelectMood(item.score)}
                  accessibilityRole="button"
                  accessibilityLabel={`Select mood ${item.label}`}
                  accessibilityState={{ selected: isSelected }}
                  style={[
                    styles.moodChip,
                    isSelected && {
                      backgroundColor: item.accentSoft,
                      borderColor: item.accent,
                    },
                  ]}
                >
                  <MoodCharacter
                    score={item.score}
                    size={42}
                    selected={isSelected}
                    animated={false}
                  />
                  <Text
                    style={[
                      styles.moodChipText,
                      isSelected && { color: item.accent, fontWeight: '700' },
                    ]}
                    numberOfLines={1}
                  >
                    {item.shortLabel}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Reflection Note & Save Card */}
          <SurfaceCard style={styles.composerCard}>
            <Text style={styles.fieldLabel}>A brief note (optional)</Text>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="What's sitting with you right now?"
              placeholderTextColor={colors.inkSubtle}
              multiline
              textAlignVertical="top"
              style={styles.noteInput}
              maxLength={600}
            />

            <Pressable
              onPress={() => void handleSave()}
              disabled={isSaving}
              style={({ pressed }) => [
                styles.saveButton,
                { backgroundColor: moodTheme.accent },
                pressed && styles.saveButtonPressed,
                isSaving && styles.saveButtonDisabled,
              ]}
            >
              <Text style={styles.saveButtonText}>
                {isSaving ? 'Saving...' : 'Record check-in'}
              </Text>
            </Pressable>

            {/* Immediate post-check-in Unwind invitation */}
            {lastSavedScore !== null ? (
              <View style={styles.postSaveBlock}>
                <View style={styles.toastRow}>
                  <Ionicons name="checkmark-circle" size={16} color={moodTheme.accent} />
                  <Text style={[styles.toastText, { color: moodTheme.accent }]}>
                    Saved privately on this device.
                  </Text>
                </View>

                <Pressable
                  onPress={() => openExercise(suggestedExercise)}
                  style={[
                    styles.unwindPromptCard,
                    {
                      backgroundColor: moodTheme.accentSoft,
                      borderColor: moodTheme.accent,
                    },
                  ]}
                >
                  <View style={styles.unwindPromptBody}>
                    <Text style={[styles.unwindPromptOverline, { color: moodTheme.accent }]}>
                      Take a moment to unwind
                    </Text>
                    <Text style={styles.unwindPromptTitle}>
                      Try {suggestedExercise.title} ({suggestedExercise.durationLabel})
                    </Text>
                    <Text style={styles.unwindPromptSub}>{suggestedExercise.subtitle}</Text>
                  </View>
                  <Ionicons name="arrow-forward-circle" size={28} color={moodTheme.accent} />
                </Pressable>
              </View>
            ) : null}
          </SurfaceCard>

          {/* Dedicated Unwind Shelf on Home */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Unwind</Text>
            <Pressable
              onPress={() => {
                selectionHaptic();
                router.push('/unwind');
              }}
              hitSlop={8}
            >
              <Text style={[styles.seeAllLink, { color: moodTheme.accent }]}>
                Explore all
              </Text>
            </Pressable>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.unwindRail}
            style={styles.unwindRailWrap}
          >
            {UNWIND_EXERCISES.map((exercise) => (
              <Pressable
                key={exercise.id}
                onPress={() => openExercise(exercise)}
                style={styles.unwindTileWrap}
              >
                <SurfaceCard style={styles.unwindTile}>
                  <View
                    style={[
                      styles.unwindIconWrap,
                      { backgroundColor: exercise.accentSoft },
                    ]}
                  >
                    <Ionicons name={exercise.icon} size={20} color={exercise.accent} />
                  </View>
                  <Text style={styles.unwindTileTitle} numberOfLines={1}>
                    {exercise.title}
                  </Text>
                  <Text style={styles.unwindTileSub} numberOfLines={2}>
                    {exercise.subtitle}
                  </Text>
                  <Text style={[styles.unwindTileDuration, { color: exercise.accent }]}>
                    {exercise.durationLabel}
                  </Text>
                </SurfaceCard>
              </Pressable>
            ))}
          </ScrollView>

          {/* Today's Saved Check-Ins */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              {todaysMoods.length > 0 ? "Today's check-ins" : 'Recent check-ins'}
            </Text>
            <Text style={styles.sectionMeta}>
              {todaysMoods.length > 0
                ? `${todaysMoods.length} recorded`
                : `${moods.length} total`}
            </Text>
          </View>

          {(todaysMoods.length > 0 ? todaysMoods : moods.slice(0, 3)).length === 0 ? (
            <SurfaceCard muted style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>Your timeline starts here</Text>
              <Text style={styles.emptyBody}>
                Tap a mood above and save a quick note. Everything stays stored privately
                on your device even when you close the app.
              </Text>
            </SurfaceCard>
          ) : (
            (todaysMoods.length > 0 ? todaysMoods : moods.slice(0, 3)).map((entry) => {
              const entryTheme = getMoodTheme(entry.score);
              return (
                <SurfaceCard key={entry.localId} style={styles.entryCard}>
                  <View style={styles.entryHeader}>
                    <View style={styles.entryLeft}>
                      <MoodCharacter
                        score={entry.score}
                        size={38}
                        animated={false}
                      />
                      <View style={styles.entryTitleBlock}>
                        <Text style={[styles.entryMood, { color: entryTheme.accent }]}>
                          {entryTheme.label}
                        </Text>
                        <Text style={styles.entryTime}>
                          {entry.entryDate === todayKey
                            ? `Today · ${formatTime(entry.createdAt)}`
                            : `${entry.entryDate} · ${formatTime(entry.createdAt)}`}
                        </Text>
                      </View>
                    </View>
                    <Pressable
                      onPress={() => handleDelete(entry.localId)}
                      hitSlop={10}
                      accessibilityLabel="Remove check-in"
                    >
                      <Ionicons
                        name="trash-outline"
                        size={18}
                        color={colors.inkSubtle}
                      />
                    </Pressable>
                  </View>
                  {entry.note ? (
                    <Text style={styles.entryNote}>{entry.note}</Text>
                  ) : null}
                </SurfaceCard>
              );
            })
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SoulBackground>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxl,
  },
  header: {
    marginBottom: spacing.sm,
  },
  overline: {
    ...typography.overline,
    color: colors.inkMuted,
  },
  greeting: {
    ...typography.hero,
    color: colors.ink,
    marginTop: spacing.xxs,
  },
  prompt: {
    ...typography.body,
    color: colors.inkMuted,
    marginTop: spacing.xxs,
  },
  heroSection: {
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  moodLabel: {
    ...typography.title,
    marginTop: spacing.xs,
  },
  moodTagline: {
    ...typography.body,
    color: colors.inkMuted,
    textAlign: 'center',
    marginTop: spacing.xxs,
    paddingHorizontal: spacing.md,
  },
  selectorRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.xs,
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
  },
  moodChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: 4,
    borderRadius: radii.md,
    backgroundColor: 'rgba(255, 253, 250, 0.72)',
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  moodChipText: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.inkMuted,
    marginTop: 4,
  },
  composerCard: {
    marginBottom: spacing.lg,
  },
  fieldLabel: {
    ...typography.caption,
    color: colors.inkMuted,
    marginBottom: spacing.xs,
  },
  noteInput: {
    ...typography.body,
    color: colors.ink,
    minHeight: 82,
    padding: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  saveButton: {
    marginTop: spacing.md,
    paddingVertical: 14,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  postSaveBlock: {
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  toastRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  toastText: {
    ...typography.caption,
    fontWeight: '600',
  },
  unwindPromptCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  unwindPromptBody: {
    flex: 1,
  },
  unwindPromptOverline: {
    ...typography.overline,
    fontSize: 10,
  },
  unwindPromptTitle: {
    ...typography.caption,
    fontSize: 14,
    fontWeight: '700',
    color: colors.ink,
    marginTop: 2,
  },
  unwindPromptSub: {
    fontSize: 12,
    color: colors.inkMuted,
    marginTop: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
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
  seeAllLink: {
    ...typography.caption,
    fontWeight: '700',
  },
  unwindRailWrap: {
    marginHorizontal: -spacing.lg,
    marginBottom: spacing.lg,
  },
  unwindRail: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  unwindTileWrap: {
    width: 172,
  },
  unwindTile: {
    padding: spacing.md,
    height: 152,
    justifyContent: 'space-between',
  },
  unwindIconWrap: {
    width: 36,
    height: 36,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unwindTileTitle: {
    ...typography.caption,
    fontSize: 14,
    fontWeight: '700',
    color: colors.ink,
    marginTop: spacing.xs,
  },
  unwindTileSub: {
    fontSize: 12,
    lineHeight: 16,
    color: colors.inkMuted,
    marginTop: 2,
  },
  unwindTileDuration: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: spacing.xs,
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
    marginTop: spacing.xxs,
  },
  entryCard: {
    marginBottom: spacing.sm,
    padding: spacing.md,
  },
  entryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  entryLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  entryTitleBlock: {
    gap: 2,
  },
  entryMood: {
    fontSize: 15,
    fontWeight: '600',
  },
  entryTime: {
    ...typography.caption,
    color: colors.inkSubtle,
  },
  entryNote: {
    ...typography.body,
    color: colors.ink,
    marginTop: spacing.sm,
    paddingLeft: 50,
  },
});
