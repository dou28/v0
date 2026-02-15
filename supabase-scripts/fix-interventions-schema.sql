-- Add status and priority to interventions table
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'interventions' AND column_name = 'status') THEN
        ALTER TABLE public.interventions ADD COLUMN status text DEFAULT 'scheduled';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'interventions' AND column_name = 'priority') THEN
        ALTER TABLE public.interventions ADD COLUMN priority text DEFAULT 'medium';
    END IF;
END $$;
