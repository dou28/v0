-- Fix missing columns in organizations table
DO $$
BEGIN
    -- Add status column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'organizations' AND column_name = 'status') THEN
        ALTER TABLE public.organizations ADD COLUMN status text DEFAULT 'active';
    END IF;

    -- Add type column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'organizations' AND column_name = 'type') THEN
        ALTER TABLE public.organizations ADD COLUMN type text DEFAULT 'fleet';
    END IF;

    -- Add is_deleted column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'organizations' AND column_name = 'is_deleted') THEN
        ALTER TABLE public.organizations ADD COLUMN is_deleted boolean DEFAULT false;
    END IF;
END $$;
