import { supabase } from '@/lib/supabase';
import type { Coords } from '@/lib/location';
import type { AvailabilityStatus } from '@/theme';

/**
 * One row returned by the `search_local_products` Postgres function.
 * This is the contract with the database (docs/CHATGPT_DATABASE_BRIEF.md §4).
 */
export type SearchResult = {
  business_id: string;
  business_name: string;
  product_id: string | null;
  product_name: string;
  availability_status: AvailabilityStatus;
  last_verified_at: string | null;
  price: number | null;
  currency: string | null;
  distance_m: number | null;
  is_open: boolean | null;
  reason: string | null;
  search_event_id: string | null;
  search_result_id: string | null;
  business_phone: string | null;
  business_lat: number | null;
  business_lng: number | null;
  is_synthetic: boolean | null;
};

export type SearchOutcome =
  | { kind: 'ok'; results: SearchResult[] }
  | { kind: 'backend_pending' }
  | { kind: 'error' };

export async function searchLocalProducts(query: string, coords: Coords | null = null): Promise<SearchOutcome> {
  const { data, error } = await supabase.rpc('search_local_products', {
    query_text: query.trim(),
    user_lat: coords?.lat ?? null,
    user_lng: coords?.lng ?? null,
    max_results: 20,
  });
  if (error) {
    // PGRST202: function not found → database not migrated yet.
    if (error.code === 'PGRST202' || error.code === '42883') return { kind: 'backend_pending' };
    return { kind: 'error' };
  }
  return { kind: 'ok', results: (data ?? []) as SearchResult[] };
}
