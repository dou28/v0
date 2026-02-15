# 🚀 Guide de Démarrage Rapide

## Bienvenue dans votre Application de Gestion de Flotte MCO !

Cette application vous permet de gérer vos véhicules, chauffeurs et entreprises avec une interface moderne en 3D.

---

## ⚡ Démarrage en 3 Étapes

### 1️⃣ Premier Lancement (Configuration Initiale)

Lors du **premier démarrage**, l'application détecte qu'aucun administrateur n'existe et vous guide automatiquement.

**Ce qui se passe:**
1. L'application vérifie la configuration
2. Affiche l'écran "Configuration Initiale"
3. Vous demande de créer le premier administrateur

**À faire:**
- ✍️ Entrez votre **email**
- ✍️ Choisissez un **nom**
- 🔒 Définissez un **mot de passe** (minimum 6 caractères)
- ✅ Cliquez sur **"Créer l'administrateur"**
- ✅ Cliquez sur **"Terminer la configuration"**

---

### 2️⃣ Connexion

Après la configuration (ou lors des prochaines visites), vous arrivez sur la page de connexion.

**À faire:**
- 📧 Entrez votre **email**
- 🔒 Entrez votre **mot de passe**
- ✅ Cliquez sur **"Se connecter"**

**Astuce:** Le système se souvient de votre session. Si vous fermez et rouvrez le navigateur, vous serez automatiquement reconnecté !

---

### 3️⃣ Sélection d'Entreprise

Après connexion, vous accédez à la page de sélection d'entreprise.

**Si vous êtes administrateur:**
- 👑 Bouton **"Panneau d'administration"** visible en haut
- 🏢 Vous voyez **toutes** les entreprises
- ➕ Vous pouvez **créer** de nouvelles entreprises

**Si vous n'avez pas encore d'entreprise:**
- 📋 Message "Aucune organisation trouvée"
- ➕ Bouton pour **"Créer votre première organisation"**

**Si vous avez des entreprises:**
- 🏢 Cliquez sur une **carte d'entreprise** pour y accéder
- ⚙️ Gérez les accès avec le bouton **"Gérer les accès"**
- ✏️ Éditez ou supprimez avec les icônes en haut à droite

---

## 🏢 Créer Votre Première Entreprise

1. Cliquez sur la carte **"+ Créer une entreprise"**
2. Entrez le **nom de l'entreprise**
3. Choisissez le **type d'entreprise**:
   - 🚗 **Gestion de Flotte** - Pour gérer une flotte de véhicules
   - 🔧 **Mécanique et Carrosserie** - Pour un garage
   - 💰 **Gestion Budgétaire** - Pour suivre les finances
   - 🚕 **Flotte de Taxi** - Pour une compagnie de taxis
   - 🏢 **Entreprise** - Type générique
4. Cliquez sur **"Créer"**
5. ✅ Votre entreprise est créée !

---

## 👑 Panneau d'Administration (Administrateurs Uniquement)

Si vous êtes administrateur, vous avez accès au **Panneau d'Administration** complet.

**Fonctionnalités:**

### 📊 Dashboard Admin
- Vue d'ensemble du système
- Statistiques en temps réel
- Nombre d'utilisateurs, organisations, véhicules, etc.

### 👥 Gestion des Utilisateurs
- **Créer** de nouveaux utilisateurs
- **Modifier** les informations
- **Supprimer** des utilisateurs
- **Assigner** des rôles (admin, utilisateur)

### 🏢 Gestion des Organisations
- **Créer** des organisations
- **Modifier** les informations
- **Supprimer** des organisations
- **Gérer** les membres de chaque organisation

### 🚗 Gestion des Véhicules
- **Ajouter** des véhicules
- **Modifier** les informations
- **Supprimer** des véhicules
- **Suivre** l'historique

### 👨‍✈️ Gestion des Chauffeurs
- **Ajouter** des chauffeurs
- **Modifier** les informations
- **Supprimer** des chauffeurs
- **Assigner** à des véhicules

### 📜 Historique Complet
- **Voir** toutes les actions du système
- **Filtrer** par date, utilisateur, type d'action
- **Auditer** les modifications

---

## 🎨 Personnalisation

### Changer le Thème

En haut à droite de l'écran, cliquez sur l'icône de thème:
- ☀️ **Clair** - Thème lumineux
- 🌙 **Sombre** - Thème sombre
- 💻 **Système** - S'adapte à votre système d'exploitation

Le thème est **sauvegardé automatiquement** et persiste entre les sessions.

---

## 🔒 Gestion des Accès aux Entreprises

Vous pouvez définir qui a accès à quelle entreprise.

**Pour gérer les accès:**
1. Sur la page de sélection d'entreprise
2. Cliquez sur **"Gérer les accès"** d'une entreprise
3. Vous pouvez:
   - ➕ **Ajouter** des utilisateurs
   - 🎭 **Définir** leur rôle (admin, membre)
   - ❌ **Retirer** des utilisateurs

**Rôles disponibles:**
- 👑 **Admin** - Accès complet, peut tout faire
- 👤 **Membre** - Accès en lecture/écriture
- 👁️ **Lecture seule** - Peut seulement consulter

---

## 🔍 Outils de Diagnostic (Si Problème)

Si vous rencontrez un problème, ouvrez la **console du navigateur** (touche F12) et tapez:

### Vérifier la Session
```javascript
checkSession()
```
Affiche votre session actuelle et le token JWT.

### Vérifier le Token
```javascript
checkToken()
```
Analyse votre token d'authentification.

### Forcer une Reconnexion
```javascript
forceRelogin()
```
Nettoie tout et vous renvoie à l'écran de connexion.

### Diagnostic Complet du Token
```javascript
openTokenDiagnostic()
```
Ouvre une page de diagnostic détaillé.

### Diagnostic Général
```javascript
openDiagnostic()
```
État général du système.

---

## ❓ Questions Fréquentes

### Je ne vois pas mes organisations
- ✅ Vérifiez que vous êtes bien connecté
- ✅ Si vous êtes admin, vous devriez voir toutes les organisations
- ✅ Si vous êtes utilisateur, vérifiez qu'on vous a bien donné accès
- ✅ Essayez de vous déconnecter et reconnecter

### J'ai oublié mon mot de passe
- 🔄 Pour le moment, contactez un administrateur
- 🔮 Fonction de récupération à venir

### Je vois "Erreur 401"
- 🔑 Votre session a expiré
- 🔄 Déconnectez-vous et reconnectez-vous
- 🔍 Ou utilisez `forceRelogin()` dans la console

### Comment inviter un utilisateur ?
1. 👑 Seul un admin peut créer des utilisateurs
2. 📊 Allez dans le **Panneau d'Administration**
3. 👥 Section **"Gestion des Utilisateurs"**
4. ➕ Cliquez sur **"Ajouter un utilisateur"**
5. ✍️ Entrez les informations
6. 🏢 Assignez-le à une ou plusieurs organisations

---

## 🎯 Flux de Travail Recommandé

### Pour un Administrateur

1. **Première connexion**
   - ✅ Créer les utilisateurs nécessaires
   - ✅ Créer les organisations/entreprises
   
2. **Configuration des organisations**
   - ✅ Assigner les utilisateurs aux organisations
   - ✅ Définir les rôles appropriés
   
3. **Ajout des données**
   - ✅ Ajouter les véhicules
   - ✅ Ajouter les chauffeurs
   - ✅ Configurer les budgets

4. **Utilisation quotidienne**
   - 📊 Consulter le dashboard
   - 🔍 Vérifier l'historique
   - ⚙️ Gérer les accès si besoin

### Pour un Utilisateur Normal

1. **Connexion**
   - ✅ Se connecter avec ses identifiants
   
2. **Sélection de l'entreprise**
   - ✅ Choisir l'entreprise sur laquelle travailler
   
3. **Travail quotidien**
   - 🚗 Gérer les véhicules
   - 👨‍✈️ Gérer les chauffeurs
   - 📊 Consulter les statistiques
   - 📄 Gérer les documents

---

## 💡 Astuces & Conseils

### Performance
- 🚀 L'application charge en moins de 2 secondes
- ⚡ Les transitions sont instantanées
- 💾 Vos données sont sauvegardées automatiquement

### Sécurité
- 🔒 Utilisez un mot de passe fort (8+ caractères)
- 🔑 Ne partagez jamais vos identifiants
- 🚪 Déconnectez-vous sur un ordinateur partagé

### Interface
- 🎨 Les effets 3D s'activent au survol
- 🖱️ Cliquez sur les cartes pour ouvrir les détails
- ⌨️ Utilisez les raccourcis clavier quand disponibles

---

## 🆘 Besoin d'Aide ?

### Problème Technique
1. Ouvrez la console (F12)
2. Vérifiez les messages d'erreur
3. Utilisez les outils de diagnostic
4. Notez les messages d'erreur

### Problème Fonctionnel
- 📖 Consultez cette documentation
- 🔍 Vérifiez que vous avez les permissions nécessaires
- 👑 Contactez votre administrateur

---

## 🎉 Vous Êtes Prêt !

Vous avez maintenant toutes les informations pour utiliser l'application efficacement.

**Prochaines étapes:**
1. ✅ Créez votre première entreprise
2. ✅ Ajoutez quelques véhicules
3. ✅ Invitez votre équipe
4. ✅ Profitez de l'application !

**Bon travail ! 🚀**

---

**Dernière mise à jour:** 6 janvier 2026  
**Version de l'application:** 5.2  
**Aide supplémentaire:** Consultez `/CORRECTIONS-FINALES-2026-01-06.md` pour les détails techniques
