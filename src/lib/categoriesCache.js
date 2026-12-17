import { supabase } from './supabase';
import { defaultCategories } from '../data/products';

const CACHE_TTL_MS = 5 * 60 * 1000;

let cachedCategories = null;
let cacheTimestamp = 0;
let inFlightPromise = null;

/**
 * Fetches storefront product categories with a 5-minute in-memory TTL cache
 * and concurrent request deduplication so Header and catalog pages do not hit
 * Supabase on every route change. Errors fallback without poisoning the cache.
 *
 * @returns {Promise<Array<{id: string, name: string, slug: string}>>}
 */
export async function getCachedCategories() {
    const now = Date.now();
    if (cachedCategories && (now - cacheTimestamp) < CACHE_TTL_MS) {
        return cachedCategories;
    }

    if (inFlightPromise) {
        return inFlightPromise;
    }

    inFlightPromise = (async () => {
        try {
            const { data, error } = await supabase
                .from('categories')
                .select('id, name, slug')
                .not('name', 'like', 'WHOLESALE_CODE:%')
                .order('name', { ascending: true })
                .limit(50);

            if (!error && Array.isArray(data) && data.length > 0) {
                cachedCategories = data;
                cacheTimestamp = Date.now();
                return cachedCategories;
            }
            return defaultCategories;
        } catch (err) {
            return defaultCategories;
        } finally {
            inFlightPromise = null;
        }
    })();

    return inFlightPromise;
}

/**
 * Clears the in-memory categories cache after admin mutations.
 */
export function invalidateCategoriesCache() {
    cachedCategories = null;
    cacheTimestamp = 0;
}
