import { useEffect, useState } from 'react';
import type { OrganizationWithRole, OrganizationType } from '../lib/supabase';
import { projectId } from '../utils/supabase/info';
import { authenticatedFetch, getValidAccessToken } from '../utils/auth';
import { supabase } from '../lib/supabase';

export function useOrganizations(userId: string | undefined, shouldWait: boolean = false) {
  const [organizations, setOrganizations] = useState<OrganizationWithRole[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchOrganizations = async () => {
    if (!userId) {
      console.log('⏭️ Skipping organizations fetch - no userId');
      setOrganizations([]);
      setLoading(false);
      return;
    }

    try {
      console.log('🔍 FETCH ORGANIZATIONS - START');
      console.log('🔍 User ID:', userId);
      
      const url = `https://${projectId}.supabase.co/functions/v1/make-server-9031a145/organizations/my-organizations`;
      
      console.log('🌐 Calling:', url);
      
      // Utiliser authenticatedFetch qui gère automatiquement le token et la vérification de session
      const response = await authenticatedFetch(url);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ Error fetching organizations:', response.status, errorText);
        
        // Si c'est une erreur 401, donner des instructions claires
        if (response.status === 401) {
          console.error('');
          console.error('╔══════════════════════════════════════════════════════════╗');
          console.error('║  🔒 ERREUR 401: AUTHENTIFICATION INVALIDE               ║');
          console.error('╟──────────────────────────────────────────────────────────╢');
          console.error('║  Votre session est invalide ou expirée.                ║');
          console.error('║                                                          ║');
          console.error('║  📋 Actions recommandées:                               ║');
          console.error('║  1. Tapez: checkSession()  pour voir votre session     ║');
          console.error('║  2. Tapez: checkToken()    pour voir votre token       ║');
          console.error('║  3. Tapez: forceRelogin()  pour vous reconnecter       ║');
          console.error('║                                                          ║');
          console.error('║  💡 Problème persistant?                                ║');
          console.error('║  Tapez: testAuthFetch()                                 ║');
          console.error('╚══════════════════════════════════════════════════════════╝');
          console.error('');
        }
        
        setOrganizations([]);
        return;
      }

      const data = await response.json();
      
      // Transformer les données du KV store au format attendu
      const orgsWithRole: OrganizationWithRole[] = (data.organizations || []).map((org: any) => ({
        id: org.id,
        name: org.name,
        type: org.type || 'entreprise',
        created_at: org.createdAt,
        updated_at: org.updatedAt || org.createdAt,
        created_by: userId,
        is_deleted: false,
        deleted_at: null,
        deleted_by: null,
        role: org.role || 'member',
      }));

      console.log(`✅ Loaded ${orgsWithRole.length} organization(s)`);
      setOrganizations(orgsWithRole);
    } catch (error) {
      console.error('❌ Error fetching organizations:', error);
      setOrganizations([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let mounted = true;

    // NE RIEN FAIRE si pas de userId
    if (!userId) {
      console.log('⏭️ useOrganizations: Skipping - no userId provided');
      setOrganizations([]);
      setLoading(false);
      return;
    }

    // Vérifier la session AVANT de continuer
    const checkSessionAndFetch = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        
        if (!session || !session.access_token) {
          console.log('⏭️ useOrganizations: Skipping - no active session');
          setOrganizations([]);
          setLoading(false);
          return;
        }
        
        // Session valide, on peut fetch
        if (mounted) {
          await fetchOrganizations();
        }
      } catch (error) {
        console.error('❌ Error checking session:', error);
        setOrganizations([]);
        setLoading(false);
      }
    };

    if (!shouldWait) {
      checkSessionAndFetch();
    }

    return () => {
      mounted = false;
    };
  }, [userId, shouldWait]);

  const createOrganization = async (name: string, type: OrganizationType) => {
    if (!userId) return { data: null, error: new Error('No user logged in') };

    try {
      const response = await authenticatedFetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-9031a145/organizations/create`,
        {
          method: 'POST',
          body: JSON.stringify({ name, type })
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        console.error('Error creating organization:', errorData);
        return { data: null, error: new Error(errorData.error || 'Failed to create organization') };
      }

      const result = await response.json();
      await fetchOrganizations();
      return { data: result.organization, error: null };
    } catch (error) {
      console.error('Error:', error);
      return { data: null, error };
    }
  };

  const updateOrganization = async (id: string, updates: { name?: string; type?: OrganizationType }) => {
    try {
      const response = await authenticatedFetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-9031a145/organizations/${id}`,
        {
          method: 'PUT',
          body: JSON.stringify(updates)
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        console.error('Error updating organization:', errorData);
        return { data: null, error: new Error(errorData.error || 'Failed to update organization') };
      }

      const result = await response.json();
      await fetchOrganizations();
      return { data: result.organization, error: null };
    } catch (error) {
      console.error('Error:', error);
      return { data: null, error };
    }
  };

  const deleteOrganization = async (id: string) => {
    if (!userId) return { data: null, error: new Error('No user logged in') };

    try {
      const response = await authenticatedFetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-9031a145/organizations/${id}`,
        {
          method: 'DELETE'
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        console.error('Error deleting organization:', errorData);
        return { data: null, error: new Error(errorData.error || 'Failed to delete organization') };
      }

      await fetchOrganizations();
      return { data: true, error: null };
    } catch (error) {
      console.error('Error:', error);
      return { data: null, error };
    }
  };

  const restoreOrganization = async (org: any) => {
    // Pour restaurer, on peut simplement recréer l'organisation
    return await createOrganization(org.name, org.type);
  };

  return {
    organizations,
    loading,
    createOrganization,
    updateOrganization,
    deleteOrganization,
    restoreOrganization,
    refresh: fetchOrganizations,
  };
}