import { useState, useCallback, useEffect } from 'react';
import {
  View, ScrollView, StyleSheet, Pressable, Text, Modal,
  TextInput, Switch, Platform,
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import Svg, { Circle } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Notifications from 'expo-notifications';
import { useAuthStore } from '../../stores/useAuthStore';
import { supabaseClient } from '../../lib/supabase';
import { ThemeColors, Typography, cardShadow } from '../../constants/theme';
import { useFastingTimer, formatTimeLabel } from '../../hooks/useFastingTimer';
import { useAppAlert } from '../../components/modals/AppAlert';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const RING_SIZE = 220;
const STROKE = 16;
const R = (RING_SIZE - STROKE) / 2;

const PROTOCOLS = ['16:8', '18:6', '20:4', 'OMAD'] as const;

async function requestNotificationPermissions(): Promise<boolean> {
  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === 'granted') return true;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

async function sendExampleNotification(): Promise<boolean> {
  const granted = await requestNotificationPermissions();
  if (!granted) return false;
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Eating Window Opens Soon! 🍽️',
      body: 'Your fasting period ends in 30 minutes. Get ready to eat!',
      sound: true,
    },
    trigger: null,
  });
  return true;
}

export default function FastingScreen(): React.ReactElement {
  const userId = useAuthStore((s) => s.userId);
  const queryClient = useQueryClient();
  const { showAlert } = useAppAlert();
  const [editModalVisible, setEditModalVisible] = useState(false);

  const { data: config, isLoading: configLoading } = useQuery({
    queryKey: ['fastingConfig', userId],
    queryFn: async () => {
      if (!userId) return null;
      const { data } = await supabaseClient.from('fasting_config').select('*').eq('user_id', userId).single();
      return data;
    },
    enabled: !!userId,
  });

  const { data: sessions = [] } = useQuery({
    queryKey: ['fastingSessions', userId],
    queryFn: async () => {
      if (!userId) return [];
      const { data } = await supabaseClient
        .from('fasting_sessions')
        .select('*')
        .eq('user_id', userId)
        .order('start_time', { ascending: false })
        .limit(7);
      return data ?? [];
    },
    enabled: !!userId,
  });

  const activeSession = sessions.find((s: { end_time?: string | null }) => !s.end_time) ?? null;

  const { timeRemaining, status, progress } = useFastingTimer(config);

  const startFastMutation = useMutation({
    mutationFn: async () => {
      if (!userId) throw new Error('Not signed in');
      const protocol = config?.protocol ?? '16:8';
      const fastHours = protocol === 'OMAD' ? 23 : Number(protocol.split(':')[0]) || 16;
      await supabaseClient.from('fasting_sessions').insert({
        user_id: userId,
        start_time: new Date().toISOString(),
        target_duration_hours: fastHours,
        protocol,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fastingSessions', userId] });
    },
  });

  const endFastMutation = useMutation({
    mutationFn: async () => {
      if (!activeSession) return;
      const startTime = new Date((activeSession as { start_time: string }).start_time).getTime();
      const targetHours = (activeSession as { target_duration_hours?: number }).target_duration_hours ?? 16;
      const actualHours = (Date.now() - startTime) / 3600000;
      const completed = actualHours >= targetHours * 0.8;
      await supabaseClient.from('fasting_sessions')
        .update({ end_time: new Date().toISOString(), completed })
        .eq('id', (activeSession as { id: string }).id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fastingSessions', userId] });
    },
  });

  const handleStartFast = () => {
    showAlert({
      title: 'Start Fast',
      message: 'Begin a new fasting session now?',
      buttons: [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Start', onPress: () => startFastMutation.mutate() },
      ],
    });
  };

  const handleEndFast = () => {
    showAlert({
      title: 'End Fast',
      message: 'End your current fasting session?',
      buttons: [
        { text: 'Cancel', style: 'cancel' },
        { text: 'End Fast', style: 'destructive', onPress: () => endFastMutation.mutate() },
      ],
    });
  };

  const handleExampleNotification = async () => {
    const sent = await sendExampleNotification();
    if (!sent) {
      showAlert({
        title: 'Notifications Disabled',
        message: 'Enable notifications in your device settings to receive fasting reminders.',
      });
    }
  };

  const setupFasting = useMutation({
    mutationFn: async () => {
      if (!userId) return;
      await supabaseClient.from('fasting_config').upsert({
        user_id: userId,
        protocol: '16:8',
        eating_window_start: '12:00',
        eating_window_end: '20:00',
        is_active: true,
        notifications_enabled: true,
      }, { onConflict: 'user_id' });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['fastingConfig', userId] }),
  });

  if (!userId) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.emptyState}>
          <Text style={[styles.emptyTitle, { fontFamily: Typography.fontDisplay }]}>Fasting</Text>
          <Text style={[styles.emptyBody, { fontFamily: Typography.fontBody }]}>Sign in to track fasting.</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!configLoading && !config) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Text style={[styles.title, { fontFamily: Typography.fontDisplay }]}>Fasting</Text>
          <View style={styles.setupEmpty}>
            <Ionicons name="timer-outline" size={48} color={ThemeColors.border} />
            <Text style={[styles.setupTitle, { fontFamily: Typography.fontSemiBold }]}>Fasting not set up</Text>
            <Text style={[styles.setupSub, { fontFamily: Typography.fontBody }]}>
              Set up intermittent fasting to track your eating windows
            </Text>
            <Pressable style={styles.setupBtn} onPress={() => setupFasting.mutate()}>
              <Text style={[styles.setupBtnText, { fontFamily: Typography.fontSemiBold }]}>
                {setupFasting.isPending ? 'Setting up...' : 'Set Up Fasting'}
              </Text>
              <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  const protocol = config?.protocol ?? '16:8';
  const startTime = config?.eating_window_start ?? '12:00';
  const endTime = config?.eating_window_end ?? '20:00';
  const circumference = 2 * Math.PI * R;
  const strokeDashoffset = circumference * (1 - progress);
  const fastingHours = protocol === 'OMAD' ? [23, 1] : protocol.split(':').map(Number);
  const fastDuration = fastingHours[0] ?? 16;
  const eatDuration = fastingHours[1] ?? 8;
  const streak = sessions.filter((s: { completed?: boolean }) => s.completed).length;
  const isFastingNow = !!activeSession;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={[styles.title, { fontFamily: Typography.fontDisplay }]}>Fasting</Text>
          <View style={styles.protocolPill}>
            <Text style={[styles.protocolPillText, { fontFamily: Typography.fontMedium }]}>{protocol}</Text>
          </View>
        </View>

        <View style={[styles.heroCard, cardShadow]}>
          <View style={styles.statusBadgeWrap}>
            <View style={[styles.statusBadge, isFastingNow ? styles.statusFasting : (status === 'eating' ? styles.statusEating : styles.statusFasting)]}>
              <Ionicons name="ellipse" size={8} color={isFastingNow ? ThemeColors.accentRed : (status === 'eating' ? ThemeColors.accentGreen : ThemeColors.accentRed)} />
              <Text style={[styles.statusBadgeText, { fontFamily: Typography.fontSemiBold }]}>
                {isFastingNow ? 'FASTING' : (status === 'eating' ? 'EATING WINDOW' : 'FASTING')}
              </Text>
            </View>
          </View>

          <View style={styles.ringWrap}>
            <Svg width={RING_SIZE} height={RING_SIZE}>
              <Circle cx={RING_SIZE / 2} cy={RING_SIZE / 2} r={R} stroke="#F3F4F6" strokeWidth={STROKE} fill="none" />
              <Circle
                cx={RING_SIZE / 2} cy={RING_SIZE / 2} r={R}
                stroke={isFastingNow ? ThemeColors.accentRed : ThemeColors.primary}
                strokeWidth={STROKE} fill="none"
                strokeDasharray={circumference} strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                transform={`rotate(-90 ${RING_SIZE / 2} ${RING_SIZE / 2})`}
              />
            </Svg>
            <View style={styles.ringCenter}>
              <Text style={[styles.ringCountdown, { fontFamily: Typography.fontDisplay, color: isFastingNow ? ThemeColors.accentRed : ThemeColors.primary }]}>{timeRemaining}</Text>
              <Text style={[styles.ringLabel, { fontFamily: Typography.fontBody }]}>
                {isFastingNow ? 'fasting in progress' : `until ${status === 'fasting' ? 'window opens' : 'window closes'}`}
              </Text>
            </View>
          </View>

          {isFastingNow ? (
            <Pressable style={[styles.actionBtn, styles.ghostDangerBtn]} onPress={handleEndFast} disabled={endFastMutation.isPending}>
              <Ionicons name="stop-circle-outline" size={20} color={ThemeColors.accentRed} />
              <Text style={[styles.actionBtnText, { fontFamily: Typography.fontSemiBold, color: ThemeColors.accentRed }]}>
                {endFastMutation.isPending ? 'Ending...' : 'End Fast'}
              </Text>
            </Pressable>
          ) : (
            <Pressable style={[styles.actionBtn, styles.primaryActionBtn]} onPress={handleStartFast} disabled={startFastMutation.isPending}>
              <Ionicons name="play-circle-outline" size={20} color="#FFFFFF" />
              <Text style={[styles.actionBtnText, { fontFamily: Typography.fontSemiBold, color: '#FFFFFF' }]}>
                {startFastMutation.isPending ? 'Starting...' : 'Start Fast'}
              </Text>
            </Pressable>
          )}
        </View>

        <View style={styles.statsRow}>
          <View style={[styles.statCard, cardShadow]}>
            <Ionicons name="time-outline" size={20} color={ThemeColors.textSecondary} />
            <Text style={[styles.statCardValue, { fontFamily: Typography.fontSemiBold }]}>{timeRemaining.split(':')[0]}h</Text>
            <Text style={[styles.statCardLabel, { fontFamily: Typography.fontBody }]}>Current</Text>
          </View>
          <View style={[styles.statCard, cardShadow]}>
            <Ionicons name="calendar-outline" size={20} color={ThemeColors.textSecondary} />
            <Text style={[styles.statCardValue, { fontFamily: Typography.fontSemiBold }]}>{formatTimeLabel(startTime)}</Text>
            <Text style={[styles.statCardLabel, { fontFamily: Typography.fontBody }]}>Window opens</Text>
          </View>
          <View style={[styles.statCard, cardShadow]}>
            <Ionicons name="flame-outline" size={20} color={ThemeColors.accentAmber} />
            <Text style={[styles.statCardValue, { fontFamily: Typography.fontSemiBold }]}>{streak} days</Text>
            <Text style={[styles.statCardLabel, { fontFamily: Typography.fontBody }]}>Streak</Text>
          </View>
        </View>

        <View style={[styles.scheduleCard, cardShadow]}>
          <View style={styles.scheduleHeader}>
            <Text style={[styles.scheduleTitle, { fontFamily: Typography.fontSemiBold }]}>Your Schedule</Text>
            <Pressable onPress={() => setEditModalVisible(true)}>
              <Text style={[styles.scheduleEdit, { fontFamily: Typography.fontMedium }]}>Edit</Text>
            </Pressable>
          </View>
          <View style={styles.durationLabels}>
            <Text style={[styles.durationLabel, { fontFamily: Typography.fontBody }]}>{fastDuration}h fasting</Text>
            <Text style={[styles.durationLabel, { fontFamily: Typography.fontBody }]}>{eatDuration}h eating</Text>
          </View>
          <View style={styles.timelineBar}>
            <View style={[styles.timelineFasting, { flex: fastDuration }]} />
            <View style={[styles.timelineEating, { flex: eatDuration }]} />
          </View>
          <View style={styles.timelineLabels}>
            <Text style={[styles.timelineLabel, { fontFamily: Typography.fontBody }]}>{formatTimeLabel(endTime)}</Text>
            <Text style={[styles.timelineLabel, { fontFamily: Typography.fontBody }]}>{formatTimeLabel(startTime)}</Text>
            <Text style={[styles.timelineLabel, { fontFamily: Typography.fontBody }]}>{formatTimeLabel(endTime)}</Text>
          </View>
        </View>

        <View style={[styles.notifCard, cardShadow]}>
          <View style={styles.notifHeader}>
            <Ionicons name="notifications-outline" size={20} color={ThemeColors.primary} />
            <Text style={[styles.notifTitle, { fontFamily: Typography.fontSemiBold }]}>Notifications</Text>
          </View>
          <Text style={[styles.notifSub, { fontFamily: Typography.fontBody }]}>
            Get reminders when your eating window opens and closes
          </Text>
          {/* Wrapped in a View so the button renders reliably */}
          <View style={{ marginTop: 4 }}>
            <Pressable style={styles.notifExampleBtn} onPress={handleExampleNotification}>
              <Ionicons name="notifications-outline" size={18} color="#FFFFFF" />
              <Text style={[styles.notifExampleText, { fontFamily: Typography.fontSemiBold }]}>Show Example Notification</Text>
            </Pressable>
          </View>
        </View>

        <View style={[styles.streakCard, cardShadow]}>
          <Text style={[styles.streakCardTitle, { fontFamily: Typography.fontSemiBold }]}>Streak</Text>
          <View style={styles.streakRow}>
            <Ionicons name="flame-outline" size={20} color={ThemeColors.accentAmber} />
            <Text style={[styles.streakRowLabel, { fontFamily: Typography.fontBody }]}>Current Streak</Text>
            <Text style={[styles.streakRowValue, { fontFamily: Typography.fontSemiBold }]}>{streak} days</Text>
          </View>
          <View style={styles.streakRow}>
            <Ionicons name="trophy-outline" size={20} color={ThemeColors.primary} />
            <Text style={[styles.streakRowLabel, { fontFamily: Typography.fontBody }]}>Longest Streak</Text>
            <Text style={[styles.streakRowValue, { fontFamily: Typography.fontSemiBold }]}>{streak} days</Text>
          </View>
          <View style={styles.streakRow}>
            <Ionicons name="checkmark-circle-outline" size={20} color={ThemeColors.accentGreen} />
            <Text style={[styles.streakRowLabel, { fontFamily: Typography.fontBody }]}>Completion Rate</Text>
            <Text style={[styles.streakRowValue, { fontFamily: Typography.fontSemiBold }]}>{sessions.length > 0 ? Math.round((streak / sessions.length) * 100) : 0}%</Text>
          </View>
        </View>

        <View style={[styles.historyCard, cardShadow]}>
          <Text style={[styles.historyTitle, { fontFamily: Typography.fontSemiBold }]}>Recent Sessions</Text>
          {sessions.length === 0 ? (
            <View style={styles.historyEmpty}>
              <Ionicons name="time-outline" size={32} color={ThemeColors.border} />
              <Text style={[styles.historyEmptyText, { fontFamily: Typography.fontBody }]}>No sessions yet</Text>
              <Text style={[styles.historyEmptySub, { fontFamily: Typography.fontBody }]}>Start a fast to begin tracking</Text>
            </View>
          ) : (
            sessions.map((session: { id: string; start_time: string; completed?: boolean; end_time?: string | null }, i: number) => {
              const d = new Date(session.start_time);
              const dayName = format(d, 'EEE');
              const dateStr = format(d, 'd MMM');
              const duration = session.end_time
                ? `${Math.round((new Date(session.end_time).getTime() - d.getTime()) / 3600000)}h`
                : 'In progress';
              return (
                <View key={session.id} style={[styles.historyRow, i < sessions.length - 1 && styles.historyRowBorder]}>
                  <View style={styles.historyDay}>
                    <Text style={[styles.historyDayName, { fontFamily: Typography.fontSemiBold }]}>{dayName}</Text>
                    <Text style={[styles.historyDate, { fontFamily: Typography.fontBody }]}>{dateStr}</Text>
                  </View>
                  <Text style={[styles.historyDuration, { fontFamily: Typography.fontBody }]}>{duration}</Text>
                  <Ionicons
                    name={!session.end_time ? 'ellipse' : session.completed ? 'checkmark-circle' : 'close-circle'}
                    size={22}
                    color={!session.end_time ? ThemeColors.accentAmber : session.completed ? ThemeColors.accentGreen : ThemeColors.accentRed}
                  />
                </View>
              );
            })
          )}
        </View>
      </ScrollView>

      <EditScheduleModal
        visible={editModalVisible}
        onClose={() => setEditModalVisible(false)}
        currentProtocol={protocol}
        currentStart={startTime}
        currentEnd={endTime}
        userId={userId}
        queryClient={queryClient}
      />
    </SafeAreaView>
  );
}

function EditScheduleModal({
  visible, onClose, currentProtocol, currentStart, currentEnd, userId, queryClient,
}: {
  visible: boolean; onClose: () => void; currentProtocol: string;
  currentStart: string; currentEnd: string; userId: string | null;
  queryClient: ReturnType<typeof useQueryClient>;
}): React.ReactElement {
  const [protocol, setProtocol] = useState(currentProtocol);
  const [startH, setStartH] = useState(currentStart.split(':')[0] ?? '12');
  const [startM, setStartM] = useState(currentStart.split(':')[1] ?? '00');
  const [endH, setEndH] = useState(currentEnd.split(':')[0] ?? '20');
  const [endM, setEndM] = useState(currentEnd.split(':')[1] ?? '00');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      setProtocol(currentProtocol);
      setStartH(currentStart.split(':')[0] ?? '12');
      setStartM(currentStart.split(':')[1] ?? '00');
      setEndH(currentEnd.split(':')[0] ?? '20');
      setEndM(currentEnd.split(':')[1] ?? '00');
    }
  }, [visible, currentProtocol, currentStart, currentEnd]);

  const handleProtocolSelect = (p: string) => {
    setProtocol(p);
    const eatH = p === '16:8' ? 8 : p === '18:6' ? 6 : p === '20:4' ? 4 : 1;
    const sH = Number(startH) || 12;
    const newEndH = (sH + eatH) % 24;
    setEndH(String(newEndH).padStart(2, '0'));
  };

  const handleSave = async () => {
    if (!userId) return;
    setSaving(true);
    const start = `${startH.padStart(2, '0')}:${startM.padStart(2, '0')}`;
    const end = `${endH.padStart(2, '0')}:${endM.padStart(2, '0')}`;
    await supabaseClient.from('fasting_config').upsert({
      user_id: userId,
      protocol,
      eating_window_start: start,
      eating_window_end: end,
      is_active: true,
    }, { onConflict: 'user_id' });
    queryClient.invalidateQueries({ queryKey: ['fastingConfig', userId] });
    setSaving(false);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={ms.overlay}>
        <Pressable style={ms.backdrop} onPress={onClose} />
        <View style={[ms.sheet, cardShadow]}>
          <View style={ms.handle} />
          <Text style={[ms.title, { fontFamily: Typography.fontDisplay }]}>Edit Schedule</Text>

          <Text style={[ms.label, { fontFamily: Typography.fontBodyMedium }]}>Protocol</Text>
          <View style={ms.chipRow}>
            {PROTOCOLS.map((p) => (
              <Pressable key={p} style={[ms.chip, protocol === p && ms.chipActive]} onPress={() => handleProtocolSelect(p)}>
                <Text style={[ms.chipText, { fontFamily: Typography.fontMedium }, protocol === p && ms.chipTextActive]}>{p}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={[ms.label, { fontFamily: Typography.fontBodyMedium, marginTop: 20 }]}>Eating Window Start</Text>
          <View style={ms.timeRow}>
            <TextInput style={[ms.timeInput, { fontFamily: Typography.fontSemiBold }]} value={startH} onChangeText={setStartH} keyboardType="numeric" maxLength={2} />
            <Text style={[ms.timeColon, { fontFamily: Typography.fontDisplay }]}>:</Text>
            <TextInput style={[ms.timeInput, { fontFamily: Typography.fontSemiBold }]} value={startM} onChangeText={setStartM} keyboardType="numeric" maxLength={2} />
          </View>

          <Text style={[ms.label, { fontFamily: Typography.fontBodyMedium, marginTop: 16 }]}>Eating Window End</Text>
          <View style={ms.timeRow}>
            <TextInput style={[ms.timeInput, { fontFamily: Typography.fontSemiBold }]} value={endH} onChangeText={setEndH} keyboardType="numeric" maxLength={2} />
            <Text style={[ms.timeColon, { fontFamily: Typography.fontDisplay }]}>:</Text>
            <TextInput style={[ms.timeInput, { fontFamily: Typography.fontSemiBold }]} value={endM} onChangeText={setEndM} keyboardType="numeric" maxLength={2} />
          </View>

          <View style={ms.actions}>
            <Pressable style={ms.cancelBtn} onPress={onClose}>
              <Text style={[ms.cancelBtnText, { fontFamily: Typography.fontSemiBold }]}>Cancel</Text>
            </Pressable>
            <Pressable style={[ms.saveBtn, saving && { opacity: 0.45 }]} onPress={handleSave} disabled={saving}>
              <Text style={[ms.saveBtnText, { fontFamily: Typography.fontSemiBold }]}>{saving ? 'Saving...' : 'Save'}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const ms = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: { backgroundColor: ThemeColors.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 28, paddingBottom: 40 },
  handle: { width: 36, height: 4, borderRadius: 2, backgroundColor: ThemeColors.border, alignSelf: 'center', marginBottom: 20 },
  title: { fontSize: 22, color: ThemeColors.textPrimary, marginBottom: 24 },
  label: { fontSize: 13, color: ThemeColors.label, marginBottom: 10 },
  chipRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  chip: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 100, borderWidth: 1.5, borderColor: ThemeColors.border, backgroundColor: ThemeColors.surface },
  chipActive: { backgroundColor: ThemeColors.primary, borderColor: ThemeColors.primary },
  chipText: { fontSize: 14, color: ThemeColors.textSecondary },
  chipTextActive: { color: '#FFFFFF' },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  timeInput: { width: 64, height: 56, borderRadius: 14, backgroundColor: ThemeColors.background, textAlign: 'center', fontSize: 24, color: ThemeColors.textPrimary },
  timeColon: { fontSize: 24, color: ThemeColors.textTertiary },
  actions: { flexDirection: 'row', gap: 12, marginTop: 28 },
  cancelBtn: { flex: 1, height: 52, borderRadius: 14, borderWidth: 1.5, borderColor: ThemeColors.border, alignItems: 'center', justifyContent: 'center' },
  cancelBtnText: { fontSize: 16, color: ThemeColors.textSecondary },
  saveBtn: { flex: 1, height: 52, borderRadius: 14, backgroundColor: ThemeColors.primary, alignItems: 'center', justifyContent: 'center' },
  saveBtnText: { fontSize: 16, color: '#FFFFFF' },
});

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: ThemeColors.background },
  scroll: { flex: 1, backgroundColor: ThemeColors.background },
  content: { paddingHorizontal: 20, paddingBottom: 24 },
  emptyState: { flex: 1, padding: 20, justifyContent: 'center' },
  emptyTitle: { fontSize: 28, color: ThemeColors.textPrimary },
  emptyBody: { fontSize: 16, color: ThemeColors.textSecondary, marginTop: 8 },
  setupEmpty: { alignItems: 'center', marginTop: 60 },
  setupTitle: { fontSize: 18, color: ThemeColors.label, marginTop: 16 },
  setupSub: { fontSize: 14, color: ThemeColors.textTertiary, marginTop: 8, textAlign: 'center', lineHeight: 20, paddingHorizontal: 20 },
  setupBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 24, height: 52, paddingHorizontal: 28, backgroundColor: ThemeColors.primary, borderRadius: 14 },
  setupBtnText: { fontSize: 16, color: '#FFFFFF' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  title: { fontSize: 28, color: ThemeColors.textPrimary },
  protocolPill: { backgroundColor: ThemeColors.primaryLight, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 100 },
  protocolPillText: { fontSize: 14, color: ThemeColors.primary },
  heroCard: { backgroundColor: ThemeColors.surface, borderRadius: 28, marginBottom: 16, padding: 28, alignItems: 'center' },
  statusBadgeWrap: { marginBottom: 16 },
  statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6, paddingHorizontal: 14, borderRadius: 100 },
  statusFasting: { backgroundColor: ThemeColors.accentRedLight },
  statusEating: { backgroundColor: ThemeColors.accentGreenLight },
  statusBadgeText: { fontSize: 13, color: ThemeColors.textPrimary },
  ringWrap: { position: 'relative', width: RING_SIZE, height: RING_SIZE, marginVertical: 16 },
  ringCenter: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  ringCountdown: { fontSize: 28 },
  ringLabel: { fontSize: 12, color: ThemeColors.textTertiary, marginTop: 4 },
  actionBtn: { width: '100%', height: 52, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  primaryActionBtn: { backgroundColor: ThemeColors.primary },
  ghostDangerBtn: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: ThemeColors.accentRed },
  actionBtnText: { fontSize: 16 },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  statCard: { flex: 1, backgroundColor: ThemeColors.surface, borderRadius: 16, padding: 12, alignItems: 'center' },
  statCardValue: { fontSize: 13, color: ThemeColors.textPrimary, marginTop: 6 },
  statCardLabel: { fontSize: 12, color: ThemeColors.textTertiary, marginTop: 2 },
  scheduleCard: { backgroundColor: ThemeColors.surface, borderRadius: 24, padding: 20, marginBottom: 12 },
  scheduleHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  scheduleTitle: { fontSize: 16, color: ThemeColors.textPrimary },
  scheduleEdit: { fontSize: 13, color: ThemeColors.primary },
  durationLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 },
  durationLabel: { fontSize: 12, color: ThemeColors.textTertiary },
  timelineBar: { height: 48, borderRadius: 24, backgroundColor: '#F3F4F6', marginTop: 8, flexDirection: 'row', overflow: 'hidden' },
  timelineFasting: { backgroundColor: ThemeColors.primary },
  timelineEating: { backgroundColor: ThemeColors.accentGreen },
  timelineLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  timelineLabel: { fontSize: 12, color: ThemeColors.textSecondary },
  notifCard: { backgroundColor: ThemeColors.surface, borderRadius: 20, padding: 20, marginBottom: 12 },
  notifHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  notifTitle: { fontSize: 16, color: ThemeColors.textPrimary },
  notifSub: { fontSize: 13, color: ThemeColors.textTertiary, marginBottom: 16, lineHeight: 18 },
  notifExampleBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    height: 48, borderRadius: 14, backgroundColor: ThemeColors.primary,
  },
  notifExampleText: { fontSize: 15, color: '#FFFFFF' },
  streakCard: { backgroundColor: ThemeColors.surface, borderRadius: 20, padding: 20, marginBottom: 12 },
  streakCardTitle: { fontSize: 16, color: ThemeColors.textPrimary, marginBottom: 16 },
  streakRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderTopWidth: 1, borderTopColor: ThemeColors.border },
  streakRowLabel: { flex: 1, fontSize: 15, color: ThemeColors.textPrimary },
  streakRowValue: { fontSize: 15, color: ThemeColors.textPrimary },
  historyCard: { backgroundColor: ThemeColors.surface, borderRadius: 20, padding: 20 },
  historyTitle: { fontSize: 16, color: ThemeColors.textPrimary, marginBottom: 16 },
  historyEmpty: { padding: 24, alignItems: 'center', gap: 8 },
  historyEmptyText: { fontSize: 15, color: ThemeColors.label },
  historyEmptySub: { fontSize: 13, color: ThemeColors.textTertiary },
  historyRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  historyRowBorder: { borderBottomWidth: 1, borderBottomColor: ThemeColors.border },
  historyDay: { flex: 1 },
  historyDayName: { fontSize: 14, color: ThemeColors.textPrimary },
  historyDate: { fontSize: 12, color: ThemeColors.textTertiary, marginTop: 2 },
  historyDuration: { fontSize: 14, color: ThemeColors.textSecondary, marginRight: 12 },
});
