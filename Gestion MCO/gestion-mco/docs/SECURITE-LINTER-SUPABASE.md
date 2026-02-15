# Corrections Linter Sécurité Supabase

## Migrations créées

1. **20260129_enable_rls_clients_interventions.sql** – RLS activé sur `clients`, `client_vehicles`, `interventions`, `drivers_archive`
2. **20260129_fix_rls_auth_initplan.sql** – Optimisation `auth.uid()` → `(select auth.uid())` sur vehicles et user_google_drive_tokens
3. **20260129_fix_linter_security_warnings.sql** – `search_path` sur les fonctions + suppression de la politique permissive sur `user_google_drive_tokens`

## Action manuelle : Leaked Password Protection

Le linter signale : **Leaked password protection is currently disabled**.

### Procédure

1. Ouvrir **Supabase Dashboard** → projet
2. **Authentication** → **Providers** → **Email**
3. Dans la section **Password**, activer **Leaked password protection**
4. Supabase utilisera HaveIBeenPwned.org pour bloquer les mots de passe déjà compromis

Documentation : https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection
