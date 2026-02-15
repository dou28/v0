-- Table pour l'historique des actions (audit log)
CREATE TABLE IF NOT EXISTS audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  user_email TEXT NOT NULL,
  action_type TEXT NOT NULL, -- 'delete', 'restore', 'create', 'update', 'permanent_delete'
  entity_type TEXT NOT NULL, -- 'driver', 'vehicle', 'organization', 'user'
  entity_id UUID NOT NULL,
  entity_name TEXT, -- Nom de l'entité pour affichage
  metadata JSONB, -- Données supplémentaires (ancien état, etc.)
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index pour performance
CREATE INDEX idx_audit_log_org ON audit_log(organization_id, created_at DESC);
CREATE INDEX idx_audit_log_entity ON audit_log(entity_type, entity_id);
CREATE INDEX idx_audit_log_user ON audit_log(user_email, created_at DESC);

-- Vue pour les éléments supprimés récupérables
CREATE OR REPLACE VIEW deleted_items AS
SELECT 
  'driver' as entity_type,
  d.id as entity_id,
  d.organization_id,
  CONCAT(d.prenom, ' ', d.nom) as entity_name,
  d.deleted_at,
  al.user_email as deleted_by,
  al.created_at as deletion_date
FROM drivers d
LEFT JOIN LATERAL (
  SELECT user_email, created_at 
  FROM audit_log 
  WHERE entity_id = d.id 
    AND entity_type = 'driver' 
    AND action_type = 'delete'
  ORDER BY created_at DESC 
  LIMIT 1
) al ON true
WHERE d.is_deleted = true

UNION ALL

SELECT 
  'vehicle' as entity_type,
  v.id as entity_id,
  v.organization_id,
  COALESCE(v.plate_number, v.immatriculation, 'Véhicule sans plaque') as entity_name,
  v.deleted_at,
  al.user_email as deleted_by,
  al.created_at as deletion_date
FROM vehicles v
LEFT JOIN LATERAL (
  SELECT user_email, created_at 
  FROM audit_log 
  WHERE entity_id = v.id 
    AND entity_type = 'vehicle' 
    AND action_type = 'delete'
  ORDER BY created_at DESC 
  LIMIT 1
) al ON true
WHERE v.is_deleted = true;

-- Fonction pour logger automatiquement les suppressions
CREATE OR REPLACE FUNCTION log_deletion()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.is_deleted = true AND (OLD.is_deleted IS NULL OR OLD.is_deleted = false) THEN
    INSERT INTO audit_log (
      organization_id,
      user_email,
      action_type,
      entity_type,
      entity_id,
      entity_name,
      metadata
    ) VALUES (
      NEW.organization_id,
      COALESCE(current_setting('app.current_user_email', true), 'system'),
      'delete',
      TG_TABLE_NAME,
      NEW.id,
      CASE 
        WHEN TG_TABLE_NAME = 'drivers' THEN CONCAT(NEW.prenom, ' ', NEW.nom)
        WHEN TG_TABLE_NAME = 'vehicles' THEN COALESCE(NEW.plate_number, NEW.immatriculation)
        ELSE NEW.id::text
      END,
      jsonb_build_object('deleted_at', NEW.deleted_at)
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Triggers pour auto-logging
DROP TRIGGER IF EXISTS log_driver_deletion ON drivers;
CREATE TRIGGER log_driver_deletion
  AFTER UPDATE ON drivers
  FOR EACH ROW
  EXECUTE FUNCTION log_deletion();

DROP TRIGGER IF EXISTS log_vehicle_deletion ON vehicles;
CREATE TRIGGER log_vehicle_deletion
  AFTER UPDATE ON vehicles
  FOR EACH ROW
  EXECUTE FUNCTION log_deletion();

-- Fonction pour restaurer un élément
CREATE OR REPLACE FUNCTION restore_item(
  p_entity_type TEXT,
  p_entity_id UUID,
  p_user_email TEXT
)
RETURNS BOOLEAN AS $$
DECLARE
  v_org_id UUID;
  v_entity_name TEXT;
BEGIN
  IF p_entity_type = 'driver' THEN
    UPDATE drivers 
    SET is_deleted = false, deleted_at = NULL 
    WHERE id = p_entity_id
    RETURNING organization_id, CONCAT(prenom, ' ', nom) INTO v_org_id, v_entity_name;
  ELSIF p_entity_type = 'vehicle' THEN
    UPDATE vehicles 
    SET is_deleted = false, deleted_at = NULL 
    WHERE id = p_entity_id
    RETURNING organization_id, COALESCE(plate_number, immatriculation) INTO v_org_id, v_entity_name;
  ELSE
    RETURN false;
  END IF;

  IF FOUND THEN
    INSERT INTO audit_log (organization_id, user_email, action_type, entity_type, entity_id, entity_name)
    VALUES (v_org_id, p_user_email, 'restore', p_entity_type, p_entity_id, v_entity_name);
    RETURN true;
  END IF;

  RETURN false;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction pour suppression définitive
CREATE OR REPLACE FUNCTION permanent_delete_item(
  p_entity_type TEXT,
  p_entity_id UUID,
  p_user_email TEXT
)
RETURNS BOOLEAN AS $$
DECLARE
  v_org_id UUID;
  v_entity_name TEXT;
BEGIN
  -- Récupérer les infos avant suppression
  IF p_entity_type = 'driver' THEN
    SELECT organization_id, CONCAT(prenom, ' ', nom) INTO v_org_id, v_entity_name
    FROM drivers WHERE id = p_entity_id;
    
    DELETE FROM drivers WHERE id = p_entity_id AND is_deleted = true;
  ELSIF p_entity_type = 'vehicle' THEN
    SELECT organization_id, COALESCE(plate_number, immatriculation) INTO v_org_id, v_entity_name
    FROM vehicles WHERE id = p_entity_id;
    
    DELETE FROM vehicles WHERE id = p_entity_id AND is_deleted = true;
  ELSE
    RETURN false;
  END IF;

  IF FOUND THEN
    INSERT INTO audit_log (organization_id, user_email, action_type, entity_type, entity_id, entity_name)
    VALUES (v_org_id, p_user_email, 'permanent_delete', p_entity_type, p_entity_id, v_entity_name);
    RETURN true;
  END IF;

  RETURN false;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON TABLE audit_log IS 'Historique de toutes les actions utilisateurs pour audit et traçabilité';
COMMENT ON VIEW deleted_items IS 'Vue des éléments supprimés (soft delete) récupérables';
