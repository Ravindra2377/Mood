import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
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
import { PageContainer } from '@/components/PageContainer';
import { SoulBackground } from '@/components/SoulBackground';
import { StorageErrorBanner } from '@/components/StorageErrorBanner';
import { SurfaceCard } from '@/components/SurfaceCard';
import { useEntriesStore } from '@/store/entriesStore';
import { colors, fonts, getMoodTheme, MOOD_LIST, radii, spacing, typography } from '@/theme';
import type { LocalJournalEntry, MoodScore } from '@/types/entries';
import { formatLongDate, formatShortDate, formatTime, toLocalDateString } from '@/utils/date';
import { selectionHaptic, successHaptic } from '@/utils/haptics';

const WRITING_PROMPTS = [
  {
    title: 'A quiet pause',
    question: 'What sat quietly on your mind today?',
    tint: '#DCD6F7',
    accent: '#675B9E',
  },
  {
    title: 'Small steadiness',
    question: 'What was one small moment that steadied you?',
    tint: '#E2F1EA',
    accent: '#357A60',
  },
  {
    title: 'Unsaid words',
    question: 'What would feel lighter if you put it into words?',
    tint: '#F7D1BE',
    accent: '#C4634C',
  },
  {
    title: 'Warm gratitude',
    question: 'Name one ordinary thing you feel grateful for right now.',
    tint: '#F8E5A6',
    accent: '#B88224',
  },
] as const;

export default function JournalScreen() {
  const journals = useEntriesStore((state) => state.journals);
  const activeThemeMood = useEntriesStore((state) => state.activeThemeMood);
  const dbError = useEntriesStore((state) => state.dbError);
  const initialize = useEntriesStore((state) => state.initialize);
  const saveJournal = useEntriesStore((state) => state.saveJournal);
  const removeJournal = useEntriesStore((state) => state.removeJournal);

  const [isWriterOpen, setIsWriterOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [activePrompt, setActivePrompt] = useState<string | null>(null);
  const [moodScore, setMoodScore] = useState<MoodScore | null>(activeThemeMood);
  const [isSaving, setIsSaving] = useState(false);

  const pageTheme = getMoodTheme(activeThemeMood);
  const writerTheme = getMoodTheme(moodScore ?? activeThemeMood);

  const openNewPage = (promptQuestion?: string) => {
    selectionHaptic();
    setEditingId(undefined);
    setTitle('');
    setContent('');
    setActivePrompt(promptQuestion ?? null);
    setMoodScore(activeThemeMood);
    setIsWriterOpen(true);
  };

  const openExistingPage = (entry: LocalJournalEntry) => {
    selectionHaptic();
    setEditingId(entry.localId);
    setTitle(entry.title);
    setContent(entry.content);
    setActivePrompt(null);
    setMoodScore(entry.moodScore ?? activeThemeMood);
    setIsWriterOpen(true);
  };

  const closeWriter = () => {
    setIsWriterOpen(false);
    setEditingId(undefined);
    setActivePrompt(null);
  };

  const handleSave = async () => {
    if (!content.trim() || isSaving) return;
    setIsSaving(true);
    try {
      await saveJournal({
        localId: editingId,
        title: title.trim() || (activePrompt ?? ''),
        content,
        moodScore,
        entryDate: toLocalDateString(),
      });
      successHaptic();
      closeWriter();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save journal entry.';
      Alert.alert('Save failed', msg);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = (localId: string) => {
    Alert.alert('Delete this page?', 'This reflection will be permanently removed.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          void removeJournal(localId);
        },
      },
    ]);
  };

  return (
    <SoulBackground moodScore={activeThemeMood}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <PageContainer>
          {/* Diary Header */}
          <View style={styles.header}>
            <Text style={styles.overline}>Personal diary</Text>
            <Text style={styles.title}>Journal</Text>
            <Text style={styles.subtitle}>
              Quiet pages for honest thoughts, tucked safely on your device.
            </Text>
          </View>

          {dbError ? (
            <StorageErrorBanner message={dbError} onRetry={() => void initialize()} />
          ) : null}

          {/* Primary Open Fresh Page CTA */}
          <Pressable
            onPress={() => openNewPage()}
            style={({ pressed }) => [
              styles.freshPageCard,
              {
                backgroundColor: pageTheme.accent,
              },
              pressed && { opacity: 0.92, transform: [{ scale: 0.99 }] },
            ]}
          >
            <View style={styles.freshPageCopy}>
              <Text style={styles.freshPageOverline}>{formatLongDate()}</Text>
              <Text style={styles.freshPageTitle}>Open a fresh page</Text>
              <Text style={styles.freshPageSub}>
                Distraction-free writing with no pressure and no word count.
              </Text>
            </View>
            <View style={styles.freshPageIcon}>
              <Ionicons name="create-outline" size={24} color={pageTheme.accent} />
            </View>
          </Pressable>

          {/* Optional Writing Prompts */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Gentle prompts</Text>
            <Text style={styles.sectionMeta}>Optional</Text>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.promptsRail}
            style={styles.promptsWrap}
          >
            {WRITING_PROMPTS.map((prompt) => (
              <Pressable
                key={prompt.title}
                onPress={() => openNewPage(prompt.question)}
                style={[styles.promptCard, { backgroundColor: prompt.tint }]}
              >
                <Text style={[styles.promptTitle, { color: prompt.accent }]}>
                  {prompt.title}
                </Text>
                <Text style={styles.promptQuestion}>{prompt.question}</Text>
                <View style={styles.promptFooter}>
                  <Text style={[styles.promptCta, { color: prompt.accent }]}>
                    Write with this
                  </Text>
                  <Ionicons name="arrow-forward" size={14} color={prompt.accent} />
                </View>
              </Pressable>
            ))}
          </ScrollView>

          {/* Individual Diary Cover Cards */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Your pages</Text>
            <Text style={styles.sectionMeta}>
              {journals.length} {journals.length === 1 ? 'entry' : 'entries'}
            </Text>
          </View>

          {journals.length === 0 ? (
            <SurfaceCard style={styles.emptyDiaryCard}>
              <MoodCharacter score={activeThemeMood} size={74} animated />
              <Text style={styles.emptyTitle}>Your diary is waiting</Text>
              <Text style={styles.emptyBody}>
                Tap “Open a fresh page” or pick a gentle prompt above. Each entry becomes
                a mood-tinted cover you can revisit anytime.
              </Text>
            </SurfaceCard>
          ) : (
            <View style={styles.coversList}>
              {journals.map((entry) => {
                const entryTheme = getMoodTheme(entry.moodScore ?? 3);
                return (
                  <Pressable
                    key={entry.localId}
                    onPress={() => openExistingPage(entry)}
                  >
                    <View
                      style={[
                        styles.diaryCover,
                        { backgroundColor: entryTheme.accentSoft },
                      ]}
                    >
                      {/* Book spine accent */}
                      <View
                        style={[
                          styles.diarySpine,
                          { backgroundColor: entryTheme.accent },
                        ]}
                      />

                      <View style={styles.diaryContent}>
                        <View style={styles.diaryTopRow}>
                          <View style={styles.diaryMetaLeft}>
                            <MoodCharacter
                              score={entry.moodScore ?? 3}
                              size={30}
                              animated={false}
                            />
                            <Text style={[styles.diaryDate, { color: entryTheme.accent }]}>
                              {formatShortDate(entry.entryDate)} · {formatTime(entry.updatedAt)}
                            </Text>
                          </View>
                          <Pressable
                            onPress={() => handleDelete(entry.localId)}
                            hitSlop={10}
                            accessibilityLabel="Delete journal page"
                          >
                            <Ionicons
                              name="trash-outline"
                              size={17}
                              color={colors.inkMuted}
                            />
                          </Pressable>
                        </View>

                        <Text style={styles.diaryTitle} numberOfLines={2}>
                          {entry.title || 'Untitled reflection'}
                        </Text>
                        <Text style={styles.diaryExcerpt} numberOfLines={3}>
                          {entry.content}
                        </Text>
                      </View>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}
        </PageContainer>
      </ScrollView>

      {/* Distraction-Free Full-Screen Diary Writing Modal */}
      <Modal
        visible={isWriterOpen}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={closeWriter}
      >
        <SoulBackground moodScore={moodScore ?? activeThemeMood}>
          <KeyboardAvoidingView
            style={styles.flex}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <PageContainer style={styles.writerContainer}>
              {/* Writer Top Bar */}
              <View style={styles.writerTopBar}>
                <Pressable onPress={closeWriter} style={styles.writerCloseBtn}>
                  <Ionicons name="close" size={22} color={colors.ink} />
                </Pressable>
                <Text style={styles.writerDate}>{formatLongDate()}</Text>
                <Pressable
                  onPress={() => void handleSave()}
                  disabled={!content.trim() || isSaving}
                  style={[
                    styles.writerSavePill,
                    { backgroundColor: writerTheme.accent },
                    (!content.trim() || isSaving) && { opacity: 0.45 },
                  ]}
                >
                  <Text style={styles.writerSaveText}>
                    {isSaving ? 'Saving...' : 'Save'}
                  </Text>
                </Pressable>
              </View>

              <ScrollView
                style={styles.flex}
                contentContainerStyle={styles.writerScroll}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                {activePrompt ? (
                  <View
                    style={[
                      styles.promptBanner,
                      { backgroundColor: writerTheme.accentSoft },
                    ]}
                  >
                    <Text style={[styles.promptBannerText, { color: writerTheme.accent }]}>
                      “{activePrompt}”
                    </Text>
                  </View>
                ) : null}

                <TextInput
                  value={title}
                  onChangeText={setTitle}
                  placeholder="Give this page a title..."
                  placeholderTextColor={colors.inkSubtle}
                  style={styles.writerTitleInput}
                  maxLength={120}
                />

                <TextInput
                  value={content}
                  onChangeText={setContent}
                  placeholder="Begin wherever you are..."
                  placeholderTextColor={colors.inkSubtle}
                  multiline
                  textAlignVertical="top"
                  autoFocus
                  style={styles.writerBodyInput}
                />
              </ScrollView>

              {/* Subtle Mood Seal Bar at bottom of writer */}
              <View style={styles.writerFooter}>
                <Text style={styles.sealLabel}>Page colour & tone</Text>
                <View style={styles.sealRow}>
                  {MOOD_LIST.map((item) => {
                    const selected = moodScore === item.score;
                    return (
                      <Pressable
                        key={item.score}
                        onPress={() => {
                          selectionHaptic();
                          setMoodScore(item.score);
                        }}
                        style={[
                          styles.sealPill,
                          selected && {
                            backgroundColor: item.accentSoft,
                            borderColor: item.accent,
                          },
                        ]}
                      >
                        <View
                          style={[styles.sealDot, { backgroundColor: item.accent }]}
                        />
                        <Text
                          style={[
                            styles.sealText,
                            selected && { color: item.accent, fontFamily: fonts.bodyBold },
                          ]}
                        >
                          {item.shortLabel}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </PageContainer>
          </KeyboardAvoidingView>
        </SoulBackground>
      </Modal>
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
  freshPageCard: {
    borderRadius: radii.xl,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  freshPageCopy: {
    flex: 1,
  },
  freshPageOverline: {
    ...typography.overline,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  freshPageTitle: {
    ...typography.title,
    color: '#FFFFFF',
    marginTop: 4,
  },
  freshPageSub: {
    ...typography.caption,
    color: 'rgba(255, 255, 255, 0.86)',
    marginTop: 4,
  },
  freshPageIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeader: {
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
  promptsWrap: {
    marginHorizontal: -spacing.lg,
    marginBottom: spacing.xl,
  },
  promptsRail: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  promptCard: {
    width: 215,
    borderRadius: radii.lg,
    padding: spacing.md,
    justifyContent: 'space-between',
    minHeight: 142,
  },
  promptTitle: {
    ...typography.overline,
    fontSize: 10,
  },
  promptQuestion: {
    fontFamily: fonts.headingRegular,
    fontSize: 17,
    lineHeight: 23,
    color: colors.ink,
    marginTop: spacing.xs,
  },
  promptFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.md,
  },
  promptCta: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 12,
  },
  emptyDiaryCard: {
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
    marginTop: 6,
  },
  coversList: {
    gap: spacing.md,
  },
  diaryCover: {
    borderRadius: radii.lg,
    flexDirection: 'row',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  diarySpine: {
    width: 8,
  },
  diaryContent: {
    flex: 1,
    padding: spacing.md,
  },
  diaryTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  diaryMetaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  diaryDate: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 12,
  },
  diaryTitle: {
    ...typography.title,
    fontSize: 20,
    color: colors.ink,
    marginTop: spacing.xs,
  },
  diaryExcerpt: {
    ...typography.body,
    color: colors.inkMuted,
    marginTop: 4,
  },
  // Full-screen distraction-free writer styles
  writerContainer: {
    flex: 1,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  writerTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  writerCloseBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  writerDate: {
    fontFamily: fonts.headingItalic,
    fontSize: 15,
    color: colors.inkMuted,
  },
  writerSavePill: {
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
    borderRadius: radii.full,
  },
  writerSaveText: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    color: '#FFFFFF',
  },
  writerScroll: {
    paddingBottom: spacing.xl,
  },
  promptBanner: {
    padding: spacing.md,
    borderRadius: radii.md,
    marginBottom: spacing.md,
  },
  promptBannerText: {
    fontFamily: fonts.headingItalic,
    fontSize: 16,
    lineHeight: 23,
  },
  writerTitleInput: {
    fontFamily: fonts.headingSemiBold,
    fontSize: 26,
    lineHeight: 34,
    color: colors.ink,
    marginBottom: spacing.md,
  },
  writerBodyInput: {
    fontFamily: fonts.bodyRegular,
    fontSize: 17,
    lineHeight: 28,
    color: colors.ink,
    minHeight: 320,
  },
  writerFooter: {
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  sealLabel: {
    ...typography.caption,
    color: colors.inkMuted,
    marginBottom: spacing.xs,
  },
  sealRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  sealPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: radii.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sealDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  sealText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
    color: colors.inkMuted,
  },
});
