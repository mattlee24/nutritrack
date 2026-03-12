import { useState, useEffect } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { View, ScrollView, StyleSheet, Pressable, Text, TextInput } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../../stores/useAuthStore';
import { supabaseClient } from '../../lib/supabase';
import { format } from 'date-fns';
import { ThemeColors, Typography, cardShadow } from '../../constants/theme';
import { useAppAlert } from '../../components/modals/AppAlert';
import type { MealType } from '../../types';

const MEALS: { value: MealType; label: string; icon: keyof typeof Ionicons.glyphMap; color: string; bg: string }[] = [
  { value: 'breakfast', label: 'Breakfast', icon: 'sunny-outline', color: ThemeColors.accentAmber, bg: ThemeColors.accentAmberLight },
  { value: 'lunch', label: 'Lunch', icon: 'restaurant-outline', color: ThemeColors.accentGreen, bg: ThemeColors.accentGreenLight },
  { value: 'dinner', label: 'Dinner', icon: 'moon-outline', color: ThemeColors.primary, bg: ThemeColors.primaryLight },
  { value: 'snack', label: 'Snack', icon: 'cafe-outline', color: ThemeColors.accentRed, bg: ThemeColors.accentRedLight },
];

export default function FoodDetailScreen(): React.ReactElement {
  const params = useLocalSearchParams<{
    id: string;
    name?: string;
    brand?: string;
    cal?: string;
    p?: string;
    c?: string;
    f?: string;
    barcode?: string;
    meal?: string;
  }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const userId = useAuthStore((s) => s.userId);
  const { showAlert } = useAppAlert();

  const isFromSearch = typeof params.name === 'string' && typeof params.cal === 'string';

  const { data: existingFood } = useQuery({
    queryKey: ['foodItem', params.id],
    queryFn: async () => {
      const { data } = await supabaseClient.from('food_items').select('*').eq('id', params.id).single();
      return data;
    },
    enabled: !!params.id && !isFromSearch,
  });

  const name = isFromSearch ? (params.name ?? '').replace(/\+/g, ' ') : (existingFood?.name ?? '');
  const brand = isFromSearch ? (params.brand ?? '').replace(/\+/g, ' ') : (existingFood?.brand ?? '');
  const calPer100 = isFromSearch ? Number(params.cal) || 0 : Number(existingFood?.calories_per_100g) || 0;
  const pPer100 = isFromSearch ? Number(params.p) || 0 : Number(existingFood?.protein_per_100g) || 0;
  const cPer100 = isFromSearch ? Number(params.c) || 0 : Number(existingFood?.carbs_per_100g) || 0;
  const fPer100 = isFromSearch ? Number(params.f) || 0 : Number(existingFood?.fat_per_100g) || 0;
  const barcode = isFromSearch ? (params.barcode ?? '').replace(/\+/g, ' ') : (existingFood?.barcode ?? '');

  const defaultServing = existingFood?.serving_size_g ?? 100;
  const [servingGStr, setServingGStr] = useState(String(defaultServing));
  const [quantityStr, setQuantityStr] = useState('1');
  const mealParam = (params.meal as MealType) || 'breakfast';
  const [meal, setMeal] = useState<MealType>(mealParam);

  useEffect(() => {
    if (existingFood?.serving_size_g != null) setServingGStr(String(existingFood.serving_size_g));
  }, [existingFood?.serving_size_g]);

  const servingG = (() => { const n = parseFloat(servingGStr); return Number.isFinite(n) && n > 0 ? n : 100; })();
  const quantity = (() => { const n = parseFloat(quantityStr); return Number.isFinite(n) && n > 0 ? n : 1; })();

  const addMutation = useMutation({
    mutationFn: async () => {
      if (!userId) throw new Error('Not signed in');
      const sizeG = parseFloat(servingGStr);
      const qty = parseFloat(quantityStr);
      if (!Number.isFinite(sizeG) || sizeG <= 0) {
        showAlert({ title: 'Invalid size', message: 'Please enter a valid serving size (e.g. 100).', buttons: [{ text: 'OK' }] });
        throw new Error('Invalid serving size');
      }
      if (!Number.isFinite(qty) || qty <= 0) {
        showAlert({ title: 'Invalid quantity', message: 'Please enter a valid quantity (e.g. 1).', buttons: [{ text: 'OK' }] });
        throw new Error('Invalid quantity');
      }
      const today = format(new Date(), 'yyyy-MM-dd');
      const factor = (sizeG * qty) / 100;
      const calories = Math.round(calPer100 * factor);
      const protein = pPer100 * factor;
      const carbs = cPer100 * factor;
      const fat = fPer100 * factor;

      let foodItemId: string | null = params.id && !isFromSearch ? String(params.id) : null;

      if (isFromSearch || !foodItemId) {
        const { data: inserted } = await supabaseClient
          .from('food_items')
          .insert({
            user_id: userId,
            name,
            brand: brand || null,
            barcode: barcode || null,
            serving_size_g: sizeG,
            serving_unit: 'g',
            calories_per_100g: calPer100,
            protein_per_100g: pPer100,
            carbs_per_100g: cPer100,
            fat_per_100g: fPer100,
            source: 'openfoodfacts',
          })
          .select('id')
          .single();
        foodItemId = inserted?.id ?? null;
      }

      await supabaseClient.from('food_log_entries').insert({
        user_id: userId,
        food_item_id: foodItemId,
        log_date: today,
        meal_type: meal,
        serving_amount: qty,
        serving_unit: 'g',
        calories,
        protein_g: protein,
        carbs_g: carbs,
        fat_g: fat,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['foodLog', userId] });
      queryClient.invalidateQueries({ queryKey: ['foodLog', userId, format(new Date(), 'yyyy-MM-dd')] });
      showAlert({ title: 'Added', message: `${name || 'Food'} added to ${meal}!`, buttons: [{ text: 'OK', onPress: () => router.back() }] });
    },
  });

  const factor = (servingG * quantity) / 100;
  const calories = Math.round(calPer100 * factor);
  const protein = pPer100 * factor;
  const carbs = cPer100 * factor;
  const fat = fPer100 * factor;

  if (!userId) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.emptyState}><Text style={[styles.emptyText, { fontFamily: Typography.fontBody }]}>Sign in to add food.</Text></View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.headerBar}>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="chevron-back-outline" size={22} color={ThemeColors.textPrimary} />
        </Pressable>
        <Text style={[styles.headerTitle, { fontFamily: Typography.fontSemiBold }]} numberOfLines={1}>{name || 'Food'}</Text>
        <View style={styles.headerRight} />
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={[styles.infoCard, cardShadow]}>
          <Text style={[styles.foodName, { fontFamily: Typography.fontDisplay }]}>{name || 'Food'}</Text>
          {brand ? <Text style={[styles.foodBrand, { fontFamily: Typography.fontBody }]}>{brand}</Text> : null}
          <View style={styles.macroRow}>
            <View style={[styles.macroPill, { backgroundColor: ThemeColors.primaryLight }]}>
              <Text style={[styles.macroPillText, { fontFamily: Typography.fontSemiBold }]}>{calories} kcal</Text>
            </View>
            <View style={[styles.macroPill, { backgroundColor: ThemeColors.primaryLight }]}>
              <Text style={[styles.macroPillText, { fontFamily: Typography.fontBody }]}>P {Math.round(protein)}g</Text>
            </View>
            <View style={[styles.macroPill, { backgroundColor: ThemeColors.accentAmberLight }]}>
              <Text style={[styles.macroPillText, { fontFamily: Typography.fontBody }]}>C {Math.round(carbs)}g</Text>
            </View>
            <View style={[styles.macroPill, { backgroundColor: ThemeColors.accentGreenLight }]}>
              <Text style={[styles.macroPillText, { fontFamily: Typography.fontBody }]}>F {Math.round(fat)}g</Text>
            </View>
          </View>
        </View>

        <View style={[styles.servingCard, cardShadow]}>
          <View style={styles.sectionHeader}>
            <Ionicons name="scale-outline" size={18} color={ThemeColors.primary} />
            <Text style={[styles.sectionTitle, { fontFamily: Typography.fontSemiBold }]}>Serving</Text>
          </View>
          <View style={styles.servingRow}>
            <View style={styles.servingField}>
              <Text style={[styles.servingLabel, { fontFamily: Typography.fontBodyMedium }]}>Size (g)</Text>
              <TextInput
                style={[styles.servingInput, { fontFamily: Typography.fontSemiBold }]}
                value={servingGStr}
                onChangeText={setServingGStr}
                placeholder="e.g. 100"
                placeholderTextColor={ThemeColors.textTertiary}
                keyboardType="decimal-pad"
              />
            </View>
            <View style={styles.servingField}>
              <Text style={[styles.servingLabel, { fontFamily: Typography.fontBodyMedium }]}>Quantity</Text>
              <TextInput
                style={[styles.servingInput, { fontFamily: Typography.fontSemiBold }]}
                value={quantityStr}
                onChangeText={setQuantityStr}
                placeholder="e.g. 1"
                placeholderTextColor={ThemeColors.textTertiary}
                keyboardType="decimal-pad"
              />
            </View>
          </View>
        </View>

        <View style={[styles.mealCard, cardShadow]}>
          <View style={styles.sectionHeader}>
            <Ionicons name="restaurant-outline" size={18} color={ThemeColors.primary} />
            <Text style={[styles.sectionTitle, { fontFamily: Typography.fontSemiBold }]}>Add to Meal</Text>
          </View>
          <View style={styles.mealChips}>
            {MEALS.map((m) => (
              <Pressable
                key={m.value}
                style={[styles.mealChip, meal === m.value && styles.mealChipActive]}
                onPress={() => setMeal(m.value)}
              >
                <Ionicons name={m.icon} size={16} color={meal === m.value ? '#FFFFFF' : m.color} />
                <Text
                  style={[
                    styles.mealChipText,
                    { fontFamily: Typography.fontMedium },
                    meal === m.value && styles.mealChipTextActive,
                  ]}
                >
                  {m.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        <Pressable
          style={[styles.addBtn, addMutation.isPending && { opacity: 0.45 }]}
          onPress={() => addMutation.mutate()}
          disabled={addMutation.isPending}
        >
          <Text style={[styles.addBtnText, { fontFamily: Typography.fontSemiBold }]}>
            {addMutation.isPending ? 'Adding...' : 'Add to Log'}
          </Text>
          {!addMutation.isPending && <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />}
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: ThemeColors.background },
  emptyState: { flex: 1, padding: 20, justifyContent: 'center' },
  emptyText: { fontSize: 16, color: ThemeColors.textSecondary },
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
  headerTitle: { fontSize: 18, color: ThemeColors.textPrimary, flex: 1, textAlign: 'center', marginHorizontal: 8 },
  headerRight: { width: 40 },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 120 },
  infoCard: {
    backgroundColor: ThemeColors.surface,
    borderRadius: 20,
    padding: 20,
    marginBottom: 12,
  },
  foodName: { fontSize: 22, color: ThemeColors.textPrimary },
  foodBrand: { fontSize: 14, color: ThemeColors.textSecondary, marginTop: 4 },
  macroRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16 },
  macroPill: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  macroPillText: { fontSize: 13, color: ThemeColors.textPrimary },
  servingCard: {
    backgroundColor: ThemeColors.surface,
    borderRadius: 20,
    padding: 20,
    marginBottom: 12,
  },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
  sectionTitle: { fontSize: 16, color: ThemeColors.textPrimary },
  servingRow: { flexDirection: 'row', gap: 12 },
  servingField: { flex: 1 },
  servingLabel: { fontSize: 12, color: ThemeColors.label, marginBottom: 6 },
  servingInput: {
    backgroundColor: ThemeColors.background,
    borderRadius: 12,
    height: 56,
    paddingHorizontal: 14,
    fontSize: 18,
    color: ThemeColors.textPrimary,
  },
  mealCard: {
    backgroundColor: ThemeColors.surface,
    borderRadius: 20,
    padding: 20,
    marginBottom: 12,
  },
  mealChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  mealChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 100,
    borderWidth: 1.5,
    borderColor: ThemeColors.border,
    backgroundColor: ThemeColors.surface,
  },
  mealChipActive: {
    backgroundColor: ThemeColors.primary,
    borderColor: ThemeColors.primary,
  },
  mealChipText: { fontSize: 14, color: ThemeColors.textPrimary },
  mealChipTextActive: { color: '#FFFFFF' },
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
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 56,
    backgroundColor: ThemeColors.primary,
    borderRadius: 16,
  },
  addBtnText: { fontSize: 16, color: '#FFFFFF' },
});
