import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
} from 'expo-audio';
import { File } from 'expo-file-system';
import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

import { supabase } from '@/lib/supabase';

// Voice input: record → `transcribe` Edge Function (Whisper) → text.
// Contract: ghost/inbox/codex.md C3. Input { audioBase64, mimeType }, output { text }.

export type VoiceState = 'idle' | 'recording' | 'working';
export type VoiceOutcome =
  | { kind: 'ok'; text: string }
  | { kind: 'denied' }
  | { kind: 'empty' }
  | { kind: 'pending' }
  | { kind: 'error' };

const MAX_MS = 15_000;
// HIGH_QUALITY is AAC/m4a on iOS and Android (LOW_QUALITY is AMR on Android, which Whisper rejects).
const PRESET = RecordingPresets.HIGH_QUALITY;

function mimeFor(uri: string): string {
  if (Platform.OS === 'web') return 'audio/webm';
  if (uri.endsWith('.wav')) return 'audio/wav';
  return 'audio/m4a';
}

async function readBase64(uri: string): Promise<string> {
  if (Platform.OS !== 'web') return new File(uri).base64();
  const blob = await (await fetch(uri)).blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result).split(',')[1] ?? '');
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export async function transcribe(audioBase64: string, mimeType: string): Promise<VoiceOutcome> {
  const { data, error } = await supabase.functions.invoke('transcribe', { body: { audioBase64, mimeType } });
  if (error) {
    const status = (error as { context?: { status?: number } }).context?.status;
    if (status === 404) return { kind: 'pending' };
    if (status === 422) return { kind: 'empty' };
    return { kind: 'error' };
  }
  const text = typeof data?.text === 'string' ? data.text.trim() : '';
  return text ? { kind: 'ok', text } : { kind: 'empty' };
}

/** Tap to start, tap again to stop. Stops itself after 15 s. */
export function useVoiceInput(onResult: (outcome: VoiceOutcome) => void) {
  const recorder = useAudioRecorder(PRESET);
  const [state, setState] = useState<VoiceState>('idle');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resultRef = useRef(onResult);
  useEffect(() => {
    resultRef.current = onResult;
  }, [onResult]);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const finish = async () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setState('working');
    let outcome: VoiceOutcome;
    try {
      await recorder.stop();
      const uri = recorder.uri;
      outcome = uri ? await transcribe(await readBase64(uri), mimeFor(uri)) : { kind: 'error' };
    } catch {
      outcome = { kind: 'error' };
    }
    setState('idle');
    resultRef.current(outcome);
  };

  const toggle = async () => {
    if (state === 'working') return;
    if (state === 'recording') return finish();
    try {
      const perm = await requestRecordingPermissionsAsync();
      if (!perm.granted) return resultRef.current({ kind: 'denied' });
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      setState('recording');
      timer.current = setTimeout(finish, MAX_MS);
    } catch {
      setState('idle');
      resultRef.current({ kind: 'error' });
    }
  };

  return { state, toggle };
}
