import { StyleSheet, Text, View } from 'react-native';
import { ScreenContainer } from '@/components/ScreenContainer';
import { useApiHealth } from '@/hooks/useApiHealth';
import { colors, radii, spacing } from '@/theme';

export default function MoodHomeScreen() {
  const { data, isLoading, isError } = useApiHealth();

  return (
    <ScreenContainer>
      <Text style={styles.title}>SOUL</Text>
      <Text style={styles.subtitle}>Daily mood check-in and emotional clarity.</Text>

      <View style={styles.card}>
        <Text style={styles.cardLabel}>Backend status</Text>
        <Text style={styles.cardValue}>
          {isLoading
            ? 'Checking connection...'
            : isError
              ? 'Offline (local SQLite ready)'
              : `Connected (${data?.status ?? 'ok'})`}
        </Text>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: colors.text,
  },
  subtitle: {
    marginTop: spacing.xs,
    fontSize: 16,
    color: colors.textMuted,
  },
  card: {
    marginTop: spacing.lg,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textMuted,
    textTransform: 'uppercase',
  },
  cardValue: {
    marginTop: spacing.xs,
    fontSize: 16,
    fontWeight: '500',
    color: colors.text,
  },
});
