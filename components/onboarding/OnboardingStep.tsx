import type { ReactNode } from 'react';
import { View, Text, StyleSheet, Pressable, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { OnboardingProgressBar } from '../ui/OnboardingProgressBar';
import { ThemeColors, Typography } from '../../constants/theme';

export interface OnboardingStepProps {
  stepIndex: number;
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function OnboardingStep({
  stepIndex,
  title,
  subtitle,
  children,
}: OnboardingStepProps): ReactNode {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 80 : 0}
      >
        <OnboardingProgressBar currentStep={stepIndex} totalSteps={4} />

        <Pressable style={styles.backBtn} onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={22} color={ThemeColors.textPrimary} />
        </Pressable>

        <Text style={[styles.stepLabel, { fontFamily: Typography.fontMedium }]}>
          Step {stepIndex} of 4
        </Text>
        <Text style={[styles.title, { fontFamily: Typography.fontDisplay }]}>
          {title}
        </Text>
        <Text style={[styles.subtitle, { fontFamily: Typography.fontBody }]}>
          {subtitle}
        </Text>

        {children}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: ThemeColors.background, overflow: 'visible' },
  container: { flex: 1, paddingHorizontal: 24, overflow: 'visible' },
  backBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: ThemeColors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: ThemeColors.border,
    shadowColor: ThemeColors.shadowColor,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 2,
    marginBottom: 16,
  },
  stepLabel: {
    fontSize: 13,
    color: ThemeColors.textTertiary,
    marginBottom: 4,
  },
  title: {
    fontSize: 28,
    color: ThemeColors.textPrimary,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 15,
    color: ThemeColors.textSecondary,
    marginBottom: 28,
  },
});
