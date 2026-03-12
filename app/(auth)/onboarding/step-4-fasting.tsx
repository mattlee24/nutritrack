import { useState } from 'react';
import { useRouter, Redirect } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import {
  View,
  ScrollView,
  StyleSheet,
  Text,
  Pressable,
  Switch,
  Platform,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../../stores/useAuthStore';
import { upsertProfile } from '../../../lib/profiles';
import { supabaseClient } from '../../../lib/supabase';
import { AuthPrimaryButton } from '../../../components/auth/AuthPrimaryButton';
import { OnboardingStep } from '../../../components/onboarding/OnboardingStep';
import { FastingWindowArc } from '../../../components/onboarding/FastingWindowArc';
import { ThemeColors, Typography } from '../../../constants/theme';

const schema = z.object({
  fasting_enabled: z.boolean(),
  protocol: z.string().optional(),
  eating_window_start: z.string().optional(),
  eating_window_end: z.string().optional(),
  notifications_enabled: z.boolean(),
});

type FormValues = z.infer<typeof schema>;

const PROTOCOLS = ['16:8', '18:6', '20:4', '5:2', 'OMAD', 'Custom'];

function formatTime(h: number, m: number): string {
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function timeStringToDate(s: string): Date {
  const [h, m] = s.split(':').map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d;
}

export default function Step4Fasting(): React.ReactElement {
  const router = useRouter();
  const userId = useAuthStore((s) => s.userId);
  const setOnboardingComplete = useAuthStore((s) => s.setOnboardingComplete);
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);

  if (!userId) return <Redirect href="/(auth)/welcome" />;

  const {
    control,
    watch,
    setValue,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      fasting_enabled: false,
      protocol: '16:8',
      eating_window_start: '12:00',
      eating_window_end: '20:00',
      notifications_enabled: true,
    },
  });

  const fastingEnabled = watch('fasting_enabled');
  const protocol = watch('protocol');
  const startTime = watch('eating_window_start') ?? '12:00';
  const endTime = watch('eating_window_end') ?? '20:00';
  const notificationsEnabled = watch('notifications_enabled');
  const showTimePickers = fastingEnabled && protocol !== '5:2' && protocol !== 'Custom';

  const startDate = timeStringToDate(startTime);
  const endDate = timeStringToDate(endTime);

  const onSubmit = async (values: FormValues): Promise<void> => {
    await upsertProfile(userId, { onboarding_complete: true });
    setOnboardingComplete(true);

    if (values.fasting_enabled && values.protocol) {
      await supabaseClient.from('fasting_config').upsert(
        {
          user_id: userId,
          protocol: values.protocol,
          eating_window_start: values.eating_window_start ?? null,
          eating_window_end: values.eating_window_end ?? null,
          is_active: true,
          notifications_enabled: values.notifications_enabled ?? true,
        },
        { onConflict: 'user_id' },
      );
    }

    router.replace('/(tabs)');
  };

  const displayStart = startTime ? (() => {
    const [h, m] = startTime.split(':').map(Number);
    const period = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 || 12;
    return `${h12}:${String(m).padStart(2, '0')} ${period}`;
  })() : '12:00 PM';
  const displayEnd = endTime ? (() => {
    const [h, m] = endTime.split(':').map(Number);
    const period = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 || 12;
    return `${h12}:${String(m).padStart(2, '0')} ${period}`;
  })() : '8:00 PM';

  const fastingHours = startTime && endTime
    ? (() => {
        const [sh, sm] = startTime.split(':').map(Number);
        const [eh, em] = endTime.split(':').map(Number);
        let startM = sh * 60 + sm;
        let endM = eh * 60 + em;
        if (endM <= startM) endM += 24 * 60;
        const eatingM = endM - startM;
        const fastingM = 24 * 60 - eatingM;
        return { fasting: Math.floor(fastingM / 60), eating: Math.floor(eatingM / 60) };
      })()
    : { fasting: 16, eating: 8 };

  return (
    <OnboardingStep
      stepIndex={4}
      title="Intermittent fasting"
      subtitle="Optional — you can always enable this later"
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Controller
          control={control}
          name="fasting_enabled"
          render={({ field: { onChange, value } }) => (
            <View style={styles.toggleCard}>
              <View style={styles.toggleCardLeft}>
                <View style={styles.toggleIconBadge}>
                  <Text style={styles.toggleIcon}>⏱</Text>
                </View>
                <View>
                  <Text style={[styles.toggleTitle, { fontFamily: Typography.fontSemiBold }]}>
                    Enable Intermittent Fasting
                  </Text>
                  <Text style={[styles.toggleSubtitle, { fontFamily: Typography.fontBody }]}>
                    Track your eating windows
                  </Text>
                </View>
              </View>
              <Switch
                value={value}
                onValueChange={onChange}
                trackColor={{ false: ThemeColors.border, true: ThemeColors.primary }}
                thumbColor={ThemeColors.surface}
              />
            </View>
          )}
        />

        {fastingEnabled && (
          <>
            <Text style={[styles.sectionLabel, { fontFamily: Typography.fontMedium }]}>
              Choose your protocol
            </Text>
            <View style={styles.protocolRow}>
              {PROTOCOLS.map((p) => (
                <Controller
                  key={p}
                  control={control}
                  name="protocol"
                  render={({ field: { onChange, value } }) => (
                    <Pressable
                      style={[
                        styles.protocolChip,
                        value === p && styles.protocolChipSelected,
                      ]}
                      onPress={() => onChange(p)}
                    >
                      <Text
                        style={[
                          styles.protocolChipText,
                          { fontFamily: Typography.fontMedium },
                          value === p && styles.protocolChipTextSelected,
                        ]}
                      >
                        {p}
                      </Text>
                    </Pressable>
                  )}
                />
              ))}
            </View>

            {showTimePickers && (
              <>
                <View style={styles.timeRow}>
                  <Pressable
                    style={styles.timeBlock}
                    onPress={() => setShowStartPicker(true)}
                  >
                    <Text style={[styles.timeLabel, { fontFamily: Typography.fontBody }]}>
                      EATING STARTS
                    </Text>
                    <Text style={[styles.timeValue, { fontFamily: Typography.fontSemiBold }]}>
                      {displayStart}
                    </Text>
                  </Pressable>
                  <Text style={styles.timeArrow}>→</Text>
                  <Pressable
                    style={styles.timeBlock}
                    onPress={() => setShowEndPicker(true)}
                  >
                    <Text style={[styles.timeLabel, { fontFamily: Typography.fontBody }]}>
                      EATING ENDS
                    </Text>
                    <Text style={[styles.timeValue, { fontFamily: Typography.fontSemiBold }]}>
                      {displayEnd}
                    </Text>
                  </Pressable>
                </View>

                {showStartPicker && (
                  <DateTimePicker
                    value={startDate}
                    mode="time"
                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                    onChange={(_, d) => {
                      setShowStartPicker(Platform.OS === 'ios');
                      if (d)
                        setValue(
                          'eating_window_start',
                          formatTime(d.getHours(), d.getMinutes()),
                        );
                    }}
                  />
                )}
                {showEndPicker && (
                  <DateTimePicker
                    value={endDate}
                    mode="time"
                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                    onChange={(_, d) => {
                      setShowEndPicker(Platform.OS === 'ios');
                      if (d)
                        setValue(
                          'eating_window_end',
                          formatTime(d.getHours(), d.getMinutes()),
                        );
                    }}
                  />
                )}

                <View style={styles.arcWrap}>
                  <FastingWindowArc startTime={startTime} endTime={endTime} />
                  <Text
                    style={[styles.arcCaption, { fontFamily: Typography.fontBody }]}
                  >
                    {fastingHours.fasting}h fasting / {fastingHours.eating}h eating
                  </Text>
                </View>
              </>
            )}

            <View style={styles.notifRow}>
              <Text style={[styles.notifLabel, { fontFamily: Typography.fontBody }]}>
                Fasting reminders
              </Text>
              <Controller
                control={control}
                name="notifications_enabled"
                render={({ field: { onChange, value } }) => (
                  <Switch
                    value={value}
                    onValueChange={onChange}
                    trackColor={{ false: ThemeColors.border, true: ThemeColors.primary }}
                    thumbColor={ThemeColors.surface}
                  />
                )}
              />
            </View>
          </>
        )}

        <AuthPrimaryButton
          loading={isSubmitting}
          onPress={handleSubmit(onSubmit)}
          trailingIcon=" →"
          accessibilityLabel="Finish Setup"
          style={styles.finishBtn}
        >
          Finish Setup
        </AuthPrimaryButton>
      </ScrollView>
    </OnboardingStep>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingBottom: 48 },
  toggleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: ThemeColors.surface,
    borderRadius: 18,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: ThemeColors.border,
  },
  toggleCardLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  toggleIconBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: ThemeColors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  toggleIcon: { fontSize: 20 },
  toggleTitle: { fontSize: 16, color: ThemeColors.textPrimary },
  toggleSubtitle: { fontSize: 13, color: ThemeColors.textSecondary, marginTop: 2 },
  sectionLabel: {
    fontSize: 14,
    color: ThemeColors.label,
    marginBottom: 10,
  },
  protocolRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 },
  protocolChip: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 100,
    borderWidth: 1.5,
    borderColor: ThemeColors.border,
    backgroundColor: ThemeColors.surface,
    justifyContent: 'center',
  },
  protocolChipSelected: {
    backgroundColor: ThemeColors.primary,
    borderColor: ThemeColors.primary,
  },
  protocolChipText: { fontSize: 14, color: ThemeColors.textSecondary },
  protocolChipTextSelected: { color: ThemeColors.surface },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 20,
  },
  timeBlock: {
    flex: 1,
    height: 72,
    backgroundColor: ThemeColors.surface,
    borderWidth: 1.5,
    borderColor: ThemeColors.border,
    borderRadius: 14,
    paddingHorizontal: 12,
    justifyContent: 'center',
  },
  timeLabel: {
    fontSize: 12,
    color: ThemeColors.textTertiary,
    marginBottom: 4,
  },
  timeValue: { fontSize: 24, color: ThemeColors.textPrimary },
  timeArrow: { fontSize: 18, color: ThemeColors.textTertiary },
  arcWrap: { marginBottom: 20 },
  arcCaption: {
    fontSize: 14,
    color: ThemeColors.textSecondary,
    textAlign: 'center',
    marginTop: 8,
  },
  notifRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: ThemeColors.surface,
    borderRadius: 18,
    padding: 20,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: ThemeColors.border,
  },
  notifLabel: { fontSize: 16, color: ThemeColors.textPrimary },
  finishBtn: { marginTop: 8 },
});
