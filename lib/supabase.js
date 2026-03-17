import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
// Fallback to anon key if service role is missing
const isServer = typeof window === 'undefined';
const supabaseKey = (isServer ? process.env.SUPABASE_SERVICE_ROLE_KEY : null) || 
                    process.env.SUPABASE_API_KEY || 
                    process.env.NEXT_PUBLIC_SUPABASE_API_KEY;

// Graceful handling when credentials are missing
let supabase = null;

if (supabaseUrl && supabaseKey) {
    supabase = createClient(supabaseUrl, supabaseKey);
} else {
    console.warn('Supabase credentials missing in environment variables.');
}

export { supabase };
