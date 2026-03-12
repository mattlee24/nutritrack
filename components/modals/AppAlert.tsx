import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import { View, Modal, StyleSheet, Pressable, Text, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors, Typography, cardShadow } from '../../constants/theme';

type AlertButton = {
  text: string;
  style?: 'default' | 'cancel' | 'destructive';
  onPress?: () => void | Promise<void>;
};

type AlertConfig = {
  title: string;
  message?: string;
  buttons?: AlertButton[];
};

type AppAlertContextType = {
  showAlert: (config: AlertConfig) => void;
};

const AppAlertContext = createContext<AppAlertContextType>({ showAlert: () => {} });

export function useAppAlert() {
  return useContext(AppAlertContext);
}

export function AppAlertProvider({ children }: { children: React.ReactNode }) {
  const [visible, setVisible] = useState(false);
  const [config, setConfig] = useState<AlertConfig>({ title: '' });
  const [pressing, setPressing] = useState<number | null>(null);

  const showAlert = useCallback((cfg: AlertConfig) => {
    setConfig(cfg);
    setVisible(true);
  }, []);

  const handlePress = useCallback(async (button: AlertButton) => {
    setVisible(false);
    if (button.onPress) await button.onPress();
  }, []);

  const buttons = config.buttons?.length
    ? config.buttons
    : [{ text: 'OK', style: 'default' as const }];

  const cancelBtn = buttons.find((b) => b.style === 'cancel');
  const actionBtns = buttons.filter((b) => b.style !== 'cancel');

  return (
    <AppAlertContext.Provider value={{ showAlert }}>
      {children}
      <Modal visible={visible} animationType="fade" transparent onRequestClose={() => setVisible(false)}>
        <View style={styles.overlay}>
          <Pressable style={styles.backdrop} onPress={() => setVisible(false)} />
          <View style={[styles.card, cardShadow]}>
            <View style={styles.iconWrap}>
              <Ionicons
                name={actionBtns.some((b) => b.style === 'destructive') ? 'alert-circle' : 'information-circle'}
                size={32}
                color={actionBtns.some((b) => b.style === 'destructive') ? ThemeColors.accentRed : ThemeColors.primary}
              />
            </View>

            <Text style={[styles.title, { fontFamily: Typography.fontDisplay }]}>{config.title}</Text>
            {config.message ? (
              <ScrollView style={styles.messageScroll} showsVerticalScrollIndicator={false}>
                <Text style={[styles.message, { fontFamily: Typography.fontBody }]}>{config.message}</Text>
              </ScrollView>
            ) : null}

            <View style={styles.buttonCol}>
              {actionBtns.map((btn, i) => {
                const isDestructive = btn.style === 'destructive';
                return (
                  <Pressable
                    key={i}
                    style={[
                      styles.actionBtn,
                      isDestructive ? styles.destructiveBtn : styles.primaryBtn,
                      pressing === i && { opacity: 0.7 },
                    ]}
                    onPressIn={() => setPressing(i)}
                    onPressOut={() => setPressing(null)}
                    onPress={() => handlePress(btn)}
                  >
                    <Text style={[
                      styles.actionBtnText,
                      { fontFamily: Typography.fontSemiBold },
                      isDestructive ? styles.destructiveBtnText : styles.primaryBtnText,
                    ]}>{btn.text}</Text>
                  </Pressable>
                );
              })}
              {cancelBtn && (
                <Pressable
                  style={[styles.cancelBtn, pressing === -1 && { opacity: 0.7 }]}
                  onPressIn={() => setPressing(-1)}
                  onPressOut={() => setPressing(null)}
                  onPress={() => handlePress(cancelBtn)}
                >
                  <Text style={[styles.cancelBtnText, { fontFamily: Typography.fontSemiBold }]}>{cancelBtn.text}</Text>
                </Pressable>
              )}
            </View>
          </View>
        </View>
      </Modal>
    </AppAlertContext.Provider>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 36,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  card: {
    backgroundColor: ThemeColors.surface,
    borderRadius: 24, padding: 28,
    width: '100%', maxWidth: 340,
    alignItems: 'center',
  },
  iconWrap: {
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: ThemeColors.background,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 18, color: ThemeColors.textPrimary,
    textAlign: 'center', marginBottom: 8,
  },
  messageScroll: { maxHeight: 200, marginBottom: 20, width: '100%' },
  message: {
    fontSize: 14, color: ThemeColors.textSecondary,
    textAlign: 'center', lineHeight: 20,
  },
  buttonCol: { width: '100%', gap: 10 },
  actionBtn: {
    height: 48, borderRadius: 14,
    alignItems: 'center', justifyContent: 'center',
  },
  primaryBtn: { backgroundColor: ThemeColors.primary },
  primaryBtnText: { color: '#FFFFFF' },
  destructiveBtn: { backgroundColor: ThemeColors.accentRedLight },
  destructiveBtnText: { color: ThemeColors.accentRed },
  actionBtnText: { fontSize: 16 },
  cancelBtn: {
    height: 48, borderRadius: 14,
    borderWidth: 1.5, borderColor: ThemeColors.border,
    alignItems: 'center', justifyContent: 'center',
  },
  cancelBtnText: { fontSize: 16, color: ThemeColors.textSecondary },
});
