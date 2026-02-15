-- Add Taxi specific columns to vehicles table
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'vehicles' AND column_name = 'ads_commune') THEN
        ALTER TABLE public.vehicles ADD COLUMN ads_commune text;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'vehicles' AND column_name = 'ads_postal_code') THEN
        ALTER TABLE public.vehicles ADD COLUMN ads_postal_code text;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'vehicles' AND column_name = 'departure_city') THEN
        ALTER TABLE public.vehicles ADD COLUMN departure_city text;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'vehicles' AND column_name = 'departure_city_postal_code') THEN
        ALTER TABLE public.vehicles ADD COLUMN departure_city_postal_code text;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'vehicles' AND column_name = 'departure_lat') THEN
        ALTER TABLE public.vehicles ADD COLUMN departure_lat numeric;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'vehicles' AND column_name = 'departure_lng') THEN
        ALTER TABLE public.vehicles ADD COLUMN departure_lng numeric;
    END IF;
END $$;

-- Add Taxi specific columns to organizations table
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'organizations' AND column_name = 'siret') THEN
        ALTER TABLE public.organizations ADD COLUMN siret text;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'organizations' AND column_name = 'contacts') THEN
        ALTER TABLE public.organizations ADD COLUMN contacts jsonb DEFAULT '[]'::jsonb;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'organizations' AND column_name = 'pro_cards') THEN
        ALTER TABLE public.organizations ADD COLUMN pro_cards jsonb DEFAULT '[]'::jsonb;
    END IF;
END $$;
