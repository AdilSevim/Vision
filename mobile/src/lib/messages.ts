import { supabase } from '@/lib/supabase';

// Customer <-> shop text messages. RPC contract: supabase/migrations/0013_messaging.sql.

export type Conversation = {
  conversation_id: string;
  title: string;
  last_body: string | null;
  last_at: string;
  last_mine: boolean | null;
  my_role: 'customer' | 'merchant';
  is_synthetic: boolean;
};

export type Message = { message_id: string; mine: boolean; body: string; created_at: string };

export type Loaded<T> = { kind: 'ok'; data: T } | { kind: 'pending' } | { kind: 'error' };

const isMissing = (code?: string) => code === 'PGRST202' || code === '42883';

export async function startConversation(businessId: string): Promise<{ kind: 'ok'; id: string } | { kind: 'closed' | 'pending' | 'error' }> {
  const { data, error } = await supabase.rpc('start_conversation', { p_business_id: businessId });
  if (error) return { kind: isMissing(error.code) ? 'pending' : error.code === '22023' ? 'closed' : 'error' };
  return { kind: 'ok', id: data as string };
}

export async function getConversations(): Promise<Loaded<Conversation[]>> {
  const { data, error } = await supabase.rpc('get_my_conversations');
  if (error) return isMissing(error.code) ? { kind: 'pending' } : { kind: 'error' };
  return { kind: 'ok', data: (data ?? []) as Conversation[] };
}

export async function getMessages(conversationId: string): Promise<Loaded<Message[]>> {
  const { data, error } = await supabase.rpc('get_conversation_messages', { p_conversation_id: conversationId });
  if (error) return isMissing(error.code) ? { kind: 'pending' } : { kind: 'error' };
  return { kind: 'ok', data: (data ?? []) as Message[] };
}

export async function sendMessage(conversationId: string, body: string): Promise<'ok' | 'limit' | 'error'> {
  const { error } = await supabase.rpc('send_message', { p_conversation_id: conversationId, p_body: body.trim() });
  if (!error) return 'ok';
  return error.code === '54000' ? 'limit' : 'error';
}

/** "14:20" today, "12.12" otherwise. */
export function shortTime(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  return d.toDateString() === now.toDateString()
    ? d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit' });
}
