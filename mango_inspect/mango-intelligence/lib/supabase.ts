import { createClient, type SupabaseClient } from '@supabase/supabase-js';
let client: SupabaseClient | null = null;
const sessionStorageAdapter = {
  getItem(key: string) {
    if (typeof window === 'undefined') return null;
    const preferred = window.localStorage.getItem('mango.remember-session') !== 'false';
    return (preferred ? window.localStorage : window.sessionStorage).getItem(key);
  },
  setItem(key: string, value: string) {
    if (typeof window === 'undefined') return;
    const preferred = window.localStorage.getItem('mango.remember-session') !== 'false';
    const target = preferred ? window.localStorage : window.sessionStorage;
    const fallback = preferred ? window.sessionStorage : window.localStorage;
    target.setItem(key, value);
    fallback.removeItem(key);
  },
  removeItem(key: string) {
    if (typeof window === 'undefined') return;
    window.localStorage.removeItem(key);
    window.sessionStorage.removeItem(key);
  },
};
export function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error('Falta configurar Supabase en las variables de entorno.');
  if (!client) client = createClient(url, key, { auth: { storage: sessionStorageAdapter, persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  return client;
}
