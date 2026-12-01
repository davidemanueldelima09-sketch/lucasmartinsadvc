import { createClient } from '@supabase/supabase-js'

// Chave pública (publishable): pode ficar no navegador. A segurança é feita pelas regras (RLS) no banco.
const URL = import.meta.env.VITE_SUPABASE_URL || 'https://fivkekfnztaaexhvorgj.supabase.co'
const KEY = import.meta.env.VITE_SUPABASE_KEY || 'sb_publishable_MJ-YJau9CW8pcT0E-b9QuA_CZ1oJJ-i'

export const supabase = createClient(URL, KEY, {
  auth: { persistSession: true, autoRefreshToken: true, storageKey: 'gestao3d:auth' },
})
