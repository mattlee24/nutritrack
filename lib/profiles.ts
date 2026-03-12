import { supabaseClient } from './supabase';
import type { Profile } from '../types';

const TABLE = 'profiles';

export async function getProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabaseClient
    .from(TABLE)
    .select('*')
    .eq('id', userId)
    .single();
  if (error || !data) return null;
  return data as Profile;
}

export async function upsertProfile(
  userId: string,
  updates: Partial<Omit<Profile, 'id'>>,
): Promise<{ error: Error | null }> {
  const { error } = await supabaseClient.from(TABLE).upsert(
    { id: userId, ...updates, updated_at: new Date().toISOString() },
    { onConflict: 'id' },
  );
  return { error: error ?? null };
}
