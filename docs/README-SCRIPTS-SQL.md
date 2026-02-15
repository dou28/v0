# 📚 Guide complet des scripts SQL

## 🚨 PROBLÈME IDENTIFIÉ

Votre console affiche :
```
🏢 Organizations loaded: Array(0)  ← VIDE !
👑 Has admin role? false
📊 Organizations details: Array(0)
```

**Cause** : Vous n'avez **AUCUNE organisation** dans la base de données.

---

## 🎯 SOLUTION RAPIDE (3 ÉTAPES)

### ✅ ÉTAPE 1 : Créer une organisation

**Exécutez ce script EN PREMIER** :

📄 **`/create-test-organization.sql`**

Ce script :
- ✅ Trouve votre compte utilisateur
- ✅ Crée "Mon Entreprise" (type : Mécanique)
- ✅ Vous ajoute comme **ADMIN**
- ✅ Vérifie que tout fonctionne

**Résultat attendu** :
```
🎉 SUCCÈS COMPLET !
✅ Organisation trouvée : Mon Entreprise
👑 Rôle: admin ✅ ADMIN
```

---

### ✅ ÉTAPE 2 : Vider le cache

1. Appuyez sur **F12**
2. Dans la console : `localStorage.clear()`
3. Appuyez sur **Ctrl+Shift+R** (ou Cmd+Shift+R sur Mac)

---

### ✅ ÉTAPE 3 : Reconnectez-vous

1. Déconnectez-vous
2. Fermez l'onglet
3. Ouvrez un nouvel onglet
4. Reconnectez-vous

**Vous devriez voir** :
```
🏢 Organizations loaded: Array(1)  ← UNE organisation !
👑 Has admin role? true  ← TRUE !
```

---

## 📚 TOUS LES SCRIPTS DISPONIBLES

### 🔧 Scripts de correction (PRIORITAIRES)

| Script | Description | Quand l'utiliser |
|--------|-------------|------------------|
| **`/create-test-organization.sql`** ⭐ | Crée une organisation et vous ajoute comme admin | **COMMENCEZ PAR CELUI-CI** si vous n'avez pas d'organisation |
| **`/fix-no-organizations.sql`** | Diagnostic complet + création si nécessaire | Si `/create-test-organization.sql` ne suffit pas |
| **`/force-admin-now.sql`** | Force TOUS les rôles à "admin" | Si vous avez des organisations mais pas le rôle admin |

---

### 🔍 Scripts de diagnostic

| Script | Description | Ce qu'il affiche |
|--------|-------------|------------------|
| **`/debug-admin-access.sql`** | Diagnostic complet de l'accès admin | Utilisateurs, organisations, membres, rôles |
| **`/check-my-admin-status.sql`** | Vérification simple du statut | Votre rôle dans chaque organisation |
| **`/check-rls-policies.sql`** | Audit des politiques de sécurité RLS | Politiques, restrictions, problèmes |

---

### ⚙️ Scripts de configuration

| Script | Description | Quand l'utiliser |
|--------|-------------|------------------|
| **`/add-theme-column.sql`** | Ajoute la colonne "theme" à user_profiles | Pour activer le sélecteur de thème (Clair/Sombre) |
| **`/make-me-admin.sql`** | Promeut les créateurs en admin | Alternative à `/force-admin-now.sql` |

---

## 🗺️ ORDRE D'EXÉCUTION RECOMMANDÉ

### Si vous n'avez **AUCUNE** organisation :

```
1. /create-test-organization.sql  ← PRIORITÉ ABSOLUE
2. /add-theme-column.sql           ← Pour le sélecteur de thème
3. Videz le cache et reconnectez-vous
```

---

### Si vous avez des organisations mais pas le rôle admin :

```
1. /debug-admin-access.sql         ← Vérifier l'état actuel
2. /force-admin-now.sql            ← Forcer le rôle admin
3. Videz le cache et reconnectez-vous
```

---

### Si rien ne fonctionne :

```
1. /debug-admin-access.sql         ← Diagnostic
2. /check-rls-policies.sql         ← Vérifier les politiques de sécurité
3. /fix-no-organizations.sql       ← Diagnostic approfondi
4. Partagez les résultats
```

---

## 📋 CHECKLIST DE VÉRIFICATION

Après avoir exécuté les scripts :

- [ ] Le script SQL affiche "🎉 SUCCÈS COMPLET !"
- [ ] Vous avez vidé le cache (Ctrl+Shift+R)
- [ ] Vous vous êtes déconnecté
- [ ] Vous avez fermé l'onglet
- [ ] Vous avez rouvert un nouvel onglet
- [ ] Vous vous êtes reconnecté
- [ ] La console affiche `Array(1)` au lieu de `Array(0)`
- [ ] La console affiche `Has admin role? true`
- [ ] Vous voyez la carte "Mon Entreprise"
- [ ] Le bouton "Panneau d'administration" apparaît

---

## 🔍 COMMENT VÉRIFIER QUE ÇA FONCTIONNE

### Dans Supabase SQL Editor :

Exécutez cette requête rapide :

```sql
SELECT 
  au.email,
  o.name as organisation,
  om.role
FROM auth.users au
JOIN organization_members om ON au.id = om.user_id
JOIN organizations o ON om.organization_id = o.id
WHERE o.is_deleted = false;
```

**Résultat attendu** :
```
email               | organisation    | role
--------------------+-----------------+-------
votre@email.com     | Mon Entreprise  | admin
```

---

### Dans la console du navigateur (F12) :

Vous devriez voir automatiquement :

```javascript
🏢 Organizations loaded: ▶ Array(1)
    0: {id: "...", name: "Mon Entreprise", type: "mechanic", role: "admin"}

👑 Has admin role? true

📊 Organizations details: ▶ Array(1)
    0: {name: "Mon Entreprise", role: "admin", type: "mechanic"}
```

---

### Sur la page de sélection d'entreprise :

Vous devriez voir :

1. 🏢 **Une carte "Mon Entreprise"**
   - Type : Mécanique et Carrosserie
   - Rôle : Administrateur
   - Boutons : Éditer, Supprimer, Gérer les accès

2. 👑 **Un bouton "Panneau d'administration"** en haut

3. 🚪 **Un bouton "Déconnexion"** en haut à droite

4. ☀️🌙 **Un sélecteur de thème** en haut à droite

---

## 🆘 PROBLÈMES FRÉQUENTS

### ❌ "Array(0)" même après le script

**Causes** :
- Cache du navigateur
- LocalStorage non vidé
- Vous n'êtes pas déconnecté/reconnecté

**Solution** :
1. Mode navigation privée (Ctrl+Shift+N)
2. Reconnectez-vous
3. Si ça marche → C'est le cache !

---

### ❌ "Has admin role? false" malgré le script

**Causes** :
- Le rôle est "creator" ou "member" au lieu de "admin"
- Les données ne sont pas rafraîchies

**Solution** :
```sql
-- Exécutez /force-admin-now.sql
```

---

### ❌ Le bouton "Panneau d'administration" n'apparaît pas

**Causes** :
- Le rôle n'est pas "admin"
- Le composant n'a pas été rechargé

**Solution** :
1. Vérifiez la console : `Has admin role?` doit être `true`
2. Si `false` → Exécutez `/force-admin-now.sql`
3. Videz le cache et reconnectez-vous

---

## 📞 BESOIN D'AIDE ?

Si après tout ça, ça ne fonctionne toujours pas, partagez :

1. ✅ Le résultat complet de `/create-test-organization.sql`
2. ✅ Ce que vous voyez dans la console (les 3 logs)
3. ✅ Le résultat de cette requête :
   ```sql
   SELECT au.email, o.name, om.role
   FROM auth.users au
   JOIN organization_members om ON au.id = om.user_id
   JOIN organizations o ON om.organization_id = o.id;
   ```
4. ✅ Une capture d'écran de votre page

---

## 📄 FICHIERS DE DOCUMENTATION

- 📖 **`/SOLUTION-RAPIDE.md`** - Guide de résolution en 3 étapes
- 📖 **`/GUIDE-DEPANNAGE-ADMIN.md`** - Guide complet de dépannage
- 📖 **`/README-SCRIPTS-SQL.md`** - Ce fichier

---

## 🎯 RÉSUMÉ

**Pour 95% des cas** :

```bash
1. Exécutez /create-test-organization.sql
2. Exécutez /add-theme-column.sql
3. localStorage.clear() dans la console
4. Ctrl+Shift+R pour vider le cache
5. Déconnexion → Fermer l'onglet → Nouveau tab → Reconnexion
```

**Bonne chance !** 🚀
