import { View, StyleSheet, Pressable, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ThemeColors, Typography, cardShadow } from '../../constants/theme';

export default function AddFoodCamera(): React.ReactElement {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.headerBar}>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="chevron-back-outline" size={22} color={ThemeColors.textPrimary} />
        </Pressable>
        <Text style={[styles.headerTitle, { fontFamily: Typography.fontSemiBold }]}>AI Photo</Text>
        <View style={styles.headerRight} />
      </View>

      <View style={styles.body}>
        <View style={styles.dashedCard}>
          <Ionicons name="camera-outline" size={48} color={ThemeColors.textTertiary} />
          <Text style={[styles.cardTitle, { fontFamily: Typography.fontSemiBold }]}>AI Photo coming soon</Text>
          <Text style={[styles.cardSub, { fontFamily: Typography.fontBody }]}>
            Take a photo of your meal and AI will identify the foods and estimate calories
          </Text>
        </View>

        <Pressable style={styles.primaryBtn}>
          <Ionicons name="camera-outline" size={20} color="#FFFFFF" />
          <Text style={[styles.primaryBtnText, { fontFamily: Typography.fontSemiBold }]}>Take Photo</Text>
        </Pressable>
        <Pressable style={styles.ghostBtn}>
          <Ionicons name="images-outline" size={20} color={ThemeColors.primary} />
          <Text style={[styles.ghostBtnText, { fontFamily: Typography.fontSemiBold }]}>Choose from Library</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: ThemeColors.background },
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
  headerTitle: { fontSize: 18, color: ThemeColors.textPrimary },
  headerRight: { width: 40 },
  body: { flex: 1, paddingHorizontal: 20, paddingTop: 20 },
  dashedCard: {
    borderRadius: 24,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#D1D5DB',
    padding: 40,
    alignItems: 'center',
  },
  cardTitle: { fontSize: 18, color: ThemeColors.label, marginTop: 16, textAlign: 'center' },
  cardSub: { fontSize: 14, color: ThemeColors.textTertiary, marginTop: 8, textAlign: 'center', lineHeight: 20 },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 52,
    backgroundColor: ThemeColors.primary,
    borderRadius: 14,
    marginTop: 20,
  },
  primaryBtnText: { fontSize: 16, color: '#FFFFFF' },
  ghostBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 52,
    backgroundColor: ThemeColors.surface,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: ThemeColors.border,
    marginTop: 12,
  },
  ghostBtnText: { fontSize: 16, color: ThemeColors.primary },
});
