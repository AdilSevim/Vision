import type { Session } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { isSupabaseConfigured, supabase } from '@/lib/supabase';

export type Role = 'customer' | 'merchant';

export type Profile = {
  id: string;
  role: Role;
  full_name: string | null;
};

type SignUpInput = { email: string; password: string; fullName: string; role: Role };

/** Error codes the UI maps to Turkish messages (see i18n auth.errors). */
export type AuthErrorCode =
  | 'invalidCredentials'
  | 'emailNotConfirmed'
  | 'alreadyRegistered'
  | 'network'
  | 'generic';

type AuthState = {
  ready: boolean;
  session: Session | null;
  profile: Profile | null;
  signIn: (email: string, password: string) => Promise<AuthErrorCode | null>;
  /** Resolves `needsConfirmation: true` when the project requires e-mail confirmation. */
  signUp: (input: SignUpInput) => Promise<{ error: AuthErrorCode | null; needsConfirmation: boolean }>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

function toCode(message: string | undefined): AuthErrorCode {
  const m = (message ?? '').toLowerCase();
  if (m.includes('invalid login')) return 'invalidCredentials';
  if (m.includes('not confirmed')) return 'emailNotConfirmed';
  if (m.includes('already registered') || m.includes('already been registered')) return 'alreadyRegistered';
  if (m.includes('fetch') || m.includes('network')) return 'network';
  return 'generic';
}

/**
 * Profile row is created by the `handle_new_user` trigger (supabase/migrations/0001).
 * Fall back to auth metadata so the app still routes correctly if the row lags behind.
 */
async function loadProfile(session: Session): Promise<Profile> {
  const { data } = await supabase
    .from('profiles')
    .select('id, role, full_name')
    .eq('id', session.user.id)
    .maybeSingle();
  if (data) return data as Profile;
  const meta = session.user.user_metadata ?? {};
  return {
    id: session.user.id,
    role: meta.role === 'merchant' ? 'merchant' : 'customer',
    full_name: typeof meta.full_name === 'string' ? meta.full_name : null,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(!isSupabaseConfigured);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let active = true;

    const apply = async (next: Session | null) => {
      const nextProfile = next ? await loadProfile(next) : null;
      if (!active) return;
      setSession(next);
      setProfile(nextProfile);
      setReady(true);
    };

    supabase.auth.getSession().then(({ data }) => apply(data.session)).catch(() => apply(null));

    const { data: sub } = supabase.auth.onAuthStateChange((event, next) => {
      // Token refreshes don't change who is signed in; avoid refetching the profile.
      if (event === 'TOKEN_REFRESHED') {
        setSession(next);
        return;
      }
      // Defer: calling Supabase inside this callback can deadlock the auth lock.
      setTimeout(() => apply(next), 0);
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      return error ? toCode(error.message) : null;
    } catch (e) {
      return toCode((e as Error).message);
    }
  }, []);

  const signUp = useCallback(async ({ email, password, fullName, role }: SignUpInput) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { data: { full_name: fullName.trim(), role } },
      });
      if (error) return { error: toCode(error.message), needsConfirmation: false };
      // Supabase returns a user with no identities when the e-mail is already taken.
      if (data.user && data.user.identities?.length === 0) {
        return { error: 'alreadyRegistered' as const, needsConfirmation: false };
      }
      return { error: null, needsConfirmation: !data.session };
    } catch (e) {
      return { error: toCode((e as Error).message), needsConfirmation: false };
    }
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const value = useMemo(
    () => ({ ready, session, profile, signIn, signUp, signOut }),
    [ready, session, profile, signIn, signUp, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
