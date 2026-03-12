import { View, StyleSheet, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors, Typography } from '../../constants/theme';

export interface MacroBarProps {
  protein: number;
  carbs: number;
  fat: number;
  proteinGoal: number;
  carbsGoal: number;
  fatGoal: number;
  /** Light theme with colored dots and percentage pills */
  theme?: 'dark' | 'light';
}

const ROW_CONFIG = [
  {
    key: 'protein' as const,
    label: 'Protein',
    color: ThemeColors.primary,
    badgeBg: ThemeColors.primaryLight,
    badgeText: ThemeColors.primary,
  },
  {
    key: 'carbs' as const,
    label: 'Carbs',
    color: ThemeColors.accentAmber,
    badgeBg: ThemeColors.accentAmberLight,
    badgeText: '#B45309',
  },
  {
    key: 'fat' as const,
    label: 'Fat',
    color: ThemeColors.accentGreen,
    badgeBg: ThemeColors.accentGreenLight,
    badgeText: '#065F46',
  },
];

export function MacroBar({
  protein,
  carbs,
  fat,
  proteinGoal,
  carbsGoal,
  fatGoal,
  theme = 'dark',
}: MacroBarProps): React.ReactElement {
  const values = { protein, carbs, fat };
  const goals = { protein: proteinGoal, carbs: carbsGoal, fat: fatGoal };
  const pcts = {
    protein: proteinGoal > 0 ? Math.min(1, protein / proteinGoal) : 0,
    carbs: carbsGoal > 0 ? Math.min(1, carbs / carbsGoal) : 0,
    fat: fatGoal > 0 ? Math.min(1, fat / fatGoal) : 0,
  };
  const isLight = theme === 'light';

  return (
    <View style={styles.container}>
      {ROW_CONFIG.map((row) => {
        const val = values[row.key];
        const goal = goals[row.key];
        const pct = pcts[row.key];
        const pctLabel = goal > 0 ? Math.round(pct * 100) : 0;
        return (
          <View key={row.key} style={styles.rowWrap}>
            <View style={styles.row}>
              <View style={styles.labelRow}>
                <Ionicons name="ellipse" size={8} color={row.color} style={styles.dot} />
                <Text
                  style={[
                    styles.label,
                    { fontFamily: Typography.fontMedium },
                    isLight && styles.labelLight,
                  ]}
                >
                  {row.label}
                </Text>
              </View>
              <View style={styles.valueRow}>
                <Text
                  style={[
                    styles.value,
                    { fontFamily: Typography.fontBody },
                    isLight && styles.valueLight,
                  ]}
                >
                  {Math.round(val)}g / {goal}g
                </Text>
                <View style={[styles.badge, isLight && { backgroundColor: row.badgeBg }]}>
                  <Text
                    style={[
                      styles.badgeText,
                      { fontFamily: Typography.fontBody },
                      isLight && { color: row.badgeText },
                    ]}
                  >
                    {pctLabel}%
                  </Text>
                </View>
              </View>
            </View>
            <View style={[styles.track, styles.trackBg, isLight && styles.trackBgLight]}>
              <View
                style={[
                  styles.trackFill,
                  {
                    width: `${pct * 100}%`,
                    backgroundColor: row.color,
                  },
                ]}
              />
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  rowWrap: { marginBottom: 10 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  labelRow: { flexDirection: 'row', alignItems: 'center' },
  dot: { marginRight: 8 },
  label: { fontSize: 14, color: 'rgba(255,255,255,0.9)' },
  labelLight: { color: ThemeColors.textPrimary },
  valueRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  value: { fontSize: 13, color: 'rgba(255,255,255,0.8)' },
  valueLight: { color: ThemeColors.textSecondary },
  badge: {
    borderRadius: 100,
    paddingVertical: 2,
    paddingHorizontal: 8,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  badgeText: { fontSize: 12, color: 'rgba(255,255,255,0.9)' },
  track: { height: 8, borderRadius: 4, marginTop: 6, overflow: 'hidden' },
  trackBg: { backgroundColor: 'rgba(255,255,255,0.1)' },
  trackBgLight: { backgroundColor: ThemeColors.border },
  trackFill: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 4 },
});
