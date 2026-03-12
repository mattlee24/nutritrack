import { View, ScrollView, StyleSheet, Pressable, Text } from 'react-native';
import { Link, useRouter } from 'expo-router';
import { format } from 'date-fns';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../../stores/useAuthStore';
import { useProfile, useTodayFoodLog, useTodayWater } from '../../hooks/useTodayData';
import { addWaterLog } from '../../lib/food';
import { CalorieRing } from '../../components/dashboard/CalorieRing';
import { MacroBar } from '../../components/dashboard/MacroBar';
import { ThemeColors, Typography, cardShadow } from '../../constants/theme';
import { useUnits } from '../../hooks/useUnits';
import { formatWaterValue, toMetricWater } from '../../lib/units';

const MEALS = [
  { key: 'breakfast' as const, label: 'Breakfast', icon: 'sunny-outline' as const, color: ThemeColors.accentAmber, bg: ThemeColors.accentAmberLight },
  { key: 'lunch' as const, label: 'Lunch', icon: 'restaurant-outline' as const, color: ThemeColors.accentGreen, bg: ThemeColors.accentGreenLight },
  { key: 'dinner' as const, label: 'Dinner', icon: 'moon-outline' as const, color: ThemeColors.primary, bg: ThemeColors.primaryLight },
  { key: 'snack' as const, label: 'Snacks', icon: 'cafe-outline' as const, color: ThemeColors.accentRed, bg: ThemeColors.accentRedLight },
] as const;

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function MealCard({
  meal,
  onAddPress,
}: {
  meal: { key: string; label: string; icon: keyof typeof Ionicons.glyphMap; color: string; bg: string; calories: number; count: number };
  onAddPress: () => void;
}): React.ReactElement {
  return (
    <View style={styles.mealCardOuter}>
      <Pressable
        onPress={onAddPress}
        style={({ pressed }) => [styles.mealCardInner, pressed && { opacity: 0.85, transform: [{ scale: 0.97 }] }]}
      >
        <View style={styles.mealCardHeader}>
          <View style={[styles.mealIconWrap, { backgroundColor: meal.bg }]}>
            <Ionicons name={meal.icon} size={20} color={meal.color} />
          </View>
          <Pressable
            onPress={onAddPress}
            style={[styles.mealAddBtn, { backgroundColor: meal.bg }]}
            hitSlop={8}
          >
            <Ionicons name="add" size={16} color={meal.color} />
          </Pressable>
        </View>
        <Text style={[styles.mealLabel, { fontFamily: Typography.fontSemiBold }]}>{meal.label}</Text>
        <View style={styles.mealStats}>
          <Text style={[styles.mealCal, { fontFamily: Typography.fontDisplay }]}>{Math.round(meal.calories)}</Text>
          <Text style={[styles.mealKcal, { fontFamily: Typography.fontBody }]}> kcal</Text>
        </View>
        <Text style={[styles.mealItems, { fontFamily: Typography.fontBody }]}>{meal.count} items logged</Text>
      </Pressable>
    </View>
  );
}

function StatColumn({ label, value, color }: { label: string; value: number; color: string }): React.ReactElement {
  return (
    <View style={styles.statCol}>
      <Ionicons name="ellipse" size={8} color={color} />
      <Text style={[styles.statColValue, { fontFamily: Typography.fontSemiBold }]}>{Math.round(value)}</Text>
      <Text style={[styles.statColLabel, { fontFamily: Typography.fontBody }]}>{label}</Text>
    </View>
  );
}

export default function TodayScreen(): React.ReactElement {
  const router = useRouter();
  const userId = useAuthStore((s) => s.userId);
  const { data: profile } = useProfile();
  const { data: foodLog = [] } = useTodayFoodLog();
  const { data: waterLog = [] } = useTodayWater();
  const queryClient = useQueryClient();

  const { waterUnit, fmtWater, fmtWaterValue, wtrLabel } = useUnits();
  const firstName = profile?.first_name ?? 'there';
  const greeting = getGreeting();
  const calorieGoal = profile?.calorie_goal ?? 2000;
  const waterGoal = profile?.water_goal_ml ?? 2000;

  const consumed = (foodLog as { calories?: number }[]).reduce((s, e) => s + (e.calories ?? 0), 0);
  const protein = (foodLog as { protein_g?: number }[]).reduce((s, e) => s + (e.protein_g ?? 0), 0);
  const carbs = (foodLog as { carbs_g?: number }[]).reduce((s, e) => s + (e.carbs_g ?? 0), 0);
  const fat = (foodLog as { fat_g?: number }[]).reduce((s, e) => s + (e.fat_g ?? 0), 0);
  const waterTotal = (waterLog as { amount_ml?: number }[]).reduce((s, e) => s + (e.amount_ml ?? 0), 0);

  const addWater = useMutation({
    mutationFn: (ml: number) => addWaterLog(userId!, format(new Date(), 'yyyy-MM-dd'), ml),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['water', userId] }),
  });

  const mealTotals = MEALS.map((m) => {
    const entries = (foodLog as { meal_type?: string; calories?: number }[]).filter((e) => e.meal_type === m.key);
    const cal = entries.reduce((s, e) => s + (e.calories ?? 0), 0);
    return { ...m, calories: cal, count: entries.length };
  });

  const remaining = Math.max(0, calorieGoal - consumed);
  const pctGoal = calorieGoal > 0 ? Math.min(1, consumed / calorieGoal) : 0;
  const initials = [profile?.first_name?.[0], profile?.last_name?.[0]].filter(Boolean).join('').toUpperCase() || '?';

  if (!userId) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.emptyContainer}>
          <Text style={[styles.title, { fontFamily: Typography.fontDisplay }]}>Today</Text>
          <Text style={[styles.body, { fontFamily: Typography.fontBody }]}>Sign in to see your dashboard.</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Link href="/(tabs)/profile" asChild>
            <Pressable style={styles.avatarBtn} accessibilityLabel="Profile">
              <LinearGradient
                colors={[ThemeColors.primary, '#7C7CE8']}
                style={styles.avatar}
              >
                <Text style={[styles.avatarText, { fontFamily: Typography.fontSemiBold }]}>{initials}</Text>
              </LinearGradient>
            </Pressable>
          </Link>
          <Text style={[styles.headerDate, { fontFamily: Typography.fontMedium }]}>
            {format(new Date(), 'EEEE, d MMMM')}
          </Text>
          <Pressable style={styles.bellBtn} accessibilityLabel="Notifications">
            <Ionicons name="notifications-outline" size={24} color={ThemeColors.textPrimary} />
          </Pressable>
        </View>

        <View style={styles.greeting}>
          <Text style={[styles.greetingText, { fontFamily: Typography.fontDisplay }]}>
            {greeting}, {firstName}
          </Text>
          <Text style={[styles.greetingSub, { fontFamily: Typography.fontBody }]}>
            Here's your nutrition summary for today
          </Text>
        </View>

        <View style={[styles.card, cardShadow]}>
          <View style={styles.ringCenter}>
            <CalorieRing consumed={consumed} goal={calorieGoal} size={160} strokeWidth={14} variant="compact" />
          </View>
          <View style={styles.statsRow}>
            <StatColumn label="Eaten" value={consumed} color={ThemeColors.accentGreen} />
            <StatColumn label="Goal" value={calorieGoal} color={ThemeColors.textPrimary} />
            <StatColumn label="Remaining" value={remaining} color={ThemeColors.primary} />
          </View>
          <View style={styles.miniBarBg}>
            <View style={[styles.miniBarFill, { width: `${pctGoal * 100}%` }]} />
          </View>
        </View>

        <View style={[styles.card, styles.macroCard, cardShadow]}>
          <View style={styles.macroHeader}>
            <Text style={[styles.macroTitle, { fontFamily: Typography.fontSemiBold }]}>Today's Macros</Text>
            <Pressable><Text style={[styles.seeDetails, { fontFamily: Typography.fontMedium }]}>See details</Text></Pressable>
          </View>
          <MacroBar
            theme="light"
            protein={protein}
            carbs={carbs}
            fat={fat}
            proteinGoal={profile?.protein_goal_g ?? 150}
            carbsGoal={profile?.carbs_goal_g ?? 200}
            fatGoal={profile?.fat_goal_g ?? 67}
          />
        </View>

        <Text style={[styles.sectionTitle, { fontFamily: Typography.fontSemiBold }]}>Today's Meals</Text>
        <View style={styles.mealGrid}>
          <View style={styles.mealsRow}>
            <MealCard meal={mealTotals[0]} onAddPress={() => router.push({ pathname: '/add-food/search', params: { meal: 'breakfast' } })} />
            <MealCard meal={mealTotals[1]} onAddPress={() => router.push({ pathname: '/add-food/search', params: { meal: 'lunch' } })} />
          </View>
          <View style={styles.mealsRow}>
            <MealCard meal={mealTotals[2]} onAddPress={() => router.push({ pathname: '/add-food/search', params: { meal: 'dinner' } })} />
            <MealCard meal={mealTotals[3]} onAddPress={() => router.push({ pathname: '/add-food/search', params: { meal: 'snack' } })} />
          </View>
        </View>

        <View style={[styles.card, cardShadow]}>
          <View style={styles.waterHeader}>
            <View style={styles.waterTitleRow}>
              <View style={[styles.waterIconWrap, { backgroundColor: ThemeColors.accentBlueLight }]}>
                <Ionicons name="water-outline" size={20} color={ThemeColors.accentBlue} />
              </View>
              <Text style={[styles.waterTitle, { fontFamily: Typography.fontSemiBold }]}>Water Intake</Text>
            </View>
            <Text style={[styles.waterTotal, { fontFamily: Typography.fontMedium }]}>
              {fmtWaterValue(waterTotal)} / {fmtWater(waterGoal)}
            </Text>
          </View>
          <View style={[styles.waterBarBg, { marginTop: 12 }]}>
            <View style={[styles.waterBarFill, { width: `${waterGoal > 0 ? Math.min(1, waterTotal / waterGoal) * 100 : 0}%` }]} />
          </View>
          <View style={styles.waterChips}>
            {(waterUnit === 'oz' ? [5, 8, 12, 16] : [150, 250, 330, 500]).map((amt) => (
              <Pressable
                key={amt}
                onPress={() => addWater.mutate(toMetricWater(amt, waterUnit))}
                style={({ pressed }) => [styles.waterChip, pressed && styles.waterChipPressed]}
                accessibilityLabel={`Add ${amt} ${wtrLabel} water`}
              >
                <Text style={[styles.waterChipText, { fontFamily: Typography.fontMedium }]}>+{amt}{wtrLabel}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: ThemeColors.background },
  scroll: { flex: 1, backgroundColor: ThemeColors.background },
  content: { paddingBottom: 24 },
  emptyContainer: { flex: 1, padding: 20, justifyContent: 'center' },
  title: { fontSize: 28, color: ThemeColors.textPrimary },
  body: { fontSize: 16, color: ThemeColors.textSecondary, marginTop: 8 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 16,
    paddingHorizontal: 20,
  },
  avatarBtn: {},
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 16, color: '#FFFFFF' },
  headerDate: { fontSize: 14, color: ThemeColors.textSecondary },
  bellBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: ThemeColors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...cardShadow,
  },
  greeting: { marginTop: 20, paddingHorizontal: 20 },
  greetingText: { fontSize: 28, color: ThemeColors.textPrimary },
  greetingSub: { fontSize: 14, color: ThemeColors.textSecondary, marginTop: 6 },
  card: {
    backgroundColor: ThemeColors.surface,
    borderRadius: 24,
    marginHorizontal: 20,
    marginTop: 16,
    padding: 24,
  },
  ringCenter: { alignItems: 'center', marginBottom: 20 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 16 },
  statCol: { alignItems: 'center', gap: 4 },
  statColValue: { fontSize: 20, color: ThemeColors.textPrimary },
  statColLabel: { fontSize: 12, color: ThemeColors.textTertiary },
  miniBarBg: {
    height: 6,
    borderRadius: 3,
    backgroundColor: ThemeColors.primaryLight,
    overflow: 'hidden',
  },
  miniBarFill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: ThemeColors.primary,
    borderRadius: 3,
  },
  macroCard: { marginBottom: 16, padding: 20 },
  macroHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  macroTitle: { fontSize: 16, color: ThemeColors.textPrimary },
  seeDetails: { fontSize: 13, color: ThemeColors.primary },
  sectionTitle: { fontSize: 16, color: ThemeColors.textPrimary, paddingHorizontal: 20, marginBottom: 12 },
  mealGrid: { paddingHorizontal: 20, gap: 12 },
  mealsRow: { flexDirection: 'row', gap: 12 },
  mealCardOuter: {
    flex: 1,
    backgroundColor: ThemeColors.surface,
    borderRadius: 20,
    padding: 18,
    shadowColor: '#1A1A2E',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 12,
    elevation: 3,
  },
  mealCardInner: {
  },
  mealCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  mealIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mealAddBtn: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mealLabel: { fontSize: 15, color: ThemeColors.textPrimary, marginBottom: 8 },
  mealStats: { flexDirection: 'row', alignItems: 'baseline' },
  mealCal: { fontSize: 24, color: ThemeColors.textPrimary },
  mealKcal: { fontSize: 13, color: ThemeColors.textTertiary },
  mealItems: { fontSize: 12, color: ThemeColors.textTertiary, marginTop: 6 },
  waterHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  waterTitleRow: { flexDirection: 'row', alignItems: 'center' },
  waterIconWrap: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  waterTitle: { fontSize: 16, color: ThemeColors.textPrimary },
  waterTotal: { fontSize: 13, color: ThemeColors.textSecondary },
  waterBarBg: {
    height: 10,
    borderRadius: 5,
    backgroundColor: ThemeColors.accentBlueLight,
    overflow: 'hidden',
  },
  waterBarFill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: ThemeColors.accentBlue,
    borderRadius: 5,
  },
  waterChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16 },
  waterChip: {
    paddingHorizontal: 12,
    height: 36,
    borderRadius: 100,
    backgroundColor: ThemeColors.surface,
    borderWidth: 1.5,
    borderColor: ThemeColors.border,
    justifyContent: 'center',
  },
  waterChipPressed: { backgroundColor: ThemeColors.accentBlueLight, borderColor: ThemeColors.accentBlue },
  waterChipText: { fontSize: 13, color: ThemeColors.label },
});
