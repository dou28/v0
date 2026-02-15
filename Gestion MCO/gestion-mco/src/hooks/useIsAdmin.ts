import { useState, useEffect } from "react";
import { supabase } from "@/utils/supabase/client";

export function useIsAdmin() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [userRole, setUserRole] = useState<string | null>(null);

  useEffect(() => {
    checkAdminStatus();
  }, []);

  const checkAdminStatus = async () => {
    try {
      console.log('🔍 useIsAdmin: Début vérification...');
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      
      if (userError) {
        console.error('❌ useIsAdmin: Erreur getUser:', userError);
        setIsAdmin(false);
        setUserRole(null);
        setIsLoading(false);
        return;
      }
      
      if (!user) {
        console.log('⚠️ useIsAdmin: Aucun utilisateur trouvé');
        setIsAdmin(false);
        setUserRole(null);
        setIsLoading(false);
        return;
      }

      console.log('✅ useIsAdmin: User trouvé:', user.id);

      // Vérifier le rôle dans user_profiles - Utiliser fetch directement pour éviter les erreurs 406
      const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBxZmF0ZGNyem12cWxvbG5teGtiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjczNzM2OTcsImV4cCI6MjA4Mjk0OTY5N30.IE2tKnJ9PJLXY60BuRL59uuMwyaesY2SQbE_2oGC2gg';
      const session = await supabase.auth.getSession();
      const token = session.data.session?.access_token || SUPABASE_ANON_KEY;
      
      try {
        const profileResponse = await fetch(
          `https://pqfatdcrzmvqlolnmxkb.supabase.co/rest/v1/user_profiles?select=role&id=eq.${encodeURIComponent(user.id)}`,
          {
            method: 'GET',
            headers: {
              'apikey': SUPABASE_ANON_KEY,
              'Authorization': `Bearer ${token}`,
              'Accept': 'application/json',
              'Content-Type': 'application/json'
            }
          }
        );
        
        if (!profileResponse.ok) {
          const errorText = await profileResponse.text();
          console.error("❌ useIsAdmin: Erreur fetch user_profiles:", profileResponse.status, errorText);
          setIsAdmin(false);
          setUserRole(null);
        } else {
          const profiles = await profileResponse.json();
          const profile = profiles && profiles.length > 0 ? profiles[0] : null;
          const role = profile?.role || "user";
          console.log('✅ useIsAdmin: Rôle trouvé:', role);
          setUserRole(role);
          const adminStatus = role === "admin" || role === "creator";
          console.log('✅ useIsAdmin: isAdmin =', adminStatus);
          setIsAdmin(adminStatus);
          setIsLoading(false);
        }
      } catch (fetchError: any) {
        console.error("❌ useIsAdmin: Erreur fetch:", fetchError);
        // Fallback vers Supabase JS si fetch échoue
        const { data: profile, error } = await supabase
          .from("user_profiles")
          .select("role")
          .eq("id", user.id)
          .single();

        if (error) {
          console.error("❌ useIsAdmin: Erreur vérification admin (fallback):", error);
          setIsAdmin(false);
          setUserRole(null);
          setIsLoading(false);
        } else {
          const role = profile?.role || "user";
          console.log('✅ useIsAdmin: Rôle trouvé (fallback):', role);
          setUserRole(role);
          const adminStatus = role === "admin" || role === "creator";
          console.log('✅ useIsAdmin: isAdmin =', adminStatus);
          setIsAdmin(adminStatus);
          setIsLoading(false);
        }
      }
    } catch (error) {
      console.error("❌ useIsAdmin: Erreur checkAdminStatus:", error);
      setIsAdmin(false);
      setUserRole(null);
      setIsLoading(false);
    }
  };

  return { isAdmin, isLoading, userRole, refetch: checkAdminStatus };
}
