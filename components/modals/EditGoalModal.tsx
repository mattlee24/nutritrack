import { useState, useEffect } from 'react';
import { View, Modal, StyleSheet, Pressable, Text, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { ThemeColors, Typography, cardShadow } from '../../constants/theme';

export interface EditGoalModalProps {
  visible: boolean;
  title: string;
  currentValue: number;
  unit: string;
  min: number;
  max: number;
  onSave: (value: number) => void;
  onClose: () => void;
}

export function EditGoalModal({
  visible,
  title,
  currentValue,
  unit,
  min,
  max,
  onSave,
  onClose,
}: EditGoalModalProps): React.ReactElement {
  const [value, setValue] = useState(String(currentValue));

  useEffect(() => {
    if (visible) setValue(String(currentValue));
  }, [visible, currentValue]);

  const numValue = Number(value) || 0;
  const isValid = numValue >= min && numValue <= max;

  const handleSave = () => {
    if (!isValid) return;
    onSave(numValue);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={[styles.sheet, cardShadow]}>
          <View style={styles.handle} />
          <Text style={[styles.title, { fontFamily: Typography.fontDisplay }]}>{title}</Text>

          <View style={styles.valueRow}>
            <TextInput
              style={[styles.valueInput, { fontFamily: Typography.fontDisplay }]}
              value={value}
              onChangeText={setValue}
              keyboardType="numeric"
              selectTextOnFocus
              autoFocus
            />
            <Text style={[styles.valueUnit, { fontFamily: Typography.fontBody }]}>{unit}</Text>
          </View>

          <Text style={[styles.rangeHint, { fontFamily: Typography.fontBody }]}>
            Range: {min} – {max} {unit}
          </Text>

          <View style={styles.actions}>
            <Pressable style={styles.cancelBtn} onPress={onClose}>
              <Text style={[styles.cancelBtnText, { fontFamily: Typography.fontSemiBold }]}>Cancel</Text>
            </Pressable>
            <Pressable
              style={[styles.saveBtn, !isValid && { opacity: 0.45 }]}
              onPress={handleSave}
              disabled={!isValid}
            >
              <Text style={[styles.saveBtnText, { fontFamily: Typography.fontSemiBold }]}>Save</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: {
    backgroundColor: ThemeColors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 28,
    paddingBottom: 40,
  },
  handle: {
    width: 36, height: 4, borderRadius: 2,
    backgroundColor: ThemeColors.border, alignSelf: 'center', marginBottom: 20,
  },
  title: { fontSize: 22, color: ThemeColors.textPrimary, marginBottom: 24 },
  valueRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', marginBottom: 8 },
  valueInput: {
    fontSize: 48, color: ThemeColors.primary, textAlign: 'center',
    minWidth: 120, borderBottomWidth: 2, borderBottomColor: ThemeColors.primaryLight, paddingBottom: 4,
  },
  valueUnit: { fontSize: 18, color: ThemeColors.textTertiary, marginLeft: 8 },
  rangeHint: { fontSize: 13, color: ThemeColors.textTertiary, textAlign: 'center', marginBottom: 28 },
  actions: { flexDirection: 'row', gap: 12 },
  cancelBtn: {
    flex: 1, height: 52, borderRadius: 14,
    borderWidth: 1.5, borderColor: ThemeColors.border,
    alignItems: 'center', justifyContent: 'center',
  },
  cancelBtnText: { fontSize: 16, color: ThemeColors.textSecondary },
  saveBtn: {
    flex: 1, height: 52, borderRadius: 14,
    backgroundColor: ThemeColors.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  saveBtnText: { fontSize: 16, color: '#FFFFFF' },
});
