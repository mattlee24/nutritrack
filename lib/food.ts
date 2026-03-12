import { supabaseClient } from './supabase';
import type { MealType } from '../types';

export interface FoodLogEntryRow {
  id: string;
  user_id: string;
  food_item_id: string | null;
  log_date: string;
  meal_type: MealType;
  serving_amount: number;
  serving_unit: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  notes: string | null;
  created_at: string;
  food_items?: {
    id: string;
    name: string;
    brand: string | null;
    image_url: string | null;
    serving_size_g: number | null;
    serving_unit: string;
    calories_per_100g: number;
    protein_per_100g: number;
    carbs_per_100g: number;
    fat_per_100g: number;
  } | null;
}

export async function getFoodLogForDate(
  userId: string,
  logDate: string,
): Promise<FoodLogEntryRow[]> {
  const { data, error } = await supabaseClient
    .from('food_log_entries')
    .select('*, food_items(id, name, brand, image_url, serving_size_g, serving_unit, calories_per_100g, protein_per_100g, carbs_per_100g, fat_per_100g)')
    .eq('user_id', userId)
    .eq('log_date', logDate)
    .order('created_at', { ascending: true });
  if (error) return [];
  return (data ?? []) as FoodLogEntryRow[];
}

export async function deleteFoodLogEntry(entryId: string): Promise<{ error: unknown }> {
  const { error } = await supabaseClient.from('food_log_entries').delete().eq('id', entryId);
  return { error };
}

export async function addWaterLog(userId: string, logDate: string, amountMl: number): Promise<{ error: unknown }> {
  const { error } = await supabaseClient.from('water_log').insert({
    user_id: userId,
    log_date: logDate,
    amount_ml: amountMl,
  });
  return { error };
}
