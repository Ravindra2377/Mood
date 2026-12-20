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
import { Ionicons } from '@expo/vector-icons';
import { MoodCharacter } from '@/components/MoodCharacter';
import { SoulBackground } from '@/components/SoulBackground';
import { StorageErrorBanner } from '@/components/StorageErrorBanner';
import { SurfaceCard } from '@/components/SurfaceCard';
import { useEntriesStore } from '@/store/entriesStore';
import { colors, getMoodTheme, MOOD_LIST, radii, spacing, typography } from '@/theme';
import type { MoodScore } from '@/types/entries';
import { formatLongDate, formatTime, getGreeting, toLocalDateString } from '@/utils/date';
import { selectionHaptic, successHaptic } from '@/utils/haptics';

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
  const [savedToast, setSavedToast] = useState<string | null>(null);

  const todayKey = toLocalDateString();
  const moodTheme = getMoodTheme(selectedScore);

  const todaysMoods = useMemo(
    () => moods.filter((m) => m.entryDate === todayKey),
    [moods, todayKey]
  );

  const handleSelectMood = (score: MoodScore) => {
    selectionHaptic();
    setSelectedScore(score);
    setActiveThemeMood(score);
    setSavedToast(null);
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
      setSavedToast('Check-in saved privately on this device.');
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

            {savedToast ? (
              <View style={styles.toastRow}>
                <Ionicons name="checkmark-circle" size={16} color={moodTheme.accent} />
                <Text style={[styles.toastText, { color: moodTheme.accent }]}>
                  {savedToast}
                </Text>
              </View>
            ) : null}
          </SurfaceCard>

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
  toastRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: spacing.sm,
  },
  toastText: {
    ...typography.caption,
    fontWeight: '600',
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
