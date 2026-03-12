import { useState, useEffect, useCallback } from 'react';
import { View, ScrollView, StyleSheet, Pressable, Text, Switch, Modal } from 'react-native';
import { useRouter } from 'expo-router';
import { format } from 'date-fns';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../../stores/useAuthStore';
import { useProfile } from '../../hooks/useTodayData';
import { upsertProfile } from '../../lib/profiles';
import { supabaseClient } from '../../lib/supabase';
import { ThemeColors, Typography, cardShadow } from '../../constants/theme';
import { EditGoalModal } from '../../components/modals/EditGoalModal';
import { useAppAlert } from '../../components/modals/AppAlert';
import { useUnits } from '../../hooks/useUnits';
import {
  toMetricWeight, toMetricWater, displayWeight,
  weightLabel, heightLabel, waterLabel,
  weightRange, heightRange, waterRange, formatWaterValue,
} from '../../lib/units';
import { addWeightLog } from '../../lib/weightLog';
import type { Profile, ActivityLevel, GoalType, WeightUnit, HeightUnit, WaterUnit } from '../../types';

type GoalModalConfig = {
  visible: boolean;
  title: string;
  currentValue: number;
  unit: string;
  min: number;
  max: number;
  field: string;
};

const INITIAL_MODAL: GoalModalConfig = { visible: false, title: '', currentValue: 0, unit: '', min: 0, max: 0, field: '' };

const ACTIVITY_MULTIPLIERS: Record<string, number> = {
  sedentary: 1.2,
  lightly_active: 1.375,
  moderately_active: 1.55,
  very_active: 1.725,
  athlete: 1.9,
};

const GOAL_ADJUSTMENTS: Record<string, number> = {
  lose: -500,
  maintain: 0,
  gain: 400,
};

function calculateAge(dob: string | null): number | null {
  if (!dob) return null;
  const birth = new Date(dob);
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const m = now.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) age--;
  return age;
}

function recalculateGoals(
  p: Profile,
  overrides?: { goalType?: string; activityLevel?: string },
): { calories: number; protein: number; carbs: number; fat: number } | null {
  const weight = Number(p.weight_kg);
  const height = Number(p.height_cm);
  const age = calculateAge(p.date_of_birth);
  if (!weight || !height || !age) return null;

  const bmr = p.biological_sex === 'female'
    ? 10 * weight + 6.25 * height - 5 * age - 161
    : 10 * weight + 6.25 * height - 5 * age + 5;

  const activityMult = ACTIVITY_MULTIPLIERS[overrides?.activityLevel ?? p.activity_level ?? 'moderately_active'] ?? 1.55;
  const tdee = bmr * activityMult;
  const goalAdj = GOAL_ADJUSTMENTS[overrides?.goalType ?? p.goal_type ?? 'maintain'] ?? 0;
  const calories = Math.round(tdee + goalAdj);

  const protein = Math.round((calories * 0.30) / 4);
  const carbs = Math.round((calories * 0.40) / 4);
  const fat = Math.round((calories * 0.30) / 9);

  return { calories, protein, carbs, fat };
}

const GOAL_OPTIONS: { key: GoalType; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { key: 'lose', label: 'Lose Weight', icon: 'trending-down-outline' },
  { key: 'maintain', label: 'Maintain', icon: 'swap-horizontal-outline' },
  { key: 'gain', label: 'Gain Muscle', icon: 'trending-up-outline' },
];

const ACTIVITY_OPTIONS: { key: ActivityLevel; label: string; desc: string }[] = [
  { key: 'sedentary', label: 'Sedentary', desc: 'Desk job, little exercise' },
  { key: 'lightly_active', label: 'Lightly Active', desc: 'Light exercise 1-3 days' },
  { key: 'moderately_active', label: 'Moderate', desc: 'Exercise 3-5 days' },
  { key: 'very_active', label: 'Very Active', desc: 'Hard exercise 6-7 days' },
  { key: 'athlete', label: 'Athlete', desc: 'Intense training daily' },
];

type IndicatorLevel = 'low' | 'normal' | 'high';

function getWeightIndicator(weightKg: number | null, heightCm: number | null): { level: IndicatorLevel; label: string } | null {
  if (!weightKg || !heightCm) return null;
  const bmi = weightKg / Math.pow(heightCm / 100, 2);
  if (bmi < 18.5) return { level: 'low', label: 'Underweight' };
  if (bmi <= 24.9) return { level: 'normal', label: 'Healthy' };
  if (bmi <= 29.9) return { level: 'high', label: 'Overweight' };
  return { level: 'high', label: 'Obese' };
}

function getBmiIndicator(bmi: number | null): { level: IndicatorLevel; label: string } | null {
  if (bmi == null) return null;
  if (bmi < 18.5) return { level: 'low', label: 'Underweight' };
  if (bmi <= 24.9) return { level: 'normal', label: 'Normal' };
  if (bmi <= 29.9) return { level: 'high', label: 'Overweight' };
  return { level: 'high', label: 'Obese' };
}

function getHeightIndicator(heightCm: number | null, sex: string | null): { level: IndicatorLevel; label: string } | null {
  if (!heightCm) return null;
  const avg = sex === 'female' ? 163 : 176;
  const diff = heightCm - avg;
  if (diff < -8) return { level: 'low', label: 'Below avg' };
  if (diff > 8) return { level: 'high', label: 'Above avg' };
  return { level: 'normal', label: 'Average' };
}

const INDICATOR_STYLES: Record<IndicatorLevel, { bg: string; color: string; icon: keyof typeof Ionicons.glyphMap }> = {
  low: { bg: ThemeColors.accentBlueLight, color: ThemeColors.accentBlue, icon: 'arrow-down' },
  normal: { bg: ThemeColors.accentGreenLight, color: ThemeColors.accentGreen, icon: 'checkmark' },
  high: { bg: ThemeColors.accentAmberLight, color: ThemeColors.accentAmber, icon: 'arrow-up' },
};

export default function ProfileScreen(): React.ReactElement {
  const router = useRouter();
  const queryClient = useQueryClient();
  const userId = useAuthStore((s) => s.userId);
  const signOut = useAuthStore((s) => s.signOut);
  const { data: profile } = useProfile();
  const { showAlert } = useAppAlert();

  const { weightUnit, heightUnit, waterUnit, fmtWeight, fmtHeight, fmtWater, wLabel, hLabel, wtrLabel } = useUnits();
  const [email, setEmail] = useState('');
  const [memberSince, setMemberSince] = useState('');
  const [goalModal, setGoalModal] = useState<GoalModalConfig>(INITIAL_MODAL);
  const [recalcVisible, setRecalcVisible] = useState(false);

  useEffect(() => {
    (async () => {
      const { data } = await supabaseClient.auth.getUser();
      if (data?.user) {
        setEmail(data.user.email ?? '');
        if (data.user.created_at) {
          const d = new Date(data.user.created_at);
          setMemberSince(d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }));
        }
      }
    })();
  }, []);

  const handleSignOut = useCallback(async () => {
    showAlert({
      title: 'Sign Out',
      message: 'Are you sure you want to sign out?',
      buttons: [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out', style: 'destructive',
          onPress: async () => {
            await supabaseClient.auth.signOut();
            signOut();
            router.replace('/(auth)/welcome');
          },
        },
      ],
    });
  }, [signOut, router, showAlert]);

  const handleDeleteAccount = useCallback(() => {
    showAlert({
      title: 'Delete Account',
      message: 'This will permanently delete your account and all data. This cannot be undone.',
      buttons: [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Forever', style: 'destructive',
          onPress: async () => {
            try { await supabaseClient.functions.invoke('delete-account'); } catch { /* no-op */ }
            signOut();
            router.replace('/(auth)/welcome');
          },
        },
      ],
    });
  }, [signOut, router, showAlert]);

  const handleSaveGoal = useCallback(async (value: number) => {
    if (!userId) return;
    let metricValue = value;
    if (goalModal.field === 'weight_kg') metricValue = toMetricWeight(value, weightUnit);
    else if (goalModal.field === 'water_goal_ml') metricValue = toMetricWater(value, waterUnit);
    await upsertProfile(userId, { [goalModal.field]: metricValue } as Record<string, number>);
    if (goalModal.field === 'weight_kg') {
      await addWeightLog(userId, format(new Date(), 'yyyy-MM-dd'), metricValue, { updateProfile: false });
      queryClient.invalidateQueries({ queryKey: ['weightLog', userId] });
    }
    queryClient.invalidateQueries({ queryKey: ['profile', userId] });
  }, [userId, goalModal.field, queryClient, weightUnit, waterUnit]);

  const handleOpenRecalc = useCallback(() => {
    if (!profile) return;
    const weight = Number(profile.weight_kg);
    const height = Number(profile.height_cm);
    const age = calculateAge(profile.date_of_birth);
    if (!weight || !height || !age) {
      showAlert({
        title: 'Missing Info',
        message: 'We need your weight, height and date of birth to calculate goals.\n\nPlease fill in your Body Stats first.',
      });
      return;
    }
    setRecalcVisible(true);
  }, [profile]);

  const openGoalModal = (title: string, field: string, currentValue: number, unit: string, min: number, max: number) => {
    setGoalModal({ visible: true, title, currentValue, unit, min, max, field });
  };

  const truncatedEmail = email.length > 22 ? email.slice(0, 19) + '...' : email;
  const initials = [profile?.first_name?.[0], profile?.last_name?.[0]].filter(Boolean).join('').toUpperCase() || '?';
  const displayName = [profile?.first_name, profile?.last_name].filter(Boolean).join(' ') || 'User';
  const bmiNum = profile?.weight_kg && profile?.height_cm
    ? Number(profile.weight_kg) / Math.pow(Number(profile.height_cm) / 100, 2)
    : null;
  const bmi = bmiNum != null ? bmiNum.toFixed(1) : null;

  const weightInd = getWeightIndicator(Number(profile?.weight_kg) || null, Number(profile?.height_cm) || null);
  const heightInd = getHeightIndicator(Number(profile?.height_cm) || null, profile?.biological_sex ?? null);
  const bmiInd = getBmiIndicator(bmiNum);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

        <View style={[styles.heroCard, cardShadow]}>
          <View style={styles.heroTop}>
            <LinearGradient colors={[ThemeColors.primary, '#7C7CE8']} style={styles.avatar}>
              <Text style={[styles.avatarText, { fontFamily: Typography.fontSemiBold }]}>{initials}</Text>
            </LinearGradient>
            <View style={styles.heroInfo}>
              <Text style={[styles.heroName, { fontFamily: Typography.fontDisplay }]}>{displayName}</Text>
              <Text style={[styles.heroEmail, { fontFamily: Typography.fontBody }]}>{truncatedEmail || 'No email'}</Text>
              {memberSince ? (
                <Text style={[styles.heroSince, { fontFamily: Typography.fontBody }]}>Member since {memberSince}</Text>
              ) : null}
            </View>
          </View>
          <View style={styles.quickStats}>
            <QuickStat label="Calories" value={String(profile?.calorie_goal ?? '—')} />
            <View style={styles.quickStatDivider} />
            <QuickStat label="Water" value={fmtWater(profile?.water_goal_ml ?? 2000)} />
            <View style={styles.quickStatDivider} />
            <QuickStat label="Steps" value={String(profile?.step_goal ?? 10000)} />
          </View>
        </View>

        <SectionCard icon="flag-outline" iconBg={ThemeColors.primaryLight} iconColor={ThemeColors.primary} title="Goals & Targets">
          <Row icon="flame-outline" iconColor={ThemeColors.accentRed} label="Daily Calories" value={`${profile?.calorie_goal ?? '—'} kcal`}
            onPress={() => openGoalModal('Daily Calories', 'calorie_goal', profile?.calorie_goal ?? 2000, 'kcal', 1200, 4000)} />
          <Row icon="barbell-outline" iconColor={ThemeColors.primary} label="Protein" value={`${profile?.protein_goal_g ?? '—'} g`}
            onPress={() => openGoalModal('Protein', 'protein_goal_g', profile?.protein_goal_g ?? 150, 'g', 50, 300)} />
          <Row icon="leaf-outline" iconColor={ThemeColors.accentGreen} label="Carbs" value={`${profile?.carbs_goal_g ?? '—'} g`}
            onPress={() => openGoalModal('Carbs', 'carbs_goal_g', profile?.carbs_goal_g ?? 200, 'g', 50, 500)} />
          <Row icon="water-outline" iconColor={ThemeColors.accentAmber} label="Fat" value={`${profile?.fat_goal_g ?? '—'} g`}
            onPress={() => openGoalModal('Fat', 'fat_goal_g', profile?.fat_goal_g ?? 67, 'g', 20, 200)} />
          <Row icon="water-outline" iconColor={ThemeColors.accentBlue} label="Water Goal" value={fmtWater(profile?.water_goal_ml ?? 2000)} last
            onPress={() => {
              const wr = waterRange(waterUnit);
              openGoalModal('Water Goal', 'water_goal_ml', formatWaterValue(profile?.water_goal_ml ?? 2000, waterUnit), wtrLabel, wr.min, wr.max);
            }} />

          <Pressable style={styles.recalcBtn} onPress={handleOpenRecalc}>
            <Ionicons name="calculator-outline" size={18} color={ThemeColors.primary} />
            <Text style={[styles.recalcBtnText, { fontFamily: Typography.fontSemiBold }]}>Auto-Recalculate Goals</Text>
          </Pressable>
        </SectionCard>

        <SectionCard icon="body-outline" iconBg={ThemeColors.accentGreenLight} iconColor={ThemeColors.accentGreen} title="Body Stats">
          <BodyStatRow icon="scale-outline" iconColor={ThemeColors.primary} label="Weight"
            value={fmtWeight(profile?.weight_kg ?? null)} indicator={weightInd}
            onPress={() => {
              const wr = weightRange(weightUnit);
              openGoalModal('Weight', 'weight_kg', displayWeight(profile?.weight_kg ?? null, weightUnit) || wr.min, wLabel, wr.min, wr.max);
            }} />
          <BodyStatRow icon="resize-outline" iconColor={ThemeColors.accentAmber} label="Height"
            value={fmtHeight(profile?.height_cm ?? null)} indicator={heightInd}
            onPress={() => {
              const hr = heightRange(heightUnit);
              openGoalModal('Height', 'height_cm', Number(profile?.height_cm) || 170, hLabel, hr.min, hr.max);
            }} />
          <BodyStatRow icon="analytics-outline" iconColor={ThemeColors.accentBlue} label="BMI"
            value={bmi ?? '—'} indicator={bmiInd} last
            onPress={() => showAlert({ title: 'BMI', message: 'Body Mass Index categories:\n\n< 18.5 — Underweight\n18.5–24.9 — Normal\n25–29.9 — Overweight\n30+ — Obese\n\nBMI is calculated from your weight and height.' })} />
        </SectionCard>

        <SectionCard icon="link-outline" iconBg={ThemeColors.accentBlueLight} iconColor={ThemeColors.accentBlue} title="Integrations">
          <IntegrationRow iconBg="#E0FAFA" iconColor="#00B0B9" icon="watch-outline"
            title="Fitbit" subtitle="Connect to sync steps"
            onPress={() => showAlert({ title: 'Fitbit', message: 'Fitbit integration coming soon.' })} />
          <IntegrationRow iconBg="rgba(255,59,48,0.12)" iconColor="#FF3B30" icon="heart-outline"
            title="Apple Health" subtitle="iOS only" last
            onPress={() => showAlert({ title: 'Apple Health', message: 'Apple Health sync coming in the next update.' })} />
        </SectionCard>

        <SectionCard icon="settings-outline" iconBg={ThemeColors.accentAmberLight} iconColor={ThemeColors.accentAmber} title="Preferences">
          <View style={styles.prefRow}>
            <View style={[styles.rowIconWrap, { backgroundColor: 'rgba(107,114,128,0.1)' }]}>
              <Ionicons name="moon-outline" size={16} color={ThemeColors.textSecondary} />
            </View>
            <Text style={[styles.rowLabel, { fontFamily: Typography.fontBody }]}>Dark Mode</Text>
            <Text style={[styles.prefHint, { fontFamily: Typography.fontBody }]}>Soon</Text>
            <Switch value={false} disabled trackColor={{ false: ThemeColors.border }} />
          </View>
          <Row icon="scale-outline" iconColor={ThemeColors.primary} label="Weight Unit" value={weightUnit === 'lbs' ? 'lbs' : 'kg'}
            onPress={() => {
              showAlert({
                title: 'Weight Unit',
                message: 'Choose how weight is displayed:',
                buttons: [
                  { text: 'Kilograms (kg)', onPress: async () => { if (userId) { await upsertProfile(userId, { weight_unit: 'kg' } as any); queryClient.invalidateQueries({ queryKey: ['profile', userId] }); } } },
                  { text: 'Pounds (lbs)', onPress: async () => { if (userId) { await upsertProfile(userId, { weight_unit: 'lbs' } as any); queryClient.invalidateQueries({ queryKey: ['profile', userId] }); } } },
                  { text: 'Cancel', style: 'cancel' },
                ],
              });
            }} />
          <Row icon="resize-outline" iconColor={ThemeColors.accentAmber} label="Height Unit" value={heightUnit === 'ft' ? 'ft / in' : 'cm'}
            onPress={() => {
              showAlert({
                title: 'Height Unit',
                message: 'Choose how height is displayed:',
                buttons: [
                  { text: 'Centimetres (cm)', onPress: async () => { if (userId) { await upsertProfile(userId, { height_unit: 'cm' } as any); queryClient.invalidateQueries({ queryKey: ['profile', userId] }); } } },
                  { text: 'Feet & Inches (ft/in)', onPress: async () => { if (userId) { await upsertProfile(userId, { height_unit: 'ft' } as any); queryClient.invalidateQueries({ queryKey: ['profile', userId] }); } } },
                  { text: 'Cancel', style: 'cancel' },
                ],
              });
            }} />
          <Row icon="water-outline" iconColor={ThemeColors.accentBlue} label="Water Unit" value={waterUnit === 'oz' ? 'oz' : 'ml'}
            onPress={() => {
              showAlert({
                title: 'Water Unit',
                message: 'Choose how water intake is displayed:',
                buttons: [
                  { text: 'Millilitres (ml)', onPress: async () => { if (userId) { await upsertProfile(userId, { water_unit: 'ml' } as any); queryClient.invalidateQueries({ queryKey: ['profile', userId] }); } } },
                  { text: 'Fluid Ounces (oz)', onPress: async () => { if (userId) { await upsertProfile(userId, { water_unit: 'oz' } as any); queryClient.invalidateQueries({ queryKey: ['profile', userId] }); } } },
                  { text: 'Cancel', style: 'cancel' },
                ],
              });
            }} />
          <Row icon="calendar-outline" iconColor={ThemeColors.accentGreen} label="Start of Week" value="Monday" last
            onPress={() => {
              showAlert({
                title: 'Start of Week',
                message: 'Choose which day starts your week:',
                buttons: [
                  { text: 'Monday' }, { text: 'Sunday' }, { text: 'Cancel', style: 'cancel' },
                ],
              });
            }} />
        </SectionCard>

        <SectionCard icon="person-outline" iconBg={ThemeColors.accentRedLight} iconColor={ThemeColors.accentRed} title="Account">
          <Row icon="mail-outline" iconColor={ThemeColors.textSecondary} label="Email" value={truncatedEmail || '—'}
            onPress={() => showAlert({ title: 'Email', message: email || 'No email set.' })} />
          <Row icon="lock-closed-outline" iconColor={ThemeColors.textSecondary} label="Password" value="••••••••"
            onPress={() => showAlert({ title: 'Change Password', message: 'Password change coming soon.' })} />
          <Row icon="document-text-outline" iconColor={ThemeColors.textSecondary} label="Privacy" value="" last
            onPress={() => showAlert({ title: 'Privacy Policy', message: 'Privacy policy details will be available at launch.' })} />
        </SectionCard>

        <Pressable style={[styles.signOutBtn, cardShadow]} onPress={handleSignOut}>
          <Ionicons name="log-out-outline" size={20} color={ThemeColors.accentRed} />
          <Text style={[styles.signOutText, { fontFamily: Typography.fontSemiBold }]}>Sign Out</Text>
        </Pressable>

        <Pressable style={styles.deleteBtn} onPress={handleDeleteAccount}>
          <Text style={[styles.deleteText, { fontFamily: Typography.fontBody }]}>Delete account</Text>
        </Pressable>

        <View style={{ height: 24 }} />
      </ScrollView>

      <EditGoalModal
        visible={goalModal.visible}
        title={goalModal.title}
        currentValue={goalModal.currentValue}
        unit={goalModal.unit}
        min={goalModal.min}
        max={goalModal.max}
        onSave={handleSaveGoal}
        onClose={() => setGoalModal(INITIAL_MODAL)}
      />

      {profile && (
        <RecalculateModal
          visible={recalcVisible}
          onClose={() => setRecalcVisible(false)}
          profile={profile}
          userId={userId}
          queryClient={queryClient}
        />
      )}
    </SafeAreaView>
  );
}

/* ─── Subcomponents ─── */

function QuickStat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.quickStatCol}>
      <Text style={[styles.quickStatValue, { fontFamily: Typography.fontSemiBold }]}>{value}</Text>
      <Text style={[styles.quickStatLabel, { fontFamily: Typography.fontBody }]}>{label}</Text>
    </View>
  );
}

function SectionCard({
  icon, iconBg, iconColor, title, children,
}: {
  icon: keyof typeof Ionicons.glyphMap; iconBg: string; iconColor: string;
  title: string; children: React.ReactNode;
}) {
  return (
    <View style={[styles.section, cardShadow]}>
      <View style={styles.sectionHeader}>
        <View style={[styles.sectionIconWrap, { backgroundColor: iconBg }]}>
          <Ionicons name={icon} size={16} color={iconColor} />
        </View>
        <Text style={[styles.sectionTitle, { fontFamily: Typography.fontSemiBold }]}>{title}</Text>
      </View>
      {children}
    </View>
  );
}

function Row({
  icon, iconColor, label, value, last, onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap; iconColor: string;
  label: string; value: string; last?: boolean; onPress?: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={[styles.row, !last && styles.rowBorder]}>
      <View style={[styles.rowIconWrap, { backgroundColor: `${iconColor}18` }]}>
        <Ionicons name={icon} size={16} color={iconColor} />
      </View>
      <Text style={[styles.rowLabel, { fontFamily: Typography.fontBody }]}>{label}</Text>
      <Text style={[styles.rowValue, { fontFamily: Typography.fontBody }]}>{value}</Text>
      <Ionicons name="chevron-forward" size={16} color={ThemeColors.textTertiary} />
    </Pressable>
  );
}

function BodyStatRow({
  icon, iconColor, label, value, indicator, last, onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap; iconColor: string;
  label: string; value: string; last?: boolean; onPress?: () => void;
  indicator: { level: IndicatorLevel; label: string } | null;
}) {
  const ind = indicator ? INDICATOR_STYLES[indicator.level] : null;
  return (
    <Pressable onPress={onPress} style={[styles.row, !last && styles.rowBorder]}>
      <View style={[styles.rowIconWrap, { backgroundColor: `${iconColor}18` }]}>
        <Ionicons name={icon} size={16} color={iconColor} />
      </View>
      <Text style={[styles.rowLabel, { fontFamily: Typography.fontBody }]}>{label}</Text>
      {ind && indicator ? (
        <View style={[styles.indicatorBadge, { backgroundColor: ind.bg }]}>
          <Ionicons name={ind.icon} size={12} color={ind.color} />
          <Text style={[styles.indicatorText, { fontFamily: Typography.fontMedium, color: ind.color }]}>{indicator.label}</Text>
        </View>
      ) : null}
      <Text style={[styles.rowValue, { fontFamily: Typography.fontBody }]}>{value}</Text>
      <Ionicons name="chevron-forward" size={16} color={ThemeColors.textTertiary} />
    </Pressable>
  );
}

function IntegrationRow({
  iconBg, iconColor, icon, title, subtitle, last, onPress,
}: {
  iconBg: string; iconColor: string; icon: keyof typeof Ionicons.glyphMap;
  title: string; subtitle: string; last?: boolean; onPress?: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={[styles.integrationRow, !last && styles.rowBorder]}>
      <View style={[styles.integrationIcon, { backgroundColor: iconBg }]}>
        <Ionicons name={icon} size={20} color={iconColor} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.integrationTitle, { fontFamily: Typography.fontSemiBold }]}>{title}</Text>
        <Text style={[styles.integrationSub, { fontFamily: Typography.fontBody }]}>{subtitle}</Text>
      </View>
      <Text style={[styles.connectText, { fontFamily: Typography.fontMedium }]}>Connect</Text>
      <Ionicons name="chevron-forward" size={16} color={ThemeColors.textTertiary} />
    </Pressable>
  );
}

function RecalculateModal({
  visible, onClose, profile, userId, queryClient,
}: {
  visible: boolean; onClose: () => void; profile: Profile;
  userId: string | null; queryClient: ReturnType<typeof useQueryClient>;
}) {
  const { showAlert } = useAppAlert();
  const [goalType, setGoalType] = useState<GoalType>(profile.goal_type ?? 'maintain');
  const [activity, setActivity] = useState<ActivityLevel>(profile.activity_level ?? 'moderately_active');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      setGoalType(profile.goal_type ?? 'maintain');
      setActivity(profile.activity_level ?? 'moderately_active');
    }
  }, [visible, profile.goal_type, profile.activity_level]);

  const result = recalculateGoals(profile, { goalType, activityLevel: activity });

  const handleApply = async () => {
    if (!result || !userId) return;
    setSaving(true);
    await upsertProfile(userId, {
      goal_type: goalType,
      activity_level: activity,
      calorie_goal: result.calories,
      protein_goal_g: result.protein,
      carbs_goal_g: result.carbs,
      fat_goal_g: result.fat,
    });
    queryClient.invalidateQueries({ queryKey: ['profile', userId] });
    setSaving(false);
    onClose();
    showAlert({ title: 'Goals Updated', message: 'Your nutrition targets have been recalculated.' });
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={rm.overlay}>
        <Pressable style={rm.backdrop} onPress={onClose} />
        <View style={[rm.sheet, cardShadow]}>
          <View style={rm.handle} />
          <Text style={[rm.title, { fontFamily: Typography.fontDisplay }]}>Recalculate Goals</Text>

          <Text style={[rm.label, { fontFamily: Typography.fontBodyMedium }]}>What's your goal?</Text>
          <View style={rm.goalRow}>
            {GOAL_OPTIONS.map((g) => (
              <Pressable
                key={g.key}
                style={[rm.goalChip, goalType === g.key && rm.goalChipActive]}
                onPress={() => setGoalType(g.key)}
              >
                <Ionicons name={g.icon} size={18} color={goalType === g.key ? '#FFFFFF' : ThemeColors.textSecondary} />
                <Text style={[rm.goalChipText, { fontFamily: Typography.fontMedium }, goalType === g.key && rm.goalChipTextActive]}>
                  {g.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={[rm.label, { fontFamily: Typography.fontBodyMedium, marginTop: 20 }]}>Activity Level</Text>
          {ACTIVITY_OPTIONS.map((a) => (
            <Pressable
              key={a.key}
              style={[rm.activityRow, activity === a.key && rm.activityRowActive]}
              onPress={() => setActivity(a.key)}
            >
              <View style={[rm.radioOuter, activity === a.key && rm.radioOuterActive]}>
                {activity === a.key && <View style={rm.radioInner} />}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[rm.activityLabel, { fontFamily: Typography.fontMedium }]}>{a.label}</Text>
                <Text style={[rm.activityDesc, { fontFamily: Typography.fontBody }]}>{a.desc}</Text>
              </View>
            </Pressable>
          ))}

          {result && (
            <View style={rm.previewCard}>
              <Text style={[rm.previewTitle, { fontFamily: Typography.fontSemiBold }]}>Recommended</Text>
              <View style={rm.previewRow}>
                <PreviewStat label="Calories" value={`${result.calories}`} unit="kcal" color={ThemeColors.accentRed} />
                <PreviewStat label="Protein" value={`${result.protein}`} unit="g" color={ThemeColors.primary} />
                <PreviewStat label="Carbs" value={`${result.carbs}`} unit="g" color={ThemeColors.accentGreen} />
                <PreviewStat label="Fat" value={`${result.fat}`} unit="g" color={ThemeColors.accentAmber} />
              </View>
            </View>
          )}

          <View style={rm.actions}>
            <Pressable style={rm.cancelBtn} onPress={onClose}>
              <Text style={[rm.cancelBtnText, { fontFamily: Typography.fontSemiBold }]}>Cancel</Text>
            </Pressable>
            <Pressable style={[rm.applyBtn, saving && { opacity: 0.45 }]} onPress={handleApply} disabled={saving || !result}>
              <Text style={[rm.applyBtnText, { fontFamily: Typography.fontSemiBold }]}>{saving ? 'Saving...' : 'Apply Goals'}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function PreviewStat({ label, value, unit, color }: { label: string; value: string; unit: string; color: string }) {
  return (
    <View style={rm.previewStatCol}>
      <Text style={[rm.previewValue, { fontFamily: Typography.fontSemiBold, color }]}>{value}</Text>
      <Text style={[rm.previewUnit, { fontFamily: Typography.fontBody }]}>{unit}</Text>
      <Text style={[rm.previewLabel, { fontFamily: Typography.fontBody }]}>{label}</Text>
    </View>
  );
}

const rm = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: {
    backgroundColor: ThemeColors.surface,
    borderTopLeftRadius: 28, borderTopRightRadius: 28,
    padding: 24, paddingBottom: 36,
    maxHeight: '92%',
  },
  handle: { width: 36, height: 4, borderRadius: 2, backgroundColor: ThemeColors.border, alignSelf: 'center', marginBottom: 16 },
  title: { fontSize: 22, color: ThemeColors.textPrimary, marginBottom: 20 },
  label: { fontSize: 13, color: ThemeColors.label, marginBottom: 10 },

  goalRow: { flexDirection: 'row', gap: 8 },
  goalChip: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, paddingVertical: 12, borderRadius: 12,
    borderWidth: 1.5, borderColor: ThemeColors.border, backgroundColor: ThemeColors.surface,
  },
  goalChipActive: { backgroundColor: ThemeColors.primary, borderColor: ThemeColors.primary },
  goalChipText: { fontSize: 13, color: ThemeColors.textSecondary },
  goalChipTextActive: { color: '#FFFFFF' },

  activityRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingVertical: 12, paddingHorizontal: 14, borderRadius: 12,
    marginBottom: 6, borderWidth: 1.5, borderColor: ThemeColors.border,
  },
  activityRowActive: { borderColor: ThemeColors.primary, backgroundColor: ThemeColors.primaryLight },
  radioOuter: {
    width: 20, height: 20, borderRadius: 10,
    borderWidth: 2, borderColor: ThemeColors.border,
    alignItems: 'center', justifyContent: 'center',
  },
  radioOuterActive: { borderColor: ThemeColors.primary },
  radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: ThemeColors.primary },
  activityLabel: { fontSize: 14, color: ThemeColors.textPrimary },
  activityDesc: { fontSize: 12, color: ThemeColors.textTertiary, marginTop: 1 },

  previewCard: {
    backgroundColor: ThemeColors.background, borderRadius: 16,
    padding: 16, marginTop: 20,
  },
  previewTitle: { fontSize: 13, color: ThemeColors.label, marginBottom: 12 },
  previewRow: { flexDirection: 'row' },
  previewStatCol: { flex: 1, alignItems: 'center' },
  previewValue: { fontSize: 20 },
  previewUnit: { fontSize: 11, color: ThemeColors.textTertiary, marginTop: 1 },
  previewLabel: { fontSize: 11, color: ThemeColors.textTertiary, marginTop: 2 },

  actions: { flexDirection: 'row', gap: 12, marginTop: 20 },
  cancelBtn: {
    flex: 1, height: 52, borderRadius: 14,
    borderWidth: 1.5, borderColor: ThemeColors.border,
    alignItems: 'center', justifyContent: 'center',
  },
  cancelBtnText: { fontSize: 16, color: ThemeColors.textSecondary },
  applyBtn: {
    flex: 1, height: 52, borderRadius: 14,
    backgroundColor: ThemeColors.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  applyBtnText: { fontSize: 16, color: '#FFFFFF' },
});

/* ─── Styles ─── */

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: ThemeColors.background },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 20, paddingBottom: 24 },

  heroCard: {
    backgroundColor: ThemeColors.surface, borderRadius: 24,
    padding: 24, marginTop: 16, marginBottom: 16,
  },
  heroTop: { flexDirection: 'row', alignItems: 'center' },
  avatar: {
    width: 64, height: 64, borderRadius: 32,
    alignItems: 'center', justifyContent: 'center', marginRight: 14,
  },
  avatarText: { fontSize: 22, color: '#FFFFFF' },
  heroInfo: { flex: 1 },
  heroName: { fontSize: 20, color: ThemeColors.textPrimary },
  heroEmail: { fontSize: 13, color: ThemeColors.textSecondary, marginTop: 2 },
  heroSince: { fontSize: 12, color: ThemeColors.textTertiary, marginTop: 1 },
  quickStats: {
    flexDirection: 'row', alignItems: 'center',
    marginTop: 20, paddingTop: 16,
    borderTopWidth: 1, borderTopColor: ThemeColors.border,
  },
  quickStatCol: { flex: 1, alignItems: 'center' },
  quickStatValue: { fontSize: 15, color: ThemeColors.textPrimary },
  quickStatLabel: { fontSize: 11, color: ThemeColors.textTertiary, marginTop: 2 },
  quickStatDivider: { width: 1, height: 28, backgroundColor: ThemeColors.border },

  section: {
    backgroundColor: ThemeColors.surface, borderRadius: 20,
    padding: 20, marginBottom: 14,
  },
  sectionHeader: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    marginBottom: 8,
  },
  sectionIconWrap: {
    width: 30, height: 30, borderRadius: 8,
    alignItems: 'center', justifyContent: 'center',
  },
  sectionTitle: { fontSize: 16, color: ThemeColors.textPrimary },

  row: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 14, gap: 10,
  },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: ThemeColors.border },
  rowIconWrap: {
    width: 32, height: 32, borderRadius: 8,
    alignItems: 'center', justifyContent: 'center',
  },
  rowLabel: { flex: 1, fontSize: 15, color: ThemeColors.textPrimary },
  rowValue: { fontSize: 14, color: ThemeColors.textSecondary, marginRight: 4 },

  indicatorBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8,
    marginRight: 6,
  },
  indicatorText: { fontSize: 11 },

  recalcBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, marginTop: 16, height: 48, borderRadius: 14,
    backgroundColor: ThemeColors.primaryLight,
  },
  recalcBtnText: { fontSize: 14, color: ThemeColors.primary },

  integrationRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 14, gap: 12,
  },
  integrationIcon: {
    width: 40, height: 40, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center',
  },
  integrationTitle: { fontSize: 15, color: ThemeColors.textPrimary },
  integrationSub: { fontSize: 12, color: ThemeColors.textTertiary, marginTop: 1 },
  connectText: { fontSize: 13, color: ThemeColors.primary, marginRight: 2 },

  prefRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 14, gap: 10,
    borderBottomWidth: 1, borderBottomColor: ThemeColors.border,
  },
  prefHint: { fontSize: 12, color: ThemeColors.textTertiary, marginRight: 4 },

  signOutBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, backgroundColor: ThemeColors.surface, borderRadius: 16,
    height: 52, marginBottom: 12,
  },
  signOutText: { fontSize: 16, color: ThemeColors.accentRed },
  deleteBtn: { alignSelf: 'center', paddingVertical: 8 },
  deleteText: { fontSize: 14, color: ThemeColors.textTertiary },
});
