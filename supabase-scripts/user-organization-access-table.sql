-- ====================================
-- SCRIPT: Création table user_organization_access
-- Description: Table de liaison entre utilisateurs et organisations
-- ====================================

-- Créer la table user_organization_access
CREATE TABLE IF NOT EXISTS public.user_organization_access (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE NOT NULL,
  role text CHECK (role IN ('admin', 'manager', 'user', 'viewer')) NOT NULL DEFAULT 'user',
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(user_id, organization_id)
);

-- Index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_user_org_access_user ON public.user_organization_access(user_id);
CREATE INDEX IF NOT EXISTS idx_user_org_access_org ON public.user_organization_access(organization_id);
CREATE INDEX IF NOT EXISTS idx_user_org_access_role ON public.user_organization_access(role);

-- Activer RLS (Row Level Security)
ALTER TABLE public.user_organization_access ENABLE ROW LEVEL SECURITY;

-- Politique RLS: Les utilisateurs peuvent voir leurs propres accès
CREATE POLICY "Users can view their own access"
  ON public.user_organization_access
  FOR SELECT
  USING (user_id = auth.uid());

-- Politique RLS: Les admins peuvent voir tous les accès de leur organisation
CREATE POLICY "Admins can view all access in their organizations"
  ON public.user_organization_access
  FOR SELECT
  USING (
    organization_id IN (
      SELECT organization_id
      FROM public.user_organization_access
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

-- Politique RLS: Les admins peuvent insérer des accès dans leur organisation
CREATE POLICY "Admins can insert access in their organizations"
  ON public.user_organization_access
  FOR INSERT
  WITH CHECK (
    organization_id IN (
      SELECT organization_id
      FROM public.user_organization_access
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

-- Politique RLS: Les admins peuvent mettre à jour les accès dans leur organisation
CREATE POLICY "Admins can update access in their organizations"
  ON public.user_organization_access
  FOR UPDATE
  USING (
    organization_id IN (
      SELECT organization_id
      FROM public.user_organization_access
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

-- Politique RLS: Les admins peuvent supprimer des accès dans leur organisation
CREATE POLICY "Admins can delete access in their organizations"
  ON public.user_organization_access
  FOR DELETE
  USING (
    organization_id IN (
      SELECT organization_id
      FROM public.user_organization_access
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

-- Fonction pour mettre à jour automatiquement updated_at
CREATE OR REPLACE FUNCTION update_user_org_access_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger pour updated_at
DROP TRIGGER IF EXISTS trigger_update_user_org_access_updated_at ON public.user_organization_access;
CREATE TRIGGER trigger_update_user_org_access_updated_at
  BEFORE UPDATE ON public.user_organization_access
  FOR EACH ROW
  EXECUTE FUNCTION update_user_org_access_updated_at();

-- Commentaires sur la table et les colonnes
COMMENT ON TABLE public.user_organization_access IS 'Table de liaison entre utilisateurs et organisations avec gestion des rôles';
COMMENT ON COLUMN public.user_organization_access.user_id IS 'ID de l''utilisateur (référence auth.users)';
COMMENT ON COLUMN public.user_organization_access.organization_id IS 'ID de l''organisation';
COMMENT ON COLUMN public.user_organization_access.role IS 'Rôle de l''utilisateur dans l''organisation (admin, manager, user, viewer)';

-- ====================================
-- Script d'exemple pour créer des accès initiaux
-- ====================================

-- Exemple: Donner accès admin à l'utilisateur actuel pour toutes les organisations existantes
-- ATTENTION: À adapter selon vos besoins réels
-- Décommentez et modifiez les lignes suivantes si nécessaire:

/*
-- Option 1: Accès admin pour l'utilisateur actuel à toutes les organisations
INSERT INTO public.user_organization_access (user_id, organization_id, role)
SELECT
  auth.uid() as user_id,
  id as organization_id,
  'admin' as role
FROM public.organizations
ON CONFLICT (user_id, organization_id) DO NOTHING;

-- Option 2: Accès admin pour un utilisateur spécifique
INSERT INTO public.user_organization_access (user_id, organization_id, role)
VALUES (
  'ID-DE-VOTRE-UTILISATEUR',
  'ID-DE-VOTRE-ORGANISATION',
  'admin'
)
ON CONFLICT (user_id, organization_id) DO NOTHING;
*/
