import type { ReactNode } from 'react';
import { Pressable, Text, StyleSheet, ActivityIndicator } from 'react-native';

export interface AuthPrimaryButtonProps {
  children: string;
  onPress: () => void;
  loading?: boolean;
  trailingIcon?: string;
  accessibilityLabel?: string;
  style?: object;
}

const styles = StyleSheet.create({
  button: {
    width: '100%',
    height: 56,
    borderRadius: 16,
    backgroundColor: '#5B5BD6',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    shadowColor: '#5B5BD6',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 8,
  },
  text: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '600',
  },
});

export function AuthPrimaryButton({
  children,
  onPress,
  loading = false,
  trailingIcon,
  accessibilityLabel,
  style,
}: AuthPrimaryButtonProps): ReactNode {
  return (
    <Pressable
      style={[styles.button, style]}
      onPress={onPress}
      disabled={loading}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: loading }}
    >
      {loading ? (
        <ActivityIndicator color="#FFFFFF" size="small" />
      ) : (
        <>
          <Text style={styles.text}>{children}</Text>
          {trailingIcon ? <Text style={styles.text}>{trailingIcon}</Text> : null}
        </>
      )}
    </Pressable>
  );
}
