# 🚀 GUIDE DE REDÉMARRAGE PROPRE

## ✅ OBJECTIF
Repartir avec une organisation "SCI" vide et tester chaque fonctionnalité une par une.

---

## 📋 ÉTAPE 1 : NETTOYER L'ORGANISATION

1. **Ouvrez Supabase Dashboard** → https://supabase.com
2. **SQL Editor** → Nouvelle requête
3. **Copiez-collez** le contenu de `supabase-scripts/RESET-ORGANIZATION-SCI.sql`
4. **Exécutez** le script
5. **Vérifiez** : Vous devriez voir :
   ```
   ✅ Clients supprimés : X
   ✅ Prestations supprimées : X
   ✅ Véhicules supprimés : X
   ✅ Chauffeurs supprimés : X
   ```

---

## 📋 ÉTAPE 2 : RELANCER L'APPLICATION

1. **Fermez l'application** complètement
2. **Relancez** `Gestion D'entreprises.exe`
3. **Connectez-vous** avec votre compte Google
4. **Sélectionnez "SCI"**

---

## 📋 ÉTAPE 3 : VÉRIFIER LE TABLEAU DE BORD

Sur le **Tableau de bord**, vous devriez voir :
- ✅ **Véhicules actifs : 0**
- ✅ **Chauffeurs : 0**
- ✅ **Dépenses : 0€**

✨ **Si c'est le cas → C'EST PROPRE !**

---

## 📋 ÉTAPE 4 : TESTER LES FONCTIONNALITÉS UNE PAR UNE

### **4.1 - Créer un Client**

1. **Menu** → **"Clients"**
2. **Cliquez** sur **"+ Nouveau Client"** (en haut à droite)
3. **Remplissez** :
   - Type : **Particulier**
   - Nom : **Dupont**
   - Prénom : **Jean**
   - Téléphone : **06 12 34 56 78**
4. **Cliquez** sur **"Créer"**
5. ✅ **Vérification** : Le client apparaît dans la liste

---

### **4.2 - Créer des Prestations**

1. **Menu** → **"Tarifs"**
2. **Cliquez** sur **"+ Nouvelle Prestation"**
3. **Remplissez** :
   - Nom : **Vidange**
   - Catégorie : **entretien**
   - Prix HT : **60**
   - TVA : **20%** (calcul auto TTC = 72€)
4. **Cliquez** sur **"Créer"**
5. ✅ **Vérification** : La prestation apparaît avec le prix TTC calculé

**Répétez** pour créer 5-6 prestations.

---

### **4.3 - Créer un Véhicule**

1. **Menu** → **"Véhicules"**
2. **Cliquez** sur **"+ Ajouter un véhicule"**
3. **Remplissez** :
   - Immatriculation : **AB-123-CD**
   - Marque : **Peugeot**
   - Modèle : **308**
   - **Client** : Sélectionnez **Dupont Jean**
4. **Enregistrez**
5. ✅ **Vérification** : Le véhicule apparaît lié au client Dupont

---

### **4.4 - Créer un Ordre de Réparation (OR) avec Facturation Auto**

1. **Menu** → **"Maintenance"**
2. **Cliquez** sur **"+ Ajouter une intervention"**
3. **Remplissez** :
   - **Client** : Dupont Jean
   - **Véhicule** : AB-123-CD (filtre automatique)
   - **Type** : Révision
   - **Date** : Aujourd'hui
4. **Section "Prestations"** :
   - Sélectionnez **"Vidange"** → Prix s'affiche : 60€ HT
   - Sélectionnez **"Changement plaquettes"** → Prix s'affiche
   - **Total HT** se calcule automatiquement
   - **TVA 20%** s'applique
   - **Total TTC** s'affiche
5. **Enregistrez**
6. ✅ **Vérification** : L'OR apparaît avec le coût total calculé

---

### **4.5 - Vérifier les Alertes Visuelles**

1. **Retournez au Tableau de bord**
2. **Section "État de la Flotte"** :
   - 🟢 **Véhicules** : Badge vert si tout OK
   - 🟠 **Documents** : Badge orange si CT proche
   - 🔴 **Maintenance** : Badge rouge si urgent

---

## 🎨 ÉTAPE 5 : VÉRIFIER LE DESIGN

**Le design doit être :**
- 🟣 Fond : **Dégradé Violet (#2e1065) → Bleu (#3b82f6)**
- 🔮 Cartes : **Glassmorphism** (transparence + flou)
- 📝 Inputs : **Fond violet foncé + Texte blanc**
- 🎯 Boutons : **Dégradé violet/bleu**
- ❌ **AUCUN blanc ou gris**

---

## ✅ CHECKLIST FINALE

- [ ] Organisation "SCI" nettoyée
- [ ] Dashboard affiche 0 véhicules, 0 chauffeurs
- [ ] Création client fonctionne
- [ ] Création prestations fonctionne
- [ ] Calcul HT/TTC automatique
- [ ] Lien Client → Véhicule fonctionne
- [ ] OR avec prestations fonctionne
- [ ] Alertes visuelles s'affichent
- [ ] Design Cyber-Modern complet

---

## 🆘 EN CAS DE PROBLÈME

**Ouvrez la console (F12)** et cherchez :
- ❌ Erreurs rouges
- 🟡 Warnings jaunes
- 📊 Logs de debug (🎯, ✅, ❌)

**Envoyez-moi une capture d'écran** de la console + de la page problématique !
