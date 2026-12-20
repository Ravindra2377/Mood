import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';
import { SoulBackground } from '@/components/SoulBackground';
import { spacing } from '@/theme';
import type { MoodScore } from '@/types/entries';

interface ScreenContainerProps extends PropsWithChildren {
  moodScore?: MoodScore;
}

export function ScreenContainer({ moodScore = 4, children }: ScreenContainerProps) {
  return (
    <SoulBackground moodScore={moodScore}>
      <View style={styles.content}>{children}</View>
    </SoulBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    padding: spacing.lg,
  },
});
