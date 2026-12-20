import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing, typography } from '@/theme';

interface StorageErrorBannerProps {
  message: string;
  onRetry: () => void;
}

export function StorageErrorBanner({ message, onRetry }: StorageErrorBannerProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Local storage unavailable</Text>
      <Text style={styles.message}>{message}</Text>
      <Pressable style={styles.button} onPress={onRetry}>
        <Text style={styles.buttonText}>Retry</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: '#FCEEEB',
    borderWidth: 1,
    borderColor: 'rgba(184, 92, 79, 0.25)',
  },
  title: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.danger,
  },
  message: {
    ...typography.caption,
    color: colors.ink,
    marginTop: spacing.xxs,
  },
  button: {
    alignSelf: 'flex-start',
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.full,
    backgroundColor: colors.danger,
  },
  buttonText: {
    ...typography.caption,
    color: '#FFFFFF',
    fontWeight: '600',
  },
});
