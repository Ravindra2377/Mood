import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { MoodCharacter } from '@/components/MoodCharacter';
import { PageContainer } from '@/components/PageContainer';
import { SoulBackground } from '@/components/SoulBackground';
import { SurfaceCard } from '@/components/SurfaceCard';
import { useApiHealth } from '@/hooks/useApiHealth';
import { useEntriesStore } from '@/store/entriesStore';
import { useProfileStore } from '@/store/profileStore';
import { colors, fonts, getMoodTheme, MOOD_LIST, radii, spacing, typography } from '@/theme';
import { selectionHaptic, successHaptic } from '@/utils/haptics';

export default function ProfileScreen() {
  const moods = useEntriesStore((state) => state.moods);
  const journals = useEntriesStore((state) => state.journals);
  const activeThemeMood = useEntriesStore((state) => state.activeThemeMood);
  const setActiveThemeMood = useEntriesStore((state) => state.setActiveThemeMood);
  const clearLocalData = useEntriesStore((state) => state.clearLocalData);

  const displayName = useProfileStore((state) => state.displayName);
  const setDisplayName = useProfileStore((state) => state.setDisplayName);

  const [nameDraft, setNameDraft] = useState(displayName);
  const [nameSaved, setNameSaved] = useState(false);

  const { isLoading: checking, isError: offline } = useApiHealth();
  const activeTheme = getMoodTheme(activeThemeMood);

  const handleSaveName = async () => {
    await setDisplayName(nameDraft);
    successHaptic();
    setNameSaved(true);
    setTimeout(() => setNameSaved(false), 2000);
  };

  const confirmDeleteData = () => {
    Alert.alert(
      'Delete your saved entries?',
      'This will permanently remove all mood check-ins and journal reflections saved on this device.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete my data',
          style: 'destructive',
          onPress: () => {
            void clearLocalData();
          },
        },
      ]
    );
  };

  return (
    <SoulBackground moodScore={activeThemeMood}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <PageContainer>
          {/* Top navigation bar */}
          <View style={styles.topBar}>
            <Pressable
              onPress={() => router.back()}
              hitSlop={10}
              style={styles.backButton}
              accessibilityLabel="Back"
            >
              <Ionicons name="arrow-back" size={20} color={colors.ink} />
            </Pressable>
            <Text style={styles.topLabel}>Your Space</Text>
            <View style={styles.topSpacer} />
          </View>

          {/* Warm identity header */}
          <View style={styles.identityHeader}>
            <MoodCharacter score={activeThemeMood} size={86} selected animated />
            <Text style={styles.title}>
              {displayName ? displayName : 'Your Profile'}
            </Text>
            <Text style={styles.subtitle}>
              Private by default. Everything you share stays yours.
            </Text>
          </View>

          {/* Personalised greeting name */}
          <SurfaceCard style={styles.card}>
            <Text style={styles.cardTitle}>Your name</Text>
            <Text style={styles.cardBody}>
              Used gently to personalise your daily greetings.
            </Text>
            <View style={styles.nameRow}>
              <TextInput
                value={nameDraft}
                onChangeText={setNameDraft}
                placeholder="What should SOUL call you?"
                placeholderTextColor={colors.inkSubtle}
                style={styles.nameInput}
                maxLength={40}
              />
              <Pressable
                onPress={() => void handleSaveName()}
                style={[styles.saveChip, { backgroundColor: activeTheme.accent }]}
              >
                <Text style={styles.saveChipText}>
                  {nameSaved ? 'Saved' : 'Save'}
                </Text>
              </Pressable>
            </View>
          </SurfaceCard>

          {/* Saved on this device */}
          <SurfaceCard style={styles.card}>
            <View style={styles.rowHeader}>
              <Ionicons name="shield-checkmark-outline" size={20} color={activeTheme.accent} />
              <Text style={styles.cardTitle}>Saved on this device</Text>
            </View>
            <Text style={styles.cardBody}>
              Your reflections and check-ins are stored privately on your device so SOUL
              is always ready, even offline.
            </Text>
            <View style={styles.statsRow}>
              <View style={styles.statBox}>
                <Text style={styles.statNumber}>{moods.length}</Text>
                <Text style={styles.statLabel}>Check-ins</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statNumber}>{journals.length}</Text>
                <Text style={styles.statLabel}>Reflections</Text>
              </View>
            </View>
          </SurfaceCard>

          {/* Appearance */}
          <SurfaceCard style={styles.card}>
            <View style={styles.rowHeader}>
              <Ionicons name="color-palette-outline" size={20} color={activeTheme.accent} />
              <Text style={styles.cardTitle}>Appearance</Text>
            </View>
            <Text style={styles.cardBody}>
              SOUL softly reflects the tone of your latest check-in. Tap any palette to
              preview it.
            </Text>
            <View style={styles.paletteRow}>
              {MOOD_LIST.map((item) => {
                const selected = item.score === activeThemeMood;
                return (
                  <Pressable
                    key={item.score}
                    onPress={() => {
                      selectionHaptic();
                      setActiveThemeMood(item.score);
                    }}
                    style={styles.swatchItem}
                  >
                    <View
                      style={[
                        styles.swatch,
                        { backgroundColor: item.characterFill, borderColor: item.accent },
                        selected && styles.swatchSelected,
                      ]}
                    />
                    <Text
                      style={[
                        styles.swatchLabel,
                        selected && { color: item.accent, fontFamily: fonts.bodyBold },
                      ]}
                    >
                      {item.shortLabel}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </SurfaceCard>

          {/* Connection status */}
          <SurfaceCard style={styles.card}>
            <View style={styles.rowHeader}>
              <Ionicons name="cloud-outline" size={20} color={activeTheme.accent} />
              <Text style={styles.cardTitle}>Connection status</Text>
            </View>
            <View style={styles.statusRow}>
              <View
                style={[
                  styles.statusDot,
                  { backgroundColor: offline ? colors.warning : colors.primary },
                ]}
              />
              <Text style={styles.statusText}>
                {checking
                  ? 'Checking connection...'
                  : offline
                    ? 'Working offline · your entries remain safe on this device'
                    : 'Connected and ready'}
              </Text>
            </View>
          </SurfaceCard>

          {/* Delete my data */}
          <SurfaceCard style={styles.card}>
            <View style={styles.rowHeader}>
              <Ionicons name="lock-closed-outline" size={20} color={colors.danger} />
              <Text style={styles.cardTitle}>Privacy</Text>
            </View>
            <Text style={styles.cardBody}>
              You stay in complete control of your reflections and can clear them at any
              time.
            </Text>
            <Pressable
              onPress={confirmDeleteData}
              disabled={moods.length === 0 && journals.length === 0}
              style={({ pressed }) => [
                styles.dangerButton,
                moods.length === 0 && journals.length === 0 && styles.disabledButton,
                pressed && { opacity: 0.85 },
              ]}
            >
              <Text style={styles.dangerButtonText}>Delete my data</Text>
            </Pressable>
          </SurfaceCard>

          <Text style={styles.footerText}>SOUL · Calm emotional clarity</Text>
        </PageContainer>
      </ScrollView>
    </SoulBackground>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topLabel: {
    ...typography.overline,
    color: colors.inkMuted,
  },
  topSpacer: {
    width: 40,
  },
  identityHeader: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    ...typography.hero,
    color: colors.ink,
    marginTop: spacing.sm,
  },
  subtitle: {
    ...typography.body,
    color: colors.inkMuted,
    textAlign: 'center',
    marginTop: spacing.xxs,
  },
  card: {
    marginBottom: spacing.md,
  },
  rowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },
  cardTitle: {
    ...typography.subtitle,
    color: colors.ink,
  },
  cardBody: {
    ...typography.body,
    color: colors.inkMuted,
  },
  nameRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  nameInput: {
    flex: 1,
    ...typography.body,
    color: colors.ink,
    backgroundColor: colors.background,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: 11,
  },
  saveChip: {
    paddingHorizontal: spacing.lg,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveChipText: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    color: '#FFFFFF',
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  statBox: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.background,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  statNumber: {
    ...typography.title,
    color: colors.ink,
  },
  statLabel: {
    ...typography.caption,
    color: colors.inkSubtle,
    marginTop: 2,
  },
  paletteRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.md,
  },
  swatchItem: {
    alignItems: 'center',
    gap: 6,
  },
  swatch: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1.5,
  },
  swatchSelected: {
    borderWidth: 3,
    transform: [{ scale: 1.08 }],
  },
  swatchLabel: {
    fontFamily: fonts.bodyMedium,
    fontSize: 11,
    color: colors.inkMuted,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  statusDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  statusText: {
    ...typography.body,
    color: colors.ink,
    flex: 1,
  },
  dangerButton: {
    marginTop: spacing.md,
    paddingVertical: 13,
    borderRadius: radii.full,
    backgroundColor: '#FBE8DF',
    borderWidth: 1,
    borderColor: 'rgba(196, 99, 76, 0.28)',
    alignItems: 'center',
  },
  disabledButton: {
    opacity: 0.45,
  },
  dangerButtonText: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    color: colors.danger,
  },
  footerText: {
    ...typography.caption,
    color: colors.inkSubtle,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
});
