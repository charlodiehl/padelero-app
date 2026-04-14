import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

// Client para uso en el browser (RLS aplicada)
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Client para API routes server-side (bypasa RLS)
export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);
