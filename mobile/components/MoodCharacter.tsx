import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';
import { getMoodTheme } from '@/theme';
import type { MoodScore } from '@/types/entries';

interface MoodCharacterProps {
  score: MoodScore;
  size?: number;
  selected?: boolean;
  animated?: boolean;
}

/**
 * Expressive organic pebble character rendered via crisp SVG + Reanimated.
 * Each emotional state has a distinct silhouette posture, eyes, brow, and mouth.
 */
export function MoodCharacter({
  score,
  size = 112,
  selected = false,
  animated = true,
}: MoodCharacterProps) {
  const theme = getMoodTheme(score);
  const breath = useSharedValue(0);
  const scale = useSharedValue(selected ? 1.05 : 1);

  useEffect(() => {
    scale.value = withSpring(selected ? 1.06 : 1, {
      damping: 14,
      stiffness: 180,
    });
  }, [selected, scale]);

  useEffect(() => {
    if (!animated) {
      breath.value = 0;
      return;
    }
    breath.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 2400, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 2400, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );
  }, [animated, breath]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: animated ? -3.5 * breath.value : 0 },
      { scale: scale.value * (1 + (animated ? 0.018 * breath.value : 0)) },
    ],
  }));

  const ink = '#2C221B';

  return (
    <View style={[styles.wrapper, { width: size, height: size }]}>
      {selected ? (
        <View
          style={[
            styles.aura,
            {
              width: size * 1.18,
              height: size * 1.18,
              borderRadius: (size * 1.18) / 2,
              backgroundColor: theme.auraColor,
            },
          ]}
        />
      ) : null}

      <Animated.View style={animStyle}>
        <Svg width={size} height={size} viewBox="0 0 120 120">
          {/* Soft ground shadow */}
          <Ellipse cx="60" cy="109" rx="30" ry="6" fill="rgba(44, 34, 27, 0.08)" />

          {/* Organic pebble body */}
          <Path
            d="M60 14 C89 14, 106 34, 104 62 C102 90, 86 102, 60 102 C34 102, 18 90, 16 62 C14 34, 31 14, 60 14 Z"
            fill={theme.characterFill}
          />

          {/* Subtle lower-right shading crescent */}
          <Path
            d="M99 54 C101 82, 85 98, 60 98 C44 98, 31 93, 24 83 C35 90, 48 92, 62 91 C82 89, 95 75, 99 54 Z"
            fill={theme.characterShade}
            opacity={0.55}
          />

          {/* Soft highlight */}
          <Ellipse
            cx="42"
            cy="31"
            rx="13"
            ry="6.5"
            transform="rotate(-22 42 31)"
            fill="#FFFFFF"
            opacity={0.42}
          />

          {/* Rosy cheeks */}
          <Ellipse cx="36" cy="68" rx="7.5" ry="4.5" fill={theme.cheekColor} opacity={0.42} />
          <Ellipse cx="84" cy="68" rx="7.5" ry="4.5" fill={theme.cheekColor} opacity={0.42} />

          {/* Face expressions by score */}
          {score === 1 && (
            <>
              {/* Furrowed brows + tight overwhelmed eyes + small wavy frown */}
              <Path d="M35 47 L49 52" stroke={ink} strokeWidth="3.2" strokeLinecap="round" />
              <Path d="M85 47 L71 52" stroke={ink} strokeWidth="3.2" strokeLinecap="round" />
              <Circle cx="44" cy="59" r="3.6" fill={ink} />
              <Circle cx="76" cy="59" r="3.6" fill={ink} />
              <Path
                d="M48 77 Q60 68 72 77"
                stroke={ink}
                strokeWidth="3.4"
                strokeLinecap="round"
                fill="none"
              />
            </>
          )}

          {score === 2 && (
            <>
              {/* Drooping gentle brows + soft downcast eyes + quiet frown */}
              <Path d="M36 51 Q43 47 49 49" stroke={ink} strokeWidth="2.8" strokeLinecap="round" fill="none" />
              <Path d="M84 51 Q77 47 71 49" stroke={ink} strokeWidth="2.8" strokeLinecap="round" fill="none" />
              <Circle cx="44" cy="59" r="3.6" fill={ink} />
              <Circle cx="76" cy="59" r="3.6" fill={ink} />
              <Path
                d="M50 75 Q60 70 70 75"
                stroke={ink}
                strokeWidth="3.2"
                strokeLinecap="round"
                fill="none"
              />
            </>
          )}

          {score === 3 && (
            <>
              {/* Calm neutral eyes + steady gentle line */}
              <Circle cx="44" cy="57" r="3.8" fill={ink} />
              <Circle cx="76" cy="57" r="3.8" fill={ink} />
              <Circle cx="45.2" cy="55.5" r="1.1" fill="#FFFFFF" />
              <Circle cx="77.2" cy="55.5" r="1.1" fill="#FFFFFF" />
              <Path
                d="M50 72 Q60 74.5 70 72"
                stroke={ink}
                strokeWidth="3.2"
                strokeLinecap="round"
                fill="none"
              />
            </>
          )}

          {score === 4 && (
            <>
              {/* Warm bright eyes + serene smile */}
              <Circle cx="44" cy="56" r="4.1" fill={ink} />
              <Circle cx="76" cy="56" r="4.1" fill={ink} />
              <Circle cx="45.5" cy="54.4" r="1.3" fill="#FFFFFF" />
              <Circle cx="77.5" cy="54.4" r="1.3" fill="#FFFFFF" />
              <Path
                d="M48 70 Q60 80 72 70"
                stroke={ink}
                strokeWidth="3.4"
                strokeLinecap="round"
                fill="none"
              />
            </>
          )}

          {score === 5 && (
            <>
              {/* Happy crescent smiling eyes + joyful grin */}
              <Path
                d="M37 57 Q44 49 51 57"
                stroke={ink}
                strokeWidth="3.5"
                strokeLinecap="round"
                fill="none"
              />
              <Path
                d="M69 57 Q76 49 83 57"
                stroke={ink}
                strokeWidth="3.5"
                strokeLinecap="round"
                fill="none"
              />
              <Path
                d="M46 69 Q60 84 74 69"
                stroke={ink}
                strokeWidth="3.6"
                strokeLinecap="round"
                fill="none"
              />
            </>
          )}
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  aura: {
    position: 'absolute',
  },
});
