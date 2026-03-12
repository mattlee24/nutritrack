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
import { getProfile } from '../../lib/profiles';
import { AuthPrimaryButton } from '../../components/auth/AuthPrimaryButton';
import { StyledInput } from '../../components/ui/StyledInput';
import { ThemeColors, Typography, cardShadow } from '../../constants/theme';
import { useAppAlert } from '../../components/modals/AppAlert';

const schema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(6, 'At least 6 characters'),
});

type FormValues = z.infer<typeof schema>;

export default function SignIn(): ReactNode {
  const router = useRouter();
  const setUser = useAuthStore((s) => s.setUser);
  const setOnboardingComplete = useAuthStore((s) => s.setOnboardingComplete);
  const { showAlert } = useAppAlert();
  const [passwordVisible, setPasswordVisible] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: FormValues): Promise<void> => {
    try {
      const { data, error } = await supabaseClient.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });
      if (error) {
        showAlert({ title: 'Sign in failed', message: error.message });
        return;
      }
      const user = data.user;
      if (user) {
        setUser(user.id);
        const profile = await getProfile(user.id);
        setOnboardingComplete(profile?.onboarding_complete ?? false);
        if (profile?.onboarding_complete) {
          router.replace('/(tabs)');
        } else {
          router.replace('/(auth)/onboarding/step-1-profile');
        }
      }
    } catch {
      showAlert({ title: 'Sign in failed', message: 'An unexpected error occurred.' });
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
          Welcome back
        </Text>
        <Text style={[styles.subtitle, { fontFamily: Typography.fontBody }]}>
          Sign in to continue your journey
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
                placeholder="••••••••"
                secureTextEntry
                error={errors.password?.message}
                leftIcon="lock-closed-outline"
                showPasswordToggle
                passwordVisible={passwordVisible}
                onTogglePasswordVisibility={() => setPasswordVisible((v) => !v)}
              />
            )}
          />
          <Link href="/(auth)/forgot-password" asChild>
            <Pressable style={styles.forgotLink}>
              <Text style={[styles.forgotText, { fontFamily: Typography.fontMedium }]}>
                Forgot password?
              </Text>
            </Pressable>
          </Link>

          <AuthPrimaryButton
            loading={isSubmitting}
            onPress={handleSubmit(onSubmit)}
            trailingIcon=" →"
            accessibilityLabel="Sign in"
            style={styles.signInBtn}
          >
            Sign In
          </AuthPrimaryButton>

          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={[styles.dividerText, { fontFamily: Typography.fontBody }]}>
              or continue with
            </Text>
            <View style={styles.dividerLine} />
          </View>

          <Pressable style={[styles.socialBtn, cardShadow]}>
            <Ionicons name="logo-apple" size={20} color="#000000" />
            <Text style={[styles.socialBtnText, { fontFamily: Typography.fontMedium }]}>
              Continue with Apple
            </Text>
          </Pressable>
          <Pressable style={[styles.socialBtn, styles.socialBtnSecond, cardShadow]}>
            <Text style={[styles.socialBtnG, { fontFamily: Typography.fontDisplay }]}>G</Text>
            <Text style={[styles.socialBtnText, { fontFamily: Typography.fontMedium }]}>
              Continue with Google
            </Text>
          </Pressable>
        </View>

        <Link href="/(auth)/sign-up" asChild>
          <Pressable style={styles.footerLink}>
            <Text style={[styles.footerText, { fontFamily: Typography.fontBody }]}>
              Don’t have an account? <Text style={styles.footerLinkText}>Sign up</Text>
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
  forgotLink: { alignSelf: 'flex-end', marginTop: -8, marginBottom: 16 },
  forgotText: { fontSize: 14, color: ThemeColors.primary },
  signInBtn: { marginTop: 32 },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 24,
    gap: 12,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: ThemeColors.border,
  },
  dividerText: { fontSize: 13, color: ThemeColors.textTertiary },
  socialBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 52,
    backgroundColor: ThemeColors.surface,
    borderWidth: 1.5,
    borderColor: ThemeColors.border,
    borderRadius: 14,
    gap: 10,
    marginTop: 16,
  },
  socialBtnSecond: { marginTop: 10 },
  socialBtnG: { fontSize: 18, color: '#EA4335' },
  socialBtnText: { fontSize: 15, color: ThemeColors.textPrimary },
  footerLink: { marginTop: 24, alignItems: 'center', marginBottom: 24 },
  footerText: { fontSize: 15, color: ThemeColors.textSecondary },
  footerLinkText: { color: ThemeColors.primary, textDecorationLine: 'underline' },
});
