-- =========================================
-- FONCTION ADMIN : Créer utilisateur avec email confirmé
-- Date : 11 Janvier 2026
-- =========================================

-- Fonction pour créer un utilisateur en tant qu'admin (email auto-confirmé)
CREATE OR REPLACE FUNCTION admin_create_user(
  user_email TEXT,
  user_password TEXT,
  user_name TEXT,
  user_role TEXT DEFAULT 'user'
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER -- Exécute avec les droits du propriétaire
SET search_path = public
AS $$
DECLARE
  new_user_id UUID;
  encrypted_password TEXT;
BEGIN
  -- Vérifier que l'appelant est admin
  IF NOT EXISTS (
    SELECT 1 FROM user_profiles
    WHERE id = auth.uid()
    AND role IN ('admin', 'creator')
  ) THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Seuls les admins peuvent créer des utilisateurs'
    );
  END IF;

  -- Générer un nouvel UUID pour l'utilisateur
  new_user_id := gen_random_uuid();

  -- Hasher le mot de passe avec pgcrypto
  encrypted_password := crypt(user_password, gen_salt('bf'));

  -- Insérer directement dans auth.users avec email_confirmed_at défini
  INSERT INTO auth.users (
    id,
    instance_id,
    email,
    encrypted_password,
    email_confirmed_at,
    created_at,
    updated_at,
    raw_app_meta_data,
    raw_user_meta_data,
    is_super_admin,
    role,
    aud,
    confirmation_token
  ) VALUES (
    new_user_id,
    '00000000-0000-0000-0000-000000000000', -- Instance par défaut
    user_email,
    encrypted_password,
    NOW(), -- ✅ Email confirmé immédiatement
    NOW(),
    NOW(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    json_build_object('name', user_name, 'role', user_role)::jsonb,
    false,
    'authenticated',
    'authenticated',
    '' -- Pas besoin de token de confirmation
  );

  -- Créer le profil utilisateur
  INSERT INTO user_profiles (
    id,
    email,
    name,
    role,
    created_at
  ) VALUES (
    new_user_id,
    user_email,
    user_name,
    user_role,
    NOW()
  );

  -- Créer l'identité
  INSERT INTO auth.identities (
    id,
    user_id,
    identity_data,
    provider,
    last_sign_in_at,
    created_at,
    updated_at
  ) VALUES (
    gen_random_uuid(),
    new_user_id,
    json_build_object('sub', new_user_id::text, 'email', user_email)::jsonb,
    'email',
    NOW(),
    NOW(),
    NOW()
  );

  RETURN json_build_object(
    'success', true,
    'user_id', new_user_id,
    'message', 'Utilisateur créé avec email confirmé'
  );

EXCEPTION WHEN OTHERS THEN
  RETURN json_build_object(
    'success', false,
    'error', SQLERRM
  );
END;
$$;

DO $$ BEGIN
  RAISE NOTICE '✅ Fonction admin_create_user créée';
END $$;

-- Test de la fonction
SELECT '🧪 Test fonction admin_create_user' as info;
