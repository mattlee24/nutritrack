import { useState, useMemo } from 'react';
import { View, ScrollView, StyleSheet, Pressable, Text, Modal, TextInput } from 'react-native';
import { useRouter } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../../stores/useAuthStore';
import { useProfile, usePeriodFoodLog, usePeriodWaterLog, usePeriodWeightLog, getDateRangeForPeriod } from '../../hooks/useTodayData';
import { ThemeColors, Typography, cardShadow } from '../../constants/theme';
import { useUnits } from '../../hooks/useUnits';
import { addWeightLog } from '../../lib/weightLog';
import { toMetricWeight } from '../../lib/units';
import { DatePickerModal } from '../../components/ui/DatePickerModal';

const PERIODS = ['7D', '14D', '1M', '3M', 'All'] as const;

export default function ProgressScreen(): React.ReactElement {
  const router = useRouter();
  const userId = useAuthStore((s) => s.userId);
  const { data: profile } = useProfile();
  const [period, setPeriod] = useState<(typeof PERIODS)[number]>('7D');

  const queryClient = useQueryClient();
  const { start, end, days } = useMemo(() => getDateRangeForPeriod(period), [period]);
  const { data: foodLog = [] } = usePeriodFoodLog(start, end);
  const { data: waterLog = [] } = usePeriodWaterLog(start, end);
  const { data: weightLog = [] } = usePeriodWeightLog(start, end);

  const { fmtWater, fmtWaterValue, fmtWeight, weightUnit } = useUnits();
  const [logWeightVisible, setLogWeightVisible] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [logWeightDate, setLogWeightDate] = useState(() => format(new Date(), 'yyyy-MM-dd'));
  const [logWeightValue, setLogWeightValue] = useState('');

  const addWeight = useMutation({
    mutationFn: async () => {
      const kg = toMetricWeight(Number(logWeightValue), weightUnit);
      await addWeightLog(userId!, logWeightDate, kg);
    },
    onSuccess: async () => {
      queryClient.invalidateQueries({ queryKey: ['weightLog', userId] });
      await queryClient.refetchQueries({ queryKey: ['profile', userId] });
      setLogWeightVisible(false);
      setLogWeightValue('');
      setLogWeightDate(format(new Date(), 'yyyy-MM-dd'));
    },
  });

  const calorieGoal = profile?.calorie_goal ?? 2000;
  const waterGoal = profile?.water_goal_ml ?? 2000;

  const totalCal = (foodLog as { calories?: number }[]).reduce((s, e) => s + (e.calories ?? 0), 0);
  const totalProtein = (foodLog as { protein_g?: number }[]).reduce((s, e) => s + (e.protein_g ?? 0), 0);
  const totalCarbs = (foodLog as { carbs_g?: number }[]).reduce((s, e) => s + (e.carbs_g ?? 0), 0);
  const totalFat = (foodLog as { fat_g?: number }[]).reduce((s, e) => s + (e.fat_g ?? 0), 0);
  const totalWater = (waterLog as { amount_ml?: number }[]).reduce((s, e) => s + (e.amount_ml ?? 0), 0);

  const hasFood = foodLog.length > 0;
  const hasWater = waterLog.length > 0;
  const hasData = hasFood || hasWater;

  const periodCalGoal = calorieGoal * days;
  const periodWaterGoal = waterGoal * days;
  const hitCalorieGoal = periodCalGoal > 0 && totalCal >= periodCalGoal;
  const hitWaterGoal = periodWaterGoal > 0 && totalWater >= periodWaterGoal;
  const waterPct = periodWaterGoal > 0 ? Math.min(1, totalWater / periodWaterGoal) : 0;
  const calPct = periodCalGoal > 0 ? Math.min(1, totalCal / periodCalGoal) : 0;
  const avgCalPerDay = days > 0 ? Math.round(totalCal / days) : 0;
  const avgWaterPerDay = days > 0 ? Math.round(totalWater / days) : 0;

  if (!userId) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.emptyState}>
          <Text style={[styles.emptyTitle, { fontFamily: Typography.fontDisplay }]}>Progress</Text>
          <Text style={[styles.emptyBody, { fontFamily: Typography.fontBody }]}>Sign in to see charts.</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={[styles.title, { fontFamily: Typography.fontDisplay }]}>Progress</Text>
          <View style={styles.periodPill}>
            <Text style={[styles.periodPillText, { fontFamily: Typography.fontMedium }]}>{period}</Text>
          </View>
        </View>

        <View style={styles.chipRow}>
          {PERIODS.map((p) => (
            <Pressable key={p} style={[styles.chip, period === p && styles.chipSelected]} onPress={() => setPeriod(p)}>
              <Text style={[styles.chipText, { fontFamily: Typography.fontMedium }, period === p && styles.chipTextSelected]}>{p}</Text>
            </Pressable>
          ))}
        </View>

        {!hasData && (
          <LinearGradient
            colors={[ThemeColors.primary, '#7C7CE8']}
            style={[styles.bannerCard, cardShadow]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Ionicons name="sparkles-outline" size={24} color="#FFFFFF" />
            <Text style={[styles.bannerTitle, { fontFamily: Typography.fontSemiBold }]}>No data yet</Text>
            <Text style={[styles.bannerSub, { fontFamily: Typography.fontBody }]}>
              Log your first meal or water to start seeing progress
            </Text>
            <Pressable style={styles.bannerBtn} onPress={() => router.push('/(tabs)/log')}>
              <Text style={[styles.bannerBtnText, { fontFamily: Typography.fontSemiBold }]}>Go to Log</Text>
              <Ionicons name="arrow-forward" size={16} color={ThemeColors.primary} />
            </Pressable>
          </LinearGradient>
        )}

        <View style={styles.summaryRow}>
          <View style={[styles.summaryCard, cardShadow]}>
            <Ionicons name="flame-outline" size={24} color={ThemeColors.accentAmber} />
            <Text style={[styles.summaryValue, { fontFamily: Typography.fontDisplay }]}>{avgCalPerDay}</Text>
            <Text style={[styles.summaryLabel, { fontFamily: Typography.fontBody }]}>avg kcal/day</Text>
          </View>
          <View style={[styles.summaryCard, cardShadow]}>
            <Ionicons name="checkmark-circle-outline" size={24} color={hitCalorieGoal ? ThemeColors.accentGreen : ThemeColors.textTertiary} />
            <Text style={[styles.summaryValue, { fontFamily: Typography.fontDisplay }]}>{Math.round(calPct * 100)}%</Text>
            <Text style={[styles.summaryLabel, { fontFamily: Typography.fontBody }]}>cal goal</Text>
          </View>
          <View style={[styles.summaryCard, cardShadow]}>
            <Ionicons name="water-outline" size={24} color={hitWaterGoal ? ThemeColors.accentBlue : ThemeColors.textTertiary} />
            <Text style={[styles.summaryValue, { fontFamily: Typography.fontDisplay }]}>{Math.round(waterPct * 100)}%</Text>
            <Text style={[styles.summaryLabel, { fontFamily: Typography.fontBody }]}>water goal</Text>
          </View>
        </View>

        <View style={[styles.chartCard, cardShadow]}>
          <Text style={[styles.chartTitle, { fontFamily: Typography.fontSemiBold }]}>Calorie History</Text>
          <Text style={[styles.chartSubtitle, { fontFamily: Typography.fontBody }]}>Total intake vs goal ({period})</Text>
          {hasFood ? (
            <View style={styles.todaySummary}>
              <View style={styles.todaySummaryRow}>
                <Text style={[styles.todaySummaryLabel, { fontFamily: Typography.fontBody }]}>{period} total</Text>
                <Text style={[styles.todaySummaryVal, { fontFamily: Typography.fontSemiBold }]}>{Math.round(totalCal)} / {Math.round(periodCalGoal)} kcal</Text>
              </View>
              <View style={styles.progressBarBg}>
                <View style={[styles.progressBarFill, { width: `${calPct * 100}%`, backgroundColor: ThemeColors.primary }]} />
              </View>
              <View style={styles.macroMiniRow}>
                <MacroMini label="Protein" value={Math.round(totalProtein)} unit="g" color={ThemeColors.primary} />
                <MacroMini label="Carbs" value={Math.round(totalCarbs)} unit="g" color={ThemeColors.accentAmber} />
                <MacroMini label="Fat" value={Math.round(totalFat)} unit="g" color={ThemeColors.accentGreen} />
              </View>
            </View>
          ) : (
            <View style={styles.chartPlaceholder}>
              <Ionicons name="analytics-outline" size={40} color={ThemeColors.border} />
              <Text style={[styles.chartEmptyTitle, { fontFamily: Typography.fontSemiBold }]}>No data yet</Text>
              <Text style={[styles.chartEmptySub, { fontFamily: Typography.fontBody }]}>Start logging to see your progress</Text>
              <Pressable style={styles.logNowBtn} onPress={() => router.push('/(tabs)/log')}>
                <Text style={[styles.logNowText, { fontFamily: Typography.fontMedium }]}>Log Now</Text>
                <Ionicons name="arrow-forward" size={14} color={ThemeColors.primary} />
              </Pressable>
            </View>
          )}
        </View>

        <View style={[styles.chartCard, cardShadow]}>
          <Text style={[styles.chartTitle, { fontFamily: Typography.fontSemiBold }]}>Water Intake</Text>
          <Text style={[styles.chartSubtitle, { fontFamily: Typography.fontBody }]}>Total hydration ({period})</Text>
          {hasWater ? (
            <View style={styles.todaySummary}>
              <View style={styles.waterBigRow}>
                <Ionicons name="water" size={28} color={ThemeColors.accentBlue} />
                <Text style={[styles.waterBigValue, { fontFamily: Typography.fontDisplay }]}>{fmtWaterValue(totalWater)}</Text>
                <Text style={[styles.waterBigUnit, { fontFamily: Typography.fontBody }]}>/ {fmtWater(periodWaterGoal)}</Text>
              </View>
              <View style={styles.progressBarBg}>
                <View style={[styles.progressBarFill, { width: `${waterPct * 100}%`, backgroundColor: ThemeColors.accentBlue }]} />
              </View>
              {hitWaterGoal && (
                <View style={styles.goalHitBadge}>
                  <Ionicons name="checkmark-circle" size={16} color={ThemeColors.accentGreen} />
                  <Text style={[styles.goalHitText, { fontFamily: Typography.fontMedium }]}>Period goal reached!</Text>
                </View>
              )}
            </View>
          ) : (
            <View style={styles.chartPlaceholder}>
              <Ionicons name="water-outline" size={40} color={ThemeColors.border} />
              <Text style={[styles.chartEmptyTitle, { fontFamily: Typography.fontSemiBold }]}>No data yet</Text>
              <Text style={[styles.chartEmptySub, { fontFamily: Typography.fontBody }]}>Add water from the dashboard to track intake</Text>
            </View>
          )}
        </View>

        <View style={[styles.chartCard, cardShadow]}>
          <Text style={[styles.chartTitle, { fontFamily: Typography.fontSemiBold }]}>Macro Split</Text>
          {hasFood ? (
            <View style={styles.todaySummary}>
              <View style={styles.macroSplitRow}>
                <MacroSplitItem label="Protein" value={Math.round(totalProtein)} unit="g" color={ThemeColors.primary} total={totalProtein + totalCarbs + totalFat} />
                <MacroSplitItem label="Carbs" value={Math.round(totalCarbs)} unit="g" color={ThemeColors.accentAmber} total={totalProtein + totalCarbs + totalFat} />
                <MacroSplitItem label="Fat" value={Math.round(totalFat)} unit="g" color={ThemeColors.accentGreen} total={totalProtein + totalCarbs + totalFat} />
              </View>
            </View>
          ) : (
            <View style={styles.chartPlaceholder}>
              <Ionicons name="analytics-outline" size={40} color={ThemeColors.border} />
              <Text style={[styles.chartEmptyTitle, { fontFamily: Typography.fontSemiBold }]}>No data yet</Text>
              <Text style={[styles.chartEmptySub, { fontFamily: Typography.fontBody }]}>Start logging to see your progress</Text>
            </View>
          )}
        </View>

        <View style={[styles.chartCard, cardShadow]}>
          <View style={styles.weightTrendHeader}>
            <View>
              <Text style={[styles.chartTitle, { fontFamily: Typography.fontSemiBold }]}>Weight Trend</Text>
              <Text style={[styles.chartSubtitle, { fontFamily: Typography.fontBody }]}>Logged weight ({period})</Text>
            </View>
            <Pressable style={styles.logWeightBtn} onPress={() => setLogWeightVisible(true)}>
              <Ionicons name="add-circle-outline" size={20} color={ThemeColors.primary} />
              <Text style={[styles.logWeightBtnText, { fontFamily: Typography.fontSemiBold }]}>Log weight</Text>
            </Pressable>
          </View>
          {weightLog.length > 0 ? (
            <View style={styles.weightList}>
              {(weightLog as { id: string; log_date: string; weight_kg: number }[]).map((entry) => (
                <View key={entry.id} style={styles.weightRow}>
                  <Text style={[styles.weightRowDate, { fontFamily: Typography.fontBody }]}>
                    {format(new Date(entry.log_date + 'T12:00:00'), 'EEE, d MMM')}
                  </Text>
                  <Text style={[styles.weightRowValue, { fontFamily: Typography.fontSemiBold }]}>{fmtWeight(entry.weight_kg)}</Text>
                </View>
              ))}
            </View>
          ) : (
            <View style={styles.chartPlaceholder}>
              <Ionicons name="scale-outline" size={40} color={ThemeColors.border} />
              <Text style={[styles.chartEmptyTitle, { fontFamily: Typography.fontSemiBold }]}>No weight logged</Text>
              <Text style={[styles.chartEmptySub, { fontFamily: Typography.fontBody }]}>Tap "Log weight" to add an entry</Text>
            </View>
          )}
        </View>
      </ScrollView>

      <Modal visible={logWeightVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <Pressable style={styles.modalBackdrop} onPress={() => setLogWeightVisible(false)} />
          <View style={[styles.logWeightSheet, cardShadow]}>
            <View style={styles.modalHandle} />
            <Text style={[styles.logWeightSheetTitle, { fontFamily: Typography.fontDisplay }]}>Log weight</Text>
            <Text style={[styles.logWeightLabel, { fontFamily: Typography.fontBody }]}>Date</Text>
            <Pressable style={styles.logWeightDateTouchable} onPress={() => setShowDatePicker(true)}>
              <Text style={[styles.logWeightDateText, { fontFamily: Typography.fontBody }]}>
                {logWeightDate ? format(new Date(logWeightDate + 'T12:00:00'), 'd MMMM yyyy') : 'Select date'}
              </Text>
              <Ionicons name="calendar-outline" size={20} color={ThemeColors.textSecondary} />
            </Pressable>
            <DatePickerModal
              visible={showDatePicker}
              value={logWeightDate ? new Date(logWeightDate + 'T12:00:00') : new Date()}
              maximumDate={new Date()}
              title="Log date"
              onSelect={(d) => {
                setLogWeightDate(format(d, 'yyyy-MM-dd'));
                setShowDatePicker(false);
              }}
              onClose={() => setShowDatePicker(false)}
            />
            <Text style={[styles.logWeightLabel, { fontFamily: Typography.fontBody, marginTop: 12 }]}>Weight ({weightUnit})</Text>
            <TextInput
              style={[styles.logWeightInput, { fontFamily: Typography.fontSemiBold }]}
              value={logWeightValue}
              onChangeText={setLogWeightValue}
              placeholder={weightUnit === 'lbs' ? 'e.g. 176' : 'e.g. 79.9'}
              placeholderTextColor={ThemeColors.textTertiary}
              keyboardType="decimal-pad"
            />
            <View style={styles.logWeightActions}>
              <Pressable style={styles.logWeightCancelBtn} onPress={() => setLogWeightVisible(false)}>
                <Text style={[styles.logWeightCancelText, { fontFamily: Typography.fontSemiBold }]}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.logWeightSaveBtn, (!logWeightValue.trim() || addWeight.isPending) && { opacity: 0.5 }]}
                onPress={() => addWeight.mutate()}
                disabled={!logWeightValue.trim() || addWeight.isPending}
              >
                <Text style={[styles.logWeightSaveText, { fontFamily: Typography.fontSemiBold }]}>{addWeight.isPending ? 'Saving...' : 'Save'}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function MacroMini({ label, value, unit, color }: { label: string; value: number; unit: string; color: string }): React.ReactElement {
  return (
    <View style={styles.macroMiniItem}>
      <View style={[styles.macroMiniDot, { backgroundColor: color }]} />
      <Text style={[styles.macroMiniLabel, { fontFamily: Typography.fontBody }]}>{label}</Text>
      <Text style={[styles.macroMiniValue, { fontFamily: Typography.fontSemiBold }]}>{value}{unit}</Text>
    </View>
  );
}

function MacroSplitItem({ label, value, unit, color, total }: { label: string; value: number; unit: string; color: string; total: number }): React.ReactElement {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <View style={styles.macroSplitItem}>
      <View style={[styles.macroSplitBar, { backgroundColor: color + '20' }]}>
        <View style={[styles.macroSplitBarFill, { backgroundColor: color, height: `${Math.max(8, pct)}%` }]} />
      </View>
      <Text style={[styles.macroSplitValue, { fontFamily: Typography.fontSemiBold }]}>{value}{unit}</Text>
      <Text style={[styles.macroSplitLabel, { fontFamily: Typography.fontBody }]}>{label}</Text>
      <Text style={[styles.macroSplitPct, { fontFamily: Typography.fontBody, color }]}>{pct}%</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: ThemeColors.background },
  scroll: { flex: 1, backgroundColor: ThemeColors.background },
  content: { paddingHorizontal: 20, paddingBottom: 24 },
  emptyState: { flex: 1, padding: 20, justifyContent: 'center' },
  emptyTitle: { fontSize: 28, color: ThemeColors.textPrimary },
  emptyBody: { fontSize: 16, color: ThemeColors.textSecondary, marginTop: 8 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  title: { fontSize: 28, color: ThemeColors.textPrimary },
  periodPill: { backgroundColor: ThemeColors.primaryLight, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 100 },
  periodPillText: { fontSize: 14, color: ThemeColors.primary },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 },
  chip: { height: 36, paddingHorizontal: 14, borderRadius: 100, borderWidth: 1.5, borderColor: ThemeColors.border, backgroundColor: ThemeColors.surface, justifyContent: 'center' },
  chipSelected: { backgroundColor: ThemeColors.primary, borderColor: ThemeColors.primary },
  chipText: { fontSize: 14, color: ThemeColors.textSecondary },
  chipTextSelected: { color: ThemeColors.surface },
  bannerCard: { borderRadius: 20, padding: 24, marginBottom: 16, alignItems: 'center' },
  bannerTitle: { fontSize: 18, color: '#FFFFFF', marginTop: 12 },
  bannerSub: { fontSize: 14, color: 'rgba(255,255,255,0.8)', marginTop: 8, textAlign: 'center', lineHeight: 20 },
  bannerBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 16,
    paddingVertical: 10, paddingHorizontal: 20, borderRadius: 100,
    backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)',
  },
  bannerBtnText: { fontSize: 14, color: ThemeColors.primary },
  summaryRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  summaryCard: { flex: 1, backgroundColor: ThemeColors.surface, borderRadius: 16, padding: 14, alignItems: 'center' },
  summaryValue: { fontSize: 20, color: ThemeColors.textPrimary, marginTop: 8 },
  summaryLabel: { fontSize: 11, color: ThemeColors.textTertiary, marginTop: 2 },
  chartCard: { backgroundColor: ThemeColors.surface, borderRadius: 24, marginBottom: 16, padding: 20 },
  chartTitle: { fontSize: 16, color: ThemeColors.textPrimary },
  chartSubtitle: { fontSize: 12, color: ThemeColors.textTertiary, marginTop: 4 },
  chartPlaceholder: { height: 180, alignItems: 'center', justifyContent: 'center', marginTop: 16 },
  chartEmptyTitle: { fontSize: 15, color: ThemeColors.label, marginTop: 12 },
  chartEmptySub: { fontSize: 13, color: ThemeColors.textTertiary, marginTop: 4, textAlign: 'center' },
  logNowBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12,
    paddingVertical: 8, paddingHorizontal: 16, borderRadius: 100, backgroundColor: ThemeColors.primaryLight,
  },
  logNowText: { fontSize: 14, color: ThemeColors.primary },
  todaySummary: { marginTop: 16 },
  todaySummaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  todaySummaryLabel: { fontSize: 13, color: ThemeColors.textTertiary },
  todaySummaryVal: { fontSize: 14, color: ThemeColors.textPrimary },
  progressBarBg: { height: 10, borderRadius: 5, backgroundColor: '#F3F4F6', overflow: 'hidden' },
  progressBarFill: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 5 },
  macroMiniRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 16 },
  macroMiniItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  macroMiniDot: { width: 8, height: 8, borderRadius: 4 },
  macroMiniLabel: { fontSize: 12, color: ThemeColors.textTertiary },
  macroMiniValue: { fontSize: 13, color: ThemeColors.textPrimary },
  waterBigRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginBottom: 12 },
  waterBigValue: { fontSize: 32, color: ThemeColors.textPrimary },
  waterBigUnit: { fontSize: 15, color: ThemeColors.textTertiary },
  goalHitBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12, alignSelf: 'center' },
  goalHitText: { fontSize: 13, color: ThemeColors.accentGreen },
  macroSplitRow: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 16 },
  macroSplitItem: { alignItems: 'center', gap: 6 },
  macroSplitBar: { width: 48, height: 100, borderRadius: 10, justifyContent: 'flex-end', overflow: 'hidden' },
  macroSplitBarFill: { width: '100%', borderRadius: 10 },
  macroSplitValue: { fontSize: 14, color: ThemeColors.textPrimary },
  macroSplitLabel: { fontSize: 12, color: ThemeColors.textTertiary },
  macroSplitPct: { fontSize: 12 },
  weightTrendHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 },
  logWeightBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 12, backgroundColor: ThemeColors.primaryLight },
  logWeightBtnText: { fontSize: 14, color: ThemeColors.primary },
  weightList: { marginTop: 12 },
  weightRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: ThemeColors.border },
  weightRowDate: { fontSize: 14, color: ThemeColors.textSecondary },
  weightRowValue: { fontSize: 16, color: ThemeColors.textPrimary },
  modalOverlay: { flex: 1, justifyContent: 'flex-end' },
  modalBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.4)' },
  logWeightSheet: { backgroundColor: ThemeColors.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 36 },
  modalHandle: { width: 36, height: 4, borderRadius: 2, backgroundColor: ThemeColors.border, alignSelf: 'center', marginBottom: 20 },
  logWeightSheetTitle: { fontSize: 22, color: ThemeColors.textPrimary, marginBottom: 20 },
  logWeightLabel: { fontSize: 13, color: ThemeColors.label, marginBottom: 6 },
  logWeightDateTouchable: {
    height: 52,
    borderRadius: 14,
    backgroundColor: ThemeColors.background,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  logWeightDateText: { fontSize: 16, color: ThemeColors.textPrimary },
  logWeightInput: { height: 52, borderRadius: 14, backgroundColor: ThemeColors.background, paddingHorizontal: 14, fontSize: 16, color: ThemeColors.textPrimary },
  logWeightActions: { flexDirection: 'row', gap: 12, marginTop: 24 },
  logWeightCancelBtn: { flex: 1, height: 52, borderRadius: 14, borderWidth: 1.5, borderColor: ThemeColors.border, alignItems: 'center', justifyContent: 'center' },
  logWeightCancelText: { fontSize: 16, color: ThemeColors.textSecondary },
  logWeightSaveBtn: { flex: 1, height: 52, borderRadius: 14, backgroundColor: ThemeColors.primary, alignItems: 'center', justifyContent: 'center' },
  logWeightSaveText: { fontSize: 16, color: '#FFFFFF' },
});
