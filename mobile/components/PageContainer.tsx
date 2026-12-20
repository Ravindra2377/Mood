import type { PropsWithChildren } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { spacing } from '@/theme';

interface PageContainerProps extends PropsWithChildren {
  style?: StyleProp<ViewStyle>;
}

/**
 * Keeps mobile full-bleed while framing desktop/tablet web views in a balanced,
 * editorial column so cards never stretch awkwardly across widescreen monitors.
 */
export function PageContainer({ children, style }: PageContainerProps) {
  return <View style={[styles.container, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    paddingHorizontal: spacing.lg,
  },
});
