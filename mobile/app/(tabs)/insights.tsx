import { StyleSheet, Text } from 'react-native';
import { ScreenContainer } from '@/components/ScreenContainer';
import { colors, spacing } from '@/theme';

export default function InsightsScreen() {
  return (
    <ScreenContainer>
      <Text style={styles.title}>Insights</Text>
      <Text style={styles.subtitle}>Emotional trends and weekly mood summaries.</Text>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.text,
  },
  subtitle: {
    marginTop: spacing.xs,
    fontSize: 16,
    color: colors.textMuted,
  },
});
