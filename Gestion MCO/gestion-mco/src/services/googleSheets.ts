/**
 * ============================================================================
 * Service: Google Sheets
 * Description: Service pour créer et mettre à jour des Google Sheets par organisation
 * ============================================================================
 */

// Utiliser la même base URL que Google Drive, mais avec le chemin google-sheets
const GOOGLE_DRIVE_BASE_URL = import.meta.env.VITE_GOOGLE_DRIVE_UPLOAD_URL || '';
const GOOGLE_SHEETS_API_URL = import.meta.env.VITE_GOOGLE_SHEETS_API_URL || 
  (GOOGLE_DRIVE_BASE_URL ? GOOGLE_DRIVE_BASE_URL.replace('/google-drive-upload', '/google-sheets') : '');

export interface OrganizationSheet {
  id: string;
  organization_id: string;
  sheet_id: string;
  sheet_url: string;
  sheet_name: string;
  last_sync_at: string;
  created_at: string;
}

import type { Database } from "@/types/database.types";
import { logError } from "@/utils/secureLogger";

type VehicleRow = Database['public']['Tables']['vehicles']['Row'];
type DriverRow = Database['public']['Tables']['drivers']['Row'];
type ClientRow = Database['public']['Tables']['clients']['Row'];

export interface SheetData {
  vehicles: VehicleRow[];
  drivers: DriverRow[];
  credits: Array<Record<string, unknown>>;
  clients?: ClientRow[];
}

/**
 * Crée ou récupère un Google Sheets pour une organisation
 */
export async function getOrCreateOrganizationSheet(
  organizationId: string,
  organizationName: string
): Promise<OrganizationSheet> {
  if (!GOOGLE_SHEETS_API_URL) {
    throw new Error(
      "Google Sheets API URL not configured.\n\n" +
      "Please add one of these to your .env file:\n" +
      "- VITE_GOOGLE_DRIVE_UPLOAD_URL=https://YOUR_PROJECT.supabase.co/functions/v1/google-drive-upload\n" +
      "- OR VITE_GOOGLE_SHEETS_API_URL=https://YOUR_PROJECT.supabase.co/functions/v1/google-sheets\n\n" +
      "See SETUP-GOOGLE-SHEETS.md for detailed instructions."
    );
  }

  // Log sécurisé (pas de nom d'organisation dans les logs)

  try {
    // Essayer d'abord avec supabase.functions.invoke (gère mieux CORS)
    const { supabase } = await import("@/utils/supabase/client");
    
    // Vérifier qu'on a une session active
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      throw new Error('Session expirée. Veuillez vous reconnecter.');
    }
    
    // Récupérer le token OAuth Google de l'utilisateur s'il existe
    let userGoogleToken: string | null = null;
    try {
      const storageKey = `google_drive_token_${session.user.id}`;
      userGoogleToken = localStorage.getItem(storageKey);
      
      if (userGoogleToken) {
        console.log("🔑 Token OAuth Google trouvé dans localStorage");
        // Vérifier si le token est toujours valide
        try {
          const tokenCheck = await fetch(`https://www.googleapis.com/oauth2/v1/tokeninfo?access_token=${userGoogleToken}`);
          if (tokenCheck.ok) {
            const tokenInfo = await tokenCheck.json();
            console.log(`✅ Token OAuth Google valide pour: ${tokenInfo.email || 'N/A'}`);
          } else {
            // Token invalide, le supprimer
            console.warn("⚠️ Token OAuth Google invalide, suppression du cache");
            localStorage.removeItem(storageKey);
            userGoogleToken = null;
          }
        } catch (tokenError) {
          console.warn("⚠️ Impossible de vérifier le token Google:", tokenError);
          // On garde le token quand même, au cas où c'est juste un problème réseau
        }
      } else {
        console.log("ℹ️ Aucun token OAuth Google trouvé - utilisation du Service Account");
      }
    } catch (error) {
      console.warn("⚠️ Erreur lors de la récupération du token Google:", error);
      userGoogleToken = null;
    }
    
    const { data, error } = await supabase.functions.invoke('google-sheets', {
      body: {
        organizationId,
        organizationName,
        action: 'get-or-create',
        userGoogleToken: userGoogleToken || undefined, // Envoyer le token seulement s'il existe
      },
    });

    if (error) {
      // Si invoke échoue, essayer avec fetch direct comme fallback
      console.warn('supabase.functions.invoke failed, trying fetch direct:', error);
      const { supabaseUrl, publicAnonKey } = await import("@/utils/supabase/info");
      const functionUrl = `${supabaseUrl}/functions/v1/google-sheets`;
      
      const response = await fetch(functionUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${session.access_token}`,
          "apikey": publicAnonKey,
        },
        body: JSON.stringify({
          organizationId,
          organizationName,
          action: 'get-or-create',
          userGoogleToken: userGoogleToken || undefined, // Envoyer le token seulement s'il existe
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        let errorData;
        try {
          errorData = JSON.parse(errorText);
        } catch {
          errorData = { error: errorText };
        }
        
        // Message d'erreur plus détaillé
        let errorMessage = errorData.error || errorData.message || `HTTP ${response.status}: ${response.statusText}`;
        
        // Si c'est une erreur 500 avec "Object prototype", donner un message plus clair
        if (response.status === 500 && (errorMessage.includes("Object prototype") || errorMessage.includes("undefined"))) {
          throw new Error("Erreur de configuration Google API. Vérifiez que GOOGLE_DRIVE_CREDENTIALS est correctement configuré dans Supabase Edge Functions → Secrets.");
        }
        
        // Si c'est une erreur de quota et qu'on n'a pas de token utilisateur, ajouter une note
        if (errorMessage.includes("QUOTA DE STOCKAGE") && !userGoogleToken) {
          errorMessage += `\n\n💡 SOLUTION RAPIDE : Connectez-vous à Google Drive dans "Mon Compte" pour créer les Sheets dans votre Drive personnel et éviter les problèmes de quota.`;
        }
        
        throw new Error(errorMessage);
      }

      const result = await response.json();
      return result as OrganizationSheet;
    }

    if (!data) {
      throw new Error('Aucune donnée retournée par la fonction');
    }

    return data as OrganizationSheet;
  } catch (error) {
    await logError("Erreur création/récupération Google Sheet", error);
    throw error;
  }
}

/**
 * Met à jour le contenu d'un Google Sheets avec les données de l'organisation
 */
export async function updateOrganizationSheet(
  organizationId: string,
  data: SheetData
): Promise<void> {
  if (!GOOGLE_SHEETS_API_URL) {
    throw new Error("Google Sheets API URL not configured");
  }

  // Log sécurisé (pas d'ID organisation dans les logs)

  try {
    // Essayer d'abord avec supabase.functions.invoke (gère mieux CORS)
    const { supabase } = await import("@/utils/supabase/client");
    
    // Vérifier qu'on a une session active
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      throw new Error('Session expirée. Veuillez vous reconnecter.');
    }
    
    const { error } = await supabase.functions.invoke('google-sheets', {
      body: {
        organizationId,
        data,
        action: 'update',
      },
    });

    if (error) {
      // Si invoke échoue, essayer avec fetch direct comme fallback
      console.warn('supabase.functions.invoke failed, trying fetch direct:', error);
      const { supabaseUrl, publicAnonKey } = await import("@/utils/supabase/info");
      const functionUrl = `${supabaseUrl}/functions/v1/google-sheets`;
      
      const response = await fetch(functionUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${session.access_token}`,
          "apikey": publicAnonKey,
        },
        body: JSON.stringify({
          organizationId,
          data,
          action: 'update',
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        let errorData;
        try {
          errorData = JSON.parse(errorText);
        } catch {
          errorData = { error: errorText };
        }
        
        // Message d'erreur plus détaillé
        let errorMessage = errorData.error || errorData.message || `HTTP ${response.status}: ${response.statusText}`;
        
        // Si c'est une erreur 500 avec "Object prototype", donner un message plus clair
        if (response.status === 500 && (errorMessage.includes("Object prototype") || errorMessage.includes("undefined"))) {
          throw new Error("Erreur de configuration Google API. Vérifiez que GOOGLE_DRIVE_CREDENTIALS est correctement configuré dans Supabase Edge Functions → Secrets.");
        }
        
        // Si c'est une erreur de quota et qu'on n'a pas de token utilisateur, ajouter une note
        if (errorMessage.includes("QUOTA DE STOCKAGE") && !userGoogleToken) {
          errorMessage += `\n\n💡 SOLUTION RAPIDE : Connectez-vous à Google Drive dans "Mon Compte" pour créer les Sheets dans votre Drive personnel et éviter les problèmes de quota.`;
        }
        
        throw new Error(errorMessage);
      }
    }

  } catch (error) {
    await logError("Erreur mise à jour Google Sheet", error);
    throw error;
  }
}

/**
 * Récupère les informations d'un Sheets depuis Supabase
 */
export async function getOrganizationSheetFromDB(
  organizationId: string
): Promise<OrganizationSheet | null> {
  const { supabase } = await import("@/utils/supabase/client");
  
  try {
    const { data, error } = await supabase
      .from('organization_sheets')
      .select('*')
      .eq('organization_id', organizationId)
      .maybeSingle(); // Utiliser maybeSingle() au lieu de single() pour éviter l'erreur si aucun résultat

    if (error) {
      // Si la table n'existe pas encore, retourner null silencieusement
      if (error.code === 'PGRST116' || error.code === '42P01') {
        return null;
      }
      await logError("Erreur récupération sheet depuis DB", error);
      throw error;
    }

    return data as OrganizationSheet | null;
  } catch (error) {
    // Si c'est une erreur de table non trouvée, retourner null
    if (error && typeof error === 'object' && 'code' in error && (error.code === '42P01' || (error.message && typeof error.message === 'string' && error.message.includes('does not exist')))) {
      return null;
    }
    await logError("Erreur récupération sheet depuis DB", error);
    throw error;
  }
}

/**
 * Obtient le lien de téléchargement d'un Sheets (format Excel)
 */
export function getSheetDownloadLink(sheetId: string): string {
  return `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=xlsx`;
}

/**
 * Obtient le lien de vue d'un Sheets
 */
export function getSheetViewLink(sheetId: string): string {
  return `https://docs.google.com/spreadsheets/d/${sheetId}/edit`;
}

/**
 * Nettoie les anciens fichiers du Service Account pour libérer de l'espace
 */
export async function cleanupServiceAccountFiles(): Promise<{ deleted: number; kept: number; errors?: string[] }> {
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error("Supabase configuration missing");
  }

  try {
    const response = await fetch(`${supabaseUrl}/functions/v1/google-sheets`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${supabaseAnonKey}`,
      },
      body: JSON.stringify({
        action: "cleanup-files",
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      let errorData;
      try {
        errorData = JSON.parse(errorText);
      } catch {
        errorData = { error: errorText };
      }
      throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    await logError("Erreur nettoyage fichiers Service Account", error);
    throw error;
  }
}
