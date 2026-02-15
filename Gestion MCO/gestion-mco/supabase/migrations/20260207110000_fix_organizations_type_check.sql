-- Migration: Élargir la contrainte organizations_type_check pour accepter tous les types de l'app
-- Erreur 23514 : "new row for relation organizations violates check constraint organizations_type_check"
-- Types utilisés dans l'app : fleet, multi-management, mechanic, Mécanique et Carrosserie, budget, taxi-fleet, entreprise, planning, recherche-vehicules-occasion

ALTER TABLE public.organizations
  DROP CONSTRAINT IF EXISTS organizations_type_check;

ALTER TABLE public.organizations
  ADD CONSTRAINT organizations_type_check CHECK (
    type IN (
      'entreprise',
      'fleet',
      'multi-management',
      'mechanic',
      'Mécanique et Carrosserie',
      'budget',
      'taxi-fleet',
      'planning',
      'recherche-vehicules-occasion',
      'transport',
      'garage',
      'taxi',
      'vtc'
    )
  );

COMMENT ON CONSTRAINT organizations_type_check ON public.organizations IS
  'Types d''organisation autorisés (alignés sur OrganizationTypeSelector + types historiques).';
