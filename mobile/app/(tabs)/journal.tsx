import { useState } from 'react';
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
import type { LocalJournalEntry, MoodScore } from '@/types/entries';
import { formatShortDate, formatTime, toLocalDateString } from '@/utils/date';
import { selectionHaptic, successHaptic } from '@/utils/haptics';

export default function JournalScreen() {
  const journals = useEntriesStore((state) => state.journals);
  const activeThemeMood = useEntriesStore((state) => state.activeThemeMood);
  const dbError = useEntriesStore((state) => state.dbError);
  const initialize = useEntriesStore((state) => state.initialize);
  const saveJournal = useEntriesStore((state) => state.saveJournal);
  const removeJournal = useEntriesStore((state) => state.removeJournal);

  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [moodScore, setMoodScore] = useState<MoodScore | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const theme = getMoodTheme(moodScore ?? activeThemeMood);

  const resetComposer = () => {
    setEditingId(undefined);
    setTitle('');
    setContent('');
    setMoodScore(null);
  };

  const handleEdit = (entry: LocalJournalEntry) => {
    selectionHaptic();
    setEditingId(entry.localId);
    setTitle(entry.title);
    setContent(entry.content);
    setMoodScore(entry.moodScore);
  };

  const handleSave = async () => {
    if (!content.trim() || isSaving) return;
    setIsSaving(true);
    try {
      await saveJournal({
        localId: editingId,
        title,
        content,
        moodScore,
        entryDate: toLocalDateString(),
      });
      successHaptic();
      resetComposer();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save journal entry.';
      Alert.alert('Save failed', msg);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = (localId: string) => {
    Alert.alert('Delete reflection?', 'This private journal entry will be removed.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          if (editingId === localId) resetComposer();
          void removeJournal(localId);
        },
      },
    ]);
  };

  return (
    <SoulBackground moodScore={moodScore ?? activeThemeMood}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <Text style={styles.overline}>Private space</Text>
            <Text style={styles.title}>Journal</Text>
            <Text style={styles.subtitle}>
              Unfiltered reflections stored locally on your device.
            </Text>
          </View>

          {dbError ? (
            <StorageErrorBanner message={dbError} onRetry={() => void initialize()} />
          ) : null}

          <SurfaceCard style={styles.composerCard}>
            <View style={styles.composerHeader}>
              <Text style={styles.composerHeading}>
                {editingId ? 'Editing reflection' : 'New reflection'}
              </Text>
              {editingId ? (
                <Pressable onPress={resetComposer}>
                  <Text style={[styles.cancelText, { color: theme.accent }]}>Cancel</Text>
                </Pressable>
              ) : null}
            </View>

            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="Title (optional)"
              placeholderTextColor={colors.inkSubtle}
              style={styles.titleInput}
              maxLength={120}
            />

            <TextInput
              value={content}
              onChangeText={setContent}
              placeholder="Write freely — no prompts, no pressure..."
              placeholderTextColor={colors.inkSubtle}
              multiline
              textAlignVertical="top"
              style={styles.bodyInput}
            />

            {/* Optional emotional tag */}
            <Text style={styles.tagLabel}>Emotional tone (optional)</Text>
            <View style={styles.moodTagRow}>
              {MOOD_LIST.map((item) => {
                const selected = moodScore === item.score;
                return (
                  <Pressable
                    key={item.score}
                    onPress={() => {
                      selectionHaptic();
                      setMoodScore(selected ? null : item.score);
                    }}
                    style={[
                      styles.moodPill,
                      selected && {
                        backgroundColor: item.accentSoft,
                        borderColor: item.accent,
                      },
                    ]}
                  >
                    <View
                      style={[styles.moodDot, { backgroundColor: item.accent }]}
                    />
                    <Text
                      style={[
                        styles.moodPillText,
                        selected && { color: item.accent, fontWeight: '700' },
                      ]}
                    >
                      {item.shortLabel}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Pressable
              onPress={() => void handleSave()}
              disabled={!content.trim() || isSaving}
              style={({ pressed }) => [
                styles.saveButton,
                { backgroundColor: theme.accent },
                (!content.trim() || isSaving) && styles.saveButtonDisabled,
                pressed && styles.saveButtonPressed,
              ]}
            >
              <Text style={styles.saveButtonText}>
                {isSaving
                  ? 'Saving...'
                  : editingId
                    ? 'Update reflection'
                    : 'Save reflection'}
              </Text>
            </Pressable>
          </SurfaceCard>

          <View style={styles.listHeader}>
            <Text style={styles.sectionTitle}>Saved reflections</Text>
            <Text style={styles.sectionMeta}>{journals.length} entries</Text>
          </View>

          {journals.length === 0 ? (
            <SurfaceCard muted>
              <Text style={styles.emptyTitle}>Nothing written yet</Text>
              <Text style={styles.emptyBody}>
                Even two honest sentences can help untangle a heavy day.
              </Text>
            </SurfaceCard>
          ) : (
            journals.map((entry) => {
              const tone = entry.moodScore ? getMoodTheme(entry.moodScore) : null;
              return (
                <Pressable
                  key={entry.localId}
                  onPress={() => handleEdit(entry)}
                >
                  <SurfaceCard style={styles.entryCard}>
                    <View style={styles.entryTop}>
                      <View style={styles.entryMetaRow}>
                        {entry.moodScore ? (
                          <MoodCharacter
                            score={entry.moodScore}
                            size={28}
                            animated={false}
                          />
                        ) : null}
                        <Text style={styles.entryDate}>
                          {formatShortDate(entry.entryDate)} · {formatTime(entry.updatedAt)}
                        </Text>
                      </View>
                      <Pressable
                        onPress={() => handleDelete(entry.localId)}
                        hitSlop={10}
                        accessibilityLabel="Delete reflection"
                      >
                        <Ionicons
                          name="trash-outline"
                          size={18}
                          color={colors.inkSubtle}
                        />
                      </Pressable>
                    </View>

                    {entry.title ? (
                      <Text style={styles.entryTitle}>{entry.title}</Text>
                    ) : null}
                    <Text style={styles.entryBody} numberOfLines={4}>
                      {entry.content}
                    </Text>

                    {tone ? (
                      <View
                        style={[
                          styles.toneBadge,
                          { backgroundColor: tone.accentSoft },
                        ]}
                      >
                        <Text style={[styles.toneBadgeText, { color: tone.accent }]}>
                          {tone.label}
                        </Text>
                      </View>
                    ) : null}
                  </SurfaceCard>
                </Pressable>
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
  composerCard: {
    marginBottom: spacing.lg,
  },
  composerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  composerHeading: {
    ...typography.subtitle,
    color: colors.ink,
    fontWeight: '600',
  },
  cancelText: {
    ...typography.caption,
    fontWeight: '600',
  },
  titleInput: {
    ...typography.subtitle,
    color: colors.ink,
    paddingVertical: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    marginBottom: spacing.sm,
  },
  bodyInput: {
    ...typography.body,
    color: colors.ink,
    minHeight: 120,
    padding: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tagLabel: {
    ...typography.caption,
    color: colors.inkMuted,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  moodTagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  moodPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  moodDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  moodPillText: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.inkMuted,
  },
  saveButton: {
    marginTop: spacing.md,
    paddingVertical: 14,
    borderRadius: radii.full,
    alignItems: 'center',
  },
  saveButtonDisabled: {
    opacity: 0.45,
  },
  saveButtonPressed: {
    opacity: 0.9,
  },
  saveButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  listHeader: {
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
  entryCard: {
    marginBottom: spacing.sm,
    padding: spacing.md,
  },
  entryTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  entryMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  entryDate: {
    ...typography.caption,
    color: colors.inkSubtle,
  },
  entryTitle: {
    ...typography.subtitle,
    color: colors.ink,
    fontWeight: '600',
    marginTop: spacing.xs,
  },
  entryBody: {
    ...typography.body,
    color: colors.inkMuted,
    marginTop: spacing.xxs,
  },
  toneBadge: {
    alignSelf: 'flex-start',
    marginTop: spacing.sm,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.full,
  },
  toneBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
