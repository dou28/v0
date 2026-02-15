# Guide - Vérifier la Configuration Supabase Dashboard

## ⚠️ Problème Actuel

Les erreurs **406 (Not Acceptable)** persistent même avec :
- ✅ RLS complètement désactivé
- ✅ Toutes les colonnes existent
- ✅ Client Supabase correctement configuré

Cela signifie que le problème vient probablement de la **configuration Supabase Dashboard**.

## 🔍 Vérifications à Faire dans Supabase Dashboard

### 1. Vérifier que les Tables sont Exposées via l'API REST

1. Allez dans **Supabase Dashboard** → Votre projet
2. Allez dans **API** → **Tables**
3. Vérifiez que les tables suivantes sont **exposées** (icône oeil visible) :
   - ✅ `clients`
   - ✅ `interventions`
   - ✅ `client_vehicles`

**Si une table n'est pas exposée :**
- Cliquez sur la table
- Activez l'exposition via l'API REST

### 2. Vérifier les Clés API

1. Allez dans **Settings** → **API**
2. Vérifiez que la **clé anon** correspond à celle dans votre code :
   ```
   eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBxZmF0ZGNyem12cWxvbG5teGtiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjczNzM2OTcsImV4cCI6MjA4Mjk0OTY5N30.IE2tKnJ9PJLXY60BuRL59uuMwyaesY2SQbE_2oGC2gg
   ```

### 3. Vérifier l'URL du Projet

1. Allez dans **Settings** → **API**
2. Vérifiez que l'URL correspond à celle dans votre code :
   ```
   https://pqfatdcrzmvqlolnmxkb.supabase.co
   ```

### 4. Vérifier les Permissions de l'API

1. Allez dans **Settings** → **API**
2. Vérifiez que l'API REST est **activée**
3. Vérifiez les **permissions** pour les tables

### 5. Vérifier les Schémas Exposés

1. Allez dans **Settings** → **API**
2. Vérifiez que le schéma `public` est **exposé**
3. Vérifiez que les tables sont dans le schéma `public`

## 🔧 Solution Alternative : Réactiver RLS avec Politiques Permissives

Si les tables sont bien exposées mais que les erreurs persistent, essayez de **réactiver RLS** avec des politiques permissives :

```sql
-- Réactiver RLS
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interventions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_vehicles ENABLE ROW LEVEL SECURITY;

-- Créer des politiques permissives
CREATE POLICY "Access clients" ON public.clients 
  FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Access interventions" ON public.interventions 
  FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Access client_vehicles" ON public.client_vehicles 
  FOR ALL USING (true) WITH CHECK (true);

-- Rafraîchir
NOTIFY pgrst, 'reload schema';
```

## 🧪 Test Direct de l'API REST

Testez directement l'API REST avec curl ou Postman :

```bash
# Test GET clients
curl -X GET \
  'https://pqfatdcrzmvqlolnmxkb.supabase.co/rest/v1/clients?select=*' \
  -H 'apikey: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBxZmF0ZGNyem12cWxvbG5teGtiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjczNzM2OTcsImV4cCI6MjA4Mjk0OTY5N30.IE2tKnJ9PJLXY60BuRL59uuMwyaesY2SQbE_2oGC2gg' \
  -H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBxZmF0ZGNyem12cWxvbG5teGtiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjczNzM2OTcsImV4cCI6MjA4Mjk0OTY5N30.IE2tKnJ9PJLXY60BuRL59uuMwyaesY2SQbE_2oGC2gg'

# Test GET interventions
curl -X GET \
  'https://pqfatdcrzmvqlolnmxkb.supabase.co/rest/v1/interventions?select=*' \
  -H 'apikey: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBxZmF0ZGNyem12cWxvbG5teGtiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjczNzM2OTcsImV4cCI6MjA4Mjk0OTY5N30.IE2tKnJ9PJLXY60BuRL59uuMwyaesY2SQbE_2oGC2gg' \
  -H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBxZmF0ZGNyem12cWxvbG5teGtiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjczNzM2OTcsImV4cCI6MjA4Mjk0OTY5N30.IE2tKnJ9PJLXY60BuRL59uuMwyaesY2SQbE_2oGC2gg'
```

Si ces requêtes curl fonctionnent mais pas l'application, le problème vient de l'application (cache, en-têtes, etc.).

## 📝 Checklist

- [ ] Tables exposées via API REST dans Dashboard
- [ ] Clés API correctes
- [ ] URL du projet correcte
- [ ] API REST activée
- [ ] Schéma `public` exposé
- [ ] Test curl/Postman effectué

## 🆘 Si Rien Ne Fonctionne

Si après toutes ces vérifications les erreurs 406 persistent :

1. **Contactez le support Supabase** - Il peut y avoir un problème avec votre projet
2. **Vérifiez les logs Supabase** - Dashboard → Logs → API
3. **Créez un nouveau projet Supabase** - Pour tester si le problème vient du projet

---

**Date :** 24/01/2026
