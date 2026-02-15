-- Script pour créer les tables de gestion de flotte
-- Exécutez ce script dans l'éditeur SQL de Supabase

-- 1. Table VEHICLES
CREATE TABLE IF NOT EXISTS "vehicles" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "immatriculation" TEXT NOT NULL,
  "marque" TEXT NOT NULL,
  "modele" TEXT NOT NULL,
  "type" TEXT,
  "statut" TEXT,
  "chauffeur" TEXT,
  "km" TEXT,
  "kmActuel" INTEGER DEFAULT 0,
  "annee_mise_circulation" TEXT,
  "nombre_places" INTEGER DEFAULT 5,
  "derniere_revision_km" INTEGER DEFAULT 0,
  "derniere_distribution_km" INTEGER DEFAULT 0,
  "derniere_courroie_km" INTEGER DEFAULT 0,
  "intervalle_revision_km" INTEGER DEFAULT 0,
  "intervalle_distribution_km" INTEGER DEFAULT 0,
  "intervalle_courroie_km" INTEGER DEFAULT 0,
  "intervalle_vidange_km" INTEGER DEFAULT 0,
  "prochaine_vidange_km" INTEGER DEFAULT 0,
  "controle_technique" TEXT,
  "photo" TEXT,
  "isTaxi" BOOLEAN DEFAULT false,
  "date_vp" TEXT,
  "isTpmr" BOOLEAN DEFAULT false,
  "frontTireSize" TEXT,
  "rearTireSize" TEXT,
  "engineOilType" TEXT,
  "engineOilCapacity" TEXT,
  "created_at" TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Table DRIVERS
CREATE TABLE IF NOT EXISTS "drivers" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "nom" TEXT NOT NULL,
  "prenom" TEXT NOT NULL,
  "tel" TEXT,
  "email" TEXT,
  "statut" TEXT DEFAULT 'Disponible',
  "vehicule" TEXT,
  "dateEntree" TEXT,
  "visite_medicale" TEXT,
  "visite_sistel" TEXT,
  "isTaxi" BOOLEAN DEFAULT false,
  "fco_date" TEXT,
  "carte_pro_numero" TEXT,
  "carte_pro_validite" TEXT,
  "created_at" TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Table NOTES
CREATE TABLE IF NOT EXISTS "notes" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "title" TEXT NOT NULL,
  "description" TEXT,
  "completed" BOOLEAN DEFAULT false,
  "priority" TEXT DEFAULT 'medium',
  "createdBy" TEXT,
  "createdAt" TIMESTAMPTZ DEFAULT NOW(),
  "completedAt" TIMESTAMPTZ,
  "completedBy" TEXT,
  "vehicleId" TEXT,
  "vehiclePlate" TEXT,
  "driverId" TEXT,
  "driverName" TEXT
);

-- 4. Table INTERVENTIONS
CREATE TABLE IF NOT EXISTS "interventions" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "date" TEXT,
  "lieu" TEXT,
  "type" TEXT,
  "description" TEXT,
  "cout" NUMERIC DEFAULT 0,
  "vehiculeId" TEXT,
  "factures" JSONB DEFAULT '[]'::jsonb,
  "created_at" TIMESTAMPTZ DEFAULT NOW()
);

-- Activer RLS (Row Level Security)
ALTER TABLE "vehicles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "drivers" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "notes" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "interventions" ENABLE ROW LEVEL SECURITY;

-- Créer des politiques permissives pour le développement (à restreindre plus tard)
CREATE POLICY "Enable all access for authenticated users on vehicles" ON "vehicles" FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Enable all access for authenticated users on drivers" ON "drivers" FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Enable all access for authenticated users on notes" ON "notes" FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Enable all access for authenticated users on interventions" ON "interventions" FOR ALL USING (auth.role() = 'authenticated');

-- Optionnel : Politiques pour l'accès public si nécessaire (pour les tests)
-- CREATE POLICY "Enable read access for all users" ON "vehicles" FOR SELECT USING (true);
