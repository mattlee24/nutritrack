import { supabaseClient } from './supabase';
import { upsertProfile } from './profiles';

const TABLE = 'weight_log';

export async function addWeightLog(
  userId: string,
  logDate: string,
  weightKg: number,
  options?: { updateProfile?: boolean },
): Promise<{ error: Error | null }> {
  const { error: insertError } = await supabaseClient.from(TABLE).insert({
    user_id: userId,
    log_date: logDate,
    weight_kg: weightKg,
  });
  if (insertError) return { error: insertError };

  if (options?.updateProfile !== false) {
    const { error: profileError } = await upsertProfile(userId, { weight_kg: weightKg });
    if (profileError) return { error: profileError };
  }
  return { error: null };
}
