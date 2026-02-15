import { supabase } from "./client";

// ================================
// USER SETTINGS
// ================================

export interface UserSettings {
  id?: string;
  user_id: string;
  theme: "light" | "dark" | "system";
  language: "fr" | "en" | "es";
  email_notifications: boolean;
  push_notifications: boolean;
  weekly_report: boolean;
  monthly_report: boolean;
  created_at?: string;
  updated_at?: string;
}

/**
 * Récupérer les paramètres de l'utilisateur connecté
 */
export async function getUserSettings(userId: string): Promise<UserSettings | null> {
  try {
    const { data, error } = await supabase
      .from("user_settings")
      .select("*")
      .eq("user_id", userId)
      .single();

    if (error) {
      // Si pas de paramètres, créer des valeurs par défaut
      if (error.code === "PGRST116") {
        console.log("📝 Création des paramètres par défaut");
        return await createDefaultUserSettings(userId);
      }
      throw error;
    }

    console.log("✅ Paramètres chargés:", data);
    return data;
  } catch (error) {
    console.error("❌ Erreur chargement paramètres:", error);
    return null;
  }
}

/**
 * Créer les paramètres par défaut
 */
export async function createDefaultUserSettings(userId: string): Promise<UserSettings | null> {
  try {
    const defaultSettings: Omit<UserSettings, "id" | "created_at" | "updated_at"> = {
      user_id: userId,
      theme: "system",
      language: "fr",
      email_notifications: true,
      push_notifications: false,
      weekly_report: true,
      monthly_report: true,
    };

    const { data, error } = await supabase
      .from("user_settings")
      .insert(defaultSettings)
      .select()
      .single();

    if (error) throw error;

    console.log("✅ Paramètres créés:", data);
    return data;
  } catch (error) {
    console.error("❌ Erreur création paramètres:", error);
    return null;
  }
}

/**
 * Sauvegarder les paramètres utilisateur
 */
export async function saveUserSettings(
  userId: string,
  settings: Partial<UserSettings>
): Promise<boolean> {
  try {
    const { error } = await supabase
      .from("user_settings")
      .upsert(
        {
          user_id: userId,
          ...settings,
        },
        {
          onConflict: "user_id",
        }
      );

    if (error) throw error;

    console.log("💾 Paramètres sauvegardés:", settings);
    return true;
  } catch (error) {
    console.error("❌ Erreur sauvegarde paramètres:", error);
    return false;
  }
}

// ================================
// ACTIVITY LOG
// ================================

export interface ActivityLog {
  id: string;
  user_id: string;
  user_name: string;
  action: string;
  target: string | null;
  type: "create" | "update" | "delete";
  organization_id: string | null;
  created_at: string;
}

/**
 * Récupérer l'historique des activités
 */
export async function getActivityLog(
  organizationId: string,
  limit: number = 50
): Promise<ActivityLog[]> {
  try {
    const { data, error } = await supabase
      .from("activity_log")
      .select("*")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) throw error;

    console.log(`✅ ${data.length} activités chargées`);
    return data || [];
  } catch (error) {
    console.error("❌ Erreur chargement activités:", error);
    return [];
  }
}

/**
 * Logger une activité
 */
export async function logActivity(
  action: string,
  target: string | null,
  type: "create" | "update" | "delete",
  organizationId: string | null = null
): Promise<boolean> {
  try {
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) throw new Error("User not authenticated");

    const { data: profile } = await supabase
      .from("user_profiles")
      .select("name")
      .eq("id", userData.user.id)
      .single();

    const { error } = await supabase.from("activity_log").insert({
      user_id: userData.user.id,
      user_name: profile?.name || "Utilisateur",
      action,
      target,
      type,
      organization_id: organizationId,
    });

    if (error) throw error;

    console.log(`📝 Activité loggée: ${action}`);
    return true;
  } catch (error) {
    console.error("❌ Erreur log activité:", error);
    return false;
  }
}

// ================================
// USER PERMISSIONS
// ================================

export interface UserPermission {
  id: string;
  user_id: string;
  module: string;
  permissions: string[];
  granted_by: string | null;
  granted_at: string;
}

/**
 * Récupérer toutes les permissions de tous les utilisateurs
 */
export async function getAllUserPermissions() {
  try {
    const { data, error } = await supabase
      .from("user_permissions")
      .select(`
        *,
        user_profiles (
          name,
          email
        )
      `)
      .order("created_at", { ascending: false });

    if (error) throw error;

    console.log(`✅ ${data?.length || 0} permissions chargées`);
    return data || [];
  } catch (error) {
    console.error("❌ Erreur chargement permissions:", error);
    return [];
  }
}

/**
 * Révoquer une permission spécifique
 */
export async function revokeUserPermission(
  permissionId: string,
  resource: string
): Promise<boolean> {
  try {
    const { error } = await supabase
      .from("user_permissions")
      .delete()
      .eq("id", permissionId);

    if (error) throw error;

    console.log(`✅ Permission révoquée: ${permissionId}`);
    await logActivity(
      "Révocation de permission",
      resource,
      "delete"
    );
    return true;
  } catch (error) {
    console.error("❌ Erreur révocation permission:", error);
    return false;
  }
}

/**
 * Récupérer les permissions d'un utilisateur
 */
export async function getUserPermissions(userId: string): Promise<UserPermission[]> {
  try {
    const { data, error } = await supabase
      .from("user_permissions")
      .select("*")
      .eq("user_id", userId);

    if (error) throw error;

    console.log(`✅ ${data.length} permissions chargées`);
    return data || [];
  } catch (error) {
    console.error("❌ Erreur chargement permissions:", error);
    return [];
  }
}

/**
 * Mettre à jour les permissions d'un utilisateur
 */
export async function updateUserPermissions(
  userId: string,
  module: string,
  permissions: string[]
): Promise<boolean> {
  try {
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) throw new Error("User not authenticated");

    const { error } = await supabase.from("user_permissions").upsert(
      {
        user_id: userId,
        module,
        permissions,
        granted_by: userData.user.id,
      },
      {
        onConflict: "user_id,module",
      }
    );

    if (error) throw error;

    console.log(`✅ Permissions mises à jour pour ${module}`);
    return true;
  } catch (error) {
    console.error("❌ Erreur mise à jour permissions:", error);
    return false;
  }
}

/**
 * Supprimer les permissions d'un utilisateur
 */
export async function revokeUserPermissions(
  userId: string,
  module: string
): Promise<boolean> {
  try {
    const { error } = await supabase
      .from("user_permissions")
      .delete()
      .eq("user_id", userId)
      .eq("module", module);

    if (error) throw error;

    console.log(`✅ Permissions révoquées pour ${module}`);
    await logActivity(
      "Révocation de permissions",
      `${module} pour utilisateur ${userId}`,
      "delete"
    );
    return true;
  } catch (error) {
    console.error("❌ Erreur révocation permissions:", error);
    return false;
  }
}

// ================================
// USER PROFILES
// ================================

/**
 * Récupérer tous les profils utilisateurs
 */
export async function getAllUserProfiles() {
  try {
    const { data, error } = await supabase
      .from("user_profiles")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;

    console.log(`✅ ${data.length} profils chargés`);
    return data || [];
  } catch (error) {
    console.error("❌ Erreur chargement profils:", error);
    return [];
  }
}

/**
 * Mettre à jour un profil utilisateur
 */
export async function updateUserProfile(
  userId: string,
  updates: Partial<{ name: string; email: string; role: string }>
) {
  try {
    const { error } = await supabase
      .from("user_profiles")
      .update(updates)
      .eq("id", userId);

    if (error) throw error;

    console.log(`✅ Profil mis à jour:`, updates);
    await logActivity("Modification utilisateur", updates.name || userId, "update");
    return true;
  } catch (error) {
    console.error("❌ Erreur mise à jour profil:", error);
    return false;
  }
}

/**
 * Supprimer un profil utilisateur
 */
export async function deleteUserProfile(userId: string, userName: string) {
  try {
    console.log(`🗑️ Suppression complète de l'utilisateur: ${userId}`);
    
    // Utiliser la fonction SQL qui supprime TOUT (auth + profile + memberships)
    const { data, error } = await supabase.rpc('delete_user_completely', {
      target_user_id: userId
    });

    if (error) {
      console.error("❌ Erreur RPC:", error);
      throw error;
    }

    // Vérifier le résultat de la fonction
    if (data && !data.success) {
      console.error("❌ Erreur fonction:", data.error);
      throw new Error(data.error);
    }

    console.log(`✅ Utilisateur complètement supprimé (auth + profil + memberships): ${userId}`);
    await logActivity("Suppression utilisateur", userName, "delete");
    return true;
  } catch (error) {
    console.error("❌ Erreur suppression complète:", error);
    return false;
  }
}
