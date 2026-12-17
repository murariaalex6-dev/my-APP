import type { Session, User } from '@supabase/supabase-js';
import { assertSupabaseConfigured, isSupabaseConfigured, supabase } from './supabase';

/**
 * Strictly verify administrator role using trusted app_metadata claim only.
 * Never trust user_metadata for authorization.
 */
export function isAdminUser(user: User | null | undefined): boolean {
  if (!user) return false;
  return user.app_metadata?.role === 'admin';
}

export async function getCurrentSession(): Promise<Session | null> {
  if (!isSupabaseConfigured) return null;
  const { data, error } = await supabase.auth.getSession();
  if (error) throw new Error(error.message);
  return data.session;
}

export async function signInAdmin(email: string, password: string): Promise<Session> {
  assertSupabaseConfigured();
  const cleanEmail = email.trim();
  if (!cleanEmail || !password) {
    throw new Error('Please enter both your email address and password.');
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: cleanEmail,
    password,
  });

  if (error) {
    throw new Error(error.message || 'Sign-in failed. Please check your credentials.');
  }

  if (!data.session || !isAdminUser(data.session.user)) {
    // Sign out immediately if user lacks trusted app_metadata.role === 'admin'
    await supabase.auth.signOut();
    throw new Error(
      'This account does not have administrator privileges. Contact the studio administrator.'
    );
  }

  return data.session;
}

export async function signOutAdmin(): Promise<void> {
  if (!isSupabaseConfigured) return;
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(error.message);
}

export function subscribeToAuthChanges(
  callback: (session: Session | null) => void
): () => void {
  if (!isSupabaseConfigured) {
    return () => {};
  }
  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((_event, session) => {
    callback(session);
  });
  return () => subscription.unsubscribe();
}
