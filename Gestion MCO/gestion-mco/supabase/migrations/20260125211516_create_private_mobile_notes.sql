-- ============================================================================
-- CRÉATION TABLE private_mobile_notes
-- ============================================================================
-- Table pour stocker les notes mobiles privées des utilisateurs
-- RLS activé : chaque utilisateur ne voit que ses propres notes
-- ============================================================================

-- 1. Créer la table private_mobile_notes
CREATE TABLE IF NOT EXISTS public.private_mobile_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 2. Créer un index sur user_id pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_private_mobile_notes_user_id 
ON public.private_mobile_notes(user_id);

-- 3. Créer un index sur created_at pour le tri chronologique
CREATE INDEX IF NOT EXISTS idx_private_mobile_notes_created_at 
ON public.private_mobile_notes(created_at DESC);

-- 4. Activer RLS (Row Level Security)
ALTER TABLE public.private_mobile_notes ENABLE ROW LEVEL SECURITY;

-- 5. Supprimer les anciennes politiques si elles existent
DROP POLICY IF EXISTS "Users can view their own notes" ON public.private_mobile_notes;
DROP POLICY IF EXISTS "Users can insert their own notes" ON public.private_mobile_notes;
DROP POLICY IF EXISTS "Users can update their own notes" ON public.private_mobile_notes;
DROP POLICY IF EXISTS "Users can delete their own notes" ON public.private_mobile_notes;

-- 6. Politique SELECT : Les utilisateurs peuvent voir uniquement leurs propres notes
CREATE POLICY "Users can view their own notes"
  ON public.private_mobile_notes
  FOR SELECT
  USING (user_id = auth.uid());

-- 7. Politique INSERT : Les utilisateurs peuvent créer leurs propres notes
CREATE POLICY "Users can insert their own notes"
  ON public.private_mobile_notes
  FOR INSERT
  WITH CHECK (user_id = auth.uid());

-- 8. Politique UPDATE : Les utilisateurs peuvent modifier leurs propres notes
CREATE POLICY "Users can update their own notes"
  ON public.private_mobile_notes
  FOR UPDATE
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- 9. Politique DELETE : Les utilisateurs peuvent supprimer leurs propres notes
CREATE POLICY "Users can delete their own notes"
  ON public.private_mobile_notes
  FOR DELETE
  USING (user_id = auth.uid());

-- 10. Vérification finale
SELECT 
  table_name,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_name = 'private_mobile_notes'
ORDER BY ordinal_position;
