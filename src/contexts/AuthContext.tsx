import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  isConfigured: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      console.log('[Auth] Supabase not configured, using local mode');
      setLoading(false);
      return;
    }

    const timeout = setTimeout(() => {
      if (loading) {
        console.warn('[Auth] Auth check timeout reached, forcing loading false');
        setLoading(false);
      }
    }, 5000); // 5 second safety timeout

    // Initial session check
    const checkSession = async () => {
      try {
        console.log('[Auth] Checking initial session...');
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (error) {
          console.error('[Auth] Session check error:', error);
        }

        if (session) {
          console.log('[Auth] Session found for:', session.user.email);
          // Ensure profile exists
          await ensureProfile(session.user);
        } else {
          console.log('[Auth] No session found');
        }

        setSession(session);
        setUser(session?.user ?? null);
      } catch (err) {
        console.error('[Auth] Fatal session check error:', err);
      } finally {
        setLoading(false);
        clearTimeout(timeout);
      }
    };

    checkSession();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('[Auth] Auth State Changed:', event, session?.user?.email);
      setSession(session);
      setUser(session?.user ?? null);
      
      if (session?.user) {
        await ensureProfile(session.user);
      }
      
      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
      clearTimeout(timeout);
    };
  }, []);

  const ensureProfile = async (user: User) => {
    try {
      console.log('[Auth] Ensuring profile for:', user.id);
      const { data, error } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', user.id)
        .single();

      if (error) {
        if (error.code === 'PGRST116') { // PGRST116 is code for "no rows found"
          console.log('[Auth] Profile missing, creating...');
          const { error: insertError } = await supabase
            .from('profiles')
            .insert([
              { 
                id: user.id, 
                email: user.email, 
                username: user.user_metadata?.full_name || user.email?.split('@')[0],
                full_name: user.user_metadata?.full_name || ''
              }
            ]);
          
          if (insertError) {
            console.error('[Auth] Error creating profile:', insertError);
          } else {
            console.log('[Auth] Profile created successfully');
          }
        } else if (error.code === '42P01') {
          console.warn('[Auth] Profiles table does not exist. Please run the SQL migration.');
        } else {
          console.error('[Auth] Error checking profile:', error);
        }
        return;
      }

      if (data) {
        console.log('[Auth] Profile verified');
      }
    } catch (err) {
      console.error('[Auth] Unexpected error in ensureProfile:', err);
    }
  };

  const signOut = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, isConfigured: isSupabaseConfigured, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
