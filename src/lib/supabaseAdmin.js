import { createClient } from '@supabase/supabase-js';

/**
 * Creates an elevated Supabase Admin client lazily at request time.
 * Never instantiated at module top-level so static builds succeed when
 * server-only secrets are only present at runtime.
 */
export function getSupabaseAdmin() {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dgjromtddlvifasmbqin.supabase.co';
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!serviceRoleKey) {
        throw new Error('Falta configurar SUPABASE_SERVICE_ROLE_KEY en el servidor.');
    }

    return createClient(supabaseUrl, serviceRoleKey);
}
