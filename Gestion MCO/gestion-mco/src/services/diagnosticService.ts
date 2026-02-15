/**
 * Service de diagnostic
 * Centralise toutes les requêtes Supabase pour les tests et diagnostics
 * Règle 04-structure : Pas de requêtes SQL/Supabase dans les pages
 * Règle 700 : Typage strict (pas de `any`)
 * Règle 1300 : Logging sécurisé (pas de PII)
 */

import { supabase } from "@/utils/supabase/client";
import * as dataService from "./dataService";
import { logError } from "@/utils/secureLogger";

// ============================================================================
// TESTS DE CONNEXION
// ============================================================================

/**
 * Teste la connexion à Supabase
 */
export async function testSupabaseConnection() {
  try {
    const { data, error } = await supabase
      .from("organizations")
      .select("id")
      .limit(1);

    if (error) {
      return {
        success: false,
        error: error.message || "Impossible de se connecter"
      };
    }

    return {
      success: true,
      message: "Connexion réussie à la base de données"
    };
  } catch (error) {
    await logError("Erreur test connexion Supabase", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Erreur de connexion"
    };
  }
}

/**
 * Teste la session utilisateur
 */
export async function testUserSession() {
  try {
    const { data: { session }, error } = await supabase.auth.getSession();
    
    if (error || !session) {
      return {
        success: false,
        error: "Aucune session active"
      };
    }

    const roleResult = await dataService.getUserRole(session.user.id);
    const role = roleResult.data?.role || "user";
    const email = session.user.email || "Non disponible";

    return {
      success: true,
      email,
      role,
      userId: session.user.id
    };
  } catch (error) {
    await logError("Erreur test session utilisateur", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Session non disponible"
    };
  }
}

// ============================================================================
// TESTS RLS (Row Level Security)
// ============================================================================

/**
 * Teste la récursion RLS
 */
export async function testRLSRecursion() {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      return {
        success: false,
        error: "Non authentifié"
      };
    }

    const result = await dataService.checkOrganizationMember("");

    if (result.error) {
      if (result.error.code === "42P17" || result.error.message?.includes("infinite recursion")) {
        return {
          success: false,
          error: "RÉCURSION INFINIE DÉTECTÉE - Exécutez fix-all-linter-issues.sql",
          isRecursion: true
        };
      }
      return {
        success: false,
        error: result.error.message || "Erreur RLS"
      };
    }

    return {
      success: true,
      message: "RLS fonctionne correctement"
    };
  } catch (error) {
    await logError("Erreur test RLS récursion", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Erreur test RLS"
    };
  }
}

// ============================================================================
// TESTS DE TABLES
// ============================================================================

/**
 * Teste l'accès à une table
 */
export async function testTable(table: string) {
  return await dataService.testTableAccess(table);
}

/**
 * Teste l'insertion dans une table
 */
export async function testTableInsert(table: string, testData: Record<string, unknown>) {
  return await dataService.testTableInsert(table, testData);
}

/**
 * Teste la mise à jour d'une table
 */
export async function testTableUpdate(table: string, id: string, updateData: any) {
  return await dataService.testTableUpdate(table, id, updateData);
}

/**
 * Teste la suppression dans une table
 */
export async function testTableDelete(table: string, id: string) {
  return await dataService.testTableDelete(table, id);
}

// ============================================================================
// NETTOYAGE
// ============================================================================

/**
 * Nettoie les organisations de test
 * Règle 800 : Nettoyage automatique des données de test
 */
export async function cleanupTestOrganizations() {
  try {
    // Nettoyer les organisations TEST_PERMISSIONS_ et TEST_DIAGNOSTIC_
    const patterns = ["TEST_PERMISSIONS_%", "TEST_DIAGNOSTIC_%"];
    let totalCleaned = 0;
    
    for (const pattern of patterns) {
      const { data: testOrgs, error } = await dataService.getTestOrganizations(pattern);

      if (error) {
        await logError(`Erreur récupération organisations test (${pattern})`, error);
        continue;
      }

      if (!testOrgs || testOrgs.length === 0) {
        continue;
      }

      for (const org of testOrgs) {
        try {
          // Supprimer d'abord les membres de l'organisation
          const { error: membersError } = await supabase
            .from('organization_members')
            .delete()
            .eq('organization_id', org.id);
          
          if (membersError) {
            await logError(`Erreur suppression membres org ${org.id}`, membersError);
          }
          
          // Puis supprimer l'organisation
          const result = await dataService.deleteOrganization(org.id);
          if (!result.error) {
            totalCleaned++;
          } else {
            await logError(`Erreur suppression org ${org.id}`, result.error);
          }
        } catch (error) {
          await logError(`Erreur nettoyage org ${org.id}`, error);
        }
      }
    }

    return {
      success: true,
      message: `${totalCleaned} organisation(s) de test supprimée(s)`,
      cleaned: totalCleaned
    };
  } catch (error) {
    await logError("Erreur nettoyage organisations de test", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Erreur lors du nettoyage"
    };
  }
}

// ============================================================================
// TESTS DE PERMISSIONS
// ============================================================================

/**
 * Teste les permissions d'une organisation
 */
export async function testOrganizationPermissions(organizationId: string, userId: string) {
  try {
    // Test 1: Vérifier que l'organisation existe
    const orgResult = await dataService.getOrganization(organizationId);
    if (orgResult.error || !orgResult.data) {
      return {
        success: false,
        error: "Organisation introuvable"
      };
    }

    // Test 2: Vérifier que l'utilisateur est membre
    const memberResult = await dataService.getUserOrganizations(userId);
    if (memberResult.error) {
      return {
        success: false,
        error: "Erreur vérification membre"
      };
    }

    const isMember = memberResult.data?.some(
      (m) => m.organization_id === organizationId
    );

    return {
      success: isMember,
      isMember,
      organizationName: orgResult.data.name
    };
  } catch (error) {
    await logError("Erreur test permissions organisation", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Erreur test permissions"
    };
  }
}

// ============================================================================
// TESTS DE DONNÉES
// ============================================================================

/**
 * Teste la création d'une note
 */
export async function testNoteCreation(organizationId: string, userId: string) {
  try {
    const testNote = {
      title: "Test Diagnostic",
      description: "Note créée automatiquement par le diagnostic",
      completed: false,
      priority: "low",
      createdBy: userId,
      organization_id: organizationId
    };

    const result = await dataService.createTestNote(testNote);

    if (result.error) {
      return {
        success: false,
        error: result.error.message || "Erreur création note"
      };
    }

    // Nettoyer la note de test
    if (result.data?.id) {
      await dataService.deleteNote(result.data.id);
    }

    return {
      success: true,
      message: "Note créée et supprimée avec succès",
      noteId: result.data?.id
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Erreur test note"
    };
  }
}

/**
 * Teste la création d'une organisation
 */
export async function testOrganizationCreation(userId: string) {
  try {
    const testOrg = {
      name: `TEST_PERMISSIONS_${Date.now()}`,
      type: "fleet",
      created_by: userId,
      status: "active",
      is_deleted: false
    };

    const result = await dataService.createOrganization(testOrg);

    if (result.error) {
      return {
        success: false,
        error: result.error.message || "Erreur création organisation"
      };
    }

    // Nettoyer l'organisation de test
    if (result.data?.id) {
      await dataService.deleteOrganization(result.data.id);
    }

    return {
      success: true,
      message: "Organisation créée et supprimée avec succès",
      orgId: result.data?.id
    };
  } catch (error) {
    await logError("Erreur test création organisation", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Erreur test organisation"
    };
  }
}
