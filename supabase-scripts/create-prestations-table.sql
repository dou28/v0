-- ============================================
-- 📊 TABLE PRESTATIONS & TARIFS
-- ============================================

-- Supprimer l'ancienne table si elle existe
DROP TABLE IF EXISTS public.prestations CASCADE;

-- Créer la table
CREATE TABLE public.prestations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL,
  
  -- Informations du service
  nom text NOT NULL,
  description text,
  categorie text NOT NULL, -- 'mecanique', 'carrosserie', 'entretien', 'reparation', 'diagnostic', 'autre'
  
  -- Tarification
  prix_ht numeric NOT NULL DEFAULT 0,
  prix_ttc numeric NOT NULL DEFAULT 0,
  tva_taux numeric DEFAULT 20, -- Taux de TVA en %
  
  -- Temps et unités
  duree_estimee numeric DEFAULT 1, -- En heures
  unite text DEFAULT 'forfait', -- 'forfait', 'heure', 'kilometre', 'piece'
  
  -- Actif/Inactif
  actif boolean DEFAULT true,
  
  -- Métadonnées
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  created_by uuid,
  
  -- Contraintes
  CONSTRAINT prestations_organization_id_fkey 
    FOREIGN KEY (organization_id) 
    REFERENCES public.organizations(id) 
    ON DELETE CASCADE
);

-- Index pour performance
CREATE INDEX idx_prestations_organization ON public.prestations(organization_id);
CREATE INDEX idx_prestations_categorie ON public.prestations(categorie);
CREATE INDEX idx_prestations_actif ON public.prestations(actif);

-- Activer RLS
ALTER TABLE public.prestations ENABLE ROW LEVEL SECURITY;

-- Policies RLS
CREATE POLICY "Membres peuvent voir les prestations"
ON public.prestations
FOR SELECT
USING (
  organization_id IN (
    SELECT organization_id 
    FROM public.organization_members 
    WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Admins peuvent créer des prestations"
ON public.prestations
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 
    FROM public.organization_members 
    WHERE user_id = auth.uid() 
      AND organization_id = prestations.organization_id
      AND role IN ('admin', 'manager')
  )
);

CREATE POLICY "Admins peuvent modifier des prestations"
ON public.prestations
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 
    FROM public.organization_members 
    WHERE user_id = auth.uid() 
      AND organization_id = prestations.organization_id
      AND role IN ('admin', 'manager')
  )
);

CREATE POLICY "Admins peuvent supprimer des prestations"
ON public.prestations
FOR DELETE
USING (
  EXISTS (
    SELECT 1 
    FROM public.organization_members 
    WHERE user_id = auth.uid() 
      AND organization_id = prestations.organization_id
      AND role = 'admin'
  )
);

-- Trigger pour updated_at
CREATE OR REPLACE FUNCTION update_prestations_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_prestations_updated_at
BEFORE UPDATE ON public.prestations
FOR EACH ROW
EXECUTE FUNCTION update_prestations_updated_at();

-- ============================================
-- 📊 DONNÉES INITIALES (Exemples)
-- ============================================

-- Mécanique
INSERT INTO public.prestations (organization_id, nom, description, categorie, prix_ht, prix_ttc, tva_taux, duree_estimee, unite) VALUES
  (
    (SELECT id FROM public.organizations WHERE name = 'Marchand & CO' LIMIT 1),
    'Révision complète',
    'Révision complète avec changement d''huile et filtres',
    'mecanique',
    150.00,
    180.00,
    20,
    2,
    'forfait'
  ),
  (
    (SELECT id FROM public.organizations WHERE name = 'Marchand & CO' LIMIT 1),
    'Changement de plaquettes',
    'Remplacement des plaquettes de frein avant ou arrière',
    'mecanique',
    80.00,
    96.00,
    20,
    1.5,
    'forfait'
  );

-- Carrosserie
INSERT INTO public.prestations (organization_id, nom, description, categorie, prix_ht, prix_ttc, tva_taux, duree_estimee, unite) VALUES
  (
    (SELECT id FROM public.organizations WHERE name = 'Marchand & CO' LIMIT 1),
    'Réparation pare-choc',
    'Réparation et peinture d''un pare-choc',
    'carrosserie',
    250.00,
    300.00,
    20,
    4,
    'forfait'
  ),
  (
    (SELECT id FROM public.organizations WHERE name = 'Marchand & CO' LIMIT 1),
    'Débosselage sans peinture',
    'Débosselage léger sans reprise de peinture',
    'carrosserie',
    120.00,
    144.00,
    20,
    2,
    'forfait'
  );

-- Entretien
INSERT INTO public.prestations (organization_id, nom, description, categorie, prix_ht, prix_ttc, tva_taux, duree_estimee, unite) VALUES
  (
    (SELECT id FROM public.organizations WHERE name = 'Marchand & CO' LIMIT 1),
    'Vidange',
    'Vidange moteur avec huile 5W30',
    'entretien',
    60.00,
    72.00,
    20,
    0.5,
    'forfait'
  ),
  (
    (SELECT id FROM public.organizations WHERE name = 'Marchand & CO' LIMIT 1),
    'Contrôle technique',
    'Passage au contrôle technique',
    'entretien',
    35.00,
    42.00,
    20,
    1,
    'forfait'
  );

-- ============================================
-- ✅ VÉRIFICATION
-- ============================================

DO $$
DECLARE
  col_count integer;
  pol_count integer;
  prest_count integer;
BEGIN
  SELECT COUNT(*) INTO col_count
  FROM information_schema.columns
  WHERE table_name = 'prestations';
  
  SELECT COUNT(*) INTO pol_count
  FROM pg_policies
  WHERE tablename = 'prestations';
  
  SELECT COUNT(*) INTO prest_count
  FROM public.prestations;
  
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE '✅ TABLE PRESTATIONS CRÉÉE !';
  RAISE NOTICE '';
  RAISE NOTICE '📋 Colonnes : %', col_count;
  RAISE NOTICE '🔒 Policies RLS : %', pol_count;
  RAISE NOTICE '📊 Prestations exemple : %', prest_count;
  RAISE NOTICE '';
  RAISE NOTICE '🎯 Prêt pour la facturation auto !';
  RAISE NOTICE '========================================';
END $$;

-- Afficher les prestations créées
SELECT 
  nom,
  categorie,
  prix_ht,
  prix_ttc,
  duree_estimee,
  unite
FROM public.prestations
ORDER BY categorie, nom;
