import AsyncStorage from '@react-native-async-storage/async-storage';

import { supabase } from '@/lib/supabase';

// Adoption support: first-run tips, progress checklists, support messages and the customer's
// "asked" list. Contract: ghost/inbox/codex.md C11 (0012_adoption.sql). Everything here degrades
// quietly when the RPCs are not deployed yet: adoption help must never block the core flow.

export type AppEvent =
  | 'onboarding_seen'
  | 'onboarding_done'
  | 'legend_opened'
  | 'help_opened'
  | 'support_sent'
  | 'tip_dismissed'
  | 'checklist_step'
  | 'call_tapped'
  | 'message_tapped';

/** Fire-and-forget usage signal for the adoption funnel. Never awaited by UI code. */
export function logEvent(name: AppEvent, props: Record<string, string | number | boolean> = {}) {
  supabase.rpc('log_app_event', { p_name: name, p_props: props }).then(
    () => {},
    () => {},
  );
}

export type CustomerProgress = {
  role: 'customer';
  searches: number;
  feedback_given: number;
  requests_sent: number;
  requests_answered: number;
};
export type MerchantProgress = {
  role: 'merchant';
  has_business: boolean;
  inventory_count: number;
  verified_count: number;
  requests_pending: number;
  requests_answered: number;
};
export type Progress = CustomerProgress | MerchantProgress;

/** One call for checklists and badges. Null when the backend doesn't have it yet. */
export async function getProgress(): Promise<Progress | null> {
  const { data, error } = await supabase.rpc('get_my_progress');
  if (error || !data || typeof data !== 'object') return null;
  return data as Progress;
}

export type AskedRequest = {
  request_id: string;
  query_text: string;
  product_name: string | null;
  business_id: string;
  business_name: string;
  business_phone: string | null;
  business_lat: number | null;
  business_lng: number | null;
  status: 'pending' | 'yes' | 'not_now' | 'dont_sell' | 'expired' | string;
  created_at: string;
  responded_at: string | null;
  expires_at: string;
  is_synthetic: boolean;
};

export type AskedOutcome = { kind: 'ok'; items: AskedRequest[] } | { kind: 'pending' } | { kind: 'error' };

/** "Sorduklarım": the customer sees the shop's answer to "Var mı? Sor". */
export async function getAskedRequests(): Promise<AskedOutcome> {
  const { data, error } = await supabase.rpc('get_my_asked_requests');
  if (error) return error.code === 'PGRST202' || error.code === '42883' ? { kind: 'pending' } : { kind: 'error' };
  return { kind: 'ok', items: (data ?? []) as AskedRequest[] };
}

export async function sendSupport(body: string, context: Record<string, string>): Promise<'ok' | 'pending' | 'error'> {
  const { error } = await supabase.rpc('send_support_message', { p_body: body.trim(), p_context: context });
  if (!error) return 'ok';
  return error.code === 'PGRST202' || error.code === '42883' ? 'pending' : 'error';
}

// First-run tips are per device and per tip. Seen once, then gone; "Yardım" keeps them reachable.
const TIP_KEY = (id: string) => `vision.tip.${id}`;

export async function isTipSeen(id: string) {
  try {
    return (await AsyncStorage.getItem(TIP_KEY(id))) === '1';
  } catch {
    return true; // storage failure: don't nag
  }
}

export async function markTipSeen(id: string) {
  try {
    await AsyncStorage.setItem(TIP_KEY(id), '1');
  } catch {}
}
