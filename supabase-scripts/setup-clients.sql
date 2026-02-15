-- Table CLIENTS
CREATE TABLE IF NOT EXISTS public.clients (
  id uuid default gen_random_uuid() primary key,
  organization_id uuid references public.organizations(id) on delete cascade,
  type text check (type in ('particulier', 'professionnel')),
  nom text not null,
  prenom text,
  tel text,
  email text,
  adresse text,
  code_postal text,
  ville text,
  raison_sociale text,
  siret text,
  numero_tva text,
  notes text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Access clients" ON public.clients;
CREATE POLICY "Access clients" ON public.clients FOR ALL USING (auth.role() = 'authenticated');

-- Table CLIENT_VEHICLES
CREATE TABLE IF NOT EXISTS public.client_vehicles (
  id uuid default gen_random_uuid() primary key,
  client_id uuid references public.clients(id) on delete cascade,
  immatriculation text not null,
  marque text not null,
  modele text not null,
  annee text,
  vin text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

ALTER TABLE public.client_vehicles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Access client_vehicles" ON public.client_vehicles;
CREATE POLICY "Access client_vehicles" ON public.client_vehicles FOR ALL USING (auth.role() = 'authenticated');
