import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || import.meta.env.NEXT_PUBLIC_SUPABASE_URL || "https://xfnjlofqokqmjwazsnub.supabase.co";
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// Safe check: Only initialize if URL is valid and Key exists
const isValidUrl = (url: string | undefined): boolean => {
  if (!url || url.includes('your-project')) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

export const isSupabaseConfigured = 
  isValidUrl(supabaseUrl) && 
  !!supabaseAnonKey && 
  !supabaseAnonKey?.includes('your-anon');

// If not configured, we export a "dummy" client or null, but we'll use a guard
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseAnonKey!)
  : null;

if (!isSupabaseConfigured) {
  console.warn('Supabase is not configured. The app will run in "Developer Preview" mode using localStorage.');
}
