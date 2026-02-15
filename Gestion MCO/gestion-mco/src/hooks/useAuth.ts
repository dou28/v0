import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { User } from '@supabase/supabase-js';
import type { UserProfile } from '../lib/supabase';
import { projectId, publicAnonKey } from '../utils/supabase/info';
import { robustSignOut } from '../utils/auth';

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    // Vérifier la session actuelle
    const initAuth = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (error) {
          console.error('Error getting session:', error);
          if (mounted) {
            setUser(null);
            setUserProfile(null);
            setLoading(false);
          }
          return;
        }

        if (mounted) {
          setUser(session?.user ?? null);
          if (session?.user) {
            // Sauvegarder le token dans localStorage
            if (session.access_token) {
              localStorage.setItem('supabase_access_token', session.access_token);
              console.log('✅ Access token restored from session');
            }
            await fetchUserProfile(session.user.id);
          } else {
            setUserProfile(null);
            setLoading(false);
          }
        }
      } catch (error) {
        console.error('Error initializing auth:', error);
        if (mounted) {
          setUser(null);
          setUserProfile(null);
          setLoading(false);
        }
      }
    };

    initAuth();

    // Écouter les changements d'authentification
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('🔐 Auth state changed:', event, session?.user?.email);
      
      if (mounted) {
        if (event === 'SIGNED_IN' && session) {
          setUser(session.user);
          // Sauvegarder le token dans localStorage
          if (session.access_token) {
            localStorage.setItem('supabase_access_token', session.access_token);
            console.log('✅ Access token saved from auth state change');
          }
          await fetchUserProfile(session.user.id);
        } else if (event === 'SIGNED_OUT') {
          setUser(null);
          setUserProfile(null);
          // Supprimer le token
          localStorage.removeItem('supabase_access_token');
        } else if (event === 'TOKEN_REFRESHED' && session) {
          setUser(session.user);
          // Mettre à jour le token lors du refresh
          if (session.access_token) {
            localStorage.setItem('supabase_access_token', session.access_token);
            console.log('✅ Access token refreshed');
          }
        }
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const fetchUserProfile = async (userId: string) => {
    try {
      console.log('📥 Fetching user profile from KV store:', userId);
      
      // Récupérer le profil depuis le KV store via l'API
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-9031a145/users/${userId}`,
        {
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
          },
        }
      );

      if (!response.ok) {
        console.error('❌ Error fetching user profile:', response.statusText);
        
        // Si le profil n'existe pas, le créer
        if (response.status === 404) {
          console.log('⚠️ User profile not found, creating...');
          await createMissingProfile(userId);
          return;
        }
        
        setLoading(false);
        return;
      }

      const userData = await response.json();
      console.log('✅ User profile fetched:', userData);
      
      // Convertir en UserProfile
      const profile: UserProfile = {
        id: userData.id,
        name: userData.name,
        email: userData.email,
        role: userData.role || 'user',
        theme: userData.theme || 'system',
        is_online: userData.isOnline,
        last_seen: userData.lastSeen,
      };
      
      setUserProfile(profile);
      setLoading(false);
    } catch (error) {
      console.error('❌ Error fetching user profile:', error);
      setLoading(false);
    }
  };

  const createMissingProfile = async (userId: string) => {
    try {
      console.log('🆕 Creating user profile in KV store:', userId);
      
      // Récupérer les infos de l'utilisateur depuis Auth
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        console.error('❌ No user found');
        setLoading(false);
        return;
      }

      // Le profil sera automatiquement créé via le setup wizard
      // Ou on peut créer un profil basique ici
      const profile: UserProfile = {
        id: userId,
        name: user.user_metadata?.name || user.email || 'Utilisateur',
        email: user.email || '',
        role: user.user_metadata?.role || 'user',
        theme: 'system',
        is_online: true,
        last_seen: new Date().toISOString(),
      };
      
      console.log('✅ Profile created:', profile);
      setUserProfile(profile);
      setLoading(false);
    } catch (error) {
      console.error('❌ Error creating profile:', error);
      setLoading(false);
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      console.log('🔑 Signing in:', email);
      
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        console.error('❌ Sign in error:', error);
        return { data: null, error };
      }

      // Sauvegarder le token dans localStorage pour les requêtes API
      if (data.session?.access_token) {
        localStorage.setItem('supabase_access_token', data.session.access_token);
        console.log('✅ Access token saved to localStorage');
      }

      console.log('✅ Sign in successful');
      return { data, error: null };
    } catch (error) {
      console.error('❌ Sign in error:', error);
      return { data: null, error };
    }
  };

  const signUp = async (email: string, password: string, name: string) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            name,
          },
        },
      });

      if (error) {
        console.error('Sign up error:', error);
        return { data: null, error };
      }

      return { data, error: null };
    } catch (error) {
      console.error('Sign up error:', error);
      return { data: null, error };
    }
  };

  const signOut = async () => {
    try {
      console.log('🚪 Signing out');
      
      localStorage.removeItem('supabase_access_token');
      
      const { error } = await robustSignOut();

      if (error) {
        console.error('❌ Sign out error:', error);
        return { error };
      }

      console.log('✅ Sign out successful');
      return { error: null };
    } catch (error) {
      console.error('❌ Sign out error:', error);
      return { error };
    }
  };

  const updateProfile = async (updates: Partial<UserProfile>) => {
    if (!user) return { error: new Error('No user logged in') };

    try {
      console.log('🔄 Updating profile via API:', updates);
      
      // Mettre à jour via l'API
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-9031a145/users/${user.id}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${publicAnonKey}`,
          },
          body: JSON.stringify(updates),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Update failed');
      }

      const updatedUser = await response.json();
      
      // Convertir en UserProfile
      const updatedProfile: UserProfile = {
        id: updatedUser.id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
        theme: updatedUser.theme,
        is_online: updatedUser.isOnline,
        last_seen: updatedUser.lastSeen,
      };

      setUserProfile(updatedProfile);
      console.log('✅ Profile updated');
      return { data: updatedProfile, error: null };
    } catch (error) {
      console.error('❌ Update profile error:', error);
      return { data: null, error };
    }
  };

  return {
    user,
    userProfile,
    loading,
    signIn,
    signUp,
    signOut,
    updateProfile,
  };
}