import { supabaseClient } from './supabase';
import type { User } from '@supabase/supabase-js';

export async function getSession(): Promise<{ user: User | null }> {
  const { data } = await supabaseClient.auth.getSession();
  return { user: data.session?.user ?? null };
}

export function onAuthStateChange(
  callback: (user: User | null) => void,
): () => void {
  const {
    data: { subscription },
  } = supabaseClient.auth.onAuthStateChange((_event, session) => {
    callback(session?.user ?? null);
  });
  return () => subscription.unsubscribe();
}
