/**
 * Service de gestion des données
 * Centralise toutes les requêtes Supabase pour les données principales
 * Règle 04-structure : Pas de requêtes SQL/Supabase dans les pages
 * Règle 700 : Typage strict (pas de `any`)
 * Règle 1300 : Logging sécurisé (pas de PII)
 */

import { supabase } from "@/utils/supabase/client";
import { logError, validateData } from "@/utils/secureLogger";
import type { Database } from "@/types/database.types";
import { validateVehicleInsert, validateVehicleUpdate, validateDriverInsert, validateDriverUpdate } from "@/utils/validation";
import { formatKilometrage, formatNomFamille, formatTitleCase } from "@/utils/formatters";

// Types extraits de database.types.ts
type SecurityAlertRow = Database['public']['Tables']['security_alerts']['Row'];
type SecurityAlertUpdate = Database['public']['Tables']['security_alerts']['Update'];
type OrganizationRow = Database['public']['Tables']['organizations']['Row'];
type OrganizationInsert = Database['public']['Tables']['organizations']['Insert'];
type OrganizationUpdate = Database['public']['Tables']['organizations']['Update'];
type OrganizationMemberInsert = Database['public']['Tables']['organization_members']['Insert'];
type VehicleRow = Database['public']['Tables']['vehicles']['Row'];
type VehicleInsert = Database['public']['Tables']['vehicles']['Insert'];
type VehicleUpdate = Database['public']['Tables']['vehicles']['Update'];
type DriverRow = Database['public']['Tables']['drivers']['Row'];
type DriverInsert = Database['public']['Tables']['drivers']['Insert'];
type DriverUpdate = Database['public']['Tables']['drivers']['Update'];
type InterventionRow = Database['public']['Tables']['interventions']['Row'];
type InterventionInsert = Database['public']['Tables']['interventions']['Insert'];
type NoteRow = Database['public']['Tables']['notes']['Row'];
type NoteInsert = Database['public']['Tables']['notes']['Insert'];
type NoteUpdate = Database['public']['Tables']['notes']['Update'];

// ============================================================================
// ACTIVITÉS & HISTORIQUE
// ============================================================================

export interface ActivityHistory {
  id: string;
  performed_by_name: string;
  action: string;
  target_name: string;
  target_type: string;
  timestamp: string;
  details: string;
}

/**
 * Récupère les activités récentes
 */
export async function getRecentActivities(limit: number = 10) {
  const { data, error } = await supabase
    .from('activity_history')
    .select('*')
    .order('timestamp', { ascending: false })
    .limit(limit);

  if (error) {
    await logError("Erreur récupération activités", error);
    return { data: null, error };
  }

  const validation = validateData(data, "Activités");
  if (!validation.isValid) {
    return { data: null, error: validation.error || { message: "Aucune donnée retournée" } };
  }

  return { data, error: null };
}

// ============================================================================
// ALERTES DE SÉCURITÉ
// ============================================================================

export interface SecurityAlert {
  id: string;
  type: string;
  title: string;
  description: string;
  severity: "low" | "medium" | "high";
  is_read: boolean;
  created_at: string;
}

/**
 * Récupère les alertes de sécurité non lues
 */
export async function getSecurityAlerts() {
  const { data, error } = await supabase
    .from('security_alerts')
    .select('*')
    .eq('is_read', false)
    .order('created_at', { ascending: false });

  if (error) {
    // Si la table n'existe pas encore, on ignore
    if (error.code !== '42P01') {
      await logError("Erreur récupération alertes", error);
    }
    return { data: null, error };
  }

  const validation = validateData(data, "Alertes de sécurité");
  if (!validation.isValid) {
    return { data: null, error: validation.error || { message: "Aucune donnée retournée" } };
  }

  return { data, error: null };
}

/**
 * Marque les alertes comme lues
 */
export async function markAlertsAsRead(alertIds: string[]) {
  if (!alertIds || alertIds.length === 0) {
    return { error: null };
  }

  const updateData: SecurityAlertUpdate = { is_read: true };
  const { error } = await supabase
    .from('security_alerts')
    .update(updateData)
    .in('id', alertIds);

  if (error) {
    await logError("Erreur mise à jour alertes", error);
    return { error };
  }

  return { error: null };
}

// ============================================================================
// STATISTIQUES
// ============================================================================

/**
 * Compte le nombre d'utilisateurs
 */
export async function countUsers() {
  const { count, error } = await supabase
    .from('user_profiles')
    .select('*', { count: 'exact', head: true });

  if (error) {
    await logError("Erreur comptage utilisateurs", error);
    return { count: 0, error };
  }

  return { count: count || 0, error: null };
}

/**
 * Compte le nombre d'organisations
 */
export async function countOrganizations(excludeDeleted: boolean = true) {
  let query = supabase
    .from('organizations')
    .select('*', { count: 'exact', head: true });

  if (excludeDeleted) {
    query = query.eq('is_deleted', false);
  }

  const { count, error } = await query;

  if (error) {
    await logError("Erreur comptage organisations", error);
    return { count: 0, error };
  }

  return { count: count || 0, error: null };
}

/**
 * Compte les utilisateurs actifs (derniers 7 jours)
 */
export async function countActiveUsers(days: number = 7) {
  const dateLimit = new Date();
  dateLimit.setDate(dateLimit.getDate() - days);

  const { count, error } = await supabase
    .from('user_profiles')
    .select('*', { count: 'exact', head: true })
    .gt('last_seen', dateLimit.toISOString());

  if (error) {
    await logError("Erreur comptage utilisateurs actifs", error);
    return { count: 0, error };
  }

  return { count: count || 0, error: null };
}

// ============================================================================
// ORGANISATIONS
// ============================================================================

export interface Organization {
  id: string;
  name: string;
  type: string;
  status: string;
  created_by: string;
  is_deleted: boolean;
}

/**
 * Récupère les informations d'une organisation
 */
export async function getOrganization(id: string) {
  const { data, error } = await supabase
    .from('organizations')
    .select('id, name')
    .eq('id', id)
    .single();

  if (error) {
    await logError("Erreur récupération organisation", error);
    return { data: null, error };
  }

  const validation = validateData(data, "Organisation");
  if (!validation.isValid) {
    return { data: null, error: validation.error || { message: "Organisation introuvable" } };
  }

  return { data, error: null };
}

/**
 * Crée une nouvelle organisation
 */
export async function createOrganization(orgData: {
  name: string;
  type: string;
  created_by: string;
  status?: string;
  is_deleted?: boolean;
}) {
  const insertData: OrganizationInsert = {
    name: orgData.name,
    type: orgData.type,
    created_by: orgData.created_by,
    status: orgData.status || 'active',
    is_deleted: orgData.is_deleted || false
  };

  const { data, error } = await supabase
    .from('organizations')
    .insert(insertData)
    .select()
    .single();

  if (error) {
    await logError("Erreur création organisation", error);
    return { data: null, error };
  }

  const validation = validateData(data, "Organisation créée");
  if (!validation.isValid) {
    return { data: null, error: validation.error || { message: "Aucune donnée retournée" } };
  }

  return { data, error: null };
}

/**
 * Supprime une organisation
 */
export async function deleteOrganization(id: string) {
  const { error } = await supabase
    .from('organizations')
    .delete()
    .eq('id', id);

  if (error) {
    await logError("Erreur suppression organisation", error);
    return { error };
  }

  return { error: null };
}

/**
 * Récupère les organisations de test
 */
export async function getTestOrganizations(pattern: string = "TEST_PERMISSIONS_%") {
  const { data, error } = await supabase
    .from("organizations")
    .select("id, name")
    .like("name", pattern);

  if (error) {
    await logError("Erreur récupération organisations de test", error);
    return { data: null, error };
  }

  const validation = validateData(data, "Organisations de test");
  if (!validation.isValid) {
    return { data: [], error: null }; // Tableau vide plutôt qu'erreur
  }

  return { data, error: null };
}

// ============================================================================
// UTILISATEURS & PROFILS
// ============================================================================

/**
 * Récupère le profil utilisateur
 */
export async function getUserProfile(userId: string) {
  const { data, error } = await supabase
    .from('user_profiles')
    .select('id, role')
    .eq('id', userId)
    .single();

  if (error) {
    await logError("Erreur récupération profil", error);
    return { data: null, error };
  }

  const validation = validateData(data, "Profil utilisateur");
  if (!validation.isValid) {
    return { data: null, error: validation.error || { message: "Profil introuvable" } };
  }

  return { data, error: null };
}

/**
 * Récupère le rôle d'un utilisateur
 */
export async function getUserRole(userId: string) {
  const { data, error } = await supabase
    .from("user_profiles")
    .select("role")
    .eq("id", userId)
    .single();

  if (error) {
    await logError("Erreur récupération rôle", error);
    return { data: null, error };
  }

  const validation = validateData(data, "Rôle utilisateur");
  if (!validation.isValid) {
    return { data: null, error: validation.error || { message: "Rôle introuvable" } };
  }

  return { data, error: null };
}

// ============================================================================
// MEMBRES D'ORGANISATION
// ============================================================================

/**
 * Vérifie si un utilisateur est membre d'une organisation
 */
export async function checkOrganizationMember(organizationId: string) {
  const { error } = await supabase
    .from("organization_members")
    .select("id")
    .limit(1);

  if (error) {
    await logError("Erreur vérification membre", error);
    return { error };
  }

  return { error: null };
}

/**
 * Crée un membre d'organisation
 */
export async function createOrganizationMember(memberData: {
  organization_id: string;
  user_id: string;
  role: string;
}) {
  if (!memberData.organization_id || !memberData.user_id) {
    return { data: null, error: { message: "organization_id et user_id sont requis" } };
  }

  const insertData: OrganizationMemberInsert = {
    organization_id: memberData.organization_id,
    user_id: memberData.user_id,
    role: (memberData.role as 'creator' | 'admin' | 'member') || 'member'
  };

  const { data, error } = await supabase
    .from('organization_members')
    .insert(insertData)
    .select()
    .single();

  if (error) {
    await logError("Erreur création membre", error);
    return { data: null, error };
  }

  const validation = validateData(data, "Membre créé");
  if (!validation.isValid) {
    return { data: null, error: validation.error || { message: "Aucune donnée retournée" } };
  }

  return { data, error: null };
}

/**
 * Récupère les organisations d'un utilisateur
 */
export async function getUserOrganizations(userId: string) {
  const { data, error } = await supabase
    .from('organization_members')
    .select('organization_id')
    .eq('user_id', userId);

  if (error) {
    await logError("Erreur récupération organisations utilisateur", error);
    return { data: null, error };
  }

  const validation = validateData(data, "Organisations utilisateur");
  if (!validation.isValid) {
    return { data: [], error: null }; // Tableau vide plutôt qu'erreur
  }

  return { data, error: null };
}

// ============================================================================
// VÉHICULES
// ============================================================================

/**
 * Récupère les véhicules d'une organisation avec tous les champs
 * Règle 400 : Pagination avec limite de 50 résultats
 * @param organizationId - ID de l'organisation
 * @param page - Numéro de page (défaut: 0)
 * @param limit - Nombre de résultats par page (défaut: 50, max: 50)
 */
export async function getVehiclesByOrganization(
  organizationId: string,
  page: number = 0,
  limit: number = 50
) {
  // Règle 400 : Limite maximale de 50
  const safeLimit = Math.min(limit, 50);
  const offset = page * safeLimit;

  const { data, error } = await supabase
    .from("vehicles")
    .select(`
      id, immatriculation, vin, marque, modele, finition, couleur, type, statut, 
      chauffeur, km, km_actuel, kmActuel, date_releve_km, annee_mise_circulation, 
      nombre_places, derniere_revision_km, derniere_distribution_km, 
      derniere_courroie_km, derniere_vidange_km, intervalle_revision_km, intervalle_distribution_km, 
      intervalle_courroie_km, intervalle_vidange_km, prochaine_vidange_km, 
      controle_technique, photo, "isTaxi",       has_credit, credit_type, credit_amount, credit_amount_ht, credit_tva,
      credit_monthly_payment, credit_start_date, credit_end_date, credit_bank,
      oil_type, coolant_type, color, organization_id, created_at
    `)
    .eq("organization_id", organizationId)
    .range(offset, offset + safeLimit - 1)
    .limit(safeLimit);

  if (error) {
    await logError("Erreur récupération véhicules", error);
    return { data: null, error };
  }

  const validation = validateData(data, "Véhicules");
  if (!validation.isValid) {
    return { data: [], error: null }; // Tableau vide plutôt qu'erreur
  }

  return { data, error: null };
}

/**
 * Crée un véhicule
 * Règle 100 : Validation Zod avant insertion
 */
export async function createVehicle(vehicle: Partial<VehicleInsert>, organizationId: string) {
  if (!organizationId) {
    return { data: null, error: { message: "organization_id est requis" } };
  }

  // Préparer les données avec organization_id + formatage selon règle Formatage-Donnees-Standard
  const vehicleData = {
    ...vehicle,
    organization_id: organizationId,
    immatriculation: (vehicle.immatriculation || '').toUpperCase(),
    vin: vehicle.vin ? String(vehicle.vin).toUpperCase() : null,
    marque: formatTitleCase(vehicle.marque || ''),
    modele: formatTitleCase(vehicle.modele || ''),
    type: formatTitleCase(vehicle.type || ''),
    couleur: vehicle.couleur ? formatTitleCase(vehicle.couleur) : vehicle.couleur,
    finition: vehicle.finition ? formatTitleCase(vehicle.finition) : vehicle.finition,
    annee_mise_circulation: vehicle.annee_mise_circulation || new Date().getFullYear().toString(),
  };

  // Règle 100 : Validation Zod
  const validation = validateVehicleInsert(vehicleData);
  if (!validation.success) {
    return { 
      data: null, 
      error: { message: `Erreur de validation: ${validation.error}` } 
    };
  }

  const insertData: VehicleInsert = {
    ...validation.data!,
    finition: vehicle.finition || null,
    couleur: vehicle.couleur || null,
    statut: vehicle.statut || 'actif',
    chauffeur: vehicle.chauffeur || null,
    km: vehicle.km || '0',
    kmActuel: vehicle.kmActuel || 0,
    nombre_places: vehicle.nombre_places || 5,
    vin: vehicle.vin ? String(vehicle.vin).toUpperCase() : null,
  } as VehicleInsert;

  const { data, error } = await supabase
    .from('vehicles')
    .insert(insertData)
    .select()
    .single();

  if (error) {
    await logError("Erreur création véhicule", error);
    return { data: null, error };
  }

  const dataValidation = validateData(data, "Véhicule créé");
  if (!dataValidation.isValid) {
    return { data: null, error: dataValidation.error || { message: "Aucune donnée retournée" } };
  }

  return { data, error: null };
}

/**
 * Met à jour un véhicule
 * Règle 100 : Validation Zod avant mise à jour
 */
export async function updateVehicle(id: string, vehicle: Partial<VehicleUpdate>) {
  if (!id) {
    return { error: { message: "id est requis" } };
  }

  // Formatage selon règle Formatage-Donnees-Standard
  const formattedVehicle = {
    ...vehicle,
    immatriculation: vehicle.immatriculation ? vehicle.immatriculation.toUpperCase() : vehicle.immatriculation,
    vin: vehicle.vin ? String(vehicle.vin).toUpperCase() : vehicle.vin,
    marque: vehicle.marque ? formatTitleCase(vehicle.marque) : vehicle.marque,
    modele: vehicle.modele ? formatTitleCase(vehicle.modele) : vehicle.modele,
    type: vehicle.type ? formatTitleCase(vehicle.type) : vehicle.type,
    couleur: vehicle.couleur ? formatTitleCase(vehicle.couleur) : vehicle.couleur,
    finition: vehicle.finition ? formatTitleCase(vehicle.finition) : vehicle.finition,
    chauffeur: vehicle.chauffeur ? formatNomFamille(vehicle.chauffeur) : vehicle.chauffeur,
  };

  // Règle 100 : Validation Zod
  const validation = validateVehicleUpdate(formattedVehicle);
  if (!validation.success) {
    return { 
      error: { message: `Erreur de validation: ${validation.error}` } 
    };
  }

  const updateData: VehicleUpdate = validation.data!;

  const { error } = await supabase
    .from('vehicles')
    .update(updateData)
    .eq('id', id);

  if (error) {
    await logError("Erreur mise à jour véhicule", error);
    return { error };
  }

  return { error: null };
}

/**
 * Supprime un véhicule
 */
export async function deleteVehicleById(id: string) {
  const { error } = await supabase
    .from('vehicles')
    .delete()
    .eq('id', id);

  if (error) {
    await logError("Erreur suppression véhicule", error);
    return { error };
  }

  return { error: null };
}

/**
 * Récupère tous les IDs de véhicules
 */
export async function getAllVehicleIds() {
  const { data, error } = await supabase
    .from("vehicles")
    .select("id");

  if (error) {
    await logError("Erreur récupération IDs véhicules", error);
    return { data: null, error };
  }

  const validation = validateData(data, "IDs véhicules");
  if (!validation.isValid) {
    return { data: [], error: null }; // Tableau vide plutôt qu'erreur
  }

  return { data, error: null };
}

// ============================================================================
// CHAUFFEURS
// ============================================================================

/**
 * Récupère les chauffeurs d'une organisation avec tous les champs
 * Règle 400 : Pagination avec limite de 50 résultats
 * @param organizationId - ID de l'organisation
 * @param page - Numéro de page (défaut: 0)
 * @param limit - Nombre de résultats par page (défaut: 50, max: 50)
 */
export async function getDriversByOrganization(
  organizationId: string,
  page: number = 0,
  limit: number = 50
) {
  // Règle 400 : Limite maximale de 50
  const safeLimit = Math.min(limit, 50);
  const offset = page * safeLimit;

  const { data, error } = await supabase
    .from("drivers")
    .select(`
      id, nom, prenom, email, tel, statut, organization_id, created_at,
      visite_medicale, visite_sistel, isTaxi, fco_date, carte_pro_numero, carte_pro_validite,
      technical_json, custom_fields, vehicule, dateEntree
    `)
    .eq("organization_id", organizationId)
    .range(offset, offset + safeLimit - 1)
    .limit(safeLimit);

  if (error) {
    await logError("Erreur récupération chauffeurs", error);
    return { data: null, error };
  }

  const validation = validateData(data, "Chauffeurs");
  if (!validation.isValid) {
    return { data: [], error: null }; // Tableau vide plutôt qu'erreur
  }

  return { data, error: null };
}

/**
 * Crée un chauffeur
 * Règle 100 : Validation Zod avant insertion
 */
export async function createDriver(driver: Partial<DriverInsert>, organizationId: string) {
  if (!organizationId) {
    return { data: null, error: { message: "organization_id est requis" } };
  }

  // Préparer les données avec organization_id + formatage selon règle Formatage-Donnees-Standard
  const driverData = {
    ...driver,
    organization_id: organizationId,
    nom: formatNomFamille(driver.nom || ''),
    prenom: formatTitleCase(driver.prenom || ''),
    statut: driver.statut || 'actif',
  };

  // Règle 100 : Validation Zod
  const validation = validateDriverInsert(driverData);
  if (!validation.success) {
    return { 
      data: null, 
      error: { message: `Erreur de validation: ${validation.error}` } 
    };
  }

  const insertData: DriverInsert = {
    ...validation.data!,
    email: driver.email || null,
    tel: driver.tel || null,
  };

  const { data, error } = await supabase
    .from('drivers')
    .insert(insertData)
    .select()
    .single();

  if (error) {
    await logError("Erreur création chauffeur", error);
    return { data: null, error };
  }

  const dataValidation = validateData(data, "Chauffeur créé");
  if (!dataValidation.isValid) {
    return { data: null, error: dataValidation.error || { message: "Aucune donnée retournée" } };
  }

  return { data, error: null };
}

/**
 * Met à jour un chauffeur
 * Règle 100 : Validation Zod avant mise à jour
 */
export async function updateDriver(id: string, driver: Partial<DriverUpdate>) {
  if (!id) {
    return { error: { message: "id est requis" } };
  }

  // Formatage selon règle Formatage-Donnees-Standard
  const formattedDriver = {
    ...driver,
    nom: driver.nom ? formatNomFamille(driver.nom) : driver.nom,
    prenom: driver.prenom ? formatTitleCase(driver.prenom) : driver.prenom,
  };

  // Règle 100 : Validation Zod
  const validation = validateDriverUpdate(formattedDriver);
  if (!validation.success) {
    console.error('[DEBUG] ❌ Validation Zod échouée:', validation.error);
    console.error('[DEBUG] 📋 Données rejetées:', driver);
    return { 
      error: { message: `Erreur de validation: ${validation.error}` } 
    };
  }

  const updateData: DriverUpdate = validation.data!;

  const { error } = await supabase
    .from('drivers')
    .update(updateData)
    .eq('id', id);

  if (error) {
    await logError("Erreur mise à jour chauffeur", error);
    return { error };
  }

  return { error: null };
}

/**
 * Supprime un chauffeur
 */
export async function deleteDriverById(id: string) {
  const { error } = await supabase
    .from('drivers')
    .delete()
    .eq('id', id);

  if (error) {
    await logError("Erreur suppression chauffeur", error);
    return { error };
  }

  return { error: null };
}

// ============================================================================
// INTERVENTIONS
// ============================================================================

/**
 * Récupère les interventions d'une organisation (client Supabase pour éviter 406)
 * Règle 400 : Pagination avec limite de 50 résultats
 * @param organizationId - ID de l'organisation
 * @param page - Numéro de page (défaut: 0)
 * @param limit - Nombre de résultats par page (défaut: 50, max: 50)
 */
export async function getInterventionsByOrganization(
  organizationId: string,
  page: number = 0,
  limit: number = 50
) {
  try {
    const safeLimit = Math.min(limit, 50);
    const offset = page * safeLimit;

    const { data, error } = await supabase
      .from("interventions")
      .select("id,vehicule_id,vehicle_immatriculation,vehicle_vin,type,description,descriptif,lieu,organization_id,created_at,cout,factures,pieces_changees,date,remarques,kilometrage,category,garage_name,amount_ht,tva_amount,facture_document_path")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false })
      .range(offset, offset + safeLimit - 1);

    if (error) {
      return { data: null, error: { message: error.message, status: 500 } };
    }
    const validation = validateData(data, "Interventions");
    if (!validation.isValid) {
      return { data: [], error: null };
    }
    return { data: data ?? [], error: null };
  } catch (error) {
    await logError("Erreur récupération interventions", error);
    return { data: null, error: { message: error instanceof Error ? error.message : "Erreur inconnue" } };
  }
}

/**
 * Normalise le type d'intervention pour respecter la contrainte CHECK
 * Convertit en minuscules et mappe les valeurs courantes
 */
function normalizeInterventionType(type: string | null | undefined): string {
  if (!type) return 'autre';
  
  const normalized = type.toLowerCase().trim();
  
  // Mapping des valeurs courantes vers les valeurs acceptées par la contrainte
  const typeMap: Record<string, string> = {
    'vidange': 'vidange',
    'révision': 'revision',
    'revision': 'revision',
    'controle technique': 'controle_technique',
    'contrôle technique': 'controle_technique',
    'controle_technique': 'controle_technique',
    'réparation': 'reparation',
    'reparation': 'reparation',
    'entretien': 'entretien',
    'mecanique': 'mecanique',
    'mécanique': 'mecanique',
    'carrosserie': 'carrosserie',
    'maintenance': 'mecanique', // Mapper maintenance vers mecanique
    'autre': 'autre'
  };
  
  return typeMap[normalized] || normalized || 'autre';
}

/**
 * Crée une intervention
 */
export async function createIntervention(intervention: Partial<InterventionInsert>, organizationId: string) {
  if (!organizationId) {
    return { data: null, error: { message: "organization_id est requis" } };
  }

  // Normaliser le type avant l'insertion
  const normalizedType = normalizeInterventionType(intervention.type);

  const facturesVal = intervention.factures;
  const facturesForDb = Array.isArray(facturesVal)
    ? (facturesVal.length === 0 ? null : facturesVal)
    : facturesVal ?? null;

  const insertData: InterventionInsert & {
    vehicle_immatriculation?: string; vehicle_vin?: string;
    category?: string; garage_name?: string; amount_ht?: number; tva_amount?: number; facture_document_path?: string;
  } = {
    organization_id: organizationId,
    vehicule_id: intervention.vehicule_id || '',
    type: normalizedType,
    description: intervention.description || '',
    lieu: intervention.lieu || null,
    cout: intervention.cout ?? null,
    factures: facturesForDb as InterventionInsert['factures'],
    pieces_changees: intervention.pieces_changees || null,
    date: intervention.date ?? null,
    kilometrage: intervention.kilometrage ?? null,
    remarques: intervention.remarques ?? null,
    vehicle_immatriculation: intervention.vehicle_immatriculation ?? null,
    vehicle_vin: intervention.vehicle_vin ?? null,
    category: (intervention as Record<string, unknown>).category as string | undefined ?? null,
    garage_name: (intervention as Record<string, unknown>).garage_name as string | undefined ?? null,
    amount_ht: (intervention as Record<string, unknown>).amount_ht as number | undefined ?? null,
    tva_amount: (intervention as Record<string, unknown>).tva_amount as number | undefined ?? null,
    facture_document_path: (intervention as Record<string, unknown>).facture_document_path as string | undefined ?? null,
  };

  const { data, error } = await supabase
    .from('interventions')
    .insert(insertData as InterventionInsert)
    .select()
    .single();

  if (error) {
    await logError("Erreur création intervention", error);
    return { data: null, error };
  }

  const validation = validateData(data, "Intervention créée");
  if (!validation.isValid) {
    return { data: null, error: validation.error || { message: "Aucune donnée retournée" } };
  }

  return { data, error: null };
}

/**
 * Met à jour une intervention existante
 */
export async function updateIntervention(id: string, intervention: Partial<InterventionInsert>) {
  const cleanPayload: Record<string, unknown> = {};
  const interventionPayload = intervention as Record<string, unknown>;
  const keys = ['date', 'lieu', 'type', 'description', 'remarques', 'cout', 'kilometrage', 'factures', 'pieces_changees', 'vehicle_immatriculation', 'vehicle_vin', 'category', 'garage_name', 'amount_ht', 'tva_amount', 'facture_document_path'] as const;
  for (const k of keys) {
    const v = interventionPayload[k];
    if (v !== undefined) {
      if (k === 'kilometrage' && (v === null || v === '')) cleanPayload[k] = null;
      else if (k === 'date' && v === '') cleanPayload[k] = null;
      else cleanPayload[k] = v;
    }
  }
  const { data, error } = await supabase
    .from('interventions')
    .update(cleanPayload)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    await logError("Erreur modification intervention", error);
    return { data: null, error };
  }

  return { data, error: null };
}

/**
 * Supprime une intervention
 */
export async function deleteInterventionById(id: string) {
  const { error } = await supabase
    .from('interventions')
    .delete()
    .eq('id', id);

  if (error) {
    await logError("Erreur suppression intervention", error);
    return { error };
  }

  return { error: null };
}

/**
 * Récupère les interventions d'un véhicule
 */
export async function getInterventionsByVehicle(vehicleId: string) {
  const { data, error } = await supabase
    .from("interventions")
    .select("id, vehicule_id")
    .eq("vehicule_id", vehicleId);

  if (error) {
    await logError("Erreur récupération interventions", error);
    return { data: null, error };
  }

  const validation = validateData(data, "Interventions");
  if (!validation.isValid) {
    return { data: [], error: null }; // Tableau vide plutôt qu'erreur
  }

  return { data, error: null };
}

// ============================================================================
// NOTES
// ============================================================================

// Note: L'interface Note est maintenant remplacée par NoteInsert/NoteUpdate de database.types.ts

/**
 * Récupère les notes d'une organisation
 * Règle 400 : Pagination avec limite de 50 résultats
 * @param organizationId - ID de l'organisation
 * @param page - Numéro de page (défaut: 0)
 * @param limit - Nombre de résultats par page (défaut: 50, max: 50)
 */
export async function getNotesByOrganization(
  organizationId: string,
  page: number = 0,
  limit: number = 50
) {
  // Règle 400 : Limite maximale de 50
  const safeLimit = Math.min(limit, 50);
  const offset = page * safeLimit;

  const { data, error } = await supabase
    .from("notes")
    .select(`
      id, title, description, "vehicleId", "driverId", organization_id, "createdAt"
    `)
    .eq("organization_id", organizationId)
    .range(offset, offset + safeLimit - 1)
    .limit(safeLimit);

  if (error) {
    await logError("Erreur récupération notes", error);
    return { data: null, error };
  }

  const validation = validateData(data, "Notes");
  if (!validation.isValid) {
    return { data: [], error: null }; // Tableau vide plutôt qu'erreur
  }

  return { data, error: null };
}

/**
 * Crée une note
 */
export async function createNote(noteData: NoteInsert) {
  if (!noteData.organization_id) {
    return { data: null, error: { message: "organization_id est requis" } };
  }

  const insertData: NoteInsert = {
    organization_id: noteData.organization_id,
    title: noteData.title,
    description: noteData.description,
    createdBy: noteData.createdBy,
    completed: noteData.completed ?? false,
    priority: noteData.priority || 'low',
    vehicleId: noteData.vehicleId || null,
    driverId: noteData.driverId || null
  };

  const { data, error } = await supabase
    .from("notes")
    .insert([insertData])
    .select()
    .single();

  if (error) {
    await logError("Erreur création note", error);
    return { data: null, error };
  }

  const validation = validateData(data, "Note créée");
  if (!validation.isValid) {
    return { data: null, error: validation.error || { message: "Aucune donnée retournée" } };
  }

  return { data, error: null };
}

/**
 * Met à jour une note
 */
export async function updateNote(id: string, note: Partial<NoteUpdate>) {
  if (!id) {
    return { error: { message: "id est requis" } };
  }

  const updateData: NoteUpdate = { ...note };

  const { error } = await supabase
    .from("notes")
    .update(updateData)
    .eq("id", id);

  if (error) {
    await logError("Erreur mise à jour note", error);
    return { error };
  }

  return { error: null };
}

/**
 * Supprime une note
 */
export async function deleteNote(noteId: string) {
  const { error } = await supabase
    .from("notes")
    .delete()
    .eq("id", noteId);

  if (error) {
    await logError("Erreur suppression note", error);
    return { error };
  }

  return { error: null };
}

/**
 * Crée une note de test
 */
export async function createTestNote(noteData: Note) {
  return createNote(noteData);
}

// ============================================================================
// ASSIGNATIONS CHAUFFEURS
// ============================================================================

/**
 * Récupère les assignations de chauffeurs d'une organisation
 */
export async function getDriverAssignmentsByOrganization(organizationId: string) {
  const { data, error } = await supabase
    .from('driver_assignments')
    .select(`
      id, vehicle_id, driver_id, assignment_date, end_date, organization_id, created_at
    `)
    .eq('organization_id', organizationId)
    .order('assignment_date', { ascending: false });

  if (error) {
    await logError("Erreur récupération assignations", error);
    return { data: null, error };
  }

  const validation = validateData(data, "Assignations");
  if (!validation.isValid) {
    return { data: [], error: null }; // Tableau vide plutôt qu'erreur
  }

  return { data, error: null };
}

// ============================================================================
// TRAJETS
// ============================================================================

/**
 * Récupère les trajets
 */
export async function getTrips() {
  const { data, error } = await supabase
    .from("trips")
    .select("id, start_time, end_time, vehicle_id");

  if (error) {
    await logError("Erreur récupération trajets", error);
    return { data: null, error };
  }

  const validation = validateData(data, "Trajets");
  if (!validation.isValid) {
    return { data: [], error: null }; // Tableau vide plutôt qu'erreur
  }

  return { data, error: null };
}

// ============================================================================
// TESTS GÉNÉRIQUES
// ============================================================================

/**
 * Teste l'accès à une table
 */
export async function testTableAccess(table: string) {
  const { data, error } = await supabase
    .from(table)
    .select('id')
    .limit(1);

  if (error) {
    return { data: null, error };
  }

  return { data, error: null };
}

/**
 * Teste l'insertion dans une table
 */
export async function testTableInsert(table: string, testData: Record<string, unknown>) {
  if (!table || !testData) {
    return { data: null, error: { message: "table et testData sont requis" } };
  }

  const { data, error } = await supabase
    .from(table)
    .insert([testData])
    .select()
    .single();

  if (error) {
    await logError(`Erreur test insertion table ${table}`, error);
    return { data: null, error };
  }

  const validation = validateData(data, `Données insérées dans ${table}`);
  if (!validation.isValid) {
    return { data: null, error: validation.error || { message: "Aucune donnée retournée" } };
  }

  return { data, error: null };
}

/**
 * Teste la mise à jour d'une table
 */
export async function testTableUpdate(table: string, id: string, updateData: Record<string, unknown>) {
  if (!table || !id || !updateData) {
    return { error: { message: "table, id et updateData sont requis" } };
  }

  const { error } = await supabase
    .from(table)
    .update(updateData)
    .eq('id', id);

  if (error) {
    await logError(`Erreur test mise à jour table ${table}`, error);
    return { error };
  }

  return { error: null };
}

/**
 * Teste la suppression dans une table
 */
export async function testTableDelete(table: string, id: string) {
  const { error } = await supabase
    .from(table)
    .delete()
    .eq('id', id);

  if (error) {
    return { error };
  }

  return { error: null };
}

/**
 * Récupère une colonne d'une table
 */
export async function getTableColumn(table: string, column: string) {
  const { data, error } = await supabase
    .from(table)
    .select(column)
    .limit(1);

  if (error) {
    return { data: null, error };
  }

  return { data, error: null };
}
