import { useState } from 'react';
import { useRouter, Redirect } from 'expo-router';
import { useForm, Controller, type Resolver } from 'react-hook-form';
import {
  View,
  ScrollView,
  StyleSheet,
  Pressable,
  Text,
  Modal,
  FlatList,
} from 'react-native';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { format } from 'date-fns';
import { useAuthStore } from '../../../stores/useAuthStore';
import { upsertProfile } from '../../../lib/profiles';
import { AuthPrimaryButton } from '../../../components/auth/AuthPrimaryButton';
import { StyledInput } from '../../../components/ui/StyledInput';
import { Card } from '../../../components/ui/Card';
import { SelectCard } from '../../../components/ui/SelectCard';
import { OnboardingStep } from '../../../components/onboarding/OnboardingStep';
import { DatePickerModal } from '../../../components/ui/DatePickerModal';
import { ThemeColors, Typography } from '../../../constants/theme';

const schema = z.object({
  first_name: z.string().min(1, 'Required'),
  last_name: z.string().min(1, 'Required'),
  height_cm: z.coerce.number().min(100).max(250),
  weight_kg: z.coerce.number().min(30).max(300),
  biological_sex: z.enum(['male', 'female', 'other']),
  date_of_birth: z.string().min(1, 'Required'),
});

type FormValues = z.infer<typeof schema>;

function cmToFt(cm: number): number {
  return Math.round((cm / 30.48) * 100) / 100;
}
function ftToCm(ft: number): number {
  return Math.round(ft * 30.48);
}
function cmToFeetAndInches(cm: number): { feet: number; inches: number } {
  const totalInches = cm / 2.54;
  const feet = Math.floor(totalInches / 12);
  const inches = Math.round(totalInches % 12);
  return { feet: Math.max(4, Math.min(8, feet)), inches: Math.max(0, Math.min(11, inches)) };
}
function feetInchesToCm(feet: number, inches: number): number {
  return Math.round((feet * 12 + inches) * 2.54);
}
function kgToLbs(kg: number): number {
  return Math.round(kg * 2.205);
}
function lbsToKg(lbs: number): number {
  return Math.round((lbs / 2.205) * 10) / 10;
}

export default function Step1Profile(): React.ReactElement {
  const router = useRouter();
  const userId = useAuthStore((s) => s.userId);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [heightUnit, setHeightUnit] = useState<'cm' | 'ft'>('cm');
  const [weightUnit, setWeightUnit] = useState<'kg' | 'lbs'>('kg');
  const [heightPickerKind, setHeightPickerKind] = useState<'feet' | 'inches' | null>(null);
  const [heightCmStr, setHeightCmStr] = useState('170');
  const [weightDisplayStr, setWeightDisplayStr] = useState('70');

  if (!userId) return <Redirect href="/(auth)/welcome" />;

  const {
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema) as Resolver<FormValues>,
    defaultValues: {
      first_name: '',
      last_name: '',
      height_cm: 170,
      weight_kg: 70,
      biological_sex: 'male',
      date_of_birth: '',
    },
  });

  const dateOfBirth = watch('date_of_birth');
  const heightCm = watch('height_cm');
  const weightKg = watch('weight_kg');

  const dateForPicker = dateOfBirth ? new Date(dateOfBirth) : new Date(1990, 0, 15);
  const displayDate = dateOfBirth ? format(new Date(dateOfBirth), 'd MMMM yyyy') : '';

  const onSubmit = async (values: FormValues): Promise<void> => {
    const { error } = await upsertProfile(userId, {
      first_name: values.first_name,
      last_name: values.last_name,
      height_cm: values.height_cm,
      weight_kg: values.weight_kg,
      biological_sex: values.biological_sex,
      date_of_birth: values.date_of_birth,
      weight_unit: weightUnit,
      height_unit: heightUnit,
    } as any);
    if (error) return;
    router.push('/(auth)/onboarding/step-2-goals');
  };

  return (
    <OnboardingStep
      stepIndex={1}
      title="Tell us about yourself"
      subtitle="We'll use this to personalise your plan"
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Card variant="section" style={styles.card}>
          <View style={styles.nameRow}>
            <Controller
              control={control}
              name="first_name"
              render={({ field: { onChange, value } }) => (
                <View style={styles.halfInput}>
                  <StyledInput
                    label="First Name"
                    value={value}
                    onChangeText={onChange}
                    placeholder="First name"
                    leftIcon="person-outline"
                  />
                </View>
              )}
            />
            <Controller
              control={control}
              name="last_name"
              render={({ field: { onChange, value } }) => (
                <View style={styles.halfInput}>
                  <StyledInput
                    label="Last Name"
                    value={value}
                    onChangeText={onChange}
                    placeholder="Last name"
                    leftIcon="person-outline"
                  />
                </View>
              )}
            />
          </View>
        </Card>

        <Card variant="section" style={styles.card}>
          <Text style={[styles.fieldLabel, { fontFamily: Typography.fontMedium }]}>
            Date of Birth
          </Text>
          <Pressable
            style={styles.dateTouchable}
            onPress={() => setShowDatePicker(true)}
          >
            <Text style={[styles.dateText, { fontFamily: Typography.fontBody }]}>
              {displayDate || 'Select date'}
            </Text>
          </Pressable>
          <DatePickerModal
            visible={showDatePicker}
            value={dateForPicker}
            maximumDate={new Date()}
            title="Date of birth"
            onSelect={(d) => {
              setValue('date_of_birth', d.toISOString().split('T')[0]);
              setShowDatePicker(false);
            }}
            onClose={() => setShowDatePicker(false)}
          />

          <Text style={[styles.fieldLabel, { fontFamily: Typography.fontMedium, marginTop: 16 }]}>
            Biological sex
          </Text>
          <View style={styles.sexRow}>
            <Controller
              control={control}
              name="biological_sex"
              render={({ field: { onChange, value } }) => (
                <>
                  <View style={styles.sexCardWrap}>
                    <SelectCard
                      variant="compact"
                      title="Male"
                      selected={value === 'male'}
                      onPress={() => onChange('male')}
                      leftIcon="male-outline"
                    />
                  </View>
                  <View style={styles.sexCardWrap}>
                    <SelectCard
                      variant="compact"
                      title="Female"
                      selected={value === 'female'}
                      onPress={() => onChange('female')}
                      leftIcon="female-outline"
                    />
                  </View>
                  <View style={styles.sexCardWrap}>
                    <SelectCard
                      variant="compact"
                      title="Other"
                      selected={value === 'other'}
                      onPress={() => onChange('other')}
                      leftIcon="person-outline"
                    />
                  </View>
                </>
              )}
            />
          </View>
        </Card>

        <Card variant="section" style={styles.card}>
          <Text style={[styles.fieldLabel, { fontFamily: Typography.fontMedium }]}>
            Height
          </Text>
          <Controller
            control={control}
            name="height_cm"
            render={({ field: { onChange, value } }) => {
              const { feet, inches } = cmToFeetAndInches(value);
              return (
                <View style={styles.heightRow}>
                  {heightUnit === 'cm' ? (
                    <View style={styles.unitInputRow}>
                      <View style={styles.flexInput}>
                        <StyledInput
                          value={heightCmStr}
                          onChangeText={(t) => {
                            setHeightCmStr(t);
                            const n = t === '' ? 0 : parseFloat(t);
                            if (t === '' || !Number.isNaN(n)) onChange(n);
                          }}
                          placeholder="170"
                          keyboardType="numeric"
                          leftIcon="body-outline"
                        />
                      </View>
                      <Pressable
                        style={styles.unitPill}
                        onPress={() => setHeightUnit('ft')}
                      >
                        <Text style={[styles.unitPillText, { fontFamily: Typography.fontMedium }]}>
                          ft / in
                        </Text>
                      </Pressable>
                    </View>
                  ) : (
                    <View style={styles.ftInRow}>
                      <Pressable
                        style={styles.heightSelector}
                        onPress={() => setHeightPickerKind('feet')}
                      >
                        <Text style={[styles.heightSelectorValue, { fontFamily: Typography.fontSemiBold }]}>
                          {feet}
                        </Text>
                        <Text style={[styles.heightSelectorUnit, { fontFamily: Typography.fontBody }]}>
                          ft
                        </Text>
                      </Pressable>
                      <Pressable
                        style={styles.heightSelector}
                        onPress={() => setHeightPickerKind('inches')}
                      >
                        <Text style={[styles.heightSelectorValue, { fontFamily: Typography.fontSemiBold }]}>
                          {inches}
                        </Text>
                        <Text style={[styles.heightSelectorUnit, { fontFamily: Typography.fontBody }]}>
                          in
                        </Text>
                      </Pressable>
                      <Pressable
                        style={styles.unitPill}
                        onPress={() => {
                          setHeightUnit('cm');
                          setHeightCmStr(String(value));
                        }}
                      >
                        <Text style={[styles.unitPillText, { fontFamily: Typography.fontMedium }]}>
                          cm
                        </Text>
                      </Pressable>
                    </View>
                  )}
                  {heightPickerKind && (
                    <Modal
                      visible={!!heightPickerKind}
                      transparent
                      animationType="slide"
                      onRequestClose={() => setHeightPickerKind(null)}
                    >
                      <View style={styles.pickerOverlay}>
                        <Pressable style={StyleSheet.absoluteFill} onPress={() => setHeightPickerKind(null)} />
                        <View style={styles.pickerCard}>
                          <Text style={[styles.pickerTitle, { fontFamily: Typography.fontMedium }]}>
                            {heightPickerKind === 'feet' ? 'Select feet' : 'Select inches'}
                          </Text>
                          <FlatList
                            data={heightPickerKind === 'feet' ? [4, 5, 6, 7, 8] : Array.from({ length: 12 }, (_, i) => i)}
                            keyExtractor={(item) => String(item)}
                            renderItem={({ item }) => (
                              <Pressable
                                style={styles.pickerOption}
                                onPress={() => {
                                  if (heightPickerKind === 'feet') {
                                    onChange(feetInchesToCm(item, inches));
                                  } else {
                                    onChange(feetInchesToCm(feet, item));
                                  }
                                  setHeightPickerKind(null);
                                }}
                              >
                                <Text style={[styles.pickerOptionText, { fontFamily: Typography.fontBody }]}>
                                  {item} {heightPickerKind === 'feet' ? 'ft' : 'in'}
                                </Text>
                              </Pressable>
                            )}
                          />
                          <Pressable style={styles.pickerCancel} onPress={() => setHeightPickerKind(null)}>
                            <Text style={[styles.pickerCancelText, { fontFamily: Typography.fontMedium }]}>
                              Cancel
                            </Text>
                          </Pressable>
                        </View>
                      </View>
                    </Modal>
                  )}
                </View>
              );
            }}
          />

          <Text style={[styles.fieldLabel, { fontFamily: Typography.fontMedium, marginTop: 16 }]}>
            Weight
          </Text>
          <View style={styles.unitInputRow}>
            <Controller
              control={control}
              name="weight_kg"
              render={({ field: { onChange, value } }) => (
                <View style={styles.flexInput}>
                  <StyledInput
                    value={weightDisplayStr}
                    onChangeText={(t) => {
                      setWeightDisplayStr(t);
                      const n = t === '' ? 0 : parseFloat(t);
                      if (t === '' || !Number.isNaN(n)) {
                        onChange(weightUnit === 'kg' ? n : lbsToKg(n));
                      }
                    }}
                    placeholder={weightUnit === 'kg' ? '70' : '154'}
                    keyboardType="numeric"
                    leftIcon="body-outline"
                  />
                </View>
              )}
            />
            <Pressable
              style={styles.unitPill}
              onPress={() => {
                if (weightUnit === 'kg') {
                  setWeightUnit('lbs');
                  setWeightDisplayStr(String(kgToLbs(weightKg)));
                } else {
                  setWeightUnit('kg');
                  setWeightDisplayStr(String(weightKg));
                }
              }}
            >
              <Text style={[styles.unitPillText, { fontFamily: Typography.fontMedium }]}>
                {weightUnit === 'kg' ? 'kg' : 'lbs'}
              </Text>
            </Pressable>
          </View>
        </Card>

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
  content: { paddingBottom: 48, paddingHorizontal: 16 },
  card: { marginBottom: 16 },
  nameRow: { flexDirection: 'row', gap: 12 },
  halfInput: { flex: 1 },
  fieldLabel: { fontSize: 14, color: ThemeColors.label, marginBottom: 8 },
  dateTouchable: {
    height: 56,
    backgroundColor: ThemeColors.surface,
    borderWidth: 1.5,
    borderColor: ThemeColors.border,
    borderRadius: 14,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  dateText: { fontSize: 16, color: ThemeColors.textPrimary },
  sexRow: { flexDirection: 'row', gap: 12, marginTop: 8 },
  sexCardWrap: { flex: 1 },
  heightRow: { marginBottom: 0 },
  unitInputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  ftInRow: { flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
  heightSelector: {
    minWidth: 72,
    height: 56,
    backgroundColor: ThemeColors.surface,
    borderWidth: 1.5,
    borderColor: ThemeColors.border,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heightSelectorValue: { fontSize: 20, color: ThemeColors.textPrimary },
  heightSelectorUnit: { fontSize: 12, color: ThemeColors.textSecondary, marginTop: 2 },
  pickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  pickerCard: {
    backgroundColor: ThemeColors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 16,
    paddingBottom: 32,
    maxHeight: '50%',
  },
  pickerTitle: {
    fontSize: 14,
    color: ThemeColors.textSecondary,
    textAlign: 'center',
    marginBottom: 8,
  },
  pickerOption: {
    paddingVertical: 14,
    paddingHorizontal: 24,
  },
  pickerOptionText: { fontSize: 17, color: ThemeColors.textPrimary },
  pickerCancel: {
    marginTop: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  pickerCancelText: { fontSize: 15, color: ThemeColors.primary },
  flexInput: { flex: 1 },
  unitPill: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 100,
    borderWidth: 1.5,
    borderColor: ThemeColors.border,
    backgroundColor: ThemeColors.surface,
    alignSelf: 'center',
    marginBottom: 16,
  },
  unitPillText: { fontSize: 14, color: ThemeColors.textSecondary },
  continueBtn: { marginTop: 24 },
});
