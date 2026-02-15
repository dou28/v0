/**
 * Service de recherche globale
 * Centralise toutes les requêtes Supabase pour la recherche
 * Règle 04-structure : Pas de requêtes SQL/Supabase dans les pages
 * Règle 700 : Typage strict (pas de `any`)
 * Règle 1300 : Logging sécurisé (pas de PII)
 */

import { supabase } from "@/utils/supabase/client";
import { logError, validateData } from "@/utils/secureLogger";
import type { Database } from "@/types/database.types";
import { formatKilometrage, formatNomFamille, formatTitleCase } from "@/utils/formatters";

type VehicleRow = Database['public']['Tables']['vehicles']['Row'];
type DriverRow = Database['public']['Tables']['drivers']['Row'];
type ClientRow = Database['public']['Tables']['clients']['Row'];
type DocumentRow = Database['public']['Tables']['documents']['Row'];

export interface SearchResult {
  id: string;
  type: "vehicle" | "driver" | "company" | "document";
  title: string;
  subtitle: string;
  details: string[];
  metadata?: Record<string, string>;
  source?: string;
  documentType?: string;
  rawData?: VehicleRow | DriverRow | ClientRow | DocumentRow;
}

/**
 * Recherche dans les véhicules
 */
export async function searchVehicles(
  organizationId: string,
  searchTerm: string,
  limit: number = 5
): Promise<SearchResult[]> {
  const searchPattern = `%${searchTerm}%`;

  const { data, error } = await supabase
    .from('vehicles')
    .select('*')
    .eq('organization_id', organizationId)
    .or(`immatriculation.ilike.${searchPattern},marque.ilike.${searchPattern},modele.ilike.${searchPattern}`)
    .limit(limit);

  if (error) {
    await logError("Erreur recherche véhicules", error);
    return [];
  }

  const validation = validateData(data, "Résultats recherche véhicules");
  if (!validation.isValid) {
    return [];
  }

  return (data || []).map((v: VehicleRow) => ({
    id: v.id,
    type: 'vehicle' as const,
    title: v.immatriculation,
    subtitle: `${formatTitleCase(v.marque)} ${formatTitleCase(v.modele)}`,
    details: [`Année: ${v.annee_mise_circulation || 'N/A'}`, `KM: ${formatKilometrage(v.kmActuel || 0)}`],
    metadata: { statut: v.statut || 'Inconnu', km: `${formatKilometrage(v.kmActuel)} km` },
    source: 'Flotte',
    rawData: v
  }));
}

/**
 * Recherche dans les chauffeurs
 */
export async function searchDrivers(
  organizationId: string,
  searchTerm: string,
  limit: number = 5
): Promise<SearchResult[]> {
  const searchPattern = `%${searchTerm}%`;

  const { data, error } = await supabase
    .from('drivers')
    .select('*')
    .eq('organization_id', organizationId)
    .or(`nom.ilike.${searchPattern},prenom.ilike.${searchPattern},email.ilike.${searchPattern}`)
    .limit(limit);

  if (error) {
    await logError("Erreur recherche chauffeurs", error);
    return [];
  }

  const validation = validateData(data, "Résultats recherche chauffeurs");
  if (!validation.isValid) {
    return [];
  }

  return (data || []).map((d: DriverRow) => ({
    id: d.id,
    type: 'driver' as const,
    title: `${formatTitleCase(d.prenom)} ${formatNomFamille(d.nom)}`,
    subtitle: d.email || 'Pas d\'email',
    details: [`Tel: ${d.tel || 'N/A'}`, `Statut: ${d.statut || 'N/A'}`],
    metadata: { tel: d.tel, email: d.email, statut: d.statut },
    source: 'Chauffeurs',
    rawData: d
  }));
}

/**
 * Recherche dans les clients
 */
export async function searchClients(
  organizationId: string,
  searchTerm: string,
  limit: number = 5
): Promise<SearchResult[]> {
  const searchPattern = `%${searchTerm}%`;

  const { data, error } = await supabase
    .from('clients')
    .select('*')
    .eq('organization_id', organizationId)
    .or(`nom.ilike.${searchPattern},raison_sociale.ilike.${searchPattern},email.ilike.${searchPattern}`)
    .limit(limit);

  if (error) {
    await logError("Erreur recherche clients", error);
    return [];
  }

  const validation = validateData(data, "Résultats recherche clients");
  if (!validation.isValid) {
    return [];
  }

  return (data || []).map((c: ClientRow) => ({
    id: c.id,
    type: 'company' as const,
    title: c.raison_sociale || `${c.prenom || ''} ${c.nom}`,
    subtitle: c.type === 'professionnel' ? 'Professionnel' : 'Particulier',
    details: [`Ville: ${c.ville || 'N/A'}`, `Tel: ${c.tel || 'N/A'}`],
    metadata: { contact: c.email, tel: c.tel, ville: c.ville },
    source: 'Clients'
  }));
}

/**
 * Recherche dans les documents
 */
export async function searchDocuments(
  organizationId: string,
  searchTerm: string,
  limit: number = 5
): Promise<SearchResult[]> {
  const searchPattern = `%${searchTerm}%`;

  const { data, error } = await supabase
    .from('documents')
    .select('*')
    .eq('organization_id', organizationId)
    .ilike('name', searchPattern)
    .limit(limit);

  if (error) {
    await logError("Erreur recherche documents", error);
    return [];
  }

  const validation = validateData(data, "Résultats recherche documents");
  if (!validation.isValid) {
    return [];
  }

  return (data || []).map((d: DocumentRow) => ({
    id: d.id,
    type: 'document' as const,
    title: d.name,
    subtitle: d.category || 'Non classé',
    details: [`Type: ${d.type}`, `Taille: ${d.size}`],
    metadata: { type: d.type, categorie: d.category },
    source: 'Documents',
    documentType: d.type === 'application/pdf' ? 'pdf' :
                 d.type.includes('word') ? 'word' :
                 d.type.includes('sheet') || d.type.includes('excel') ? 'excel' :
                 d.type.includes('image') ? 'image' : 'pdf'
  }));
}

/**
 * Recherche globale dans tous les types
 */
export async function globalSearch(
  organizationId: string,
  query: string
): Promise<SearchResult[]> {
  if (!query || query.length < 2 || !organizationId) {
    return [];
  }

  try {
    const [vehicles, drivers, clients, documents] = await Promise.all([
      searchVehicles(organizationId, query),
      searchDrivers(organizationId, query),
      searchClients(organizationId, query),
      searchDocuments(organizationId, query)
    ]);

    return [...vehicles, ...drivers, ...clients, ...documents];
  } catch (error) {
    await logError("Erreur recherche globale", error);
    return [];
  }
}
