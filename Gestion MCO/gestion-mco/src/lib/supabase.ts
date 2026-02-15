import { supabase } from '../utils/supabase/client';

// Re-exporter le client Supabase singleton
export { supabase };

// ============================================================================
// TYPES
// ============================================================================

export type OrganizationType =
  | 'fleet'
  | 'multi-management'
  | 'mechanic'
  | 'Mécanique et Carrosserie'
  | 'budget'
  | 'taxi-fleet'
  | 'entreprise'
  | 'planning';

export type UserRole = 'creator' | 'admin' | 'member';

export interface UserProfile {
  id: string;
  name: string;
  email?: string;
  role?: string;
  avatar_url?: string;
  phone?: string;
  is_online: boolean;
  last_seen: string;
  theme?: 'light' | 'dark' | 'system';
  created_at?: string;
  updated_at?: string;
}

export interface Organization {
  id: string;
  name: string;
  type: OrganizationType;
  created_at: string;
  updated_at: string;
  created_by: string;
  is_deleted: boolean;
  deleted_at?: string;
  deleted_by?: string;
}

export interface OrganizationMember {
  id: string;
  organization_id: string;
  user_id: string;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface OrganizationWithRole extends Organization {
  role: UserRole;
}

export interface ActivityHistoryEntry {
  id: string;
  organization_id?: string;
  action: 'add' | 'edit' | 'delete';
  target_type: 'user' | 'organization' | 'vehicle' | 'driver' | 'client' | 'invoice' | 'document' | 'work_order';
  target_id?: string;
  target_name: string;
  details: string;
  previous_data?: any;
  new_data?: any;
  performed_by: string;
  performed_by_name: string;
  timestamp: string;
  ip_address?: string;
  user_agent?: string;
}

// ============================================================================
// HELPERS
// ============================================================================

/**
 * Obtenir le label français d'un type d'organisation
 */
export function getOrganizationTypeLabel(type: OrganizationType): string {
  const labels: Record<OrganizationType, string> = {
    fleet: 'Gestion de Flotte',
    'multi-management': 'Gestion Multi',
    mechanic: 'Mécanique et Carrosserie',
    budget: 'Gestion Budgétaire',
    'taxi-fleet': 'Flotte de Taxi',
    entreprise: 'Entreprise',
    planning: 'Planning & Dispatch',
  };
  return labels[type] || 'Entreprise';
}

/**
 * Obtenir le label français d'un rôle
 */
export function getRoleLabel(role: UserRole): string {
  const labels: Record<UserRole, string> = {
    creator: 'Créateur',
    admin: 'Administrateur',
    member: 'Membre',
  };
  return labels[role] || 'Membre';
}

/**
 * Convertir un label de type en valeur OrganizationType
 */
export function getOrganizationTypeValue(label: string): OrganizationType {
  const mapping: Record<string, OrganizationType> = {
    'Gestion de Flotte': 'fleet',
    'Gestion Multi': 'multi-management',
    'Mécanique et Carrosserie': 'mechanic',
    'Gestion Budgétaire': 'budget',
    'Flotte de Taxi': 'taxi-fleet',
    'Entreprise': 'entreprise',
    'Planning & Dispatch': 'planning',
  };
  return mapping[label] || 'entreprise';
}