import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL
const supabaseKey = process.env.SUPABASE_API_KEY

if (!supabaseUrl || !supabaseKey) {
    console.warn('Supabase credentials missing in environment variables.')
}

export const supabase = createClient(supabaseUrl, supabaseKey)
