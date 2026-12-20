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
import { PageContainer } from '@/components/PageContainer';
import { SoulBackground } from '@/components/SoulBackground';
import { StorageErrorBanner } from '@/components/StorageErrorBanner';
import { SurfaceCard } from '@/components/SurfaceCard';
import { UnwindIllustration } from '@/components/UnwindIllustration';
import {
  getRecommendedExerciseForMood,
  UNWIND_EXERCISES,
  type UnwindExercise,
} from '@/features/unwind/exercises';
import { useEntriesStore } from '@/store/entriesStore';
import { useProfileStore } from '@/store/profileStore';
import { colors, fonts, getMoodTheme, MOOD_LIST, radii, spacing, typography } from '@/theme';
import type { MoodScore } from '@/types/entries';
import { formatLongDate, formatTime, getGreeting, toLocalDateString } from '@/utils/date';
import { selectionHaptic, softImpactHaptic, successHaptic } from '@/utils/haptics';

const QUICK_FEELING_WORDS = [
  'Peaceful',
  'Grateful',
  'Restless',
  'Tired',
  'Hopeful',
  'Reflective',
] as const;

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

  const displayName = useProfileStore((state) => state.displayName);

  const [selectedScore, setSelectedScore] = useState<MoodScore>(activeThemeMood);
  const [note, setNote] = useState('');
  const [showWhisper, setShowWhisper] = useState(false);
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

  const greetingText = displayName
    ? `${getGreeting()}, ${displayName}`
    : getGreeting();

  const initialLetter = displayName ? displayName.charAt(0).toUpperCase() : null;

  const handleSelectMood = (score: MoodScore) => {
    selectionHaptic();
    setSelectedScore(score);
    setActiveThemeMood(score);
    setLastSavedScore(null);
    setShowWhisper(false);
  };

  const handleCharacterTap = () => {
    softImpactHaptic();
    setShowWhisper((prev) => !prev);
  };

  const appendFeelingWord = (word: string) => {
    selectionHaptic();
    setNote((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return `Feeling ${word.toLowerCase()} today.`;
      if (trimmed.toLowerCase().includes(word.toLowerCase())) return prev;
      return `${trimmed} ${word}`;
    });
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

  const visibleEntries = todaysMoods.length > 0 ? todaysMoods : moods.slice(0, 3);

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
          <PageContainer>
            {/* Header with Top-Right Profile Avatar */}
            <View style={styles.headerRow}>
              <View style={styles.headerCopy}>
                <Text style={styles.overline}>{formatLongDate()}</Text>
                <Text style={styles.greeting}>{greetingText}</Text>
              </View>
              <Pressable
                onPress={() => {
                  selectionHaptic();
                  router.push('/profile');
                }}
                hitSlop={10}
                accessibilityLabel="Open profile and appearance settings"
                style={[
                  styles.profileAvatar,
                  {
                    backgroundColor: moodTheme.accentSoft,
                    borderColor: moodTheme.accent,
                  },
                ]}
              >
                {initialLetter ? (
                  <Text style={[styles.avatarInitial, { color: moodTheme.accent }]}>
                    {initialLetter}
                  </Text>
                ) : (
                  <Ionicons name="person-outline" size={20} color={moodTheme.accent} />
                )}
              </Pressable>
            </View>

            {dbError ? (
              <StorageErrorBanner message={dbError} onRetry={() => void initialize()} />
            ) : null}

            {/* Centrepiece Animated Blinking Mood Character */}
            <View style={styles.heroSection}>
              <MoodCharacter
                score={selectedScore}
                size={172}
                selected
                animated
                showFlourishes
                onPress={handleCharacterTap}
              />
              <Text style={[styles.moodLabel, { color: moodTheme.accent }]}>
                {moodTheme.label}
              </Text>
              <Text style={styles.moodTagline}>
                {showWhisper ? `“${moodTheme.whisper}”` : moodTheme.tagline}
              </Text>
            </View>

            {/* Compact Floating Mood Dock */}
            <View style={styles.moodDock}>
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
                      styles.dockItem,
                      isSelected && {
                        backgroundColor: item.accentSoft,
                        borderColor: item.accent,
                      },
                    ]}
                  >
                    <MoodCharacter
                      score={item.score}
                      size={40}
                      selected={isSelected}
                      animated={false}
                    />
                    <Text
                      style={[
                        styles.dockLabel,
                        isSelected && { color: item.accent, fontFamily: fonts.bodyBold },
                      ]}
                      numberOfLines={1}
                    >
                      {item.shortLabel}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Warm Check-In Composer */}
            <SurfaceCard style={styles.composerCard}>
              <Text style={styles.cardQuestion}>What is sitting with you right now?</Text>

              {/* Quick feeling chips */}
              <View style={styles.wordChipsRow}>
                {QUICK_FEELING_WORDS.map((word) => (
                  <Pressable
                    key={word}
                    onPress={() => appendFeelingWord(word)}
                    style={({ pressed }) => [
                      styles.wordChip,
                      pressed && { backgroundColor: moodTheme.accentSoft },
                    ]}
                  >
                    <Text style={styles.wordChipText}>{word}</Text>
                  </Pressable>
                ))}
              </View>

              <TextInput
                value={note}
                onChangeText={setNote}
                placeholder="Add a brief note (optional)..."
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

              {/* Post-check-in Unwind invitation */}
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
                    <UnwindIllustration id={suggestedExercise.id} size={48} />
                    <View style={styles.unwindPromptBody}>
                      <Text style={[styles.unwindPromptOverline, { color: moodTheme.accent }]}>
                        Take a moment to unwind
                      </Text>
                      <Text style={styles.unwindPromptTitle}>
                        {suggestedExercise.title} · {suggestedExercise.durationLabel}
                      </Text>
                    </View>
                    <Ionicons name="arrow-forward-circle" size={26} color={moodTheme.accent} />
                  </Pressable>
                </View>
              ) : null}
            </SurfaceCard>

            {/* Illustrated Unwind Quick Shelf */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Unwind right now</Text>
              <Pressable
                onPress={() => {
                  selectionHaptic();
                  router.push('/(tabs)/unwind');
                }}
                hitSlop={8}
              >
                <Text style={[styles.seeAllLink, { color: moodTheme.accent }]}>
                  See all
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
                    <UnwindIllustration id={exercise.id} size={56} />
                    <Text style={styles.unwindTileTitle} numberOfLines={1}>
                      {exercise.title}
                    </Text>
                    <Text style={[styles.unwindTileDuration, { color: exercise.accent }]}>
                      {exercise.durationLabel}
                    </Text>
                  </SurfaceCard>
                </Pressable>
              ))}
            </ScrollView>

            {/* Today's / Recent Check-Ins */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>
                {todaysMoods.length > 0 ? "Today's check-ins" : 'Recent check-ins'}
              </Text>
              <Text style={styles.sectionMeta}>
                {todaysMoods.length > 0
                  ? `${todaysMoods.length} today`
                  : `${moods.length} total`}
              </Text>
            </View>

            {visibleEntries.length === 0 ? (
              <SurfaceCard muted style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>Your emotional story starts here</Text>
                <Text style={styles.emptyBody}>
                  Tap a mood above and record a check-in. You can revisit every entry on
                  your calendar and insights anytime.
                </Text>
              </SurfaceCard>
            ) : (
              visibleEntries.map((entry) => {
                const entryTheme = getMoodTheme(entry.score);
                return (
                  <SurfaceCard key={entry.localId} style={styles.entryCard}>
                    <View style={styles.entryHeader}>
                      <View style={styles.entryLeft}>
                        <MoodCharacter
                          score={entry.score}
                          size={42}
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
          </PageContainer>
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
    paddingTop: spacing.md,
    paddingBottom: spacing.xxl,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  headerCopy: {
    flex: 1,
  },
  overline: {
    ...typography.overline,
    color: colors.inkMuted,
  },
  greeting: {
    ...typography.hero,
    color: colors.ink,
    marginTop: 2,
  },
  profileAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontFamily: fonts.headingSemiBold,
    fontSize: 18,
  },
  heroSection: {
    alignItems: 'center',
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
  },
  moodLabel: {
    ...typography.title,
    fontSize: 28,
    marginTop: spacing.xs,
  },
  moodTagline: {
    fontFamily: fonts.headingItalic,
    fontSize: 16,
    lineHeight: 23,
    color: colors.inkMuted,
    textAlign: 'center',
    marginTop: 4,
    paddingHorizontal: spacing.md,
  },
  moodDock: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.86)',
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 6,
    marginBottom: spacing.lg,
    gap: 4,
  },
  dockItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 2,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  dockLabel: {
    fontFamily: fonts.bodyMedium,
    fontSize: 11,
    color: colors.inkMuted,
    marginTop: 2,
  },
  composerCard: {
    marginBottom: spacing.xl,
  },
  cardQuestion: {
    ...typography.subtitle,
    color: colors.ink,
    marginBottom: spacing.sm,
  },
  wordChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: spacing.sm,
  },
  wordChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.full,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  wordChipText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
    color: colors.inkMuted,
  },
  noteInput: {
    ...typography.body,
    color: colors.ink,
    minHeight: 78,
    padding: spacing.sm,
    borderRadius: radii.sm,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  saveButton: {
    marginTop: spacing.md,
    paddingVertical: 15,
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
    fontFamily: fonts.bodySemiBold,
    fontSize: 15,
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
    fontFamily: fonts.bodySemiBold,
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
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    color: colors.ink,
    marginTop: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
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
  seeAllLink: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 13,
  },
  unwindRailWrap: {
    marginHorizontal: -spacing.lg,
    marginBottom: spacing.xl,
  },
  unwindRail: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  unwindTileWrap: {
    width: 150,
  },
  unwindTile: {
    padding: spacing.md,
    alignItems: 'center',
    gap: 6,
  },
  unwindTileTitle: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 13,
    color: colors.ink,
    marginTop: 4,
    textAlign: 'center',
  },
  unwindTileDuration: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 11,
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
    fontFamily: fonts.bodySemiBold,
    fontSize: 15,
  },
  entryTime: {
    ...typography.caption,
    color: colors.inkSubtle,
  },
  entryNote: {
    ...typography.body,
    color: colors.ink,
    marginTop: spacing.sm,
    paddingLeft: 54,
  },
});
