# Factures : Google Drive prioritaire, Supabase en secours (1 Go)

Supabase ne propose qu’**environ 1 Go** de stockage. Les factures sont donc gérées ainsi :

## Ordre de stockage

1. **Google Drive (prioritaire)**  
   Si vous avez connecté Google Drive dans **Mon compte**, les factures sont enregistrées dans **votre Drive** (quota personnel, bien plus que 1 Go).  
   Chemin : **Mon Drive** → [Nom organisation] → **Historique interventions** → [Immatriculation].

2. **Supabase Storage (secours)**  
   Si Drive n’est pas connecté ou si l’upload Drive échoue, la facture est enregistrée dans le bucket **documents** (Supabase = 1 Go au total).  
   Un message du type *« Facture enregistrée (Supabase = 1 Go). Connectez Google Drive dans Mon compte pour plus d’espace. »* s’affiche.

## Recommandation

Pour ne pas saturer le stockage Supabase (1 Go) :

- **Connectez Google Drive** dans **Mon compte** (une fois).
- Configurez **GOOGLE_CLIENT_ID** et **GOOGLE_CLIENT_SECRET** dans les secrets des Edge Functions Supabase (voir `docs/CREER-GOOGLE-CLIENT-ID-SECRET.md`).

Les factures iront alors dans votre Drive et resteront accessibles en cliquant sur leur nom dans l’intervention.

## Bucket "documents" (secours)

Pour que le secours Supabase fonctionne si Drive échoue :

- Exécutez la migration `supabase/migrations/20260131120000_storage_bucket_documents.sql` dans le Dashboard Supabase (SQL Editor),  
  **ou**
- Créez à la main un bucket **documents** (non public) avec des politiques **INSERT** et **SELECT** pour les utilisateurs **authenticated**.
