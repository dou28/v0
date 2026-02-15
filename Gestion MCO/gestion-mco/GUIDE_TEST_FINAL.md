# Guide de Test Final - Résolution des Erreurs 406 et 400

## ✅ Corrections Appliquées

Toutes les corrections ont été appliquées avec succès :

1. ✅ **Colonnes créées** : `description`, `status`, et toutes les autres colonnes nécessaires
2. ✅ **Triggers corrigés** : Plus d'utilisation de `OLD` lors d'un INSERT
3. ✅ **Contraintes FK corrigées** : Référence maintenant `vehicles` au lieu de `vehicules`
4. ✅ **Contrainte CHECK sur `statut`** : Accepte toutes les valeurs nécessaires
5. ✅ **Contrainte CHECK sur `type`** : Accepte `'maintenance'` et autres valeurs

## 🧪 Étapes de Test

### 1. Vider le Cache du Navigateur

**Chrome/Edge :**
- Appuyez sur `Ctrl+Shift+Delete` (ou `Cmd+Shift+Delete` sur Mac)
- Sélectionnez "Toutes les périodes"
- Cochez :
  - ✅ Images et fichiers en cache
  - ✅ Cookies et autres données de sites
- Cliquez sur "Effacer les données"

**Firefox :**
- Appuyez sur `Ctrl+Shift+Delete`
- Sélectionnez "Tout"
- Cochez "Cache"
- Cliquez sur "Effacer maintenant"

### 2. Fermer Complètement le Navigateur

- Fermez **toutes** les fenêtres du navigateur
- Attendez 5 secondes
- Rouvrez le navigateur

### 3. Recharger la Page

- Ouvrez votre application
- Appuyez sur `Ctrl+Shift+R` (ou `Cmd+Shift+R` sur Mac) pour forcer le rechargement
- Ou appuyez sur `F5` plusieurs fois

### 4. Tester les Fonctionnalités

- ✅ Créer une nouvelle intervention
- ✅ Consulter la liste des interventions
- ✅ Vérifier la console (F12) pour les erreurs

## 🔍 Si les Erreurs Persistent

### Vérifier les Politiques RLS

Si les erreurs 406 persistent, exécutez ce script SQL dans Supabase :

```sql
-- Vérifier les politiques RLS actuelles
SELECT 
  tablename,
  policyname,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('interventions', 'clients')
ORDER BY tablename, policyname;
```

Si les politiques ne sont pas permissives (`USING (true)`), vous pouvez les rendre permissives temporairement pour tester :

```sql
-- Rendre les politiques permissives pour tester
DROP POLICY IF EXISTS "Access interventions" ON public.interventions;
CREATE POLICY "Access interventions" ON public.interventions 
  FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Access clients" ON public.clients;
CREATE POLICY "Access clients" ON public.clients 
  FOR ALL USING (true) WITH CHECK (true);

NOTIFY pgrst, 'reload schema';
```

### Attendre le Rafraîchissement du Cache Supabase

- Le cache Supabase peut prendre **1-2 minutes** pour se rafraîchir
- Attendez après avoir exécuté les scripts SQL
- Ne testez pas immédiatement

### Vérifier les Erreurs dans la Console

Ouvrez la console (F12) et vérifiez :
- Les erreurs **exactes** (code HTTP, message)
- Les **URLs** des requêtes qui échouent
- Les **données** envoyées dans les requêtes POST

## 📊 Résultat Attendu

Après toutes ces étapes, vous devriez voir :
- ✅ **Aucune erreur 400** lors des INSERT
- ✅ **Aucune erreur 406** lors des GET
- ✅ Les interventions se créent correctement
- ✅ Les interventions s'affichent correctement

## 🆘 Si Rien Ne Fonctionne

Si les erreurs persistent après toutes ces étapes :

1. **Partagez les erreurs exactes** de la console (copiez-collez le message complet)
2. **Partagez les résultats** de la vérification RLS
3. **Vérifiez** que vous êtes bien connecté avec un utilisateur authentifié

---

**Date de création :** 24/01/2026  
**Dernière mise à jour :** 24/01/2026
