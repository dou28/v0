import { useEffect, useState } from 'react';
import { supabase } from '@/utils/supabase/client';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { Shield, User, Building } from 'lucide-react';

/**
 * Composant de debug pour afficher les rôles de l'utilisateur
 * À utiliser temporairement pour vérifier que les rôles sont bien configurés
 */
export function RoleDebugger() {
  const [userRole, setUserRole] = useState<string | null>(null);
  const [orgRoles, setOrgRoles] = useState<any[]>([]);
  const [userEmail, setUserEmail] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRoles = async () => {
      try {
        // Récupérer l'utilisateur actuel
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        // Récupérer le profil
        const { data: profile } = await supabase
          .from('user_profiles')
          .select('*')
          .eq('id', user.id)
          .single();

        if (profile) {
          setUserEmail(profile.email || user.email || '');
          setUserRole(profile.role);
        }

        // Récupérer les rôles dans les organisations
        const { data: memberships } = await supabase
          .from('organization_members')
          .select(`
            role,
            organization_id,
            organizations (
              name,
              type
            )
          `)
          .eq('user_id', user.id);

        if (memberships) {
          setOrgRoles(memberships);
        }

      } catch (error) {
        console.error('Erreur récupération rôles:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchRoles();
  }, []);

  if (loading) {
    return <div className="p-4">Chargement...</div>;
  }

  const isAdmin = userRole === 'admin';
  const hasOrgAdmin = orgRoles.some(org => org.role === 'admin');

  return (
    <Card className="p-6 border-2 border-dashed border-yellow-500 bg-yellow-50 dark:bg-yellow-950/20">
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-yellow-600" />
          <h3 className="font-bold text-lg">🔍 Debug - Rôles utilisateur</h3>
        </div>

        {/* Email */}
        <div className="flex items-center gap-2">
          <User className="h-4 w-4" />
          <span className="text-sm font-mono">{userEmail}</span>
        </div>

        {/* Rôle global */}
        <div className="space-y-2">
          <p className="text-sm font-semibold">Rôle global :</p>
          <div className="flex items-center gap-2">
            <Badge variant={isAdmin ? "default" : "secondary"}>
              {userRole || 'NON DÉFINI'}
            </Badge>
            {isAdmin ? (
              <span className="text-green-600 font-bold">✅ ADMIN</span>
            ) : (
              <span className="text-red-600 font-bold">❌ PAS ADMIN</span>
            )}
          </div>
        </div>

        {/* Rôles dans les organisations */}
        <div className="space-y-2">
          <p className="text-sm font-semibold">Rôles dans les organisations :</p>
          {orgRoles.length === 0 ? (
            <p className="text-sm text-muted-foreground">Aucune organisation</p>
          ) : (
            <div className="space-y-2">
              {orgRoles.map((org, index) => (
                <div key={index} className="flex items-center gap-2 text-sm">
                  <Building className="h-4 w-4" />
                  <span className="font-medium">{org.organizations?.name || 'Organisation sans nom'}</span>
                  <Badge variant={org.role === 'admin' ? "default" : "secondary"}>
                    {org.role || 'NON DÉFINI'}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Résumé */}
        <div className="border-t pt-4 space-y-2">
          <p className="font-bold text-sm">📊 Résumé :</p>
          <ul className="text-sm space-y-1">
            <li>• Admin global : {isAdmin ? '✅ OUI' : '❌ NON'}</li>
            <li>• Admin dans organisation : {hasOrgAdmin ? '✅ OUI' : '❌ NON'}</li>
            <li>
              • Peut ajouter des champs personnalisés : {' '}
              {isAdmin || hasOrgAdmin ? (
                <span className="text-green-600 font-bold">✅ OUI</span>
              ) : (
                <span className="text-red-600 font-bold">❌ NON</span>
              )}
            </li>
          </ul>
        </div>

        {/* Conseil */}
        {!isAdmin && !hasOrgAdmin && (
          <div className="bg-red-100 dark:bg-red-950/20 border border-red-300 rounded p-3 text-sm">
            <p className="font-bold text-red-800 dark:text-red-200 mb-2">⚠️ Tu n'es pas admin !</p>
            <p className="text-red-700 dark:text-red-300">
              Exécute cette requête dans Supabase SQL Editor :
            </p>
            <pre className="bg-white/10 text-green-400 p-2 rounded mt-2 text-xs overflow-x-auto">
              UPDATE user_profiles SET role = 'admin'{'\n'}
              WHERE email = '{userEmail}';
            </pre>
          </div>
        )}
      </div>
    </Card>
  );
}
