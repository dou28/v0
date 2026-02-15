-- ============================================================================
-- Script: Création de la table user_settings
-- Date: 21 janvier 2026
-- Description: Crée la table user_settings si elle n'existe pas
-- ============================================================================

-- Créer la table user_settings si elle n'existe pas
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'user_settings'
  ) THEN
    CREATE TABLE public.user_settings (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
      theme TEXT DEFAULT 'system' CHECK (theme IN ('light', 'dark', 'system')),
      language TEXT DEFAULT 'fr' CHECK (language IN ('fr', 'en', 'es')),
      email_notifications BOOLEAN DEFAULT true,
      push_notifications BOOLEAN DEFAULT false,
      weekly_report BOOLEAN DEFAULT true,
      monthly_report BOOLEAN DEFAULT true,
      edit_mode_enabled BOOLEAN DEFAULT false,
      edit_mode_settings JSONB DEFAULT '{}'::jsonb,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
    );
    
    RAISE NOTICE '✅ Table user_settings créée';
  ELSE
    RAISE NOTICE 'ℹ️ Table user_settings existe déjà';
  END IF;
END $$;

-- Index pour performance
CREATE INDEX IF NOT EXISTS idx_user_settings_user_id ON public.user_settings(user_id);

-- Trigger pour mettre à jour updated_at automatiquement
CREATE OR REPLACE FUNCTION update_user_settings_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS user_settings_updated_at ON public.user_settings;
CREATE TRIGGER user_settings_updated_at
  BEFORE UPDATE ON public.user_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_user_settings_updated_at();

-- Activer RLS
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;

-- Policies RLS
DROP POLICY IF EXISTS "Users can view own settings" ON public.user_settings;
CREATE POLICY "Users can view own settings" 
ON public.user_settings
FOR SELECT 
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own settings" ON public.user_settings;
CREATE POLICY "Users can insert own settings" 
ON public.user_settings
FOR INSERT 
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own settings" ON public.user_settings;
CREATE POLICY "Users can update own settings" 
ON public.user_settings
FOR UPDATE 
TO authenticated
USING (auth.uid() = user_id);

-- Fonction pour créer automatiquement les settings lors de la création d'un profil
CREATE OR REPLACE FUNCTION create_default_user_settings()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.user_settings (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger pour créer automatiquement les settings lors de la création d'un profil
DROP TRIGGER IF EXISTS create_user_settings_on_profile ON public.user_profiles;
CREATE TRIGGER create_user_settings_on_profile
  AFTER INSERT ON public.user_profiles
  FOR EACH ROW
  EXECUTE FUNCTION create_default_user_settings();

-- Afficher un message de confirmation
DO $$
BEGIN
  RAISE NOTICE '✅ Table user_settings créée avec succès';
  RAISE NOTICE '   - Colonnes: user_id, theme, language, notifications, etc.';
  RAISE NOTICE '   - RLS activé avec policies pour chaque utilisateur';
  RAISE NOTICE '   - Trigger automatique pour créer les settings lors de la création d''un profil';
END $$;
