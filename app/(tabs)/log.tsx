import { useState } from 'react';
import { View, ScrollView, StyleSheet, Pressable, Text } from 'react-native';
import { Link, useRouter } from 'expo-router';
import { format, addDays, subDays } from 'date-fns';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFoodLogStore } from '../../stores/useFoodLogStore';
import { useAuthStore } from '../../stores/useAuthStore';
import { getFoodLogForDate, deleteFoodLogEntry, type FoodLogEntryRow } from '../../lib/food';
import { ThemeColors, Typography, cardShadow } from '../../constants/theme';

const MEALS: { key: 'breakfast' | 'lunch' | 'dinner' | 'snack'; label: string; icon: keyof typeof Ionicons.glyphMap; iconBg: string; iconColor: string }[] = [
  { key: 'breakfast', label: 'Breakfast', icon: 'sunny-outline', iconBg: ThemeColors.accentAmberLight, iconColor: ThemeColors.accentAmber },
  { key: 'lunch', label: 'Lunch', icon: 'restaurant-outline', iconBg: ThemeColors.accentGreenLight, iconColor: ThemeColors.accentGreen },
  { key: 'dinner', label: 'Dinner', icon: 'moon-outline', iconBg: ThemeColors.primaryLight, iconColor: ThemeColors.primary },
  { key: 'snack', label: 'Snacks', icon: 'cafe-outline', iconBg: ThemeColors.accentRedLight, iconColor: ThemeColors.accentRed },
];

function FoodRow({
  item,
  onDelete,
  onPress,
}: {
  item: FoodLogEntryRow;
  onDelete: () => void;
  onPress: () => void;
}): React.ReactElement {
  const name = item.food_items?.name ?? 'Food';
  const brand = item.food_items?.brand;
  const serving = item.serving_amount && item.serving_unit ? `${item.serving_amount} ${item.serving_unit}` : null;
  return (
    <Pressable style={styles.foodRow} onPress={onPress} accessibilityLabel={`${name}, ${item.calories} calories`}>
      <View style={styles.foodThumb}>
        {item.food_items?.image_url ? null : (
          <Ionicons name="nutrition-outline" size={22} color={ThemeColors.textTertiary} />
        )}
      </View>
      <View style={styles.foodMid}>
        <Text style={[styles.foodName, { fontFamily: Typography.fontSemiBold }]} numberOfLines={1}>{name}</Text>
        {(brand || serving) && (
          <Text style={[styles.foodServing, { fontFamily: Typography.fontBody }]} numberOfLines={1}>
            {[brand, serving].filter(Boolean).join(' · ')}
          </Text>
        )}
        <View style={styles.pills}>
          <View style={[styles.pill, { backgroundColor: ThemeColors.primaryLight }]}>
            <Text style={[styles.pillText, { fontFamily: Typography.fontBody }]}>P {Math.round(item.protein_g)}</Text>
          </View>
          <View style={[styles.pill, { backgroundColor: ThemeColors.accentAmberLight }]}>
            <Text style={[styles.pillText, { fontFamily: Typography.fontBody }]}>C {Math.round(item.carbs_g)}</Text>
          </View>
          <View style={[styles.pill, { backgroundColor: ThemeColors.accentGreenLight }]}>
            <Text style={[styles.pillText, { fontFamily: Typography.fontBody }]}>F {Math.round(item.fat_g)}</Text>
          </View>
        </View>
      </View>
      <View style={styles.foodRight}>
        <Text style={[styles.foodCal, { fontFamily: Typography.fontSemiBold }]}>{Math.round(item.calories)}</Text>
        <Text style={[styles.foodCalUnit, { fontFamily: Typography.fontBody }]}>kcal</Text>
        <Pressable onPress={(e) => { e.stopPropagation(); onDelete(); }} style={styles.deleteBtn} accessibilityLabel="Delete">
          <Ionicons name="trash-outline" size={20} color={ThemeColors.accentRed} />
        </Pressable>
      </View>
    </Pressable>
  );
}

export default function LogScreen(): React.ReactElement {
  const router = useRouter();
  const queryClient = useQueryClient();
  const userId = useAuthStore((s) => s.userId);
  const selectedDate = useFoodLogStore((s) => s.selectedDate);
  const setSelectedDate = useFoodLogStore((s) => s.setSelectedDate);
  const [date, setDate] = useState(selectedDate);
  const [expandedMeal, setExpandedMeal] = useState<'breakfast' | 'lunch' | 'dinner' | 'snack' | null>(null);

  const { data: entries = [] } = useQuery({
    queryKey: ['foodLog', userId, date],
    queryFn: () => (userId ? getFoodLogForDate(userId, date) : Promise.resolve([])),
    enabled: !!userId,
  });

  const deleteMutation = useMutation({
    mutationFn: deleteFoodLogEntry,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['foodLog', userId, date] });
      queryClient.invalidateQueries({ queryKey: ['foodLog', userId] });
    },
  });

  const goPrev = (): void => {
    const next = format(subDays(new Date(date), 1), 'yyyy-MM-dd');
    setDate(next);
    setSelectedDate(next);
  };
  const goNext = (): void => {
    const next = format(addDays(new Date(date), 1), 'yyyy-MM-dd');
    setDate(next);
    setSelectedDate(next);
  };

  const byMeal = MEALS.map((m) => ({
    ...m,
    entries: (entries as FoodLogEntryRow[]).filter((e) => e.meal_type === m.key),
  }));

  const totalCal = (entries as FoodLogEntryRow[]).reduce((s, e) => s + e.calories, 0);
  const totalP = (entries as FoodLogEntryRow[]).reduce((s, e) => s + e.protein_g, 0);
  const totalC = (entries as FoodLogEntryRow[]).reduce((s, e) => s + e.carbs_g, 0);
  const totalF = (entries as FoodLogEntryRow[]).reduce((s, e) => s + e.fat_g, 0);

  const isToday = format(new Date(), 'yyyy-MM-dd') === date;
  const dateLabel = isToday ? 'Today' : format(new Date(date), 'EEE d MMM');

  if (!userId) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.emptyState}>
          <Text style={[styles.emptyTitle, { fontFamily: Typography.fontDisplay }]}>Food Log</Text>
          <Text style={[styles.emptyBody, { fontFamily: Typography.fontBody }]}>Sign in to log food.</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.dateBar}>
        <View style={styles.dateRow}>
          <Pressable style={styles.navBtn} onPress={goPrev} accessibilityLabel="Previous day">
            <Ionicons name="chevron-back-outline" size={22} color={ThemeColors.textPrimary} />
          </Pressable>
          <Text style={[styles.dateText, { fontFamily: Typography.fontSemiBold }]}>{dateLabel}</Text>
          <Pressable style={styles.navBtn} onPress={goNext} accessibilityLabel="Next day">
            <Ionicons name="chevron-forward-outline" size={22} color={ThemeColors.textPrimary} />
          </Pressable>
        </View>
        <View style={styles.totalsStrip}>
          <View style={styles.totalsCol}>
            <Text style={[styles.totalsValue, { fontFamily: Typography.fontSemiBold }]}>{Math.round(totalCal)}</Text>
            <Text style={[styles.totalsLabel, { fontFamily: Typography.fontBody }]}>Calories</Text>
          </View>
          <View style={styles.totalsCol}>
            <Text style={[styles.totalsValue, { fontFamily: Typography.fontSemiBold }]}>{Math.round(totalP)}</Text>
            <Text style={[styles.totalsLabel, { fontFamily: Typography.fontBody }]}>Protein</Text>
          </View>
          <View style={styles.totalsCol}>
            <Text style={[styles.totalsValue, { fontFamily: Typography.fontSemiBold }]}>{Math.round(totalC)}</Text>
            <Text style={[styles.totalsLabel, { fontFamily: Typography.fontBody }]}>Carbs</Text>
          </View>
          <View style={styles.totalsCol}>
            <Text style={[styles.totalsValue, { fontFamily: Typography.fontSemiBold }]}>{Math.round(totalF)}</Text>
            <Text style={[styles.totalsLabel, { fontFamily: Typography.fontBody }]}>Fat</Text>
          </View>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      >
        {byMeal.map((m) => {
          const mealCal = (m.entries as FoodLogEntryRow[]).reduce((s, e) => s + e.calories, 0);
          const isExpanded = expandedMeal === null || expandedMeal === m.key;
          return (
            <View key={m.key} style={[styles.sectionCard, cardShadow]}>
              <Pressable
                style={styles.sectionHeader}
                onPress={() => setExpandedMeal(expandedMeal === m.key ? null : m.key)}
              >
                <View style={styles.sectionHeaderLeft}>
                  <View style={[styles.mealIconWrap, { backgroundColor: m.iconBg }]}>
                    <Ionicons name={m.icon} size={20} color={m.iconColor} />
                  </View>
                  <Text style={[styles.sectionTitle, { fontFamily: Typography.fontSemiBold }]}>{m.label}</Text>
                </View>
                <Text style={[styles.sectionKcal, { fontFamily: Typography.fontSemiBold }]}>{Math.round(mealCal)}</Text>
                <Ionicons
                  name={isExpanded ? 'chevron-up-outline' : 'chevron-down-outline'}
                  size={20}
                  color={ThemeColors.textSecondary}
                />
              </Pressable>
              {isExpanded && (
                <>
                  {(m.entries as FoodLogEntryRow[]).length === 0 ? (
                    <View style={styles.emptyMeal}>
                      <Ionicons name="restaurant-outline" size={32} color={ThemeColors.border} />
                      <Text style={[styles.emptyMealText, { fontFamily: Typography.fontBody }]}>Nothing logged yet</Text>
                    </View>
                  ) : (
                    (m.entries as FoodLogEntryRow[]).map((entry) => (
                      <FoodRow
                        key={entry.id}
                        item={entry}
                        onDelete={() => deleteMutation.mutate(entry.id)}
                        onPress={() => router.push(`/food/${entry.food_item_id ?? entry.id}`)}
                      />
                    ))
                  )}
                  <Link href={{ pathname: '/add-food/search', params: { meal: m.key } }} asChild>
                    <Pressable style={styles.addFoodBtn}>
                      <Ionicons name="add-circle-outline" size={18} color={ThemeColors.textTertiary} />
                      <Text style={[styles.addFoodText, { fontFamily: Typography.fontMedium }]}>
                        Add food to {m.label}
                      </Text>
                    </Pressable>
                  </Link>
                </>
              )}
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: ThemeColors.background },
  scroll: { flex: 1, backgroundColor: ThemeColors.background },
  emptyState: { flex: 1, padding: 20, justifyContent: 'center' },
  emptyTitle: { fontSize: 28, color: ThemeColors.textPrimary },
  emptyBody: { fontSize: 16, color: ThemeColors.textSecondary, marginTop: 8 },
  dateBar: {
    backgroundColor: ThemeColors.surface,
    paddingHorizontal: 20,
    paddingVertical: 12,
    ...cardShadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
  },
  dateRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  navBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: ThemeColors.border,
    backgroundColor: ThemeColors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateText: { fontSize: 16, color: ThemeColors.textPrimary },
  totalsStrip: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingTop: 10,
    marginTop: 10,
    justifyContent: 'space-around',
  },
  totalsCol: { alignItems: 'center' },
  totalsValue: { fontSize: 15, color: ThemeColors.textPrimary },
  totalsLabel: { fontSize: 11, color: ThemeColors.textTertiary, marginTop: 2 },
  listContent: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 24 },
  sectionCard: {
    backgroundColor: ThemeColors.surface,
    borderRadius: 20,
    marginBottom: 12,
    overflow: 'hidden',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F9FAFB',
  },
  sectionHeaderLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  mealIconWrap: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  sectionTitle: { fontSize: 16, color: ThemeColors.textPrimary },
  sectionKcal: { fontSize: 15, color: ThemeColors.primary, marginRight: 8 },
  foodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F9FAFB',
  },
  foodThumb: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: ThemeColors.background,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  foodMid: { flex: 1, minWidth: 0 },
  foodName: { fontSize: 14, color: ThemeColors.textPrimary },
  foodServing: { fontSize: 12, color: ThemeColors.textTertiary, marginTop: 2 },
  pills: { flexDirection: 'row', gap: 6, marginTop: 6 },
  pill: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  pillText: { fontSize: 11, color: ThemeColors.textSecondary },
  foodRight: { alignItems: 'flex-end', marginLeft: 12 },
  foodCal: { fontSize: 15, color: ThemeColors.textPrimary },
  foodCalUnit: { fontSize: 12, color: ThemeColors.textTertiary },
  deleteBtn: { padding: 4, marginTop: 4 },
  emptyMeal: {
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyMealText: { fontSize: 13, color: ThemeColors.textTertiary, marginTop: 8 },
  addFoodBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    margin: 16,
    marginTop: 0,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: ThemeColors.border,
    borderRadius: 12,
    height: 52,
    gap: 8,
  },
  addFoodText: { fontSize: 14, color: ThemeColors.textTertiary },
});
