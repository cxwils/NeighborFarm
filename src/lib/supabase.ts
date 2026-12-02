import { createClient } from '@supabase/supabase-js';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_KEY;

if (!url || !key) {
  throw new Error(
    'Missing Supabase settings. Fill in EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_KEY in .env.local, then restart `npx expo start`.'
  );
}

// No user accounts in Phase 1, so there is no session to store.
export const supabase = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});
