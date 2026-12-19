import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { mapRole } from '../lib/roles';
import { supabase } from '../lib/supabase';
import type { Role } from '../types';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  admissionNumber?: string;
  classLevel?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<AuthUser>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function friendlyAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) return 'The email or password is incorrect.';
  if (lower.includes('email not confirmed')) return 'Please confirm your email address before signing in.';
  if (lower.includes('too many requests')) return 'Too many attempts. Please wait a moment and try again.';
  if (lower.includes('failed to fetch')) return 'Could not reach the authentication service. Check your connection.';
  return message;
}

function mapRowToAuthUser(
  data: Record<string, unknown>,
  fallbackEmail: string,
): AuthUser {
  return {
    id: String(data.id),
    email: String(data.email || fallbackEmail || ''),
    fullName: String(data.full_name || fallbackEmail || 'Member'),
    role: mapRole(data.role),
    admissionNumber: data.admission_number ? String(data.admission_number) : undefined,
    classLevel: data.class_level ? String(data.class_level) : undefined,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(
    async (authUser: { id: string; email?: string | null; user_metadata?: Record<string, unknown> }): Promise<AuthUser> => {
      if (!supabase) {
        throw new Error('Authentication service is not configured. Add FAZAD_SUPABASE_URL and FAZAD_SUPABASE_ANON_KEY.');
      }
      const { data, error } = await supabase
        .from('profiles')
        .select('id, email, full_name, role, admission_number, class_level')
        .eq('id', authUser.id)
        .maybeSingle();
      if (error) console.error('Profile lookup failed:', error.message);
      if (data) {
        return mapRowToAuthUser(data as Record<string, unknown>, authUser.email ?? '');
      }
      return {
        id: authUser.id,
        email: authUser.email ?? '',
        fullName: String(authUser.user_metadata?.full_name ?? authUser.email ?? 'Member'),
        role: 'editor',
      };
    },
    [],
  );

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    let active = true;
    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        if (!active) return;
        if (data.session?.user) {
          const profile = await loadProfile(data.session.user);
          if (active) setUser(profile);
        }
        if (active) setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'INITIAL_SESSION') return;
      if (session?.user) {
        void loadProfile(session.user).then((profile) => {
          if (active) setUser(profile);
        });
      } else {
        setUser(null);
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [loadProfile]);

  // Keep the active user's role, classLevel, and admissionNumber in sync in realtime.
  useEffect(() => {
    if (!supabase || !user?.id) return;
    const client = supabase;
    const userId = user.id;
    const fallbackEmail = user.email;
    const channel = client
      .channel(`profile-self-${userId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles', filter: `id=eq.${userId}` },
        (payload) => {
          if (payload.eventType === 'DELETE') {
            setUser(null);
            return;
          }
          if (payload.new && typeof payload.new === 'object') {
            setUser(mapRowToAuthUser(payload.new as Record<string, unknown>, fallbackEmail));
          }
        },
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }, [user?.id, user?.email]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      if (!supabase) {
        throw new Error('Authentication service is not configured. Check your Supabase environment settings.');
      }
      const cleanEmail = email.trim().toLowerCase();
      const { data, error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
      if (error) throw new Error(friendlyAuthError(error.message));
      if (data.user) {
        const profile = await loadProfile(data.user);
        setUser(profile);
        return profile;
      }
      throw new Error('Sign-in did not return a user profile.');
    },
    [loadProfile],
  );

  const signOut = useCallback(async () => {
    if (!supabase) {
      setUser(null);
      return;
    }
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(friendlyAuthError(error.message));
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, loading, signIn, signOut }),
    [user, loading, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider.');
  return context;
}
