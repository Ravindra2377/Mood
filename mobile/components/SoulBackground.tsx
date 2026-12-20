import { useEffect, type PropsWithChildren } from 'react';
import { StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { getMoodTheme } from '@/theme';
import type { MoodScore } from '@/types/entries';

interface SoulBackgroundProps extends PropsWithChildren {
  moodScore?: MoodScore;
}

export function SoulBackground({ moodScore = 4, children }: SoulBackgroundProps) {
  const moodTheme = getMoodTheme(moodScore);
  const drift = useSharedValue(0);

  useEffect(() => {
    drift.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 5500, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 5500, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );
  }, [drift]);

  const topOrbStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: -12 * drift.value },
      { translateY: 14 * drift.value },
      { scale: 1 + 0.08 * drift.value },
    ],
  }));

  const bottomOrbStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: 16 * drift.value },
      { translateY: -12 * drift.value },
      { scale: 1.04 - 0.06 * drift.value },
    ],
  }));

  return (
    <LinearGradient
      colors={moodTheme.gradient}
      locations={[0, 0.42, 1]}
      style={styles.gradient}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.orbTop,
          { backgroundColor: moodTheme.auraColor },
          topOrbStyle,
        ]}
      />
      <Animated.View
        pointerEvents="none"
        style={[
          styles.orbBottom,
          { backgroundColor: moodTheme.orbSecondary },
          bottomOrbStyle,
        ]}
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
    overflow: 'hidden',
  },
  safeArea: {
    flex: 1,
  },
  orbTop: {
    position: 'absolute',
    top: -110,
    right: -85,
    width: 310,
    height: 310,
    borderRadius: 155,
  },
  orbBottom: {
    position: 'absolute',
    top: 240,
    left: -120,
    width: 260,
    height: 260,
    borderRadius: 130,
  },
});
