-- ============================================================================
-- Script: Correction complète user_profiles et user_settings
-- Date: 21 janvier 2026
-- Description: Crée/corrige les tables user_profiles et user_settings
-- ============================================================================

-- ============================================================================
-- 1. CRÉER/CORRIGER LA TABLE user_profiles
-- ============================================================================

-- Créer la table user_profiles si elle n'existe pas
CREATE TABLE IF NOT EXISTS public.user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT,
  role TEXT DEFAULT 'user' CHECK (role IN ('admin', 'manager', 'user', 'reader', 'creator')),
  avatar_url TEXT,
  phone TEXT,
  is_online BOOLEAN DEFAULT false,
  last_seen TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  theme TEXT DEFAULT 'system' CHECK (theme IN ('light', 'dark', 'system')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Ajouter les colonnes manquantes si elles n'existent pas
DO $$ 
BEGIN
  -- Ajouter email si n'existe pas
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'user_profiles' 
    AND column_name = 'email'
  ) THEN
    ALTER TABLE public.user_profiles ADD COLUMN email TEXT;
  END IF;

  -- Ajouter role si n'existe pas
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'user_profiles' 
    AND column_name = 'role'
  ) THEN
    ALTER TABLE public.user_profiles ADD COLUMN role TEXT DEFAULT 'user' CHECK (role IN ('admin', 'manager', 'user', 'reader', 'creator'));
  END IF;

  -- Ajouter theme si n'existe pas
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'user_profiles' 
    AND column_name = 'theme'
  ) THEN
    ALTER TABLE public.user_profiles ADD COLUMN theme TEXT DEFAULT 'system' CHECK (theme IN ('light', 'dark', 'system'));
  END IF;
END $$;

-- Index pour performance
CREATE INDEX IF NOT EXISTS idx_user_profiles_email ON public.user_profiles(email);
CREATE INDEX IF NOT EXISTS idx_user_profiles_role ON public.user_profiles(role);
CREATE INDEX IF NOT EXISTS idx_user_profiles_last_seen ON public.user_profiles(last_seen DESC);

-- Trigger pour updated_at
CREATE OR REPLACE FUNCTION update_user_profiles_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS user_profiles_updated_at ON public.user_profiles;
CREATE TRIGGER user_profiles_updated_at
  BEFORE UPDATE ON public.user_profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_user_profiles_updated_at();

-- Activer RLS
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

-- Policies RLS pour user_profiles
DROP POLICY IF EXISTS "Users can view all profiles" ON public.user_profiles;
CREATE POLICY "Users can view all profiles" 
ON public.user_profiles
FOR SELECT 
TO authenticated
USING (true);

DROP POLICY IF EXISTS "Users can insert own profile" ON public.user_profiles;
CREATE POLICY "Users can insert own profile" 
ON public.user_profiles
FOR INSERT 
TO authenticated
WITH CHECK (auth.uid() = id OR EXISTS (
  SELECT 1 FROM public.user_profiles 
  WHERE id = auth.uid() 
  AND role IN ('admin', 'creator')
));

DROP POLICY IF EXISTS "Users can update own profile" ON public.user_profiles;
CREATE POLICY "Users can update own profile" 
ON public.user_profiles
FOR UPDATE 
TO authenticated
USING (auth.uid() = id OR EXISTS (
  SELECT 1 FROM public.user_profiles 
  WHERE id = auth.uid() 
  AND role IN ('admin', 'creator')
));

-- ============================================================================
-- 2. CRÉER LA TABLE user_settings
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
    
    -- Ajouter les colonnes manquantes si la table existe déjà
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'user_settings' 
      AND column_name = 'edit_mode_enabled'
    ) THEN
      ALTER TABLE public.user_settings ADD COLUMN edit_mode_enabled BOOLEAN DEFAULT false;
    END IF;
    
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'user_settings' 
      AND column_name = 'edit_mode_settings'
    ) THEN
      ALTER TABLE public.user_settings ADD COLUMN edit_mode_settings JSONB DEFAULT '{}'::jsonb;
    END IF;
  END IF;
END $$;

-- Index pour performance
CREATE INDEX IF NOT EXISTS idx_user_settings_user_id ON public.user_settings(user_id);

-- Trigger pour updated_at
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

-- Policies RLS pour user_settings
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

-- ============================================================================
-- 3. VÉRIFICATION
-- ============================================================================

DO $$
BEGIN
  RAISE NOTICE '═══════════════════════════════════════';
  RAISE NOTICE '✅ CORRECTION TERMINÉE';
  RAISE NOTICE '═══════════════════════════════════════';
  RAISE NOTICE '📋 Tables vérifiées/créées:';
  RAISE NOTICE '   - user_profiles (avec colonnes: id, name, email, role, theme)';
  RAISE NOTICE '   - user_settings (avec colonnes: user_id, theme, edit_mode_enabled, etc.)';
  RAISE NOTICE '🔒 RLS activé avec policies appropriées';
  RAISE NOTICE '⚙️ Triggers configurés pour updated_at et création automatique';
  RAISE NOTICE '═══════════════════════════════════════';
END $$;
