import { Link, useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { useState } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  Text,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabaseClient } from '../../lib/supabase';
import { useAuthStore } from '../../stores/useAuthStore';
import { AuthPrimaryButton } from '../../components/auth/AuthPrimaryButton';
import { StyledInput } from '../../components/ui/StyledInput';
import { ThemeColors, Typography, cardShadow } from '../../constants/theme';
import { useAppAlert } from '../../components/modals/AppAlert';

const schema = z
  .object({
    email: z.string().email('Invalid email'),
    password: z.string().min(6, 'At least 6 characters'),
    passwordConfirm: z.string().min(1, 'Required'),
  })
  .refine((data) => data.password === data.passwordConfirm, {
    message: 'Passwords do not match',
    path: ['passwordConfirm'],
  });

type FormValues = z.infer<typeof schema>;

export default function SignUp(): ReactNode {
  const router = useRouter();
  const setUser = useAuthStore((s) => s.setUser);
  const setOnboardingComplete = useAuthStore((s) => s.setOnboardingComplete);
  const { showAlert } = useAppAlert();
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmVisible, setConfirmVisible] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '', passwordConfirm: '' },
  });

  const onSubmit = async (values: FormValues): Promise<void> => {
    try {
      const { data, error } = await supabaseClient.auth.signUp({
        email: values.email,
        password: values.password,
      });
      if (error) {
        showAlert({ title: 'Sign up failed', message: error.message });
        return;
      }
      const user = data.user;
      if (user) {
        setUser(user.id);
        setOnboardingComplete(false);
        showAlert({
          title: 'Verify your email',
          message: 'We sent you a verification link. You can sign in after verifying, or continue to set up your profile.',
          buttons: [
            { text: 'Continue', onPress: () => router.replace('/(auth)/onboarding/step-1-profile') },
            { text: 'Later', style: 'cancel', onPress: () => router.replace('/(auth)/welcome') },
          ],
        });
      }
    } catch {
      showAlert({ title: 'Sign up failed', message: 'An unexpected error occurred.' });
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}
      >
        <Pressable style={styles.backBtn} onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back-outline" size={22} color={ThemeColors.textPrimary} />
        </Pressable>

        <Text style={[styles.title, { fontFamily: Typography.fontDisplay }]}>
          Create your account
        </Text>
        <Text style={[styles.subtitle, { fontFamily: Typography.fontBody }]}>
          Start your wellness journey today
        </Text>

        <View style={styles.form}>
          <Controller
            control={control}
            name="email"
            render={({ field: { onChange, value } }) => (
              <StyledInput
                label="Email"
                value={value}
                onChangeText={onChange}
                placeholder="you@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                error={errors.email?.message}
                leftIcon="mail-outline"
              />
            )}
          />
          <Controller
            control={control}
            name="password"
            render={({ field: { onChange, value } }) => (
              <StyledInput
                label="Password"
                value={value}
                onChangeText={onChange}
                placeholder="At least 6 characters"
                secureTextEntry
                error={errors.password?.message}
                leftIcon="lock-closed-outline"
                showPasswordToggle
                passwordVisible={passwordVisible}
                onTogglePasswordVisibility={() => setPasswordVisible((v) => !v)}
              />
            )}
          />
          <Controller
            control={control}
            name="passwordConfirm"
            render={({ field: { onChange, value } }) => (
              <StyledInput
                label="Confirm Password"
                value={value}
                onChangeText={onChange}
                placeholder="Confirm your password"
                secureTextEntry
                error={errors.passwordConfirm?.message}
                leftIcon="lock-closed-outline"
                showPasswordToggle
                passwordVisible={confirmVisible}
                onTogglePasswordVisibility={() => setConfirmVisible((v) => !v)}
              />
            )}
          />

          <AuthPrimaryButton
            loading={isSubmitting}
            onPress={handleSubmit(onSubmit)}
            trailingIcon=" →"
            accessibilityLabel="Create account"
            style={styles.signUpBtn}
          >
            Sign Up
          </AuthPrimaryButton>

          <Text style={[styles.terms, { fontFamily: Typography.fontBody }]}>
            By signing up, you agree to our{' '}
            <Text style={styles.termsLink}>Terms</Text> and{' '}
            <Text style={styles.termsLink}>Privacy Policy</Text>
          </Text>
        </View>

        <Link href="/(auth)/sign-in" asChild>
          <Pressable style={styles.footerLink}>
            <Text style={[styles.footerText, { fontFamily: Typography.fontBody }]}>
              Already have an account? <Text style={styles.footerLinkText}>Sign in</Text>
            </Text>
          </Pressable>
        </Link>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: ThemeColors.background },
  container: { flex: 1, paddingHorizontal: 24, paddingTop: 20 },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    backgroundColor: ThemeColors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    ...cardShadow,
  },
  title: {
    fontSize: 32,
    color: ThemeColors.textPrimary,
  },
  subtitle: {
    fontSize: 16,
    color: ThemeColors.textSecondary,
    marginTop: 6,
  },
  form: { marginTop: 36 },
  signUpBtn: { marginTop: 24 },
  terms: {
    fontSize: 12,
    color: ThemeColors.textTertiary,
    textAlign: 'center',
    marginTop: 16,
    paddingHorizontal: 16,
  },
  termsLink: { color: ThemeColors.primary },
  footerLink: { marginTop: 24, alignItems: 'center', marginBottom: 24 },
  footerText: { fontSize: 15, color: ThemeColors.textSecondary },
  footerLinkText: { color: ThemeColors.primary, textDecorationLine: 'underline' },
});
