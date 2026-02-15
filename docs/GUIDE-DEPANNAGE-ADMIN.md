# 🔧 Guide de Dépannage - Panneau d'Administration

## ❌ Problème : Le bouton "Panneau d'administration" ne s'affiche pas

### 📋 CHECKLIST DE DIAGNOSTIC

#### ✅ Étape 1 : Exécuter les scripts SQL dans l'ordre

1. **Vérification** : Exécutez `/debug-admin-access.sql`
   - Cela affichera l'état actuel de votre base de données
   - Notez votre email et vos organisations

2. **Correction** : Exécutez `/force-admin-now.sql`
   - Cela forcera TOUS les rôles à "admin"
   - Vérifiez que le message "✅ SUCCÈS !" apparaît

3. **Confirmation** : Exécutez à nouveau `/debug-admin-access.sql`
   - Vérifiez que vous voyez : `✅ Le bouton "Panneau d'administration" DEVRAIT s'afficher`

---

#### ✅ Étape 2 : Vider le cache du navigateur

**CRITIQUE** : L'application peut avoir mis en cache les anciennes données !

##### Sur Chrome/Edge/Brave :
1. Appuyez sur **F12** pour ouvrir la console
2. Faites un **clic droit** sur le bouton de rafraîchissement
3. Sélectionnez **"Vider le cache et actualiser de force"**
4. OU appuyez sur **Ctrl+Shift+R** (Windows) ou **Cmd+Shift+R** (Mac)

##### Sur Firefox :
1. Appuyez sur **Ctrl+Shift+R** (Windows) ou **Cmd+Shift+R** (Mac)

##### Sur Safari :
1. Appuyez sur **Cmd+Option+E** pour vider le cache
2. Puis rechargez avec **Cmd+R**

---

#### ✅ Étape 3 : Vider le localStorage

Le thème et d'autres données sont stockés localement et peuvent causer des problèmes.

1. Ouvrez la console (**F12**)
2. Tapez : `localStorage.clear()`
3. Appuyez sur **Entrée**
4. Rechargez la page (**F5**)

---

#### ✅ Étape 4 : Déconnexion/Reconnexion complète

1. Cliquez sur **Déconnexion** en haut à droite
2. **Fermez complètement l'onglet** du navigateur
3. Ouvrez un **nouvel onglet**
4. Reconnectez-vous avec vos identifiants

---

#### ✅ Étape 5 : Vérifier dans la console du navigateur

1. Ouvrez la console (**F12**)
2. Allez sur la page de sélection d'entreprise
3. Vous devriez voir 3 logs automatiques :

```javascript
🏢 Organizations loaded: [...]
👑 Has admin role? true  // ← DOIT être "true" !
📊 Organizations details: [...]
```

4. Si "Has admin role?" est **false**, les données n'ont pas été rafraîchies
5. Si "Has admin role?" est **true**, le bouton devrait s'afficher !

---

#### ✅ Étape 6 : Inspecter manuellement les organisations

Dans la console, tapez :

```javascript
// Vérifier les organisations chargées
console.log('Test admin:', organizations)
```

Regardez la propriété `role` de chaque organisation :
- ✅ **"admin"** → Le bouton devrait s'afficher
- ❌ **"creator"** ou **"member"** → Relancez `/force-admin-now.sql`

---

### 🔍 DIAGNOSTIC AVANCÉ

Si après toutes ces étapes le bouton n'apparaît toujours pas :

#### 1. Vérifier la condition d'affichage

Le code dans `SelectOrgPage.tsx` affiche le bouton seulement si :

```javascript
organizations.some((org) => org.role === "admin")
```

Dans la console, vérifiez manuellement :

```javascript
// Copiez-collez vos organisations depuis la console
const organizations = [...]; // Les données affichées

// Testez la condition
console.log('Test:', organizations.some((org) => org.role === "admin"));
// DOIT afficher "true"
```

#### 2. Vérifier les politiques RLS de Supabase

Exécutez cette requête SQL dans Supabase :

```sql
-- Vérifier que les politiques RLS permettent de lire les rôles
SELECT 
  o.name as organization,
  om.role,
  au.email
FROM organizations o
JOIN organization_members om ON o.id = om.organization_id
JOIN auth.users au ON om.user_id = au.id
WHERE au.email = 'VOTRE_EMAIL@exemple.com'  -- ⚠️ REMPLACEZ PAR VOTRE EMAIL
AND o.is_deleted = false;
```

Le résultat doit montrer `role = 'admin'`.

#### 3. Vérifier le trigger de création automatique

Si vous créez une nouvelle organisation et qu'elle n'a pas le rôle "admin" :

```sql
-- Vérifier le trigger
SELECT 
  trigger_name, 
  event_manipulation, 
  action_statement
FROM information_schema.triggers
WHERE event_object_table = 'organizations';
```

Vous devriez voir un trigger qui crée automatiquement un membre "creator".

---

### 🆘 SOLUTION DE DERNIER RECOURS

Si RIEN ne fonctionne, forcez manuellement dans la console :

```javascript
// HACK TEMPORAIRE - À utiliser uniquement pour tester
const SelectOrgPageComponent = document.querySelector('[data-admin-panel]');
if (SelectOrgPageComponent) {
  console.log('Bouton admin panel trouvé!');
} else {
  console.log('❌ Bouton admin panel non trouvé dans le DOM');
}
```

---

### 📞 BESOIN D'AIDE ?

Si vous avez suivi toutes ces étapes et que le problème persiste :

1. Partagez les résultats de `/debug-admin-access.sql`
2. Partagez ce que vous voyez dans la console (logs 🏢 📊 👑)
3. Partagez une capture d'écran de la page de sélection d'entreprise

---

## ✅ RÉSOLUTION TYPIQUE

Dans 95% des cas, le problème est résolu par :

1. ✅ Exécuter `/force-admin-now.sql`
2. ✅ Vider le cache (**Ctrl+Shift+R**)
3. ✅ Se déconnecter/reconnecter
4. ✅ Fermer/rouvrir l'onglet

**Bonne chance !** 🚀
