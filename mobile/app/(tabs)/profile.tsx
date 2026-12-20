import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SoulBackground } from '@/components/SoulBackground';
import { SurfaceCard } from '@/components/SurfaceCard';
import { useApiHealth } from '@/hooks/useApiHealth';
import { useAuthStore } from '@/store/authStore';
import { useEntriesStore } from '@/store/entriesStore';
import { colors, getMoodTheme, MOOD_LIST, radii, spacing, typography } from '@/theme';
import { selectionHaptic } from '@/utils/haptics';

export default function ProfileScreen() {
  const moods = useEntriesStore((state) => state.moods);
  const journals = useEntriesStore((state) => state.journals);
  const activeThemeMood = useEntriesStore((state) => state.activeThemeMood);
  const setActiveThemeMood = useEntriesStore((state) => state.setActiveThemeMood);
  const clearLocalData = useEntriesStore((state) => state.clearLocalData);

  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const signOut = useAuthStore((state) => state.signOut);

  const { data: health, isLoading: checkingHealth, isError: offline } = useApiHealth();

  const pendingSyncCount =
    moods.filter((m) => m.syncStatus !== 'synced').length +
    journals.filter((j) => j.syncStatus !== 'synced').length;

  const confirmClearData = () => {
    Alert.alert(
      'Clear all local entries?',
      'This will permanently remove all mood check-ins and journal reflections saved on this device.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear data',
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
        <View style={styles.header}>
          <Text style={styles.overline}>Preferences & privacy</Text>
          <Text style={styles.title}>Profile</Text>
          <Text style={styles.subtitle}>
            Your emotional data belongs to you — private by default.
          </Text>
        </View>

        {/* Local Storage Summary */}
        <SurfaceCard style={styles.card}>
          <View style={styles.rowHeader}>
            <Ionicons name="shield-checkmark-outline" size={20} color={colors.ink} />
            <Text style={styles.cardTitle}>On-device storage</Text>
          </View>
          <Text style={styles.cardBody}>
            All check-ins and reflections are saved immediately to local SQLite so SOUL
            works seamlessly even without an internet connection.
          </Text>

          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>{moods.length}</Text>
              <Text style={styles.statLabel}>Moods</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>{journals.length}</Text>
              <Text style={styles.statLabel}>Journals</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>{pendingSyncCount}</Text>
              <Text style={styles.statLabel}>Local only</Text>
            </View>
          </View>
        </SurfaceCard>

        {/* Emotion-Responsive Theme Preview */}
        <SurfaceCard style={styles.card}>
          <View style={styles.rowHeader}>
            <Ionicons name="color-palette-outline" size={20} color={colors.ink} />
            <Text style={styles.cardTitle}>Atmosphere theme</Text>
          </View>
          <Text style={styles.cardBody}>
            SOUL softly adapts its colors to your latest check-in. Tap any tone to
            preview it now.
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
                      selected && { color: item.accent, fontWeight: '700' },
                    ]}
                  >
                    {item.shortLabel}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </SurfaceCard>

        {/* Backend & Account */}
        <SurfaceCard style={styles.card}>
          <View style={styles.rowHeader}>
            <Ionicons name="cloud-outline" size={20} color={colors.ink} />
            <Text style={styles.cardTitle}>Cloud sync & account</Text>
          </View>

          <View style={styles.infoLine}>
            <Text style={styles.infoKey}>Backend API</Text>
            <Text style={styles.infoValue}>
              {checkingHealth
                ? 'Checking...'
                : offline
                  ? 'Offline (local mode)'
                  : `Connected (${health?.status ?? 'ok'})`}
            </Text>
          </View>

          <View style={styles.infoLine}>
            <Text style={styles.infoKey}>Account</Text>
            <Text style={styles.infoValue}>
              {isAuthenticated ? 'Signed in' : 'Device-only mode'}
            </Text>
          </View>

          {isAuthenticated ? (
            <Pressable
              onPress={() => void signOut()}
              style={styles.secondaryButton}
            >
              <Text style={styles.secondaryButtonText}>Sign out</Text>
            </Pressable>
          ) : (
            <Text style={styles.syncHint}>
              Optional cloud sync and sign-in will arrive in Phase 6 without interrupting
              your local history.
            </Text>
          )}
        </SurfaceCard>

        {/* Privacy Data Control */}
        <SurfaceCard style={styles.card}>
          <View style={styles.rowHeader}>
            <Ionicons name="lock-closed-outline" size={20} color={colors.danger} />
            <Text style={styles.cardTitle}>Data controls</Text>
          </View>
          <Text style={styles.cardBody}>
            Reset your local SQLite database at any time.
          </Text>
          <Pressable
            onPress={confirmClearData}
            disabled={moods.length === 0 && journals.length === 0}
            style={({ pressed }) => [
              styles.dangerButton,
              (moods.length === 0 && journals.length === 0) && styles.disabledButton,
              pressed && { opacity: 0.85 },
            ]}
          >
            <Text style={styles.dangerButtonText}>Clear local device data</Text>
          </Pressable>
        </SurfaceCard>

        <Text style={styles.footerText}>
          SOUL · Local-first emotional clarity ({getMoodTheme(activeThemeMood).label} theme)
        </Text>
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
    fontWeight: '600',
  },
  cardBody: {
    ...typography.body,
    color: colors.inkMuted,
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  statBox: {
    flex: 1,
    paddingVertical: spacing.sm,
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
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
  },
  swatchSelected: {
    borderWidth: 3,
    transform: [{ scale: 1.08 }],
  },
  swatchLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.inkMuted,
  },
  infoLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  infoKey: {
    ...typography.body,
    color: colors.inkMuted,
  },
  infoValue: {
    ...typography.body,
    color: colors.ink,
    fontWeight: '600',
  },
  syncHint: {
    ...typography.caption,
    color: colors.inkSubtle,
    marginTop: spacing.sm,
  },
  secondaryButton: {
    marginTop: spacing.md,
    paddingVertical: 11,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
  },
  secondaryButtonText: {
    ...typography.caption,
    color: colors.ink,
    fontWeight: '600',
  },
  dangerButton: {
    marginTop: spacing.md,
    paddingVertical: 12,
    borderRadius: radii.full,
    backgroundColor: '#FCEEEB',
    borderWidth: 1,
    borderColor: 'rgba(184, 92, 79, 0.28)',
    alignItems: 'center',
  },
  disabledButton: {
    opacity: 0.45,
  },
  dangerButtonText: {
    ...typography.caption,
    color: colors.danger,
    fontWeight: '700',
  },
  footerText: {
    ...typography.caption,
    color: colors.inkSubtle,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
});
