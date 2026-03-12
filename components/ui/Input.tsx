import type { ReactNode } from 'react';
import { View, TextInput, useColorScheme, StyleSheet } from 'react-native';
import { Text } from './Text';

export interface InputProps {
  label?: string;
  hint?: string;
  error?: string;
  value?: string;
  onChangeText?: (text: string) => void;
  placeholder?: string;
  secureTextEntry?: boolean;
  keyboardType?: 'default' | 'email-address' | 'numeric';
  autoCapitalize?: 'none' | 'sentences';
  accessibilityLabel?: string;
  /** Force dark-theme styling (light text, visible field) e.g. for auth on dark background */
  theme?: 'light' | 'dark';
}

export const Input = ({
  label,
  hint,
  error,
  value,
  onChangeText,
  placeholder,
  secureTextEntry,
  keyboardType = 'default',
  autoCapitalize,
  accessibilityLabel,
  theme: themeProp,
}: InputProps): ReactNode => {
  const scheme = useColorScheme();
  const isDark = themeProp === 'dark' ? true : themeProp === 'light' ? false : scheme !== 'light';
  const textColor = isDark ? '#F0F0F8' : '#0A0A0F';
  const placeholderColor = isDark ? '#8888AA' : '#8888AA';
  const borderColor = error ? '#FF6B6B' : isDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.1)';
  const inputBg = isDark ? 'rgba(255,255,255,0.08)' : '#FFF';
  const labelColor = isDark ? '#F0F0F8' : undefined;

  return (
    <View style={styles.wrapper}>
      {label ? (
        <Text variant="label" style={[styles.label, labelColor ? { color: labelColor } : undefined]}>
          {label}
        </Text>
      ) : null}
      <TextInput
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityHint={hint}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={placeholderColor}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        style={[
          styles.input,
          { color: textColor, borderColor, backgroundColor: inputBg },
        ]}
      />
      {hint && !error ? (
        <Text variant="caption" style={styles.hint}>
          {hint}
        </Text>
      ) : null}
      {error ? (
        <Text variant="caption" style={styles.error}>
          {error}
        </Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: { marginBottom: 16 },
  label: { marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
  },
  hint: { marginTop: 4, opacity: 0.8 },
  error: { marginTop: 4, color: '#FF6B6B' },
});
