import AsyncStorage from '@react-native-async-storage/async-storage';
import { Linking, Platform } from 'react-native';

import { supabase } from '@/lib/supabase';

// Vision Adaptive, client side: interactions and post-visit feedback.
// RPC contract: ghost/inbox/codex.md (record_result_interaction, get_my_feedback_prompts, submit_visit_feedback).

export type FeedbackReason = 'out_of_stock' | 'not_sold_here' | 'different_product' | 'closed' | 'other';

export type FeedbackPrompt = {
  search_result_id: string;
  business_name: string;
  product_name: string;
  interacted_at: string;
};

const DISMISSED_KEY = 'vision.feedback.dismissed';

/** Fire-and-forget: a failed log must never block the user from getting directions. */
function recordInteraction(searchResultId: string | null, kind: 'click' | 'directions' | 'contact') {
  if (!searchResultId) return;
  supabase.rpc('record_result_interaction', { p_search_result_id: searchResultId, p_kind: kind }).then(
    () => {},
    () => {},
  );
}

export function openDirections(searchResultId: string | null, lat: number, lng: number, label: string) {
  recordInteraction(searchResultId, 'directions');
  const q = encodeURIComponent(label);
  const url =
    Platform.OS === 'ios'
      ? `http://maps.apple.com/?daddr=${lat},${lng}&q=${q}`
      : `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
  return Linking.openURL(url);
}

export function callBusiness(searchResultId: string | null, phone: string) {
  recordInteraction(searchResultId, 'contact');
  return Linking.openURL(`tel:${phone.replace(/[^\d+]/g, '')}`);
}

async function getDismissed(): Promise<string[]> {
  try {
    return JSON.parse((await AsyncStorage.getItem(DISMISSED_KEY)) ?? '[]');
  } catch {
    return [];
  }
}

/** Visits waiting for a "Buldun mu?" answer. Empty if the backend isn't ready. */
export async function getFeedbackPrompts(): Promise<FeedbackPrompt[]> {
  const { data, error } = await supabase.rpc('get_my_feedback_prompts');
  if (error || !Array.isArray(data)) return [];
  const dismissed = new Set(await getDismissed());
  return (data as FeedbackPrompt[]).filter((p) => !dismissed.has(p.search_result_id));
}

/** "Gitmedim": hide locally. No feedback is recorded for a visit that didn't happen. */
export async function dismissPrompt(searchResultId: string) {
  const list = await getDismissed();
  await AsyncStorage.setItem(DISMISSED_KEY, JSON.stringify([...list, searchResultId].slice(-200)));
}

/** Demand loop (spec §10): ask the shop "do you have it?". Deduplicated per shop for 24 h server-side. */
export async function requestAvailability(searchEventId: string, businessId: string): Promise<'sent' | 'closed' | 'error'> {
  const { error } = await supabase.rpc('request_availability', {
    p_search_event_id: searchEventId,
    p_business_id: businessId,
  });
  if (!error) return 'sent';
  return error.code === '22023' ? 'closed' : 'error';
}

export async function submitFeedback(searchResultId: string, found: 0 | 1, reason: FeedbackReason | null) {
  const { error } = await supabase.rpc('submit_visit_feedback', {
    p_search_result_id: searchResultId,
    p_found: found,
    p_reason: reason,
  });
  return !error;
}
