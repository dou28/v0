-- FIX SCRIPT: Nettoyage et recréation des tables ROLES et ALERTS
-- Ce script supprime les tables existantes pour s'assurer qu'elles sont créées avec la colonne 'organization_id'

-- 1. Supprimer les anciennes tables (CASCADE pour supprimer aussi les politiques liées)
DROP TABLE IF EXISTS public.roles CASCADE;
DROP TABLE IF EXISTS public.security_alerts CASCADE;

-- 2. Recréer la table ROLES avec la colonne organization_id
CREATE TABLE public.roles (
  id uuid default gen_random_uuid() primary key,
  organization_id uuid references public.organizations(id) on delete cascade,
  name text not null,
  description text,
  permissions jsonb default '[]'::jsonb,
  color text default 'blue',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Activer RLS pour ROLES
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view roles of their organization"
  ON public.roles FOR SELECT
  USING (
    organization_id IN (
      SELECT organization_id FROM public.organization_members
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can manage roles"
  ON public.roles FOR ALL
  USING (
    organization_id IN (
      SELECT organization_id FROM public.organization_members
      WHERE user_id = auth.uid()
      AND role IN ('admin', 'owner', 'creator')
    )
  );

-- 3. Recréer la table SECURITY_ALERTS avec la colonne organization_id
CREATE TABLE public.security_alerts (
  id uuid default gen_random_uuid() primary key,
  organization_id uuid references public.organizations(id) on delete cascade,
  type text default 'info',
  title text not null,
  description text,
  severity text default 'medium',
  is_read boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Activer RLS pour ALERTS
ALTER TABLE public.security_alerts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view alerts of their organization"
  ON public.security_alerts FOR SELECT
  USING (
    organization_id IN (
      SELECT organization_id FROM public.organization_members
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update alerts (mark as read)"
  ON public.security_alerts FOR UPDATE
  USING (
    organization_id IN (
      SELECT organization_id FROM public.organization_members
      WHERE user_id = auth.uid()
    )
  );

-- 4. Insérer des rôles par défaut (OPTIONNEL : à faire uniquement si on a une organisation cible, sinon laisser vide)
-- Note : Comme nous sommes en multi-tenant, on ne peut pas insérer de rôles globaux sans organization_id.
-- L'application créera les rôles par défaut lors de la création d'une nouvelle organisation.
