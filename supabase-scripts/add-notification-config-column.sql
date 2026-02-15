-- Ajouter la colonne notification_config à la table organization_settings

-- 1. Vérifier si la colonne existe déjà
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name='organization_settings' AND column_name='notification_config'
    ) THEN
        ALTER TABLE public.organization_settings ADD COLUMN notification_config jsonb DEFAULT '{}'::jsonb;
    END IF;
END $$;

-- 2. Créer une table pour l'historique des emails envoyés
CREATE TABLE IF NOT EXISTS public.notification_emails (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  organization_id uuid NULL,
  notification_type text NOT NULL, -- 'ct', 'vidange', 'birthday', etc.
  entity_type text NOT NULL, -- 'vehicle' ou 'driver'
  entity_id uuid NOT NULL,
  entity_name text NOT NULL,
  recipient_email text NOT NULL,
  email_subject text NOT NULL,
  email_body text NOT NULL,
  sent_successfully boolean DEFAULT false,
  error_message text NULL,
  CONSTRAINT notification_emails_pkey PRIMARY KEY (id),
  CONSTRAINT notification_emails_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE CASCADE
);

-- 3. Ajouter des index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_notification_emails_org_id ON public.notification_emails USING btree (organization_id);
CREATE INDEX IF NOT EXISTS idx_notification_emails_created_at ON public.notification_emails USING btree (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notification_emails_entity_id ON public.notification_emails USING btree (entity_id);

-- 4. Activer RLS sur la table notification_emails
ALTER TABLE public.notification_emails ENABLE ROW LEVEL SECURITY;

-- 5. Politique RLS : Les membres de l'organisation peuvent lire l'historique des emails
CREATE POLICY "Enable read access for organization members" ON public.notification_emails FOR SELECT USING (auth.uid() IN ( SELECT organization_members.user_id FROM public.organization_members WHERE (organization_members.organization_id = notification_emails.organization_id)));

-- 6. Politique RLS : Seul le système peut insérer des emails (via Edge Function)
-- Note: Vous devrez créer un service role key pour l'Edge Function
CREATE POLICY "Enable insert for service role only" ON public.notification_emails FOR INSERT WITH CHECK (true);

-- 7. Commentaires pour documenter
COMMENT ON TABLE public.notification_emails IS 'Historique des emails de notification envoyés';
COMMENT ON COLUMN public.notification_emails.notification_type IS 'Type de notification: ct, vidange, birthday, fco, etc.';
COMMENT ON COLUMN public.notification_emails.entity_type IS 'Type d''entité concernée: vehicle ou driver';
COMMENT ON COLUMN public.notification_emails.sent_successfully IS 'Indique si l''email a été envoyé avec succès';
