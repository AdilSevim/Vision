import { supabase } from '@/lib/supabase';

// Vision Business, client side. RPC contract: ghost/inbox/codex.md §5, §6, §8.

export type MyBusiness = {
  business_id: string;
  name: string;
  phone: string | null;
  address_text: string | null;
  lat: number | null;
  lng: number | null;
  accepts_requests: boolean;
};

export type ProductRequest = {
  request_id: string;
  query_text: string | null;
  product_name: string | null;
  created_at: string;
  status: string;
};

export type RequestAnswer = 'yes' | 'not_now' | 'dont_sell' | 'later';

export type BusinessValue = {
  searches_matched: number;
  directions: number;
  contacts: number;
  found_yes: number;
  requests_received: number;
};

/** `pending` = the RPC doesn't exist yet (database not migrated). */
export type Loaded<T> = { kind: 'ok'; data: T } | { kind: 'pending' } | { kind: 'error' };

const isMissing = (code?: string) => code === 'PGRST202' || code === '42883';

export async function getMyBusiness(): Promise<Loaded<MyBusiness | null>> {
  const { data, error } = await supabase.rpc('get_my_business');
  if (error) return isMissing(error.code) ? { kind: 'pending' } : { kind: 'error' };
  const row = Array.isArray(data) ? data[0] : data;
  return { kind: 'ok', data: (row as MyBusiness) ?? null };
}

export async function saveMyBusiness(input: {
  name: string;
  phone: string;
  address: string;
  lat: number | null;
  lng: number | null;
}): Promise<boolean> {
  const { error } = await supabase.rpc('upsert_my_business', {
    p_name: input.name.trim(),
    p_phone: input.phone.trim(),
    p_address_text: input.address.trim(),
    p_lat: input.lat,
    p_lng: input.lng,
  });
  return !error;
}

export async function getMyRequests(): Promise<Loaded<ProductRequest[]>> {
  const { data, error } = await supabase.rpc('get_my_requests');
  if (error) return isMissing(error.code) ? { kind: 'pending' } : { kind: 'error' };
  return { kind: 'ok', data: (data ?? []) as ProductRequest[] };
}

export async function answerRequest(requestId: string, answer: RequestAnswer): Promise<boolean> {
  const { error } = await supabase.rpc('respond_to_product_request', { p_request_id: requestId, p_answer: answer });
  return !error;
}

export async function getMyBusinessValue(): Promise<BusinessValue | null> {
  const { data, error } = await supabase.rpc('get_my_business_value', { p_days: 14 });
  if (error) return null;
  const row = Array.isArray(data) ? data[0] : data;
  return (row as BusinessValue) ?? null;
}
