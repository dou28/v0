-- ============================================================================
-- Script: Ajout des champs phone et address à user_profiles
-- Date: 9 janvier 2026
-- Description: Ajoute les colonnes manquantes pour le profil utilisateur
-- ============================================================================

-- Ajouter la colonne phone
ALTER TABLE public.user_profiles 
ADD COLUMN IF NOT EXISTS phone TEXT;

-- Ajouter la colonne address
ALTER TABLE public.user_profiles 
ADD COLUMN IF NOT EXISTS address TEXT;

-- Commentaires pour documenter les colonnes
COMMENT ON COLUMN public.user_profiles.phone IS 'Numéro de téléphone de l''utilisateur';
COMMENT ON COLUMN public.user_profiles.address IS 'Adresse postale de l''utilisateur';

-- Afficher un message de confirmation
DO $$
BEGIN
  RAISE NOTICE '✅ Colonnes phone et address ajoutées à user_profiles';
END $$;
