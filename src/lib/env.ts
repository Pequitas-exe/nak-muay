const rawSupabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() ?? '';
const rawSupabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? '';

function isPlaceholderUrl(url: string): boolean {
  return (
    url.length === 0 ||
    url.includes('tu-proyecto.supabase.co') ||
    !url.startsWith('https://')
  );
}

function isPlaceholderKey(key: string): boolean {
  return key.length === 0 || key.includes('tu-anon-key-publica');
}

export const env = {
  supabaseUrl: rawSupabaseUrl,
  supabaseAnonKey: rawSupabaseAnonKey,
  isSupabaseConfigured:
    !isPlaceholderUrl(rawSupabaseUrl) && !isPlaceholderKey(rawSupabaseAnonKey),
} as const;
