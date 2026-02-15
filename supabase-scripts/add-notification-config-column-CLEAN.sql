-- ============================================
-- 🧹 NETTOYAGE COMPLET DES NOTIFICATIONS
-- ============================================

-- Supprimer les policies existantes sur notification_emails
DROP POLICY IF EXISTS "Enable read access for organization members" ON public.notification_emails;
DROP POLICY IF EXISTS "Enable insert for organization members" ON public.notification_emails;
DROP POLICY IF EXISTS "Enable update for organization members" ON public.notification_emails;
DROP POLICY IF EXISTS "Enable delete for organization members" ON public.notification_emails;

-- Supprimer la table notification_emails si elle existe
DROP TABLE IF EXISTS public.notification_emails CASCADE;

-- Supprimer la colonne notification_config si elle existe
ALTER TABLE public.organization_settings DROP COLUMN IF EXISTS notification_config;

-- ============================================
-- ✅ CRÉATION PROPRE
-- ============================================

-- 1️⃣ Ajouter la colonne notification_config à organization_settings
ALTER TABLE public.organization_settings 
ADD COLUMN IF NOT EXISTS notification_config jsonb DEFAULT '{
  "vehicleAlerts": {
    "technicalInspection": {"enabled": true, "daysBefore": 30},
    "insurance": {"enabled": true, "daysBefore": 30},
    "oilChange": {"enabled": true, "kmBefore": 1000},
    "tires": {"enabled": true, "kmBefore": 5000},
    "battery": {"enabled": true, "monthsBefore": 1}
  },
  "driverAlerts": {
    "licenseExpiry": {"enabled": true, "daysBefore": 30},
    "medicalCertificate": {"enabled": true, "daysBefore": 30},
    "formation": {"enabled": true, "daysBefore": 15}
  }
}'::jsonb;

-- 2️⃣ Créer la table notification_emails
CREATE TABLE public.notification_emails (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL,
  email text NOT NULL,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT notification_emails_pkey PRIMARY KEY (id),
  CONSTRAINT notification_emails_organization_id_fkey 
    FOREIGN KEY (organization_id) 
    REFERENCES public.organizations(id) 
    ON DELETE CASCADE
);

-- 3️⃣ Activer RLS
ALTER TABLE public.notification_emails ENABLE ROW LEVEL SECURITY;

-- 4️⃣ Créer les policies
CREATE POLICY "Enable read access for organization members" 
ON public.notification_emails 
FOR SELECT 
USING (
  auth.uid() IN (
    SELECT user_id 
    FROM public.organization_members 
    WHERE organization_id = notification_emails.organization_id
  )
);

CREATE POLICY "Enable insert for organization members" 
ON public.notification_emails 
FOR INSERT 
WITH CHECK (
  auth.uid() IN (
    SELECT user_id 
    FROM public.organization_members 
    WHERE organization_id = notification_emails.organization_id
      AND role = 'admin'
  )
);

CREATE POLICY "Enable update for organization members" 
ON public.notification_emails 
FOR UPDATE 
USING (
  auth.uid() IN (
    SELECT user_id 
    FROM public.organization_members 
    WHERE organization_id = notification_emails.organization_id
      AND role = 'admin'
  )
);

CREATE POLICY "Enable delete for organization members" 
ON public.notification_emails 
FOR DELETE 
USING (
  auth.uid() IN (
    SELECT user_id 
    FROM public.organization_members 
    WHERE organization_id = notification_emails.organization_id
      AND role = 'admin'
  )
);

-- 5️⃣ Créer un index
CREATE INDEX IF NOT EXISTS idx_notification_emails_org_id 
ON public.notification_emails(organization_id);

-- ============================================
-- ✅ VÉRIFICATION
-- ============================================

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE '✅ NOTIFICATIONS CONFIGURÉES !';
  RAISE NOTICE '';
  RAISE NOTICE '📋 Colonne notification_config ajoutée';
  RAISE NOTICE '📧 Table notification_emails créée';
  RAISE NOTICE '🔒 4 policies RLS créées';
  RAISE NOTICE '📊 Index créé';
  RAISE NOTICE '';
  RAISE NOTICE '🎯 Prêt pour les alertes automatiques !';
  RAISE NOTICE '========================================';
END $$;
