import type { ReactNode } from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { useColorScheme } from 'react-native';
import { radius, spacing } from '../../constants/spacing';
import { ThemeColors } from '../../constants/theme';

export type CardVariant = 'default' | 'glass' | 'gradient' | 'section';

export interface CardProps {
  readonly glass?: boolean;
  readonly gradient?: boolean;
  /** Light-mode section card for onboarding: white, shadow, 20px radius */
  readonly variant?: CardVariant;
  readonly style?: ViewStyle;
  readonly children: ReactNode;
}

export const Card = ({
  glass = false,
  gradient = false,
  variant,
  style,
  children,
}: CardProps): ReactNode => {
  const scheme = useColorScheme();
  const isDark = scheme !== 'light';
  const isSection = variant === 'section';

  if (isSection) {
    return (
      <View style={[sectionStyles.card, style]}>
        {children}
      </View>
    );
  }

  const backgroundColor = glass
    ? 'rgba(255,255,255,0.05)'
    : isDark
    ? '#111118'
    : '#F0F0F8';

  return (
    <View
      style={[
        {
          padding: spacing.lg,
          borderRadius: radius.card,
          backgroundColor,
          borderWidth: glass ? 1 : 0,
          borderColor: glass ? 'rgba(255,255,255,0.08)' : 'transparent',
        },
        style,
      ]}
    >
      {children}
    </View>
  );
};

const sectionStyles = StyleSheet.create({
  card: {
    backgroundColor: ThemeColors.surface,
    borderRadius: 20,
    padding: 20,
    shadowColor: ThemeColors.shadowColor,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
});

