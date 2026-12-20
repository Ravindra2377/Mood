import { StyleSheet, Text } from 'react-native';
import { ScreenContainer } from '@/components/ScreenContainer';
import { colors, spacing } from '@/theme';

export default function JournalScreen() {
  return (
    <ScreenContainer>
      <Text style={styles.title}>Journal</Text>
      <Text style={styles.subtitle}>Private daily reflections and offline drafts.</Text>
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
