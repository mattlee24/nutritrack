import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../stores/useAuthStore';
import { getProfile } from '../lib/profiles';
import { supabaseClient } from '../lib/supabase';
import { format, subDays } from 'date-fns';

export type PeriodKey = '7D' | '14D' | '1M' | '3M' | 'All';

export function getDateRangeForPeriod(period: PeriodKey): { start: string; end: string; days: number } {
  const now = new Date();
  const end = format(now, 'yyyy-MM-dd');
  let start: string;
  let days: number;
  switch (period) {
    case '7D':
      start = format(subDays(now, 6), 'yyyy-MM-dd');
      days = 7;
      break;
    case '14D':
      start = format(subDays(now, 13), 'yyyy-MM-dd');
      days = 14;
      break;
    case '1M':
      start = format(subDays(now, 29), 'yyyy-MM-dd');
      days = 30;
      break;
    case '3M':
      start = format(subDays(now, 89), 'yyyy-MM-dd');
      days = 90;
      break;
    case 'All':
      start = format(subDays(now, 364), 'yyyy-MM-dd');
      days = 365;
      break;
    default:
      start = format(subDays(now, 6), 'yyyy-MM-dd');
      days = 7;
  }
  return { start, end, days };
}

export function usePeriodFoodLog(startDate: string, endDate: string) {
  const userId = useAuthStore((s) => s.userId);
  return useQuery({
    queryKey: ['foodLog', userId, startDate, endDate],
    queryFn: async () => {
      if (!userId) return [];
      const { data } = await supabaseClient
        .from('food_log_entries')
        .select('*, food_items(*)')
        .eq('user_id', userId)
        .gte('log_date', startDate)
        .lte('log_date', endDate)
        .order('log_date', { ascending: true })
        .order('created_at', { ascending: true });
      return data ?? [];
    },
    enabled: !!userId && !!startDate && !!endDate,
  });
}

export function usePeriodWaterLog(startDate: string, endDate: string) {
  const userId = useAuthStore((s) => s.userId);
  return useQuery({
    queryKey: ['water', userId, startDate, endDate],
    queryFn: async () => {
      if (!userId) return [];
      const { data } = await supabaseClient
        .from('water_log')
        .select('*')
        .eq('user_id', userId)
        .gte('log_date', startDate)
        .lte('log_date', endDate);
      return data ?? [];
    },
    enabled: !!userId && !!startDate && !!endDate,
  });
}

export function usePeriodWeightLog(startDate: string, endDate: string) {
  const userId = useAuthStore((s) => s.userId);
  return useQuery({
    queryKey: ['weightLog', userId, startDate, endDate],
    queryFn: async () => {
      if (!userId) return [];
      const { data } = await supabaseClient
        .from('weight_log')
        .select('*')
        .eq('user_id', userId)
        .gte('log_date', startDate)
        .lte('log_date', endDate)
        .order('log_date', { ascending: false });
      return data ?? [];
    },
    enabled: !!userId && !!startDate && !!endDate,
  });
}

export function useProfile() {
  const userId = useAuthStore((s) => s.userId);
  return useQuery({
    queryKey: ['profile', userId],
    queryFn: () => (userId ? getProfile(userId) : Promise.resolve(null)),
    enabled: !!userId,
  });
}

export function useTodayFoodLog() {
  const userId = useAuthStore((s) => s.userId);
  const today = format(new Date(), 'yyyy-MM-dd');
  return useQuery({
    queryKey: ['foodLog', userId, today],
    queryFn: async () => {
      if (!userId) return [];
      const { data } = await supabaseClient
        .from('food_log_entries')
        .select('*, food_items(*)')
        .eq('user_id', userId)
        .eq('log_date', today)
        .order('created_at', { ascending: true });
      return data ?? [];
    },
    enabled: !!userId,
  });
}

export function useTodayWater() {
  const userId = useAuthStore((s) => s.userId);
  const today = format(new Date(), 'yyyy-MM-dd');
  return useQuery({
    queryKey: ['water', userId, today],
    queryFn: async () => {
      if (!userId) return [];
      const { data } = await supabaseClient
        .from('water_log')
        .select('*')
        .eq('user_id', userId)
        .eq('log_date', today);
      return data ?? [];
    },
    enabled: !!userId,
  });
}
