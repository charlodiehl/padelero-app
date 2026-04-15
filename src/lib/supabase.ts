import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

// Cliente con service role para uso en API routes (server-side only)
export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

// Cliente público para uso en componentes cliente
export const supabase = createClient(supabaseUrl, supabaseAnonKey);
