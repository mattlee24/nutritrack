import type { ReactNode } from 'react';
import { View, Pressable, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors, Typography } from '../../constants/theme';

export interface SelectCardProps {
  selected: boolean;
  onPress: () => void;
  /** Emoji string or element for left area (default variant) */
  left?: ReactNode;
  title: string;
  subtitle?: string;
  /** Compact variant: 56px height, 14px radius, for sex selector */
  variant?: 'default' | 'compact';
  /** For compact: Ionicons name. For default: optional icon instead of left */
  leftIcon?: keyof typeof Ionicons.glyphMap;
}

export const SelectCard = ({
  selected,
  onPress,
  left,
  title,
  subtitle,
  variant = 'default',
  leftIcon,
}: SelectCardProps): ReactNode => {
  const isCompact = variant === 'compact';
  const iconColor = selected ? ThemeColors.primary : ThemeColors.textSecondary;

  return (
    <Pressable
      onPress={onPress}
      style={[
        isCompact ? styles.compactCard : styles.card,
        { backgroundColor: selected ? ThemeColors.primaryLight : ThemeColors.surface },
        { borderColor: selected ? ThemeColors.primary : ThemeColors.border, borderWidth: selected ? 2 : 1.5 },
      ]}
    >
      <View style={[isCompact ? styles.compactLeft : styles.left]}>
        {leftIcon ? (
          <Ionicons
            name={leftIcon}
            size={isCompact ? 24 : 28}
            color={iconColor}
          />
        ) : typeof left === 'string' ? (
          <Text style={styles.emoji}>{left}</Text>
        ) : (
          left
        )}
      </View>
      <View style={styles.middle}>
        <Text
          style={[
            isCompact ? styles.compactTitle : styles.title,
            { fontFamily: Typography.fontSemiBold },
            selected && { color: ThemeColors.primary },
          ]}
          numberOfLines={1}
        >
          {title}
        </Text>
        {subtitle && !isCompact ? (
          <Text
            style={[styles.subtitle, { fontFamily: Typography.fontBody }]}
            numberOfLines={1}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>
      {!isCompact ? (
        <View style={styles.right}>
          <View style={[styles.radio, selected && styles.radioSelected]}>
            {selected ? (
              <Ionicons name="checkmark" size={14} color={ThemeColors.surface} />
            ) : null}
          </View>
        </View>
      ) : null}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 80,
    borderRadius: 18,
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  compactCard: {
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: 72,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
    minWidth: 90,
  },
  left: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: ThemeColors.background,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  emoji: { fontSize: 24 },
  compactLeft: {
    marginBottom: 4,
  },
  middle: { flex: 1 },
  title: {
    fontSize: 16,
    color: ThemeColors.textPrimary,
  },
  compactTitle: {
    fontSize: 14,
    color: ThemeColors.textSecondary,
  },
  subtitle: {
    fontSize: 13,
    color: ThemeColors.textSecondary,
    marginTop: 2,
  },
  right: { marginLeft: 12 },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: ThemeColors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: {
    backgroundColor: ThemeColors.primary,
    borderColor: ThemeColors.primary,
  },
});
