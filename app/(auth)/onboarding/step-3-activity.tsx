import { useState, useEffect } from 'react';
import { useRouter, Redirect } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import {
  View,
  ScrollView,
  StyleSheet,
  Text,
  Pressable,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAuthStore } from '../../../stores/useAuthStore';
import { upsertProfile } from '../../../lib/profiles';
import { getFitbitAuthUrl, getFitbitAccessToken } from '../../../lib/fitbit';
import type { ActivityLevel } from '../../../types';
import { AuthPrimaryButton } from '../../../components/auth/AuthPrimaryButton';
import { SelectCard } from '../../../components/ui/SelectCard';
import { OnboardingStep } from '../../../components/onboarding/OnboardingStep';
import { ThemeColors, Typography } from '../../../constants/theme';

const ACTIVITY_OPTIONS: {
  value: ActivityLevel;
  icon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  iconBg: string;
  title: string;
  subtitle: string;
}[] = [
  {
    value: 'sedentary',
    icon: 'desktop-outline',
    iconColor: '#9CA3AF',
    iconBg: 'rgba(156,163,175,0.15)',
    title: 'Sedentary',
    subtitle: 'Desk job, little to no exercise',
  },
  {
    value: 'lightly_active',
    icon: 'walk-outline',
    iconColor: '#0EA5E9',
    iconBg: 'rgba(14,165,233,0.15)',
    title: 'Lightly Active',
    subtitle: 'Light exercise 1–3 days/week',
  },
  {
    value: 'moderately_active',
    icon: 'bicycle-outline',
    iconColor: '#5B5BD6',
    iconBg: 'rgba(91,91,214,0.15)',
    title: 'Moderately Active',
    subtitle: 'Moderate exercise 3–5 days/week',
  },
  {
    value: 'very_active',
    icon: 'fitness-outline',
    iconColor: '#F79009',
    iconBg: 'rgba(247,144,9,0.15)',
    title: 'Very Active',
    subtitle: 'Hard exercise 6–7 days/week',
  },
  {
    value: 'athlete',
    icon: 'trophy-outline',
    iconColor: '#EAB308',
    iconBg: 'rgba(234,179,8,0.15)',
    title: 'Athlete',
    subtitle: 'Professional training or physical job',
  },
];

const schema = z.object({
  activity_level: z.enum([
    'sedentary',
    'lightly_active',
    'moderately_active',
    'very_active',
    'athlete',
  ]),
});
type FormValues = z.infer<typeof schema>;

export default function Step3Activity(): React.ReactElement {
  const router = useRouter();
  const userId = useAuthStore((s) => s.userId);
  const [fitbitConnected, setFitbitConnected] = useState(false);

  useEffect(() => {
    getFitbitAccessToken().then((t) => setFitbitConnected(!!t));
  }, []);

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { activity_level: 'moderately_active' },
  });

  const onSubmit = async (values: FormValues): Promise<void> => {
    const { error } = await upsertProfile(userId!, {
      activity_level: values.activity_level,
    });
    if (error) return;
    router.push('/(auth)/onboarding/step-4-fasting');
  };

  const handleConnectFitbit = (): void => {
    const url = getFitbitAuthUrl();
    if (url) Linking.openURL(url);
  };

  if (!userId) return <Redirect href="/(auth)/welcome" />;

  return (
    <OnboardingStep
      stepIndex={3}
      title="How active are you?"
      subtitle="Be honest — this affects your calorie goal"
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Controller
          control={control}
          name="activity_level"
          render={({ field: { onChange, value } }) => (
            <View style={styles.cards}>
              {ACTIVITY_OPTIONS.map((opt) => (
                <SelectCard
                  key={opt.value}
                  selected={value === opt.value}
                  onPress={() => onChange(opt.value)}
                  left={
                    <View style={[styles.activityIconWrap, { backgroundColor: opt.iconBg }]}>
                      <Ionicons name={opt.icon} size={24} color={opt.iconColor} />
                    </View>
                  }
                  title={opt.title}
                  subtitle={opt.subtitle}
                />
              ))}
            </View>
          )}
        />

        <View style={styles.fitbitBanner}>
          <View style={styles.fitbitLeft}>
            <View style={styles.fitbitLogo}>
              <Ionicons name="watch-outline" size={20} color="#00B0B9" />
            </View>
            <View>
              <Text
                style={[styles.fitbitTitle, { fontFamily: Typography.fontSemiBold }]}
              >
                Connect Fitbit
              </Text>
              <Text
                style={[styles.fitbitSubtitle, { fontFamily: Typography.fontBody }]}
              >
                Sync steps, calories burned & more
              </Text>
            </View>
          </View>
          {fitbitConnected ? (
            <View style={styles.connectedBadge}>
              <Ionicons name="checkmark-circle" size={20} color={ThemeColors.accentGreen} />
              <Text
                style={[styles.connectedText, { fontFamily: Typography.fontMedium }]}
              >
                Connected
              </Text>
            </View>
          ) : (
            <Pressable style={styles.connectBtn} onPress={handleConnectFitbit}>
              <Text
                style={[styles.connectBtnText, { fontFamily: Typography.fontMedium }]}
              >
                Connect →
              </Text>
            </Pressable>
          )}
        </View>

        <AuthPrimaryButton
          loading={isSubmitting}
          onPress={handleSubmit(onSubmit)}
          trailingIcon=" →"
          accessibilityLabel="Continue"
          style={styles.continueBtn}
        >
          Continue
        </AuthPrimaryButton>
      </ScrollView>
    </OnboardingStep>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingBottom: 48 },
  cards: { marginBottom: 16 },
  activityIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fitbitBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: ThemeColors.surface,
    borderWidth: 1.5,
    borderColor: ThemeColors.border,
    borderRadius: 18,
    padding: 16,
    marginBottom: 24,
  },
  fitbitLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  fitbitLogo: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#E0FAFA',
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fitbitTitle: { fontSize: 15, color: ThemeColors.textPrimary },
  fitbitSubtitle: {
    fontSize: 13,
    color: ThemeColors.textSecondary,
    marginTop: 2,
  },
  connectBtn: {
    backgroundColor: ThemeColors.primary,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 100,
  },
  connectBtnText: { fontSize: 14, color: ThemeColors.surface },
  connectedBadge: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  connectedText: { fontSize: 14, color: ThemeColors.accentGreen },
  continueBtn: { marginTop: 8 },
});
