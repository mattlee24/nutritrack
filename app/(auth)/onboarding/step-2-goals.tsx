import * as React from 'react';
import { useRouter, Redirect } from 'expo-router';
import { useForm, Controller, type Resolver } from 'react-hook-form';
import { View, ScrollView, StyleSheet, Text, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAuthStore } from '../../../stores/useAuthStore';
import { getProfile } from '../../../lib/profiles';
import { upsertProfile } from '../../../lib/profiles';
import {
  calculateBMR,
  calculateTDEE,
  calculateMacroTargets,
  calculateCalorieGoalWithFloor,
} from '../../../lib/calculations';
import type { GoalType } from '../../../types';
import { AuthPrimaryButton } from '../../../components/auth/AuthPrimaryButton';
import { StyledInput } from '../../../components/ui/StyledInput';
import { SelectCard } from '../../../components/ui/SelectCard';
import { OnboardingStep } from '../../../components/onboarding/OnboardingStep';
import { ThemeColors, Typography } from '../../../constants/theme';

const schema = z
  .object({
    goal_type: z.enum(['lose', 'maintain', 'gain']),
    target_weight_kg: z.coerce.number().min(30).max(300).optional(),
    // Loss uses negative (e.g. -1), gain uses positive (e.g. 0.5)
    weekly_pace_kg: z.coerce.number().min(-1).max(1).optional(),
  })
  .refine(
    (data) =>
      data.goal_type === 'maintain' ||
      (data.target_weight_kg != null && data.target_weight_kg >= 30),
    { message: 'Enter a target weight', path: ['target_weight_kg'] },
  );

type FormValues = z.infer<typeof schema>;

const PACE_OPTIONS_LOSS = [-0.25, -0.5, -0.75, -1] as const;
const PACE_OPTIONS_GAIN = [0.25, 0.5, 0.75, 1] as const;

export default function Step2Goals(): React.ReactElement {
  const router = useRouter();
  const userId = useAuthStore((s) => s.userId);
  const [profile, setProfile] = React.useState<Awaited<ReturnType<typeof getProfile>>>(null);

  React.useEffect(() => {
    if (userId) getProfile(userId).then(setProfile);
  }, [userId]);

  const {
    control,
    watch,
    setValue,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema) as Resolver<FormValues>,
    defaultValues: { goal_type: 'maintain', target_weight_kg: 70, weekly_pace_kg: 0.5 },
  });

  const goalType = watch('goal_type');
  const targetWeight = watch('target_weight_kg');
  const weeklyPace = watch('weekly_pace_kg');
  const isLoseOrGain = goalType === 'lose' || goalType === 'gain';
  const [targetWeightStr, setTargetWeightStr] = React.useState('70');

  const derived = React.useMemo(() => {
    if (
      !profile?.weight_kg ||
      !profile?.height_cm ||
      !profile?.date_of_birth ||
      !profile?.biological_sex
    )
      return null;
    const birth = new Date(profile.date_of_birth);
    const age = Math.floor(
      (Date.now() - birth.getTime()) / (365.25 * 24 * 60 * 60 * 1000),
    );
    const bmr = calculateBMR(
      profile.weight_kg,
      profile.height_cm,
      age,
      profile.biological_sex ?? 'other',
    );
    const tdee = calculateTDEE(bmr, profile.activity_level ?? 'sedentary');
    const pace = goalType === 'maintain' ? 0 : weeklyPace ?? 0.5;
    const targetKg = goalType !== 'maintain' && targetWeight != null ? targetWeight : profile.weight_kg;
    const result = calculateCalorieGoalWithFloor(
      tdee,
      goalType as GoalType,
      pace,
      profile.weight_kg,
      targetKg,
      (profile.biological_sex ?? 'other') as 'male' | 'female' | 'other',
    );
    const macros = calculateMacroTargets(result.calorieGoal, goalType as GoalType);
    return {
      bmr: Math.round(bmr),
      tdee: Math.round(tdee),
      ...result,
      macros,
    };
  }, [profile, goalType, weeklyPace, targetWeight]);

  const onSubmit = async (values: FormValues): Promise<void> => {
    const targetKg =
      values.goal_type !== 'maintain' && values.target_weight_kg != null
        ? values.target_weight_kg
        : undefined;
    const updates: Parameters<typeof upsertProfile>[1] = {
      goal_type: values.goal_type,
      target_weight_kg: values.goal_type !== 'maintain' ? targetKg ?? null : null,
      weekly_pace_kg:
        values.goal_type !== 'maintain' ? values.weekly_pace_kg ?? 0.5 : null,
      ...(derived && {
        calorie_goal: derived.calorieGoal,
        protein_goal_g: Math.round(derived.macros.protein_g),
        carbs_goal_g: Math.round(derived.macros.carbs_g),
        fat_goal_g: Math.round(derived.macros.fat_g),
      }),
    };
    const { error } = await upsertProfile(userId!, updates);
    if (error) {
      console.error('Step 2 upsert error:', error);
      return;
    }
    router.push('/(auth)/onboarding/step-3-activity');
  };

  if (!userId) return <Redirect href="/(auth)/welcome" />;

  return (
    <OnboardingStep
      stepIndex={2}
      title="What's your goal?"
      subtitle="We'll calculate your ideal calorie target"
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Controller
          control={control}
          name="goal_type"
          render={({ field: { onChange, value } }) => (
            <View style={styles.goalCards}>
              <SelectCard
                selected={value === 'lose'}
                onPress={() => {
                  onChange('lose');
                  setValue('weekly_pace_kg', -0.5);
                }}
                left={
                  <View style={[styles.goalIconWrap, { backgroundColor: 'rgba(255,107,107,0.15)' }]}>
                    <Ionicons name="flame-outline" size={24} color="#FF6B6B" />
                  </View>
                }
                title="Lose Weight"
                subtitle="Burn fat, reduce body mass"
              />
              <SelectCard
                selected={value === 'maintain'}
                onPress={() => {
                  onChange('maintain');
                }}
                left={
                  <View style={[styles.goalIconWrap, { backgroundColor: 'rgba(247,144,9,0.15)' }]}>
                    <Ionicons name="scale-outline" size={24} color="#F79009" />
                  </View>
                }
                title="Maintain Weight"
                subtitle="Stay at your current weight"
              />
              <SelectCard
                selected={value === 'gain'}
                onPress={() => {
                  onChange('gain');
                  setValue('weekly_pace_kg', 0.5);
                }}
                left={
                  <View style={[styles.goalIconWrap, { backgroundColor: 'rgba(18,183,106,0.15)' }]}>
                    <Ionicons name="barbell-outline" size={24} color="#12B76A" />
                  </View>
                }
                title="Gain Muscle"
                subtitle="Build strength and mass"
              />
            </View>
          )}
        />

        {isLoseOrGain && (
          <View style={styles.conditional}>
            <Controller
              control={control}
              name="target_weight_kg"
              render={({ field: { onChange } }) => (
                <StyledInput
                  label="Target Weight (kg)"
                  value={targetWeightStr}
                  onChangeText={(t) => {
                    setTargetWeightStr(t);
                    const n = t === '' ? undefined : parseFloat(t);
                    if (t === '' || (n !== undefined && !Number.isNaN(n))) onChange(n);
                  }}
                  placeholder="e.g. 70"
                  keyboardType="numeric"
                  leftIcon="body-outline"
                  error={errors.target_weight_kg?.message}
                />
              )}
            />

            <Text style={[styles.paceLabel, { fontFamily: Typography.fontMedium }]}>
              Weekly pace
            </Text>
            <View style={styles.paceRow}>
              {(goalType === 'lose' ? PACE_OPTIONS_LOSS : PACE_OPTIONS_GAIN).map(
                (pace) => {
                  const label =
                    goalType === 'lose' ? `${pace}kg/wk` : `+${pace}kg/wk`;
                  const selected = (weeklyPace ?? 0.5) === pace;
                  return (
                    <Pressable
                      key={pace}
                      style={[
                        styles.paceChip,
                        selected && styles.paceChipSelected,
                      ]}
                      onPress={() => setValue('weekly_pace_kg', pace)}
                    >
                      <Text
                        style={[
                          styles.paceChipText,
                          { fontFamily: Typography.fontMedium },
                          selected && styles.paceChipTextSelected,
                        ]}
                      >
                        {label}
                      </Text>
                    </Pressable>
                  );
                },
              )}
            </View>
          </View>
        )}

        {derived && (
          <LinearGradient
            colors={[ThemeColors.primary, '#7C7CE8']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.resultCard}
          >
            <Text
              style={[styles.resultLabel, { fontFamily: Typography.fontBody }]}
            >
              Your daily calorie goal
            </Text>
            <Text
              style={[styles.resultValue, { fontFamily: Typography.fontDisplay }]}
            >
              {derived.calorieGoal}
            </Text>
            <Text
              style={[styles.resultUnit, { fontFamily: Typography.fontBody }]}
            >
              kcal/day
            </Text>
            {derived.weeksToGoal != null && derived.weeksToGoal > 0 && (
              <Text
                style={[styles.resultWeeks, { fontFamily: Typography.fontBody }]}
              >
                Over ~{derived.weeksToGoal >= 4
                  ? `${(derived.weeksToGoal / 4.33).toFixed(1)} months`
                  : `${Math.round(derived.weeksToGoal)} weeks`}
              </Text>
            )}
            {derived.isCapped && (
              <Text
                style={[styles.resultCapped, { fontFamily: Typography.fontBody }]}
              >
                Minimum {derived.minCalorie} kcal for safe, sustainable loss
              </Text>
            )}
            <View style={styles.macroPills}>
              <View style={styles.macroPill}>
                <Text
                  style={[styles.macroPillText, { fontFamily: Typography.fontBody }]}
                >
                  P {Math.round(derived.macros.protein_g)}g
                </Text>
              </View>
              <View style={styles.macroPill}>
                <Text
                  style={[styles.macroPillText, { fontFamily: Typography.fontBody }]}
                >
                  C {Math.round(derived.macros.carbs_g)}g
                </Text>
              </View>
              <View style={styles.macroPill}>
                <Text
                  style={[styles.macroPillText, { fontFamily: Typography.fontBody }]}
                >
                  F {Math.round(derived.macros.fat_g)}g
                </Text>
              </View>
            </View>
            <Text
              style={[styles.resultFooter, { fontFamily: Typography.fontBody }]}
            >
              Calculated using Mifflin-St Jeor formula
            </Text>
          </LinearGradient>
        )}

        <AuthPrimaryButton
          loading={isSubmitting}
          onPress={handleSubmit(onSubmit as (v: FormValues) => void)}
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
  goalCards: { marginBottom: 16 },
  conditional: { marginBottom: 16 },
  paceLabel: {
    fontSize: 14,
    color: ThemeColors.label,
    marginBottom: 8,
  },
  paceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  paceChip: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 100,
    borderWidth: 1.5,
    borderColor: ThemeColors.border,
    backgroundColor: ThemeColors.surface,
    justifyContent: 'center',
  },
  paceChipSelected: {
    backgroundColor: ThemeColors.primary,
    borderColor: ThemeColors.primary,
  },
  paceChipText: { fontSize: 14, color: ThemeColors.textSecondary },
  paceChipTextSelected: { color: ThemeColors.surface },
  resultCard: {
    borderRadius: 20,
    padding: 20,
    marginBottom: 24,
  },
  resultLabel: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.9)',
  },
  resultValue: {
    fontSize: 40,
    color: '#FFFFFF',
    marginTop: 4,
  },
  resultUnit: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 2,
  },
  resultWeeks: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 6,
  },
  resultCapped: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.85)',
    marginTop: 4,
    fontStyle: 'italic',
  },
  macroPills: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  macroPill: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 100,
  },
  macroPillText: { fontSize: 13, color: '#FFFFFF' },
  resultFooter: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.6)',
    marginTop: 12,
  },
  continueBtn: { marginTop: 8 },
  goalIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
