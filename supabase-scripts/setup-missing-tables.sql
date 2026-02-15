-- Table for Documents
create table if not exists public.documents (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  category text not null,
  type text not null,
  size text not null,
  file_key text, -- R2 Key
  signed_url text, -- Temporary URL (usually generated on fly, but storing for cache if needed)
  organization_id uuid references public.organizations(id) on delete cascade,
  uploaded_by uuid references auth.users(id),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS for documents
alter table public.documents enable row level security;

create policy "Users can view documents of their organization"
  on public.documents for select
  using (
    organization_id in (
      select organization_id from public.organization_members
      where user_id = auth.uid()
    )
  );

create policy "Users can insert documents for their organization"
  on public.documents for insert
  with check (
    organization_id in (
      select organization_id from public.organization_members
      where user_id = auth.uid()
    )
  );

create policy "Users can delete documents of their organization"
  on public.documents for delete
  using (
    organization_id in (
      select organization_id from public.organization_members
      where user_id = auth.uid()
    )
  );

-- Table for Organization Settings
create table if not exists public.organization_settings (
  organization_id uuid references public.organizations(id) on delete cascade primary key,
  settings jsonb not null default '{}'::jsonb,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_by uuid references auth.users(id)
);

-- Enable RLS for settings
alter table public.organization_settings enable row level security;

create policy "Users can view settings of their organization"
  on public.organization_settings for select
  using (
    organization_id in (
      select organization_id from public.organization_members
      where user_id = auth.uid()
    )
  );

create policy "Admins can update settings of their organization"
  on public.organization_settings for update
  using (
    organization_id in (
      select organization_id from public.organization_members
      where user_id = auth.uid()
      and role in ('admin', 'owner')
    )
  );

create policy "Admins can insert settings of their organization"
  on public.organization_settings for insert
  with check (
    organization_id in (
      select organization_id from public.organization_members
      where user_id = auth.uid()
      and role in ('admin', 'owner')
    )
  );

-- Table for Trips (Courses) - Optional for now but good to have
create table if not exists public.trips (
  id uuid default gen_random_uuid() primary key,
  vehicle_id uuid references public.vehicles(id) on delete set null,
  driver_id uuid references public.drivers(id) on delete set null,
  start_time timestamp with time zone not null,
  end_time timestamp with time zone,
  start_address text,
  end_address text,
  distance_km numeric(10,2),
  price numeric(10,2),
  status text check (status in ('planned', 'ongoing', 'completed', 'cancelled')),
  organization_id uuid references public.organizations(id) on delete cascade,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS for trips
alter table public.trips enable row level security;

create policy "Users can view trips of their organization"
  on public.trips for select
  using (
    organization_id in (
      select organization_id from public.organization_members
      where user_id = auth.uid()
    )
  );

create policy "Users can insert trips for their organization"
  on public.trips for insert
  with check (
    organization_id in (
      select organization_id from public.organization_members
      where user_id = auth.uid()
    )
  );

create policy "Users can update trips of their organization"
  on public.trips for update
  using (
    organization_id in (
      select organization_id from public.organization_members
      where user_id = auth.uid()
    )
  );
