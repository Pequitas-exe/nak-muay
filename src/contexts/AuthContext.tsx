import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { env } from '@/lib/env';
import { supabase } from '@/lib/supabase';
import type { MemberRole, Organization, OrganizationMember, Profile } from '@/types/domain';

export type AccessStatus =
  | 'unconfigured'
  | 'loading'
  | 'unauthenticated'
  | 'unauthorized_member'
  | 'authorized';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  organization: Organization | null;
  membership: OrganizationMember | null;
  role: MemberRole | null;
  accessStatus: AccessStatus;
  authError: string | null;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<{ error: string | null }>;
  updatePassword: (newPassword: string) => Promise<{ error: string | null }>;
  refreshSessionContext: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function mapAuthErrorMessage(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'Correo o contraseña incorrectos.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Tu correo aún no ha sido confirmado en Supabase Auth.';
  }
  if (lower.includes('too many requests')) {
    return 'Demasiados intentos. Espera unos minutos e intenta nuevamente.';
  }
  return message;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [membership, setMembership] = useState<OrganizationMember | null>(null);
  const [accessStatus, setAccessStatus] = useState<AccessStatus>(
    env.isSupabaseConfigured ? 'loading' : 'unconfigured',
  );
  const [authError, setAuthError] = useState<string | null>(null);

  const clearTenantState = useCallback(() => {
    setProfile(null);
    setOrganization(null);
    setMembership(null);
  }, []);

  const loadTenantContext = useCallback(
    async (activeSession: Session | null) => {
      if (!env.isSupabaseConfigured || !supabase) {
        clearTenantState();
        setAccessStatus('unconfigured');
        return;
      }

      if (!activeSession?.user) {
        clearTenantState();
        setAccessStatus('unauthenticated');
        return;
      }

      setAuthError(null);

      try {
        const userId = activeSession.user.id;

        const [profileResult, membersResult] = await Promise.all([
          supabase
            .from('profiles')
            .select('*')
            .eq('id', userId)
            .maybeSingle(),
          supabase
            .from('organization_members')
            .select('*')
            .eq('user_id', userId)
            .eq('is_active', true)
            .order('created_at', { ascending: true }),
        ]);

        if (profileResult.error) {
          throw profileResult.error;
        }
        if (membersResult.error) {
          throw membersResult.error;
        }

        const loadedProfile = profileResult.data;
        const activeMemberships = membersResult.data ?? [];

        if (activeMemberships.length === 0) {
          setProfile(loadedProfile);
          setOrganization(null);
          setMembership(null);
          setAccessStatus('unauthorized_member');
          return;
        }

        const preferredOrgId = loadedProfile?.default_organization_id;
        const selectedMembership =
          activeMemberships.find((m) => m.organization_id === preferredOrgId) ??
          activeMemberships[0];

        const { data: orgData, error: orgError } = await supabase
          .from('organizations')
          .select('*')
          .eq('id', selectedMembership.organization_id)
          .single();

        if (orgError) {
          throw orgError;
        }

        setProfile(loadedProfile);
        setMembership(selectedMembership);
        setOrganization(orgData);
        setAccessStatus('authorized');
      } catch (error) {
        clearTenantState();
        setAuthError(
          error instanceof Error
            ? error.message
            : 'No se pudo cargar la información de la academia.',
        );
        setAccessStatus('unauthorized_member');
      }
    },
    [clearTenantState],
  );

  const refreshSessionContext = useCallback(async () => {
    if (!supabase) return;
    setAccessStatus('loading');
    const { data, error } = await supabase.auth.getSession();
    if (error) {
      setSession(null);
      clearTenantState();
      setAuthError(error.message);
      setAccessStatus('unauthenticated');
      return;
    }
    setSession(data.session);
    await loadTenantContext(data.session);
  }, [clearTenantState, loadTenantContext]);

  useEffect(() => {
    if (!env.isSupabaseConfigured || !supabase) {
      setAccessStatus('unconfigured');
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;
      if (error) {
        setSession(null);
        clearTenantState();
        setAuthError(error.message);
        setAccessStatus('unauthenticated');
        return;
      }
      setSession(data.session);
      void loadTenantContext(data.session);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      void loadTenantContext(nextSession);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [clearTenantState, loadTenantContext]);

  const signIn = useCallback(
    async (email: string, password: string): Promise<{ error: string | null }> => {
      if (!supabase) {
        return { error: 'Supabase no está configurado en las variables de entorno.' };
      }

      setAuthError(null);
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        return { error: mapAuthErrorMessage(error.message) };
      }

      setSession(data.session);
      await loadTenantContext(data.session);
      return { error: null };
    },
    [loadTenantContext],
  );

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setSession(null);
    clearTenantState();
    setAuthError(null);
    setAccessStatus('unauthenticated');
  }, [clearTenantState]);

  const requestPasswordReset = useCallback(
    async (email: string): Promise<{ error: string | null }> => {
      if (!supabase) {
        return { error: 'Supabase no está configurado en las variables de entorno.' };
      }

      const redirectTo = `${window.location.origin}/restablecer-contrasena`;
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo,
      });

      if (error) {
        return { error: mapAuthErrorMessage(error.message) };
      }

      return { error: null };
    },
    [],
  );

  const updatePassword = useCallback(
    async (newPassword: string): Promise<{ error: string | null }> => {
      if (!supabase) {
        return { error: 'Supabase no está configurado en las variables de entorno.' };
      }

      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) {
        return { error: mapAuthErrorMessage(error.message) };
      }

      return { error: null };
    },
    [],
  );

  const value: AuthContextValue = {
    session,
    user: session?.user ?? null,
    profile,
    organization,
    membership,
    role: membership?.role ?? null,
    accessStatus,
    authError,
    signIn,
    signOut,
    requestPasswordReset,
    updatePassword,
    refreshSessionContext,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe utilizarse dentro de AuthProvider');
  }
  return ctx;
}
