import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, Text, StyleSheet, ViewStyle } from 'react-native';
import { useColorScheme } from 'react-native';
import { radius, spacing } from '../../constants/spacing';
import { ThemeColors, Typography } from '../../constants/theme';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps {
  readonly variant?: ButtonVariant;
  readonly size?: ButtonSize;
  readonly loading?: boolean;
  readonly disabled?: boolean;
  readonly children: ReactNode;
  readonly onPress?: () => void;
  readonly accessibilityLabel?: string;
  /** Light auth/onboarding style: primary gets 56px height, shadow, arrow */
  readonly light?: boolean;
  /** Show arrow after label (e.g. "Get Started →") */
  readonly trailingIcon?: ReactNode;
  readonly style?: ViewStyle;
}

const getPaddingForSize = (size: ButtonSize): number => {
  if (size === 'sm') return spacing.sm;
  if (size === 'lg') return spacing.lg;
  return spacing.md;
};

export const Button = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  children,
  onPress = () => {},
  accessibilityLabel,
  light = false,
  trailingIcon,
  style,
}: ButtonProps): ReactNode => {
  const scheme = useColorScheme();
  const isDark = scheme !== 'light' && !light;

  const isPrimaryLight = light && variant === 'primary';

  // Use explicit hex for primary light so button is always visible (avoids theme/font loading issues)
  const backgroundColor =
    variant === 'primary'
      ? light ? '#5B5BD6' : isDark ? '#6C63FF' : '#6C63FF'
      : variant === 'secondary'
      ? light ? 'transparent' : isDark ? 'rgba(255,255,255,0.06)' : 'rgba(10,10,15,0.06)'
      : variant === 'danger'
      ? ThemeColors.accentRed
      : 'transparent';

  const textColor =
    variant === 'primary' || variant === 'danger'
      ? '#FFFFFF'
      : light
      ? ThemeColors.textSecondary
      : isDark
      ? '#F0F0F8'
      : '#0A0A0F';

  const height = isPrimaryLight ? 56 : undefined;
  const paddingVertical = height ? undefined : getPaddingForSize(size);
  const borderRadius = isPrimaryLight ? 16 : radius.button;

  const buttonStyle: ViewStyle = {
    paddingVertical,
    paddingHorizontal: spacing.lg,
    borderRadius,
    backgroundColor,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    opacity: disabled || loading ? 0.45 : 1,
    height,
    ...(isPrimaryLight && !disabled && !loading
      ? {
          shadowColor: '#5B5BD6',
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.35,
          shadowRadius: 16,
          elevation: 8,
        }
      : {}),
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: disabled || loading }}
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        style,
        buttonStyle,
        pressed && !disabled && !loading && { opacity: 0.9 },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} size="small" />
      ) : (
        <>
          <Text
            style={[
              styles.label,
              {
                color: textColor,
                fontSize: isPrimaryLight ? 17 : undefined,
                fontWeight: isPrimaryLight ? '600' : '600',
              },
            ]}
          >
            {children}
          </Text>
          {trailingIcon && !loading ? (
            <Text style={[styles.trailing, { color: textColor, fontSize: 18 }]}>
              {trailingIcon}
            </Text>
          ) : null}
        </>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  label: {
    fontWeight: '600',
  },
  trailing: {
    marginLeft: 6,
    fontSize: 18,
  },
});
