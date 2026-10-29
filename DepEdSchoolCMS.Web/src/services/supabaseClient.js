import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://ukhmrgbkrfawgszltzsr.supabase.co'; //[cite: 6]
const SUPABASE_ANON_KEY = 'sb_publishable_uB7grQdiSm_z6PzMvXITdA_Kdih_GuP'; // Copy your full publishable key from the Connect popup[cite: 6]

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);