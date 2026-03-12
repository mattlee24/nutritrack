import { useState } from 'react';
import { useRouter } from 'expo-router';
import { useForm, Controller, type Resolver } from 'react-hook-form';
import { View, ScrollView, StyleSheet, Pressable, Text, TextInput } from 'react-native';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../../stores/useAuthStore';
import { supabaseClient } from '../../lib/supabase';
import { ThemeColors, Typography, cardShadow } from '../../constants/theme';
import { useAppAlert } from '../../components/modals/AppAlert';

const schema = z.object({
  name: z.string().min(1, 'Required'),
  brand: z.string().optional(),
  serving_g: z.coerce.number().min(1, 'Required'),
  calories: z.coerce.number().min(0, 'Required'),
  protein: z.coerce.number().min(0),
  carbs: z.coerce.number().min(0),
  fat: z.coerce.number().min(0),
});

type FormValues = z.infer<typeof schema>;

function Field({
  label,
  value,
  onChangeText,
  error,
  placeholder,
  unit,
  keyboardType = 'default',
}: {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  error?: string;
  placeholder?: string;
  unit?: string;
  keyboardType?: 'default' | 'numeric';
}): React.ReactElement {
  return (
    <View style={styles.fieldWrap}>
      <Text style={[styles.fieldLabel, { fontFamily: Typography.fontBodyMedium }]}>{label}</Text>
      <View style={[styles.fieldInput, error ? styles.fieldInputError : undefined]}>
        <TextInput
          style={[styles.fieldText, { fontFamily: Typography.fontSemiBold }]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={ThemeColors.textTertiary}
          keyboardType={keyboardType}
        />
        {unit ? <Text style={[styles.fieldUnit, { fontFamily: Typography.fontBody }]}>{unit}</Text> : null}
      </View>
      {error ? <Text style={[styles.fieldError, { fontFamily: Typography.fontBody }]}>{error}</Text> : null}
    </View>
  );
}

export default function AddFoodManual(): React.ReactElement {
  const router = useRouter();
  const userId = useAuthStore((s) => s.userId);
  const { showAlert } = useAppAlert();
  const [submitted, setSubmitted] = useState(false);

  const { control, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema) as Resolver<FormValues>,
    defaultValues: { name: '', brand: '', serving_g: 100, calories: 0, protein: 0, carbs: 0, fat: 0 },
  });

  const onSubmit = async (values: FormValues): Promise<void> => {
    if (!userId) return;
    const calPer100 = values.serving_g > 0 ? (values.calories / values.serving_g) * 100 : 0;
    const pPer100 = values.serving_g > 0 ? (values.protein / values.serving_g) * 100 : 0;
    const cPer100 = values.serving_g > 0 ? (values.carbs / values.serving_g) * 100 : 0;
    const fPer100 = values.serving_g > 0 ? (values.fat / values.serving_g) * 100 : 0;
    const { data: row } = await supabaseClient.from('food_items').insert({
      user_id: userId,
      name: values.name,
      brand: values.brand || null,
      serving_size_g: values.serving_g,
      serving_unit: 'g',
      calories_per_100g: calPer100,
      protein_per_100g: pPer100,
      carbs_per_100g: cPer100,
      fat_per_100g: fPer100,
      source: 'manual',
    }).select('id').single();
    if (row?.id) {
      showAlert({ title: 'Saved', message: 'Food added successfully.', buttons: [{ text: 'OK', onPress: () => router.replace(`/food/${row.id}`) }] });
    }
  };

  if (!userId) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.emptyState}>
          <Text style={[styles.emptyTitle, { fontFamily: Typography.fontDisplay }]}>Sign in required</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.headerBar}>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="chevron-back-outline" size={22} color={ThemeColors.textPrimary} />
        </Pressable>
        <Text style={[styles.headerTitle, { fontFamily: Typography.fontSemiBold }]}>Add Custom Food</Text>
        <View style={styles.headerRight} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.sectionCard, cardShadow]}>
          <View style={styles.sectionHeader}>
            <View style={[styles.sectionIconWrap, { backgroundColor: ThemeColors.accentAmberLight }]}>
              <Ionicons name="fast-food-outline" size={18} color={ThemeColors.accentAmber} />
            </View>
            <Text style={[styles.sectionTitle, { fontFamily: Typography.fontSemiBold }]}>Food Details</Text>
          </View>
          <Controller control={control} name="name" render={({ field: { onChange, value } }) => (
            <Field label="Food Name *" value={value} onChangeText={onChange} error={submitted ? errors.name?.message : undefined} placeholder="e.g. Chicken Breast" />
          )} />
          <Controller control={control} name="brand" render={({ field: { onChange, value } }) => (
            <Field label="Brand (optional)" value={value ?? ''} onChangeText={onChange} placeholder="e.g. Kellogg's" />
          )} />
          <Controller control={control} name="serving_g" render={({ field: { onChange, value } }) => (
            <Field label="Serving Size *" value={String(value)} onChangeText={(t) => onChange(Number(t) || 0)} error={submitted ? errors.serving_g?.message : undefined} unit="g" keyboardType="numeric" />
          )} />
        </View>

        <View style={[styles.sectionCard, cardShadow]}>
          <View style={styles.sectionHeader}>
            <View style={[styles.sectionIconWrap, { backgroundColor: ThemeColors.accentGreenLight }]}>
              <Ionicons name="nutrition-outline" size={18} color={ThemeColors.accentGreen} />
            </View>
            <Text style={[styles.sectionTitle, { fontFamily: Typography.fontSemiBold }]}>Nutrition Info</Text>
          </View>
          <Text style={[styles.sectionSub, { fontFamily: Typography.fontBody }]}>Enter values per serving size above</Text>
          <View style={styles.twoCol}>
            <View style={styles.colHalf}>
              <Controller control={control} name="calories" render={({ field: { onChange, value } }) => (
                <Field label="Calories *" value={String(value)} onChangeText={(t) => onChange(Number(t) || 0)} error={submitted ? errors.calories?.message : undefined} unit="kcal" keyboardType="numeric" />
              )} />
            </View>
            <View style={styles.colHalf}>
              <Controller control={control} name="protein" render={({ field: { onChange, value } }) => (
                <Field label="Protein *" value={String(value)} onChangeText={(t) => onChange(Number(t) || 0)} unit="g" keyboardType="numeric" />
              )} />
            </View>
          </View>
          <View style={styles.twoCol}>
            <View style={styles.colHalf}>
              <Controller control={control} name="carbs" render={({ field: { onChange, value } }) => (
                <Field label="Carbs *" value={String(value)} onChangeText={(t) => onChange(Number(t) || 0)} unit="g" keyboardType="numeric" />
              )} />
            </View>
            <View style={styles.colHalf}>
              <Controller control={control} name="fat" render={({ field: { onChange, value } }) => (
                <Field label="Fat *" value={String(value)} onChangeText={(t) => onChange(Number(t) || 0)} unit="g" keyboardType="numeric" />
              )} />
            </View>
          </View>
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        <Pressable
          style={[styles.submitBtn, isSubmitting && { opacity: 0.45 }]}
          onPress={() => { setSubmitted(true); handleSubmit(onSubmit as (v: FormValues) => void)(); }}
          disabled={isSubmitting}
        >
          <Text style={[styles.submitBtnText, { fontFamily: Typography.fontSemiBold }]}>
            {isSubmitting ? 'Saving...' : 'Save & Add to Log'}
          </Text>
          {!isSubmitting && <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />}
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: ThemeColors.background },
  emptyState: { flex: 1, padding: 20, justifyContent: 'center' },
  emptyTitle: { fontSize: 20, color: ThemeColors.textPrimary },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: ThemeColors.surface,
    ...cardShadow,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: ThemeColors.border,
    backgroundColor: ThemeColors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 18, color: ThemeColors.textPrimary },
  headerRight: { width: 40 },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 120, paddingTop: 16 },
  sectionCard: {
    backgroundColor: ThemeColors.surface,
    borderRadius: 20,
    padding: 20,
    marginBottom: 12,
  },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16 },
  sectionIconWrap: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { fontSize: 16, color: ThemeColors.textPrimary },
  sectionSub: { fontSize: 12, color: ThemeColors.textTertiary, marginBottom: 16, marginTop: -8 },
  twoCol: { flexDirection: 'row', gap: 12 },
  colHalf: { flex: 1 },
  fieldWrap: { marginBottom: 16 },
  fieldLabel: { fontSize: 12, color: ThemeColors.label, marginBottom: 6 },
  fieldInput: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: ThemeColors.background,
    borderRadius: 12,
    height: 56,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  fieldInputError: { borderColor: ThemeColors.accentRed },
  fieldText: { flex: 1, fontSize: 16, color: ThemeColors.textPrimary },
  fieldUnit: { fontSize: 12, color: ThemeColors.textTertiary, marginLeft: 8 },
  fieldError: { fontSize: 12, color: ThemeColors.accentRed, marginTop: 4 },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: ThemeColors.surface,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 34,
    ...cardShadow,
    shadowOffset: { width: 0, height: -2 },
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 56,
    backgroundColor: ThemeColors.primary,
    borderRadius: 16,
  },
  submitBtnText: { fontSize: 16, color: '#FFFFFF' },
});
