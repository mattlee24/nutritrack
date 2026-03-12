import { useState, useEffect, useRef, useMemo } from 'react';
import { View, StyleSheet, TextInput, FlatList, Pressable, ActivityIndicator, Text, ScrollView } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../../stores/useAuthStore';
import { searchFoods, type SearchResult } from '../../lib/openfoodfacts';
import { useQuery } from '@tanstack/react-query';
import { supabaseClient } from '../../lib/supabase';
import { ThemeColors, Typography, cardShadow } from '../../constants/theme';

const TABS = [
  { key: 'search', icon: 'search-outline' as const, label: 'Search' },
  { key: 'scan', icon: 'barcode-outline' as const, label: 'Scan' },
  { key: 'photo', icon: 'camera-outline' as const, label: 'AI Photo' },
] as const;

export default function AddFoodSearch(): React.ReactElement {
  const router = useRouter();
  const { meal } = useLocalSearchParams<{ meal?: string }>();
  const userId = useAuthStore((s) => s.userId);
  const [activeTab, setActiveTab] = useState<'search' | 'scan' | 'photo'>('search');
  const [q, setQ] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const ref = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (ref.current) clearTimeout(ref.current);
    ref.current = setTimeout(() => setSearchTerm(q), 300);
    return () => { if (ref.current) clearTimeout(ref.current); };
  }, [q]);

  const { data: offResults = [], isFetching } = useQuery({
    queryKey: ['offSearch', searchTerm],
    queryFn: () => searchFoods(searchTerm),
    enabled: searchTerm.length >= 2,
  });

  const { data: myFoods = [] } = useQuery({
    queryKey: ['myFoods', userId],
    queryFn: async () => {
      if (!userId) return [];
      const { data, error } = await supabaseClient
        .from('food_items')
        .select('id, name, brand, image_url, calories_per_100g, protein_per_100g, carbs_per_100g, fat_per_100g, serving_size_g, barcode')
        .eq('user_id', userId)
        .limit(20);
      if (error) return [];
      return (data ?? []).map((row: Record<string, unknown>) => {
        const rawName = (row.name ?? (row as Record<string, unknown>).Name ?? '') as string;
        const rawBrand = (row.brand ?? (row as Record<string, unknown>).Brand ?? '') as string;
        const name = String(rawName).trim() || String(rawBrand).trim() || 'Unnamed food';
        const brand = String(rawBrand).trim() || null;
        return {
          id: String(row.id),
          name,
          brand,
          imageUrl: row.image_url as string | null,
          caloriesPer100g: Number(row.calories_per_100g) || 0,
          proteinPer100g: Number(row.protein_per_100g) || 0,
          carbsPer100g: Number(row.carbs_per_100g) || 0,
          fatPer100g: Number(row.fat_per_100g) || 0,
          servingSizeG: row.serving_size_g != null ? Number(row.serving_size_g) : null,
          barcode: row.barcode as string | null,
        };
      });
    },
    enabled: !!userId,
  });

  const results = searchTerm.length >= 2 ? offResults : [];
  const showMyFoods = !searchTerm;

  const myFoodsDeduped = useMemo(() => {
    const seen = new Set<string>();
    return myFoods.filter((item) => {
      const key = `${(item.name || '').trim()}|${(item.brand || '').trim()}|${item.caloriesPer100g}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [myFoods]);

  const onSelect = (item: SearchResult & { id: string }) => {
    const params = `name=${encodeURIComponent(item.name)}&brand=${encodeURIComponent(item.brand ?? '')}&cal=${item.caloriesPer100g}&p=${item.proteinPer100g}&c=${item.carbsPer100g}&f=${item.fatPer100g}&barcode=${encodeURIComponent(item.barcode ?? '')}`;
    router.push(`/food/${encodeURIComponent(item.id)}?${params}`);
  };

  const mealLabel = meal ? meal.charAt(0).toUpperCase() + meal.slice(1) : 'Food';

  const handleTabPress = (key: 'search' | 'scan' | 'photo') => {
    if (key === 'scan') {
      router.push({ pathname: '/add-food/barcode', params: meal ? { meal } : undefined });
    } else if (key === 'photo') {
      router.push('/add-food/camera');
    } else {
      setActiveTab(key);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.headerBar}>
        <Pressable style={styles.closeBtn} onPress={() => router.back()}>
          <Ionicons name="close-outline" size={24} color={ThemeColors.textPrimary} />
        </Pressable>
        <Text style={[styles.headerTitle, { fontFamily: Typography.fontSemiBold }]}>Add to {mealLabel}</Text>
        <View style={styles.headerRight} />
      </View>

      <View style={styles.tabContainer}>
        {TABS.map((tab) => (
          <Pressable
            key={tab.key}
            style={[styles.tab, activeTab === tab.key && styles.tabActive]}
            onPress={() => handleTabPress(tab.key)}
          >
            <Ionicons
              name={tab.icon}
              size={16}
              color={activeTab === tab.key ? ThemeColors.primary : ThemeColors.textTertiary}
            />
            <Text
              style={[
                styles.tabText,
                { fontFamily: Typography.fontMedium },
                activeTab === tab.key && styles.tabTextActive,
              ]}
            >
              {tab.label}
            </Text>
          </Pressable>
        ))}
      </View>

      <ScrollView style={styles.scrollContent} contentContainerStyle={styles.scrollContentContainer} keyboardShouldPersistTaps="handled">
        <View style={styles.searchWrap}>
          <Ionicons name="search-outline" size={20} color={ThemeColors.textTertiary} style={styles.searchIcon} />
          <TextInput
            style={[styles.searchInput, { fontFamily: Typography.fontBody }]}
            placeholder="Search foods, brands..."
            placeholderTextColor={ThemeColors.textTertiary}
            value={q}
            onChangeText={setQ}
            autoFocus
            returnKeyType="search"
          />
          {q.length > 0 && (
            <Pressable onPress={() => setQ('')} hitSlop={8}>
              <Ionicons name="close-circle" size={20} color={ThemeColors.textTertiary} />
            </Pressable>
          )}
        </View>

        {isFetching && <ActivityIndicator color={ThemeColors.primary} style={styles.loader} />}

        {showMyFoods && myFoodsDeduped.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionHeader, { fontFamily: Typography.fontSemiBold }]}>MY FOODS</Text>
            {myFoodsDeduped.map((item) => {
              const displayName = (item.name && String(item.name).trim()) || (item.brand && String(item.brand).trim()) || 'Unnamed food';
              const displayBrand = item.brand && String(item.brand).trim() && String(item.brand).trim() !== displayName ? String(item.brand).trim() : null;
              return (
                <Pressable
                  key={item.id}
                  style={[styles.resultRow]}
                  onPress={() => onSelect(item as SearchResult & { id: string })}
                >
                  <View style={styles.resultLeft}>
                    <View style={styles.resultIcon}>
                      <Ionicons name="nutrition-outline" size={22} color={ThemeColors.textTertiary} />
                    </View>
                    <View style={styles.resultMid}>
                      <Text style={styles.resultName} numberOfLines={2} ellipsizeMode="tail">
                        {displayName}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.resultRight}>
                    <Text style={[styles.resultCal, { fontFamily: Typography.fontSemiBold }]}>{Math.round(Number(item.caloriesPer100g) || 0)}</Text>
                    <Text style={[styles.resultCalUnit, { fontFamily: Typography.fontBody }]}>kcal</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}

        {showMyFoods && myFoodsDeduped.length === 0 && (
          <View style={styles.emptyRecent}>
            <Ionicons name="time-outline" size={32} color={ThemeColors.border} />
            <Text style={[styles.emptyText, { fontFamily: Typography.fontBody }]}>No recent foods yet</Text>
          </View>
        )}

        {results.length > 0 && (
          <View style={styles.resultsList}>
            {results.map((item) => (
              <Pressable
                key={item.id + item.name}
                style={({ pressed }) => [styles.resultRow, pressed && { opacity: 0.7 }]}
                onPress={() => onSelect(item)}
              >
                <View style={styles.resultLeft}>
                  <View style={styles.resultIcon}>
                    <Ionicons name="nutrition-outline" size={22} color={ThemeColors.textTertiary} />
                  </View>
                  <View style={styles.resultMid}>
                    <Text style={[styles.resultName, { fontFamily: Typography.fontSemiBold }]} numberOfLines={1}>{item.name}</Text>
                    {item.brand ? <Text style={[styles.resultBrand, { fontFamily: Typography.fontBody }]} numberOfLines={1}>{item.brand} · per 100g</Text> : null}
                  </View>
                </View>
                <View style={styles.resultRight}>
                  <Text style={[styles.resultCal, { fontFamily: Typography.fontSemiBold }]}>{Math.round(item.caloriesPer100g)}</Text>
                  <Text style={[styles.resultCalUnit, { fontFamily: Typography.fontBody }]}>kcal</Text>
                </View>
              </Pressable>
            ))}
          </View>
        )}

        {searchTerm.length >= 2 && results.length === 0 && !isFetching && (
          <View style={styles.noResults}>
            <Ionicons name="search-outline" size={32} color={ThemeColors.border} />
            <Text style={[styles.noResultsTitle, { fontFamily: Typography.fontSemiBold }]}>No results for '{searchTerm}'</Text>
            <Pressable onPress={() => router.push('/add-food/manual')}>
              <Text style={[styles.noResultsLink, { fontFamily: Typography.fontMedium }]}>Try manual entry</Text>
            </Pressable>
          </View>
        )}

        <Pressable
          style={styles.manualBtn}
          onPress={() => router.push('/add-food/manual')}
        >
          <Ionicons name="add-circle-outline" size={18} color={ThemeColors.textTertiary} />
          <Text style={[styles.manualBtnText, { fontFamily: Typography.fontMedium }]}>Manual entry</Text>
        </Pressable>
      </ScrollView>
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
  closeBtn: {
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
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginTop: 12,
    backgroundColor: '#F3F4F6',
    borderRadius: 14,
    height: 44,
    padding: 3,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 11,
    gap: 6,
  },
  tabActive: {
    backgroundColor: ThemeColors.surface,
    ...cardShadow,
  },
  tabText: { fontSize: 13, color: ThemeColors.textTertiary },
  tabTextActive: { color: ThemeColors.primary },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginTop: 12,
    backgroundColor: ThemeColors.surface,
    borderWidth: 1,
    borderColor: ThemeColors.border,
    borderRadius: 14,
    height: 50,
    paddingHorizontal: 14,
  },
  searchIcon: { marginRight: 10 },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: ThemeColors.textPrimary,
    height: '100%',
  },
  scrollContent: { flex: 1 },
  scrollContentContainer: { paddingBottom: 24 },
  loader: { marginTop: 16 },
  section: { marginTop: 16, paddingHorizontal: 20 },
  sectionHeader: {
    fontSize: 13,
    color: ThemeColors.textTertiary,
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  resultsList: { marginTop: 8 },
  resultRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderColor: ThemeColors.border,
    width: '100%',
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    marginBottom: 8,
  },
  resultLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    minWidth: 0,
  },
  resultIcon: {
    width: 44,
    borderRadius: 10,
    backgroundColor: ThemeColors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultMid: {
    flex: 1,
    justifyContent: 'center',
  },
  resultName: {
    fontSize: 15,
    color: ThemeColors.textPrimary,
    fontWeight: '600',
  },
  resultBrand: { fontSize: 12, color: ThemeColors.textTertiary, marginTop: 2 },
  resultRight: {
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
    flexShrink: 0,
  },
  resultCal: { fontSize: 16, color: ThemeColors.textPrimary },
  resultCalUnit: { fontSize: 11, color: ThemeColors.textTertiary },
  emptyRecent: { alignItems: 'center', marginTop: 40, gap: 8 },
  emptyText: { fontSize: 13, color: ThemeColors.textTertiary },
  noResults: { alignItems: 'center', marginTop: 40, gap: 8 },
  noResultsTitle: { fontSize: 15, color: ThemeColors.label },
  noResultsLink: { fontSize: 14, color: ThemeColors.primary, marginTop: 4 },
  manualBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 20,
    marginTop: 16,
    marginBottom: 20,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: ThemeColors.border,
    borderRadius: 12,
    height: 52,
    gap: 8,
  },
  manualBtnText: { fontSize: 14, color: ThemeColors.textTertiary },
});
