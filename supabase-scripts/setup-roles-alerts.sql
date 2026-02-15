-- Table ROLES
create table if not exists public.roles (
  id uuid default gen_random_uuid() primary key,
  organization_id uuid references public.organizations(id) on delete cascade,
  name text not null,
  description text,
  permissions jsonb default '[]'::jsonb,
  color text default 'blue',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- RLS for roles
alter table public.roles enable row level security;

create policy "Users can view roles of their organization"
  on public.roles for select
  using (
    organization_id in (
      select organization_id from public.organization_members
      where user_id = auth.uid()
    )
  );

create policy "Admins can manage roles"
  on public.roles for all
  using (
    organization_id in (
      select organization_id from public.organization_members
      where user_id = auth.uid()
      and role in ('admin', 'owner', 'creator')
    )
  );

-- Table SECURITY_ALERTS
create table if not exists public.security_alerts (
  id uuid default gen_random_uuid() primary key,
  organization_id uuid references public.organizations(id) on delete cascade,
  type text default 'info',
  title text not null,
  description text,
  severity text default 'medium',
  is_read boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- RLS for alerts
alter table public.security_alerts enable row level security;

create policy "Users can view alerts of their organization"
  on public.security_alerts for select
  using (
    organization_id in (
      select organization_id from public.organization_members
      where user_id = auth.uid()
    )
  );

create policy "Users can update alerts (mark as read)"
  on public.security_alerts for update
  using (
    organization_id in (
      select organization_id from public.organization_members
      where user_id = auth.uid()
    )
  );

-- Insert default roles if table is empty
insert into public.roles (name, description, permissions, color)
select 'Administrateur', 'Accès complet', '["all"]'::jsonb, 'red'
where not exists (select 1 from public.roles where name = 'Administrateur');

insert into public.roles (name, description, permissions, color)
select 'Chauffeur', 'Accès limité', '["vehicle.view", "mission.view"]'::jsonb, 'green'
where not exists (select 1 from public.roles where name = 'Chauffeur');
