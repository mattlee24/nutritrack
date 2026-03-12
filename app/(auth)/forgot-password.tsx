import { Link, useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { View, StyleSheet, Pressable, Text, KeyboardAvoidingView, Platform } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabaseClient } from '../../lib/supabase';
import { AuthPrimaryButton } from '../../components/auth/AuthPrimaryButton';
import { StyledInput } from '../../components/ui/StyledInput';
import { ThemeColors, Typography } from '../../constants/theme';
import { useAppAlert } from '../../components/modals/AppAlert';

const schema = z.object({ email: z.string().email('Invalid email') });
type FormValues = z.infer<typeof schema>;

export default function ForgotPassword(): ReactNode {
  const router = useRouter();
  const { showAlert } = useAppAlert();

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '' },
  });

  const onSubmit = async (values: FormValues): Promise<void> => {
    try {
      const { error } = await supabaseClient.auth.resetPasswordForEmail(values.email, {
        redirectTo: undefined,
      });
      if (error) {
        showAlert({ title: 'Error', message: error.message });
        return;
      }
      showAlert({ title: 'Check your email', message: 'We sent you a link to reset your password.' });
    } catch {
      showAlert({ title: 'Error', message: 'Something went wrong.' });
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
          <Ionicons name="chevron-back" size={24} color={ThemeColors.textPrimary} />
        </Pressable>

        <Text style={[styles.title, { fontFamily: Typography.fontDisplay }]}>
          Forgot password?
        </Text>
        <Text style={[styles.subtitle, { fontFamily: Typography.fontBody }]}>
          Enter your email and we’ll send a reset link.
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

          <AuthPrimaryButton
            loading={isSubmitting}
            onPress={handleSubmit(onSubmit)}
            accessibilityLabel="Send reset link"
            style={styles.submitBtn}
          >
            Send reset link
          </AuthPrimaryButton>
        </View>

        <Link href="/(auth)/sign-in" asChild>
          <Pressable style={styles.footerLink}>
            <Text style={[styles.footerText, { fontFamily: Typography.fontBody }]}>
              Back to sign in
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
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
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
  submitBtn: { marginTop: 24 },
  footerLink: { marginTop: 24, alignItems: 'center', marginBottom: 24 },
  footerText: { fontSize: 15, color: ThemeColors.primary },
});
