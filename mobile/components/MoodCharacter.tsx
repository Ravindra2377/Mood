import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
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
  showFlourishes?: boolean;
  onPress?: () => void;
}

/**
 * SOUL's signature expressive pebble spirit.
 * Features natural periodic blinking, gentle floating breath, mood-transition squish,
 * and optional ambient flourishes when displayed as the Home centrepiece.
 */
export function MoodCharacter({
  score,
  size = 120,
  selected = false,
  animated = true,
  showFlourishes = false,
  onPress,
}: MoodCharacterProps) {
  const theme = getMoodTheme(score);
  const [isBlinking, setIsBlinking] = useState(false);

  const breath = useSharedValue(0);
  const squishX = useSharedValue(1);
  const squishY = useSharedValue(1);
  const tilt = useSharedValue(0);

  // Subtle ambient breathing / floating loop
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

  // Expressive bounce & subtle tilt when mood changes or becomes selected
  useEffect(() => {
    if (!animated) return;
    squishX.value = withSequence(
      withTiming(1.09, { duration: 110 }),
      withSpring(selected ? 1.03 : 1, { damping: 11, stiffness: 200 })
    );
    squishY.value = withSequence(
      withTiming(0.92, { duration: 110 }),
      withSpring(selected ? 1.03 : 1, { damping: 11, stiffness: 200 })
    );
    tilt.value = withSequence(
      withTiming(score >= 4 ? -3 : 2.5, { duration: 130 }),
      withSpring(0, { damping: 12, stiffness: 180 })
    );
  }, [score, selected, animated, squishX, squishY, tilt]);

  // Natural periodic blink loop for expressive hero character
  useEffect(() => {
    if (!animated || score === 5) {
      setIsBlinking(false);
      return;
    }
    let blinkTimeout: ReturnType<typeof setTimeout> | undefined;
    let closeTimeout: ReturnType<typeof setTimeout> | undefined;

    const scheduleBlink = () => {
      const delay = 2800 + Math.floor(Math.random() * 2400);
      blinkTimeout = setTimeout(() => {
        setIsBlinking(true);
        closeTimeout = setTimeout(() => {
          setIsBlinking(false);
          scheduleBlink();
        }, 150);
      }, delay);
    };

    scheduleBlink();
    return () => {
      if (blinkTimeout) clearTimeout(blinkTimeout);
      if (closeTimeout) clearTimeout(closeTimeout);
    };
  }, [animated, score]);

  const handleTap = () => {
    if (animated) {
      squishX.value = withSequence(
        withTiming(1.14, { duration: 95 }),
        withSpring(1.02, { damping: 10, stiffness: 220 })
      );
      squishY.value = withSequence(
        withTiming(0.88, { duration: 95 }),
        withSpring(1.02, { damping: 10, stiffness: 220 })
      );
      tilt.value = withSequence(
        withTiming(-5, { duration: 90 }),
        withTiming(4, { duration: 100 }),
        withSpring(0, { damping: 10, stiffness: 180 })
      );
    }
    onPress?.();
  };

  const animStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: animated ? -5 * breath.value : 0 },
      { rotate: `${tilt.value}deg` },
      { scaleX: squishX.value * (1 + (animated ? 0.014 * breath.value : 0)) },
      { scaleY: squishY.value * (1 + (animated ? 0.018 * breath.value : 0)) },
    ],
  }));

  const auraStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + (animated ? 0.07 * breath.value : 0) }],
    opacity: 0.7 + (animated ? 0.25 * breath.value : 0),
  }));

  const ink = '#252922';

  const content = (
    <View style={[styles.wrapper, { width: size, height: size }]}>
      {selected || showFlourishes ? (
        <>
          <Animated.View
            style={[
              styles.aura,
              {
                width: size * 1.24,
                height: size * 1.24,
                borderRadius: (size * 1.24) / 2,
                backgroundColor: theme.auraColor,
              },
              auraStyle,
            ]}
          />
          {showFlourishes ? (
            <View
              style={[
                styles.auraInner,
                {
                  width: size * 1.04,
                  height: size * 1.04,
                  borderRadius: (size * 1.04) / 2,
                  borderColor: theme.accent,
                },
              ]}
            />
          ) : null}
        </>
      ) : null}

      <Animated.View style={animStyle}>
        <Svg width={size} height={size} viewBox="0 0 140 140">
          {/* Ambient flourishes for hero centerpiece */}
          {showFlourishes && score === 5 && (
            <>
              <Path
                d="M20 34 L23 26 L26 34 L34 37 L26 40 L23 48 L20 40 L12 37 Z"
                fill={theme.accent}
                opacity={0.55}
              />
              <Circle cx="120" cy="30" r="4" fill={theme.accent} opacity={0.45} />
              <Circle cx="124" cy="96" r="3" fill={theme.accent} opacity={0.35} />
            </>
          )}
          {showFlourishes && score === 4 && (
            <>
              <Circle cx="20" cy="40" r="4.5" fill={theme.accent} opacity={0.28} />
              <Path
                d="M114 26 Q124 22 126 34 Q116 38 114 26 Z"
                fill={theme.accent}
                opacity={0.42}
              />
            </>
          )}
          {showFlourishes && score === 3 && (
            <>
              <Circle cx="20" cy="44" r="3.5" fill={theme.accent} opacity={0.32} />
              <Circle cx="121" cy="44" r="3.5" fill={theme.accent} opacity={0.32} />
            </>
          )}
          {showFlourishes && score === 2 && (
            <>
              <Path
                d="M22 30 Q26 38 22 42 Q18 38 22 30 Z"
                fill={theme.accent}
                opacity={0.38}
              />
              <Circle cx="118" cy="36" r="3.5" fill={theme.accent} opacity={0.3} />
            </>
          )}
          {showFlourishes && score === 1 && (
            <>
              <Path
                d="M14 40 Q20 32 28 36 Q33 32 38 38"
                stroke={theme.accent}
                strokeWidth="2.5"
                strokeLinecap="round"
                fill="none"
                opacity={0.45}
              />
              <Path
                d="M106 32 Q112 26 118 30 Q123 27 127 33"
                stroke={theme.accent}
                strokeWidth="2.5"
                strokeLinecap="round"
                fill="none"
                opacity={0.45}
              />
            </>
          )}

          {/* Soft ground shadow */}
          <Ellipse cx="70" cy="123" rx="34" ry="6.5" fill="rgba(37, 41, 34, 0.08)" />

          {/* Organic pebble body */}
          <Path
            d="M70 20 C102 20, 120 42, 118 73 C116 103, 98 116, 70 116 C42 116, 24 103, 22 73 C20 42, 38 20, 70 20 Z"
            fill={theme.characterFill}
          />

          {/* Soft crescent bottom shading */}
          <Path
            d="M113 64 C115 95, 97 112, 70 112 C52 112, 38 106, 31 95 C43 103, 57 105, 72 104 C94 102, 108 87, 113 64 Z"
            fill={theme.characterShade}
            opacity={0.55}
          />

          {/* Specular porcelain highlight */}
          <Ellipse
            cx="50"
            cy="39"
            rx="15"
            ry="7.5"
            transform="rotate(-22 50 39)"
            fill="#FFFFFF"
            opacity={0.5}
          />

          {/* Warm rosy cheeks */}
          <Ellipse cx="44" cy="79" rx="8.5" ry="5" fill={theme.cheekColor} opacity={0.45} />
          <Ellipse cx="96" cy="79" rx="8.5" ry="5" fill={theme.cheekColor} opacity={0.45} />

          {/* Eyes (with blinking!) */}
          {isBlinking ? (
            <>
              <Path
                d="M47 68 Q53 72 59 68"
                stroke={ink}
                strokeWidth="3.4"
                strokeLinecap="round"
                fill="none"
              />
              <Path
                d="M81 68 Q87 72 93 68"
                stroke={ink}
                strokeWidth="3.4"
                strokeLinecap="round"
                fill="none"
              />
            </>
          ) : (
            <>
              {score === 1 && (
                <>
                  <Path d="M43 55 L58 61" stroke={ink} strokeWidth="3.4" strokeLinecap="round" />
                  <Path d="M97 55 L82 61" stroke={ink} strokeWidth="3.4" strokeLinecap="round" />
                  <Circle cx="53" cy="69" r="4" fill={ink} />
                  <Circle cx="87" cy="69" r="4" fill={ink} />
                </>
              )}
              {score === 2 && (
                <>
                  <Path
                    d="M44 60 Q51 56 58 58"
                    stroke={ink}
                    strokeWidth="2.9"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <Path
                    d="M96 60 Q89 56 82 58"
                    stroke={ink}
                    strokeWidth="2.9"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <Circle cx="53" cy="69" r="4" fill={ink} />
                  <Circle cx="87" cy="69" r="4" fill={ink} />
                  <Circle cx="54.4" cy="67.5" r="1.2" fill="#FFFFFF" />
                  <Circle cx="88.4" cy="67.5" r="1.2" fill="#FFFFFF" />
                </>
              )}
              {score === 3 && (
                <>
                  <Circle cx="53" cy="67" r="4.2" fill={ink} />
                  <Circle cx="87" cy="67" r="4.2" fill={ink} />
                  <Circle cx="54.4" cy="65.3" r="1.3" fill="#FFFFFF" />
                  <Circle cx="88.4" cy="65.3" r="1.3" fill="#FFFFFF" />
                </>
              )}
              {score === 4 && (
                <>
                  <Circle cx="53" cy="66" r="4.5" fill={ink} />
                  <Circle cx="87" cy="66" r="4.5" fill={ink} />
                  <Circle cx="54.6" cy="64.2" r="1.5" fill="#FFFFFF" />
                  <Circle cx="88.6" cy="64.2" r="1.5" fill="#FFFFFF" />
                </>
              )}
              {score === 5 && (
                <>
                  <Path
                    d="M45 67 Q53 58 61 67"
                    stroke={ink}
                    strokeWidth="3.8"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <Path
                    d="M79 67 Q87 58 95 67"
                    stroke={ink}
                    strokeWidth="3.8"
                    strokeLinecap="round"
                    fill="none"
                  />
                </>
              )}
            </>
          )}

          {/* Mouth expressions */}
          {score === 1 && (
            <Path
              d="M57 89 Q70 79 83 89"
              stroke={ink}
              strokeWidth="3.6"
              strokeLinecap="round"
              fill="none"
            />
          )}
          {score === 2 && (
            <Path
              d="M59 87 Q70 81 81 87"
              stroke={ink}
              strokeWidth="3.4"
              strokeLinecap="round"
              fill="none"
            />
          )}
          {score === 3 && (
            <Path
              d="M59 84 Q70 86.5 81 84"
              stroke={ink}
              strokeWidth="3.4"
              strokeLinecap="round"
              fill="none"
            />
          )}
          {score === 4 && (
            <Path
              d="M57 81 Q70 92 83 81"
              stroke={ink}
              strokeWidth="3.6"
              strokeLinecap="round"
              fill="none"
            />
          )}
          {score === 5 && (
            <Path
              d="M55 80 Q70 96 85 80"
              stroke={ink}
              strokeWidth="3.8"
              strokeLinecap="round"
              fill="none"
            />
          )}
        </Svg>
      </Animated.View>
    </View>
  );

  if (onPress) {
    return (
      <Pressable onPress={handleTap} accessibilityRole="button" accessibilityLabel="Interact with mood character">
        {content}
      </Pressable>
    );
  }

  return content;
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  aura: {
    position: 'absolute',
  },
  auraInner: {
    position: 'absolute',
    borderWidth: 1,
    opacity: 0.16,
  },
});
