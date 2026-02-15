-- Table budget_settings
CREATE TABLE IF NOT EXISTS public.budget_settings (
  id uuid default gen_random_uuid() primary key,
  organization_id uuid references public.organizations(id) on delete cascade,
  monthly_budget numeric default 5000,
  quarterly_budget numeric default 15000,
  annual_budget numeric default 60000,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Table expense_categories
CREATE TABLE IF NOT EXISTS public.expense_categories (
  id uuid default gen_random_uuid() primary key,
  organization_id uuid references public.organizations(id) on delete cascade,
  name text not null,
  amount numeric not null,
  period text check (period in ('monthly', 'quarterly', 'annual')),
  type text check (type in ('expense', 'income')),
  color text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Table transactions
CREATE TABLE IF NOT EXISTS public.transactions (
  id uuid default gen_random_uuid() primary key,
  organization_id uuid references public.organizations(id) on delete cascade,
  label text not null,
  amount numeric not null,
  date date not null,
  type text check (type in ('expense', 'income')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- RLS
ALTER TABLE public.budget_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expense_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Access budget_settings" ON public.budget_settings;
CREATE POLICY "Access budget_settings" ON public.budget_settings FOR ALL USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Access expense_categories" ON public.expense_categories;
CREATE POLICY "Access expense_categories" ON public.expense_categories FOR ALL USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Access transactions" ON public.transactions;
CREATE POLICY "Access transactions" ON public.transactions FOR ALL USING (auth.role() = 'authenticated');
