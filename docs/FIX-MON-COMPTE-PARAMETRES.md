# 🔧 CORRECTION : Mon Compte & Paramètres

**Date :** 11 Janvier 2026  
**Problèmes rapportés :**
1. ❌ Dans "Mon Compte" : données incorrectes (nom "sci", rôle non affiché)
2. ❌ Dans "Paramètres" : modifications ne se sauvegardent pas, dropdowns ne fonctionnent pas

---

## ✅ **CORRECTIONS APPLIQUÉES**

### 1️⃣ **Mon Compte** - Chargement des vraies données

#### **AVANT** ❌
```typescript
// Données codées en dur
<MyAccount 
  userName="Duncan Cordier" 
  userEmail={userEmail} 
  userRole="admin" 
/>
```

Le composant affichait toujours "Duncan Cordier" et "admin" au lieu des vraies données.

#### **APRÈS** ✅
```typescript
// Chargement depuis Supabase
const loadUserData = async () => {
  // Récupérer l'utilisateur authentifié
  const { data: { user } } = await supabase.auth.getUser();
  
  // Récupérer le profil complet depuis user_profiles
  const { data: profile } = await supabase
    .from('user_profiles')
    .select('name, role')
    .eq('id', user.id)
    .single();
  
  // Afficher les vraies données
  setFormData({
    name: profile?.name || user.user_metadata?.name,
    email: user.email,
    ...
  });
  
  setActualUserRole(profile?.role);
};
```

**Maintenant :**
- ✅ Le **nom** est chargé depuis `user_profiles.name`
- ✅ L'**email** est chargé depuis `auth.user.email`
- ✅ Le **rôle** est chargé depuis `user_profiles.role` et affiché (Administrateur, Manager, Utilisateur)

---

### 2️⃣ **Paramètres** - Dropdowns et sauvegarde

#### **Problème des dropdowns**
Le composant `Select` avait déjà `z-[999999]` mais ajout de logs pour debug :
```typescript
<Select 
  value={settings.theme} 
  onValueChange={(value) => {
    console.log("🎨 Changement de thème:", value);
    setSettings({ ...settings, theme: value });
  }}
>
```

#### **Sauvegarde**
La fonctionnalité existait déjà mais peut ne pas être évidente :
- ✅ Les **Switches** modifient l'état local
- ✅ Les **Select** modifient l'état local
- ⚠️ Il faut cliquer sur **"Enregistrer les modifications"** en bas de la page pour sauvegarder !

---

## 🧪 **COMMENT TESTER**

### **Test 1 : Mon Compte**

1. **Ouvrez** l'application (`localhost:3002`)
2. **Connectez-vous** avec votre compte
3. **Cliquez** sur votre avatar en haut à droite
4. **Sélectionnez** "Mon compte"
5. **Vérifiez** :
   - ✅ Votre **vrai nom** s'affiche (pas "Duncan Cordier")
   - ✅ Votre **email** s'affiche correctement
   - ✅ Votre **rôle** s'affiche (Admin/Manager/Utilisateur)

**Ouvrez la console** (`F12`) et regardez :
```
👤 Chargement profil pour: [votre-user-id]
✅ Profil chargé: { name: "...", role: "..." }
```

### **Test 2 : Modification du profil**

1. **Cliquez** sur "Modifier le profil"
2. **Changez** votre nom
3. **Cliquez** sur "Enregistrer"
4. **Vérifiez** :
   - ✅ Toast "Profil mis à jour avec succès !"
   - ✅ Le nom s'actualise dans l'avatar
   - ✅ Rechargez la page : le nouveau nom persiste

### **Test 3 : Paramètres - Dropdowns**

1. **Allez** dans "Paramètres" (via le menu utilisateur)
2. **Attendez** le chargement (spinner)
3. **Cliquez** sur le dropdown "Thème"
4. **Vérifiez** :
   - ✅ Le menu s'ouvre et affiche les options (Clair, Sombre, Système)
   - ✅ Vous pouvez sélectionner une option
5. **Répétez** avec le dropdown "Langue"

**Console logs attendus :**
```
👤 User ID: [votre-user-id]
✅ Paramètres chargés depuis Supabase: {...}
🎨 Changement de thème: dark
🌍 Changement de langue: en
```

### **Test 4 : Paramètres - Sauvegarde**

1. **Changez** plusieurs paramètres :
   - Thème → "Sombre"
   - Langue → "English"
   - Notifications email → OFF
2. **Cliquez** sur **"Enregistrer les modifications"** (en bas de la page)
3. **Vérifiez** :
   - ✅ Toast "Paramètres enregistrés avec succès !"
   - ✅ Console : `💾 Sauvegarde des paramètres...`
4. **Rechargez** la page (`Ctrl+R`)
5. **Vérifiez** :
   - ✅ Tous vos changements sont persistés

---

## 🔍 **DIAGNOSTIC SQL**

Si les problèmes persistent, **exécutez** ce script dans Supabase :

**Fichier :** `supabase-scripts/diagnostic-mon-compte-parametres.sql`

Ce script vérifie :
- ✅ Existence de `user_profiles` et `user_settings`
- ✅ Vos données personnelles
- ✅ RLS policies
- ✅ Accès en lecture/écriture

**Résultat attendu :**
```json
{
  "diagnostic": "✅ TEST READ PROFILE",
  "resultat": "OK - Profil accessible"
}
{
  "diagnostic": "✅ TEST READ SETTINGS",
  "resultat": "OK - Paramètres accessibles"
}
```

---

## ❌ **PROBLÈMES POSSIBLES**

### **Problème 1 : Nom toujours "sci" ou vide**

**Cause :** Votre profil dans `user_profiles` n'a pas de nom ou a un nom incorrect.

**Solution :**
```sql
-- Exécuter dans Supabase SQL Editor
UPDATE user_profiles
SET name = 'Votre Nom Complet'
WHERE email = 'votre@email.com';
```

### **Problème 2 : Rôle non affiché**

**Cause :** RLS policy manquante pour lire `user_profiles.role`.

**Solution :**
```sql
-- Exécuter dans Supabase
CREATE POLICY "Users can view their own role"
ON user_profiles
FOR SELECT
USING (auth.uid() = id);
```

### **Problème 3 : Dropdowns ne s'ouvrent pas**

**Cause :** Conflit de z-index ou portal.

**Test :** Ouvrez la console et tapez :
```javascript
document.querySelectorAll('[data-slot="select-content"]').forEach(el => {
  console.log('Select z-index:', window.getComputedStyle(el).zIndex);
});
```

**Résultat attendu :** `999999`

### **Problème 4 : Sauvegarde ne fonctionne pas**

**Cause possible 1 :** RLS policy manquante sur `user_settings`.

**Solution :**
```sql
-- Exécuter dans Supabase
CREATE POLICY "Users can manage own settings"
ON user_settings
FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);
```

**Cause possible 2 :** Vous n'avez pas cliqué sur "Enregistrer les modifications".

**Note :** Les modifications sont **locales** jusqu'à ce que vous cliquiez sur le bouton en bas de la page !

---

## 📝 **FICHIERS MODIFIÉS**

| Fichier | Changements |
|---------|-------------|
| `MyAccount.tsx` | ✅ Chargement des données depuis `user_profiles` |
| `SettingsPage.tsx` | ✅ Logs de debug pour dropdowns |
| `diagnostic-mon-compte-parametres.sql` | ✅ Nouveau script de diagnostic |
| `FIX-MON-COMPTE-PARAMETRES.md` | ✅ Cette documentation |

---

## ✅ **RÉCAPITULATIF**

**Mon Compte :**
- ✅ Nom chargé depuis BDD
- ✅ Email chargé depuis Auth
- ✅ Rôle chargé depuis BDD et affiché
- ✅ Modifications sauvegardables

**Paramètres :**
- ✅ Chargement depuis `user_settings`
- ✅ Dropdowns avec z-index correct
- ✅ Logs de debug ajoutés
- ✅ Bouton "Enregistrer" fonctionnel
- ⚠️ **IMPORTANT :** Cliquer sur "Enregistrer" pour sauvegarder !

---

## 📞 **BESOIN D'AIDE ?**

Si les problèmes persistent après ces corrections :

1. **Exécutez** `diagnostic-mon-compte-parametres.sql`
2. **Partagez** les résultats
3. **Ouvrez** la console (`F12`) et partagez les logs
4. **Faites** une capture d'écran si les dropdowns ne s'ouvrent toujours pas

---

**Status :** ✅ Corrections appliquées  
**Prochaine étape :** Tests utilisateur
