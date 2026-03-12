import { useState, useCallback } from 'react';
import { View, StyleSheet, Pressable, Text, ActivityIndicator } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ThemeColors, Typography, cardShadow } from '../../constants/theme';
import { getProductByBarcode } from '../../lib/openfoodfacts';
import { useAppAlert } from '../../components/modals/AppAlert';

export default function AddFoodBarcode(): React.ReactElement {
  const router = useRouter();
  const { meal } = useLocalSearchParams<{ meal?: string }>();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [lookingUp, setLookingUp] = useState(false);
  const { showAlert } = useAppAlert();

  const handleBarCodeScanned = useCallback(
    async ({ data }: { type: string; data: string }) => {
      if (scanned || lookingUp) return;
      setScanned(true);
      setLookingUp(true);
      try {
        const product = await getProductByBarcode(data);
        if (product) {
          const params = `name=${encodeURIComponent(product.name)}&brand=${encodeURIComponent(product.brand ?? '')}&cal=${product.caloriesPer100g}&p=${product.proteinPer100g}&c=${product.carbsPer100g}&f=${product.fatPer100g}&barcode=${encodeURIComponent(product.barcode ?? '')}`;
          const mealParam = meal ? `&meal=${encodeURIComponent(meal)}` : '';
          router.replace(`/food/${encodeURIComponent(product.id)}?${params}${mealParam}`);
        } else {
          showAlert({
            title: 'Product not found',
            message: `No nutrition data found for barcode ${data}. Try adding it manually.`,
            buttons: [
              { text: 'Scan again', onPress: () => setScanned(false) },
              { text: 'Manual entry', onPress: () => router.replace('/add-food/manual') },
            ],
          });
          setScanned(false);
        }
      } catch {
        showAlert({
          title: 'Lookup failed',
          message: 'Could not look up the barcode. Check your connection and try again.',
          buttons: [{ text: 'OK', onPress: () => setScanned(false) }],
        });
        setScanned(false);
      } finally {
        setLookingUp(false);
      }
    },
    [scanned, lookingUp, meal, router, showAlert],
  );

  if (!permission) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={ThemeColors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.headerBar}>
          <Pressable style={styles.backBtn} onPress={() => router.back()}>
            <Ionicons name="chevron-back-outline" size={22} color={ThemeColors.textPrimary} />
          </Pressable>
          <Text style={[styles.headerTitle, { fontFamily: Typography.fontSemiBold }]}>Scan Barcode</Text>
          <View style={styles.headerRight} />
        </View>
        <View style={styles.body}>
          <View style={[styles.card, cardShadow]}>
            <Ionicons name="camera-outline" size={48} color={ThemeColors.textTertiary} />
            <Text style={[styles.cardTitle, { fontFamily: Typography.fontSemiBold }]}>Camera access needed</Text>
            <Text style={[styles.cardSub, { fontFamily: Typography.fontBody }]}>
              NutriTrack needs camera permission to scan food barcodes and look up nutrition from Open Food Facts.
            </Text>
            <Pressable style={styles.primaryBtn} onPress={requestPermission}>
              <Text style={[styles.primaryBtnText, { fontFamily: Typography.fontSemiBold }]}>Allow camera</Text>
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.headerBar}>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="chevron-back-outline" size={22} color={ThemeColors.textPrimary} />
        </Pressable>
        <Text style={[styles.headerTitle, { fontFamily: Typography.fontSemiBold }]}>Scan Barcode</Text>
        <View style={styles.headerRight} />
      </View>

      <View style={styles.cameraWrap}>
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          onBarcodeScanned={scanned || lookingUp ? undefined : handleBarCodeScanned}
          barcodeScannerSettings={{
            barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128', 'code39'],
          }}
        />
        {lookingUp && (
          <View style={styles.overlay}>
            <ActivityIndicator size="large" color="#FFFFFF" />
            <Text style={styles.overlayText}>Looking up product…</Text>
          </View>
        )}
        {!lookingUp && scanned && (
          <View style={styles.overlay}>
            <Text style={styles.overlayText}>Opening product…</Text>
          </View>
        )}
        <View style={styles.scanFrame} />
      </View>

      <View style={styles.footer}>
        <Text style={[styles.hint, { fontFamily: Typography.fontBody }]}>
          Point your camera at a food barcode
        </Text>
        {(scanned || lookingUp) && (
          <Pressable
            style={styles.rescanBtn}
            onPress={() => { setScanned(false); }}
            disabled={lookingUp}
          >
            <Ionicons name="scan-outline" size={18} color={ThemeColors.primary} />
            <Text style={[styles.rescanBtnText, { fontFamily: Typography.fontMedium }]}>Scan again</Text>
          </Pressable>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: ThemeColors.background },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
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
  body: { flex: 1, justifyContent: 'center', paddingHorizontal: 20 },
  card: {
    backgroundColor: ThemeColors.surface,
    borderRadius: 24,
    padding: 40,
    alignItems: 'center',
  },
  cardTitle: { fontSize: 18, color: ThemeColors.label, marginTop: 16, textAlign: 'center' },
  cardSub: { fontSize: 14, color: ThemeColors.textTertiary, marginTop: 8, textAlign: 'center', lineHeight: 20 },
  primaryBtn: {
    marginTop: 24,
    backgroundColor: ThemeColors.primary,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 14,
  },
  primaryBtnText: { fontSize: 16, color: '#FFFFFF' },
  cameraWrap: { flex: 1, position: 'relative', overflow: 'hidden' },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  overlayText: { fontSize: 16, color: '#FFFFFF', fontFamily: Typography.fontMedium },
  scanFrame: {
    position: 'absolute',
    left: 24,
    right: 24,
    top: '30%',
    height: 180,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.6)',
    borderRadius: 16,
  },
  footer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: ThemeColors.surface,
    alignItems: 'center',
    gap: 12,
  },
  hint: { fontSize: 13, color: ThemeColors.textSecondary },
  rescanBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  rescanBtnText: { fontSize: 15, color: ThemeColors.primary },
});
