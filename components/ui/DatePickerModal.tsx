import type { ReactNode } from 'react';
import { useState, useMemo, useEffect } from 'react';
import {
  View,
  Modal,
  Pressable,
  Text,
  StyleSheet,
  FlatList,
  ScrollView,
} from 'react-native';
import { ThemeColors, Typography } from '../../constants/theme';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

export interface DatePickerModalProps {
  visible: boolean;
  value: Date;
  maximumDate?: Date;
  onSelect: (date: Date) => void;
  onClose: () => void;
  title?: string;
}

export function DatePickerModal({
  visible,
  value,
  maximumDate = new Date(),
  onSelect,
  onClose,
  title = 'Date of birth',
}: DatePickerModalProps): ReactNode {
  const [year, setYear] = useState(value.getFullYear());
  const [month, setMonth] = useState(value.getMonth());
  const [day, setDay] = useState(value.getDate());

  useEffect(() => {
    if (visible) {
      setYear(value.getFullYear());
      setMonth(value.getMonth());
      setDay(value.getDate());
    }
  }, [visible, value]);

  const maxYear = maximumDate.getFullYear();
  const minYear = maxYear - 120;
  const years = useMemo(
    () => Array.from({ length: maxYear - minYear + 1 }, (_, i) => maxYear - i),
    [maxYear, minYear],
  );
  const months = useMemo(() => Array.from({ length: 12 }, (_, i) => i), []);
  const daysInCurrentMonth = getDaysInMonth(year, month + 1);
  const days = useMemo(
    () => Array.from({ length: daysInCurrentMonth }, (_, i) => i + 1),
    [daysInCurrentMonth],
  );

  const currentDay = Math.min(day, daysInCurrentMonth);
  const selectedDate = new Date(year, month, currentDay);
  const isPastMax = selectedDate > maximumDate;

  const handleDone = (): void => {
    const d = new Date(year, month, currentDay);
    if (d <= maximumDate) onSelect(d);
    onClose();
  };

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={styles.card}>
          <Text style={[styles.title, { fontFamily: Typography.fontMedium }]}>{title}</Text>

          <View style={styles.row}>
            <View style={styles.column}>
              <Text style={[styles.columnLabel, { fontFamily: Typography.fontMedium }]}>Year</Text>
              <ScrollView
                style={styles.scroll}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                nestedScrollEnabled
              >
                {years.map((y) => (
                  <Pressable
                    key={y}
                    style={[styles.option, year === y && styles.optionSelected]}
                    onPress={() => setYear(y)}
                  >
                    <Text
                      style={[
                        styles.optionText,
                        { fontFamily: Typography.fontBody },
                        year === y && styles.optionTextSelected,
                      ]}
                    >
                      {y}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
            <View style={styles.column}>
              <Text style={[styles.columnLabel, { fontFamily: Typography.fontMedium }]}>Month</Text>
              <ScrollView
                style={styles.scroll}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                nestedScrollEnabled
              >
                {months.map((m) => (
                  <Pressable
                    key={m}
                    style={[styles.option, month === m && styles.optionSelected]}
                    onPress={() => setMonth(m)}
                  >
                    <Text
                      style={[
                        styles.optionText,
                        { fontFamily: Typography.fontBody },
                        month === m && styles.optionTextSelected,
                      ]}
                    >
                      {MONTH_NAMES[m]}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
            <View style={styles.column}>
              <Text style={[styles.columnLabel, { fontFamily: Typography.fontMedium }]}>Day</Text>
              <ScrollView
                style={styles.scroll}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                nestedScrollEnabled
              >
                {days.map((d) => (
                  <Pressable
                    key={d}
                    style={[styles.option, currentDay === d && styles.optionSelected]}
                    onPress={() => setDay(d)}
                  >
                    <Text
                      style={[
                        styles.optionText,
                        { fontFamily: Typography.fontBody },
                        currentDay === d && styles.optionTextSelected,
                      ]}
                    >
                      {d}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          </View>

          {isPastMax && (
            <Text style={[styles.hint, { fontFamily: Typography.fontBody }]}>
              Date cannot be in the future
            </Text>
          )}

          <View style={styles.actions}>
            <Pressable style={styles.cancelBtn} onPress={onClose}>
              <Text style={[styles.cancelText, { fontFamily: Typography.fontMedium }]}>Cancel</Text>
            </Pressable>
            <Pressable
              style={[styles.doneBtn, isPastMax && styles.doneBtnDisabled]}
              onPress={handleDone}
              disabled={isPastMax}
            >
              <Text style={[styles.doneText, { fontFamily: Typography.fontMedium }]}>Done</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    flexDirection: 'column',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  // Card is second so it sits below backdrop and receives touches
  card: {
    backgroundColor: ThemeColors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 20,
    paddingBottom: 32,
    paddingHorizontal: 20,
    maxHeight: '70%',
  },
  title: {
    fontSize: 16,
    color: ThemeColors.textPrimary,
    marginBottom: 16,
    textAlign: 'center',
  },
  row: { flexDirection: 'row', gap: 12, minHeight: 220 },
  column: { flex: 1, minHeight: 200, maxHeight: 220 },
  columnLabel: {
    fontSize: 12,
    color: ThemeColors.textSecondary,
    marginBottom: 6,
  },
  scroll: { flex: 1 },
  option: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    marginBottom: 2,
  },
  optionSelected: {
    backgroundColor: ThemeColors.primaryLight,
  },
  optionText: { fontSize: 15, color: ThemeColors.textPrimary },
  optionTextSelected: { color: ThemeColors.primary, fontWeight: '600' },
  hint: {
    fontSize: 12,
    color: ThemeColors.accentRed,
    marginTop: 12,
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: ThemeColors.border,
    alignItems: 'center',
  },
  cancelText: { fontSize: 16, color: ThemeColors.textSecondary },
  doneBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: ThemeColors.primary,
    alignItems: 'center',
  },
  doneBtnDisabled: { opacity: 0.5 },
  doneText: { fontSize: 16, color: '#FFFFFF' },
});
