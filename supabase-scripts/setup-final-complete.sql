-- SCRIPT COMPLET DE RÉPARATION DE LA BASE DE DONNÉES
-- Ce script crée toutes les tables nécessaires dans le bon ordre.
-- À exécuter dans l'éditeur SQL de Supabase.

-- 1. Table ORGANIZATIONS (si elle n'existe pas déjà)
create table if not exists public.organizations (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  type text default 'fleet',
  status text default 'active',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  created_by uuid references auth.users(id),
  is_deleted boolean default false,
  deleted_at timestamp with time zone,
  description text,
  address text,
  phone text,
  email text,
  website text
);
alter table public.organizations enable row level security;
create policy "Users can view organizations they belong to" on public.organizations for select using (true); -- Permissif pour le moment
create policy "Users can create organizations" on public.organizations for insert with check (auth.role() = 'authenticated');
create policy "Users can update their organizations" on public.organizations for update using (auth.role() = 'authenticated');

-- 2. Table ORGANIZATION_MEMBERS
create table if not exists public.organization_members (
  id uuid default gen_random_uuid() primary key,
  organization_id uuid references public.organizations(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  role text default 'member',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(organization_id, user_id)
);
alter table public.organization_members enable row level security;
create policy "Users can view members" on public.organization_members for select using (true);
create policy "Users can join" on public.organization_members for insert with check (auth.role() = 'authenticated');

-- 3. Table VEHICLES (Flotte)
CREATE TABLE IF NOT EXISTS "vehicles" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "organization_id" UUID REFERENCES public.organizations(id) ON DELETE CASCADE, -- Ajouté pour multi-tenant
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
ALTER TABLE "vehicles" ENABLE ROW LEVEL SECURITY;
-- Politique permissive pour éviter les blocages immédiats
DROP POLICY IF EXISTS "Access vehicles" ON "vehicles";
CREATE POLICY "Access vehicles" ON "vehicles" FOR ALL USING (auth.role() = 'authenticated');

-- 4. Table DRIVERS (Chauffeurs)
CREATE TABLE IF NOT EXISTS "drivers" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "organization_id" UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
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
ALTER TABLE "drivers" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Access drivers" ON "drivers";
CREATE POLICY "Access drivers" ON "drivers" FOR ALL USING (auth.role() = 'authenticated');

-- 5. Table NOTES
CREATE TABLE IF NOT EXISTS "notes" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "organization_id" UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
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
ALTER TABLE "notes" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Access notes" ON "notes";
CREATE POLICY "Access notes" ON "notes" FOR ALL USING (auth.role() = 'authenticated');

-- 6. Table INTERVENTIONS
CREATE TABLE IF NOT EXISTS "interventions" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "organization_id" UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  "date" TEXT,
  "lieu" TEXT,
  "type" TEXT,
  "description" TEXT,
  "cout" NUMERIC DEFAULT 0,
  "vehiculeId" TEXT,
  "factures" JSONB DEFAULT '[]'::jsonb,
  "created_at" TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE "interventions" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Access interventions" ON "interventions";
CREATE POLICY "Access interventions" ON "interventions" FOR ALL USING (auth.role() = 'authenticated');

-- 7. Table DOCUMENTS
CREATE TABLE IF NOT EXISTS public.documents (
  id uuid default gen_random_uuid() primary key,
  organization_id uuid references public.organizations(id) on delete cascade,
  name text not null,
  category text not null,
  type text not null,
  size text not null,
  file_key text,
  signed_url text,
  uploaded_by uuid references auth.users(id),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Access documents" ON public.documents;
CREATE POLICY "Access documents" ON public.documents FOR ALL USING (auth.role() = 'authenticated');

-- 8. Table ORGANIZATION_SETTINGS
CREATE TABLE IF NOT EXISTS public.organization_settings (
  organization_id uuid references public.organizations(id) on delete cascade primary key,
  settings jsonb not null default '{}'::jsonb,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_by uuid references auth.users(id)
);
ALTER TABLE public.organization_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Access settings" ON public.organization_settings;
CREATE POLICY "Access settings" ON public.organization_settings FOR ALL USING (auth.role() = 'authenticated');

-- 9. Table TRIPS (Courses)
CREATE TABLE IF NOT EXISTS public.trips (
  id uuid default gen_random_uuid() primary key,
  organization_id uuid references public.organizations(id) on delete cascade,
  vehicle_id uuid references public.vehicles(id) on delete set null,
  driver_id uuid references public.drivers(id) on delete set null,
  start_time timestamp with time zone not null,
  end_time timestamp with time zone,
  start_address text,
  end_address text,
  distance_km numeric(10,2),
  price numeric(10,2),
  status text check (status in ('planned', 'ongoing', 'completed', 'cancelled')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);
ALTER TABLE public.trips ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Access trips" ON public.trips;
CREATE POLICY "Access trips" ON public.trips FOR ALL USING (auth.role() = 'authenticated');

-- 10. Table ACTIVITY_HISTORY (Pour les logs)
CREATE TABLE IF NOT EXISTS public.activity_history (
  id uuid default gen_random_uuid() primary key,
  organization_id uuid references public.organizations(id) on delete cascade,
  user_id uuid references auth.users(id),
  action_type text not null,
  entity_type text not null,
  entity_id text,
  details jsonb,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);
ALTER TABLE public.activity_history ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Access history" ON public.activity_history;
CREATE POLICY "Access history" ON public.activity_history FOR ALL USING (auth.role() = 'authenticated');

