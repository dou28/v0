# 🔧 Correction des Erreurs d'Interventions

**Date :** 28 janvier 2026  
**Problèmes corrigés :**
1. ❌ Erreur 400 : Violation de contrainte `interventions_type_check` (type "VIDANGE" non accepté)
2. ❌ Erreur 500 : Fonction Edge `vehicle-history-sheet` échoue

---

## ✅ Corrections Appliquées

### 1. Normalisation du Type d'Intervention

**Problème :** Le type d'intervention était envoyé en majuscules (`"VIDANGE"`) alors que la contrainte CHECK attend des minuscules (`'vidange'`).

**Solution :** 
- ✅ Fonction de normalisation créée dans `dataService.ts`
- ✅ Normalisation automatique avant insertion dans la base de données
- ✅ Mapping des valeurs courantes vers les valeurs acceptées

**Fichiers modifiés :**
- `src/services/dataService.ts` : Ajout de `normalizeInterventionType()`
- `src/components/VehiclesManager.tsx` : Normalisation du type avant l'appel API
- `src/components/MaintenanceManager.tsx` : Normalisation du type avant insertion

**Valeurs acceptées par la contrainte :**
- `mecanique`
- `carrosserie`
- `maintenance` (mappé vers `mecanique`)
- `vidange`
- `revision`
- `controle_technique`
- `reparation`
- `entretien`
- `autre`

### 2. Amélioration de la Gestion d'Erreurs - Edge Function

**Problème :** La fonction Edge `vehicle-history-sheet` échouait avec une erreur 500 sans message d'erreur clair.

**Solution :**
- ✅ Vérification des credentials Google Drive avant traitement
- ✅ Gestion d'erreurs améliorée avec messages explicites
- ✅ Logs d'erreur détaillés pour le débogage

**Fichier modifié :**
- `supabase/functions/vehicle-history-sheet/index.ts`

### 3. Migration SQL (Optionnelle)

**Migration créée :** `supabase/migrations/20260128_fix_intervention_type_constraint.sql`

Cette migration :
- ✅ Met à jour la contrainte CHECK pour être case-insensitive
- ✅ Crée un trigger pour normaliser automatiquement les types
- ✅ Assure la cohérence des données

**Pour appliquer la migration :**
```bash
cd "Gestion MCO/gestion-mco"
supabase db push
```

---

## 🧪 Tests à Effectuer

### Test 1 : Création d'intervention avec type "VIDANGE"
1. Créer une nouvelle intervention
2. Sélectionner le type "Vidange" (ou saisir "VIDANGE")
3. ✅ Vérifier que l'intervention est créée sans erreur 400

### Test 2 : Création d'intervention avec différents types
1. Tester avec : "Révision", "Contrôle technique", "Réparation"
2. ✅ Vérifier que tous les types sont normalisés correctement

### Test 3 : Fonction Edge vehicle-history-sheet
1. Créer une intervention avec facture
2. ✅ Vérifier que le Google Sheet est créé/mis à jour
3. ✅ Vérifier les logs si erreur (credentials Google configurés ?)

---

## ⚠️ Configuration Requise

### Pour la fonction Edge `vehicle-history-sheet`

Assurez-vous que les secrets suivants sont configurés dans Supabase :

1. **Allez dans** : Supabase Dashboard → Edge Functions → Settings → Secrets
2. **Configurez :**
   - `GOOGLE_DRIVE_CREDENTIALS` : JSON des credentials du service account Google
   - `SUPABASE_URL` : URL de votre projet Supabase
   - `SUPABASE_SERVICE_ROLE_KEY` : Clé de service Supabase

**Pour configurer les secrets :**
```bash
cd "Gestion MCO/gestion-mco"
supabase secrets set GOOGLE_DRIVE_CREDENTIALS='{"client_email":"...","private_key":"..."}'
supabase secrets set SUPABASE_URL='https://pqfatdcrzmvqlolnmxkb.supabase.co'
supabase secrets set SUPABASE_SERVICE_ROLE_KEY='votre-cle-service-role'
```

---

## 📝 Notes Importantes

1. **Normalisation automatique** : Le type est maintenant normalisé automatiquement dans le code, mais la migration SQL ajoute une couche de sécurité supplémentaire au niveau de la base de données.

2. **Compatibilité** : Les anciennes interventions avec des types en majuscules continueront de fonctionner grâce au trigger de normalisation.

3. **Performance** : La normalisation côté code est plus rapide que la normalisation côté base de données, mais les deux sont appliquées pour garantir la cohérence.

---

## 🔗 Fichiers Modifiés

- ✅ `src/services/dataService.ts`
- ✅ `src/components/VehiclesManager.tsx`
- ✅ `src/components/MaintenanceManager.tsx`
- ✅ `supabase/functions/vehicle-history-sheet/index.ts`
- ✅ `supabase/migrations/20260128_fix_intervention_type_constraint.sql` (nouveau)

---

## ✅ Résultat Attendu

Après ces corrections :
- ✅ Les interventions peuvent être créées avec n'importe quelle casse pour le type
- ✅ Les types sont automatiquement normalisés en minuscules
- ✅ La fonction Edge `vehicle-history-sheet` affiche des messages d'erreur clairs si les credentials ne sont pas configurés
- ✅ Plus d'erreur 400 "violates check constraint"
