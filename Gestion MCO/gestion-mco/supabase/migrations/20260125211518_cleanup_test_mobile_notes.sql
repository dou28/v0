-- ============================================================================
-- NETTOYAGE DES NOTES MOBILES DE TEST
-- ============================================================================
-- Script pour nettoyer les données de test créées par Playwright
-- Règle 800 : Nettoyage automatique des données de test
-- ============================================================================

-- Fonction pour nettoyer les notes mobiles de test
CREATE OR REPLACE FUNCTION cleanup_test_mobile_notes()
RETURNS TABLE(deleted_count INTEGER) AS $$
DECLARE
  deleted_rows INTEGER;
BEGIN
  -- Supprimer les notes contenant "TEST_PLAYWRIGHT_" dans le contenu
  DELETE FROM public.private_mobile_notes
  WHERE content ILIKE '%TEST_PLAYWRIGHT_%'
     OR content ILIKE '%TEST_TEMP_%'
     OR content ILIKE '%TEST_%';
  
  GET DIAGNOSTICS deleted_rows = ROW_COUNT;
  
  RETURN QUERY SELECT deleted_rows;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Commentaire pour documenter la fonction
COMMENT ON FUNCTION cleanup_test_mobile_notes() IS 
'Nettoie les notes mobiles de test créées par Playwright ou autres outils de test. Règle 800.';

-- Exemple d'utilisation:
-- SELECT * FROM cleanup_test_mobile_notes();
