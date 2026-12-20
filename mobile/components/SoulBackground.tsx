import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getMoodTheme } from '@/theme';
import type { MoodScore } from '@/types/entries';

interface SoulBackgroundProps extends PropsWithChildren {
  moodScore?: MoodScore;
}

export function SoulBackground({ moodScore = 4, children }: SoulBackgroundProps) {
  const moodTheme = getMoodTheme(moodScore);

  return (
    <LinearGradient
      colors={moodTheme.gradient}
      locations={[0, 0.45, 1]}
      style={styles.gradient}
    >
      {/* Subtle atmospheric aura orb */}
      <View
        pointerEvents="none"
        style={[styles.orbTop, { backgroundColor: moodTheme.auraColor }]}
      />
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        {children}
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  orbTop: {
    position: 'absolute',
    top: -90,
    right: -70,
    width: 260,
    height: 260,
    borderRadius: 130,
  },
});
