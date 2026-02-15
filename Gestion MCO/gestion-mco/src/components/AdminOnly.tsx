import { ReactNode, useEffect, useState } from "react";
import { supabase } from "@/utils/supabase/client";

interface AdminOnlyProps {
  children: ReactNode;
  fallback?: ReactNode;
}

export function AdminOnly({ children, fallback = null }: AdminOnlyProps) {
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAdminStatus();
  }, []);

  const checkAdminStatus = async () => {
    try {
      // Récupérer l'utilisateur actuel
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        setIsAdmin(false);
        setLoading(false);
        return;
      }

      // Vérifier le rôle dans user_profiles
      const { data: profile, error } = await supabase
        .from('user_profiles')
        .select('role')
        .eq('id', user.id)
        .single();

      if (error) {
        console.error('❌ Erreur vérification admin:', error);
        setIsAdmin(false);
      } else {
        setIsAdmin(profile?.role === 'admin' || profile?.role === 'creator');
      }
    } catch (error) {
      console.error('❌ Erreur checkAdminStatus:', error);
      setIsAdmin(false);
    } finally {
      setLoading(false);
    }
  };

  // Pendant le chargement, ne rien afficher
  if (loading) {
    return null;
  }

  // Si pas admin, retourner le fallback (ou null)
  if (!isAdmin) {
    return <>{fallback}</>;
  }

  // Si admin, afficher les enfants
  return <>{children}</>;
}
