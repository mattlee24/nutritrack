import type { ReactNode } from 'react';
import { useState } from 'react';
import { View, TextInput, Text, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors, Typography } from '../../constants/theme';

export interface StyledInputProps {
  label?: string;
  hint?: string;
  error?: string;
  value?: string;
  onChangeText?: (text: string) => void;
  placeholder?: string;
  placeholderTextColor?: string;
  secureTextEntry?: boolean;
  keyboardType?: 'default' | 'email-address' | 'numeric';
  autoCapitalize?: 'none' | 'sentences';
  accessibilityLabel?: string;
  leftIcon?: keyof typeof Ionicons.glyphMap;
  showPasswordToggle?: boolean;
  passwordVisible?: boolean;
  onTogglePasswordVisibility?: () => void;
}

export const StyledInput = ({
  label,
  hint,
  error,
  value,
  onChangeText,
  placeholder,
  placeholderTextColor = ThemeColors.textTertiary,
  secureTextEntry,
  keyboardType = 'default',
  autoCapitalize,
  accessibilityLabel,
  leftIcon,
  showPasswordToggle,
  passwordVisible,
  onTogglePasswordVisibility,
}: StyledInputProps): ReactNode => {
  const [isFocused, setIsFocused] = useState(false);

  const borderColor = error ? ThemeColors.accentRed : isFocused ? ThemeColors.borderFocus : ThemeColors.border;
  const containerDynamicStyle = {
    borderColor,
    shadowOpacity: isFocused ? 0.15 : 0.04,
    shadowRadius: isFocused ? 8 : 3,
    shadowColor: isFocused ? ThemeColors.primary : ThemeColors.shadowColor,
  };

  return (
    <View style={styles.wrapper}>
      {label ? (
        <View style={styles.labelRow}>
          <Text style={[styles.label, { fontFamily: Typography.fontMedium }]}>
            {label}
          </Text>
        </View>
      ) : null}
      <View
        style={[
          styles.inputContainer,
          containerDynamicStyle,
          error && styles.inputContainerError,
        ]}
      >
        {leftIcon ? (
          <View style={styles.leftIcon}>
            <Ionicons
              name={leftIcon}
              size={20}
              color={isFocused ? ThemeColors.primary : ThemeColors.textTertiary}
            />
          </View>
        ) : null}
        <TextInput
          accessibilityLabel={accessibilityLabel ?? label}
          accessibilityHint={hint}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={placeholderTextColor}
          secureTextEntry={showPasswordToggle ? !passwordVisible : secureTextEntry}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          style={[
            styles.input,
            leftIcon ? styles.inputWithLeftIcon : undefined,
            showPasswordToggle ? styles.inputWithRightToggle : undefined,
            { fontFamily: Typography.fontBody },
          ]}
        />
        {showPasswordToggle && onTogglePasswordVisibility ? (
          <Pressable style={styles.rightToggle} onPress={onTogglePasswordVisibility} hitSlop={12}>
            <Ionicons
              name={passwordVisible ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={ThemeColors.textTertiary}
            />
          </Pressable>
        ) : null}
      </View>
      {hint && !error ? (
        <Text style={[styles.hint, { fontFamily: Typography.fontBody }]}>{hint}</Text>
      ) : null}
      {error ? (
        <Text style={[styles.error, { fontFamily: Typography.fontBody }]}>{error}</Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: { marginBottom: 16 },
  labelRow: { marginBottom: 8 },
  label: { fontSize: 14, color: ThemeColors.label },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 56,
    backgroundColor: ThemeColors.surface,
    borderWidth: 1.5,
    borderRadius: 14,
    paddingHorizontal: 16,
    shadowOffset: { width: 0, height: 1 },
  },
  inputContainerError: {
    borderColor: ThemeColors.accentRed,
  },
  leftIcon: { marginRight: 12 },
  input: {
    flex: 1,
    fontSize: 16,
    color: ThemeColors.textPrimary,
    paddingVertical: 0,
  },
  inputWithLeftIcon: {},
  inputWithRightToggle: { paddingRight: 8 },
  rightToggle: { padding: 4 },
  hint: { marginTop: 4, fontSize: 12, color: ThemeColors.textTertiary },
  error: { marginTop: 4, fontSize: 12, color: ThemeColors.accentRed },
});
