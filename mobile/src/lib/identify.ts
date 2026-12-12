import * as ImagePicker from 'expo-image-picker';

import { supabase } from '@/lib/supabase';

// Vision Scan / photo search, client side. Edge Function contract: ghost/inbox/codex.md C2.

export type IdentifiedProduct = {
  name: string;
  category: string | null;
  brand: string | null;
  model: string | null;
  specifications: Record<string, string>;
  aliases: string[];
  alternatives: string[];
  /** Recognition confidence. Separate from stock availability (spec §5). */
  confidence: number | null;
};

export type Identification = {
  products: IdentifiedProduct[];
  clarification: string | null;
  source: 'model' | 'rules';
};

export type IdentifyOutcome =
  | { kind: 'ok'; result: Identification }
  | { kind: 'pending' }
  | { kind: 'too_large' }
  | { kind: 'error' };

export type Photo = { uri: string; base64: string; mimeType: string };

const MAX_BYTES = 4 * 1024 * 1024;

/** Camera first; `fromLibrary` opens the gallery. Resolves null if cancelled or denied. */
export async function pickPhoto(fromLibrary = false): Promise<Photo | null> {
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.5, base64: true };
  let res: ImagePicker.ImagePickerResult;
  if (fromLibrary) {
    res = await ImagePicker.launchImageLibraryAsync(options);
  } else {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return null;
    res = await ImagePicker.launchCameraAsync(options);
  }
  const asset = res.canceled ? null : res.assets[0];
  if (!asset?.base64) return null;
  return { uri: asset.uri, base64: asset.base64, mimeType: asset.mimeType ?? 'image/jpeg' };
}

export async function identifyProduct(input: {
  mode: 'search' | 'scan';
  photo?: Photo;
  query?: string;
}): Promise<IdentifyOutcome> {
  if (input.photo && (input.photo.base64.length * 3) / 4 > MAX_BYTES) return { kind: 'too_large' };
  const { data, error } = await supabase.functions.invoke('identify-product', {
    body: {
      mode: input.mode,
      query: input.query,
      imageBase64: input.photo?.base64,
      mimeType: input.photo?.mimeType,
    },
  });
  if (error) {
    const status = (error as { context?: { status?: number } }).context?.status;
    return status === 404 ? { kind: 'pending' } : { kind: 'error' };
  }
  const result = data as Identification | null;
  if (!result || !Array.isArray(result.products)) return { kind: 'error' };
  return { kind: 'ok', result };
}

/** Words, not percentages: a score is not a probability. */
export function confidenceLabel(c: number | null): 'high' | 'medium' | 'low' | 'unknown' {
  if (c == null) return 'unknown';
  if (c >= 0.8) return 'high';
  if (c >= 0.5) return 'medium';
  return 'low';
}

export type Offer = { quantity: number | null; unitPrice: number | null };

/** "dört tane yüz seksen lira" → { quantity: 4, unitPrice: 180 }. Null where unsure; never guessed. */
export async function extractOffer(text: string): Promise<Offer> {
  const { data, error } = await supabase.functions.invoke('extract-offer', { body: { text } });
  if (error || !data) return { quantity: null, unitPrice: null };
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null);
  return { quantity: num(data.quantity), unitPrice: num(data.unitPrice) };
}
