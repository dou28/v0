-- ============================================================================
-- PRÉVENTION : ÉVITER LA SUPPRESSION ACCIDENTELLE DES CHAUFFEURS
-- ============================================================================
-- Ce script ajoute un système de soft delete pour protéger les données
-- ============================================================================

-- ============================================================================
-- ÉTAPE 1 : AJOUTER UNE COLONNE is_deleted (soft delete)
-- ============================================================================

-- Ajouter la colonne is_deleted si elle n'existe pas
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'drivers' AND column_name = 'is_deleted'
  ) THEN
    ALTER TABLE drivers ADD COLUMN is_deleted BOOLEAN DEFAULT false NOT NULL;
    RAISE NOTICE '✅ Colonne is_deleted ajoutée';
  ELSE
    RAISE NOTICE 'ℹ️ Colonne is_deleted existe déjà';
  END IF;
END $$;

-- Ajouter une colonne deleted_at pour tracer les suppressions
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'drivers' AND column_name = 'deleted_at'
  ) THEN
    ALTER TABLE drivers ADD COLUMN deleted_at TIMESTAMPTZ;
    RAISE NOTICE '✅ Colonne deleted_at ajoutée';
  ELSE
    RAISE NOTICE 'ℹ️ Colonne deleted_at existe déjà';
  END IF;
END $$;

-- ============================================================================
-- ÉTAPE 2 : CRÉER UNE TABLE D'ARCHIVE
-- ============================================================================

CREATE TABLE IF NOT EXISTS drivers_archive (
  id UUID PRIMARY KEY,
  organization_id UUID,
  nom TEXT NOT NULL,
  prenom TEXT NOT NULL,
  tel TEXT,
  email TEXT,
  statut TEXT,
  vehicule TEXT,
  dateEntree TEXT,
  visite_medicale TEXT,
  visite_sistel TEXT,
  isTaxi BOOLEAN,
  fco_date TEXT,
  carte_pro_numero TEXT,
  carte_pro_validite TEXT,
  created_at TIMESTAMPTZ,
  archived_at TIMESTAMPTZ DEFAULT NOW(),
  archived_by UUID REFERENCES auth.users(id)
);

-- Index pour améliorer les recherches
CREATE INDEX IF NOT EXISTS idx_drivers_archive_org ON drivers_archive(organization_id);
CREATE INDEX IF NOT EXISTS idx_drivers_archive_date ON drivers_archive(archived_at);

-- ============================================================================
-- ÉTAPE 3 : CRÉER UN TRIGGER POUR ARCHIVER AVANT SUPPRESSION
-- ============================================================================

-- Fonction pour archiver avant suppression
CREATE OR REPLACE FUNCTION archive_driver_before_delete()
RETURNS TRIGGER AS $$
BEGIN
  -- Archiver le chauffeur avant suppression
  -- Note: Utilisation de OLD."dateEntree" avec guillemets car la colonne est en camelCase
  INSERT INTO drivers_archive (
    id, organization_id, nom, prenom, tel, email, statut, vehicule,
    dateEntree, visite_medicale, visite_sistel, isTaxi, fco_date,
    carte_pro_numero, carte_pro_validite, created_at, archived_by
  ) VALUES (
    OLD.id, 
    OLD.organization_id, 
    OLD.nom, 
    OLD.prenom, 
    OLD.tel, 
    OLD.email,
    OLD.statut, 
    OLD.vehicule, 
    OLD."dateEntree",  -- Utiliser les guillemets pour camelCase
    OLD.visite_medicale,
    OLD.visite_sistel, 
    OLD."isTaxi",  -- Utiliser les guillemets pour camelCase
    OLD.fco_date, 
    OLD.carte_pro_numero,
    OLD.carte_pro_validite, 
    OLD.created_at, 
    auth.uid()
  );
  RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Créer le trigger
DROP TRIGGER IF EXISTS trigger_archive_driver_before_delete ON drivers;
CREATE TRIGGER trigger_archive_driver_before_delete
  BEFORE DELETE ON drivers
  FOR EACH ROW
  EXECUTE FUNCTION archive_driver_before_delete();

-- ============================================================================
-- ÉTAPE 4 : MODIFIER LES POLITIQUES RLS POUR IGNORER is_deleted
-- ============================================================================

-- Mettre à jour les politiques pour exclure les chauffeurs supprimés
DROP POLICY IF EXISTS "Users can view drivers of their organization" ON drivers;
CREATE POLICY "Users can view drivers of their organization"
  ON drivers
  FOR SELECT
  USING (
    is_deleted = false
    AND (
      auth.role() = 'authenticated'
      OR organization_id IN (
        SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
      )
    )
  );

-- ============================================================================
-- ÉTAPE 5 : CRÉER UNE FONCTION DE RESTAURATION
-- ============================================================================

-- Fonction pour restaurer un chauffeur depuis l'archive
CREATE OR REPLACE FUNCTION restore_driver_from_archive(driver_archive_id UUID)
RETURNS UUID AS $$
DECLARE
  restored_id UUID;
BEGIN
  -- Récupérer depuis l'archive
  INSERT INTO drivers (
    id, organization_id, nom, prenom, tel, email, statut, vehicule,
    "dateEntree", visite_medicale, visite_sistel, "isTaxi", fco_date,
    carte_pro_numero, carte_pro_validite, created_at, is_deleted
  )
  SELECT 
    id, organization_id, nom, prenom, tel, email, statut, vehicule,
    dateEntree, visite_medicale, visite_sistel, isTaxi, fco_date,
    carte_pro_numero, carte_pro_validite, created_at, false
  FROM drivers_archive
  WHERE id = driver_archive_id
  RETURNING id INTO restored_id;
  
  -- Supprimer de l'archive après restauration
  DELETE FROM drivers_archive WHERE id = driver_archive_id;
  
  RETURN restored_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- VÉRIFICATION
-- ============================================================================

SELECT 
  'PRÉVENTION ACTIVÉE' as etape,
  (SELECT COUNT(*) FROM drivers WHERE is_deleted = false) as chauffeurs_actifs,
  (SELECT COUNT(*) FROM drivers_archive) as chauffeurs_archives;

-- ============================================================================
-- UTILISATION FUTURE
-- ============================================================================
-- Pour "supprimer" un chauffeur (soft delete) :
--   UPDATE drivers SET is_deleted = true, deleted_at = NOW() WHERE id = '...';
--
-- Pour restaurer depuis l'archive :
--   SELECT restore_driver_from_archive('id-du-chauffeur');
--
-- Pour voir les chauffeurs archivés :
--   SELECT * FROM drivers_archive ORDER BY archived_at DESC;
-- ============================================================================
