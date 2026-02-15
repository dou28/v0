# Guide - Activer l'Exposition des Tables dans Supabase Dashboard

## ⚠️ Problème Identifié

Les erreurs **406 (Not Acceptable)** persistent malgré :
- ✅ RLS désactivé
- ✅ Toutes les colonnes existent
- ✅ Script SQL exécuté avec succès

**Cela signifie que les tables ne sont PAS exposées via l'API REST dans Supabase Dashboard.**

## 🔧 Solution : Activer l'Exposition des Tables

### Étape 1 : Accéder à Supabase Dashboard

1. Allez sur [https://supabase.com/dashboard](https://supabase.com/dashboard)
2. Connectez-vous à votre compte
3. Sélectionnez votre projet : **pqfatdcrzmvqlolnmxkb**

### Étape 2 : Aller dans l'API

1. Dans le menu de gauche, cliquez sur **"API"**
2. Cliquez sur **"Tables"** (ou allez directement dans **"Table Editor"**)

### Étape 3 : Vérifier et Activer l'Exposition

Pour chaque table (`clients`, `interventions`, `client_vehicles`) :

1. **Trouvez la table** dans la liste
2. **Cliquez sur la table** pour l'ouvrir
3. **Cherchez l'icône "œil" 👁️** ou le bouton **"Expose via API"**
4. **Activez l'exposition** si elle n'est pas activée

**OU** via SQL Editor, exécutez ce script :

```sql
-- Vérifier l'exposition actuelle (si accessible)
SELECT 
  schemaname,
  tablename,
  -- Note: Cette information n'est pas directement accessible via SQL
  -- Il faut utiliser le Dashboard
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('clients', 'interventions', 'client_vehicles');
```

### Étape 4 : Vérifier via l'API REST

1. Allez dans **"API"** → **"REST"**
2. Testez une requête GET :
   ```
   GET https://pqfatdcrzmvqlolnmxkb.supabase.co/rest/v1/clients?select=*
   ```
3. Si vous obtenez une réponse (même vide), les tables sont exposées ✅
4. Si vous obtenez une erreur 406, les tables ne sont pas exposées ❌

## 🔍 Méthode Alternative : Via Table Editor

1. Allez dans **"Table Editor"** dans le menu de gauche
2. Pour chaque table (`clients`, `interventions`, `client_vehicles`) :
   - Cliquez sur la table
   - Cherchez un bouton ou une option **"Expose via API"** ou **"API Settings"**
   - Activez l'exposition

## 🔍 Méthode Alternative : Via Settings

1. Allez dans **"Settings"** → **"API"**
2. Vérifiez la section **"Exposed Tables"** ou **"Table Exposure"**
3. Assurez-vous que `clients`, `interventions`, et `client_vehicles` sont listées
4. Si elles ne le sont pas, ajoutez-les

## 🧪 Test Direct de l'API

Après avoir activé l'exposition, testez directement dans votre navigateur :

```
https://pqfatdcrzmvqlolnmxkb.supabase.co/rest/v1/clients?select=*&apikey=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBxZmF0ZGNyem12cWxvbG5teGtiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjczNzM2OTcsImV4cCI6MjA4Mjk0OTY5N30.IE2tKnJ9PJLXY60BuRL59uuMwyaesY2SQbE_2oGC2gg
```

**Résultat attendu :**
- ✅ Si vous voyez `[]` ou des données JSON → Les tables sont exposées
- ❌ Si vous voyez une erreur 406 → Les tables ne sont pas exposées

## 📝 Checklist

- [ ] Accédé à Supabase Dashboard
- [ ] Allé dans API → Tables
- [ ] Vérifié que `clients` est exposée
- [ ] Vérifié que `interventions` est exposée
- [ ] Vérifié que `client_vehicles` est exposée
- [ ] Activé l'exposition pour toutes les tables
- [ ] Testé l'API REST directement
- [ ] Attendu 1-2 minutes
- [ ] Vidé le cache du navigateur
- [ ] Testé l'application

## 🆘 Si Vous Ne Trouvez Pas l'Option

Si vous ne trouvez pas l'option "Expose via API" dans le Dashboard :

1. **Vérifiez la version de Supabase** - Les versions récentes ont cette option
2. **Contactez le support Supabase** - Ils peuvent activer l'exposition manuellement
3. **Vérifiez les permissions** - Assurez-vous d'être administrateur du projet

## ⚠️ Note Importante

Par défaut, Supabase expose **toutes** les tables du schéma `public` via l'API REST. Si les erreurs 406 persistent malgré tout, il peut y avoir :

1. **Un problème avec le projet Supabase** - Contactez le support
2. **Un problème avec les clés API** - Vérifiez dans Settings → API
3. **Un problème de cache Supabase** - Attendez 5-10 minutes

---

**Date :** 24/01/2026  
**Dernière mise à jour :** 24/01/2026
