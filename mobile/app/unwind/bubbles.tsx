import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { PageContainer } from '@/components/PageContainer';
import { SoulBackground } from '@/components/SoulBackground';
import { SurfaceCard } from '@/components/SurfaceCard';
import { useEntriesStore } from '@/store/entriesStore';
import { colors, getMoodTheme, radii, spacing, typography } from '@/theme';
import { selectionHaptic, softImpactHaptic, successHaptic } from '@/utils/haptics';

const BUBBLE_COUNT = 24;

interface BubbleProps {
  popped: boolean;
  fill: string;
  shade: string;
  accent: string;
  onPop: () => void;
}

function TactileBubble({ popped, fill, shade, accent, onPop }: BubbleProps) {
  const scale = useSharedValue(1);

  useEffect(() => {
    scale.value = withSpring(popped ? 0.78 : 1, {
      damping: 13,
      stiffness: 220,
    });
  }, [popped, scale]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Pressable
      onPress={onPop}
      style={styles.bubbleSlot}
      accessibilityRole="button"
      accessibilityLabel={popped ? 'Popped bubble' : 'Pop bubble'}
    >
      <Animated.View
        style={[
          styles.bubble,
          popped
            ? {
                backgroundColor: colors.surfaceMuted,
                borderColor: colors.border,
              }
            : {
                backgroundColor: fill,
                borderColor: accent,
                shadowColor: shade,
              },
          animStyle,
        ]}
      >
        {!popped ? <View style={styles.bubbleGlint} /> : null}
      </Animated.View>
    </Pressable>
  );
}

export default function BubblesScreen() {
  const activeThemeMood = useEntriesStore((state) => state.activeThemeMood);
  const theme = getMoodTheme(activeThemeMood);

  const [poppedIndices, setPoppedIndices] = useState<Set<number>>(() => new Set());

  const handleToggleBubble = (idx: number) => {
    if (poppedIndices.has(idx)) return;
    const next = new Set(poppedIndices);
    next.add(idx);
    setPoppedIndices(next);

    if (next.size === BUBBLE_COUNT) {
      successHaptic();
    } else {
      softImpactHaptic();
    }
  };

  const handleFreshSheet = () => {
    selectionHaptic();
    setPoppedIndices(new Set());
  };

  const allPopped = poppedIndices.size >= BUBBLE_COUNT;

  return (
    <SoulBackground moodScore={activeThemeMood}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <PageContainer>
        <View style={styles.topBar}>
          <Pressable
            onPress={() => router.back()}
            hitSlop={10}
            style={styles.backButton}
            accessibilityLabel="Back"
          >
            <Ionicons name="arrow-back" size={20} color={colors.ink} />
          </Pressable>
          <Text style={styles.topLabel}>Unwind</Text>
          <View style={styles.topSpacer} />
        </View>

        <Text style={styles.title}>Bubble Popping</Text>
        <Text style={styles.subtitle}>
          No timer, no score — just gentle tactile release whenever you need a break.
        </Text>

        <SurfaceCard style={styles.sheetCard}>
          <View style={styles.bubbleGrid}>
            {Array.from({ length: BUBBLE_COUNT }, (_, idx) => (
              <TactileBubble
                key={idx}
                popped={poppedIndices.has(idx)}
                fill={theme.characterFill}
                shade={theme.characterShade}
                accent={theme.accent}
                onPop={() => handleToggleBubble(idx)}
              />
            ))}
          </View>

          <Pressable
            onPress={handleFreshSheet}
            style={({ pressed }) => [
              styles.refreshButton,
              allPopped
                ? { backgroundColor: theme.accent }
                : {
                    backgroundColor: colors.background,
                    borderWidth: 1,
                    borderColor: colors.borderStrong,
                  },
              pressed && { opacity: 0.9 },
            ]}
          >
            <Ionicons
              name="refresh"
              size={17}
              color={allPopped ? '#FFFFFF' : colors.ink}
            />
            <Text
              style={[
                styles.refreshText,
                { color: allPopped ? '#FFFFFF' : colors.ink },
              ]}
            >
              {allPopped ? 'Fresh sheet' : 'Reset bubbles'}
            </Text>
          </Pressable>
        </SurfaceCard>
        </PageContainer>
      </ScrollView>
    </SoulBackground>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topLabel: {
    ...typography.overline,
    color: colors.inkMuted,
  },
  topSpacer: {
    width: 38,
  },
  title: {
    ...typography.hero,
    color: colors.ink,
  },
  subtitle: {
    ...typography.body,
    color: colors.inkMuted,
    marginTop: spacing.xxs,
    marginBottom: spacing.lg,
  },
  sheetCard: {
    padding: spacing.md,
  },
  bubbleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: spacing.sm,
  },
  bubbleSlot: {
    width: '23%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubble: {
    width: '88%',
    height: '88%',
    borderRadius: radii.full,
    borderWidth: 1.5,
    alignItems: 'flex-start',
    justifyContent: 'flex-start',
    padding: 10,
  },
  bubbleGlint: {
    width: 14,
    height: 7,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.58)',
    transform: [{ rotate: '-24deg' }],
  },
  refreshButton: {
    marginTop: spacing.lg,
    paddingVertical: 13,
    borderRadius: radii.full,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  refreshText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
