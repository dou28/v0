-- Vérification et création des colonnes nécessaires pour km_actuel et derniere_vidange_km
-- Exécuter si le kilométrage du véhicule ne s'enregistre pas

-- vehicles : km_actuel
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'vehicles' AND column_name = 'km_actuel') THEN
    ALTER TABLE public.vehicles ADD COLUMN km_actuel INTEGER;
  END IF;
END $$;

-- vehicles : derniere_vidange_km
ALTER TABLE public.vehicles ADD COLUMN IF NOT EXISTS derniere_vidange_km INTEGER;

-- vehicles : date_releve_km (pour la date du dernier relevé)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'vehicles' AND column_name = 'date_releve_km') THEN
    ALTER TABLE public.vehicles ADD COLUMN date_releve_km TEXT;
  END IF;
END $$;
