# 🎯 Guide de Création d'Utilisateurs Réels

## ✅ Problème Résolu

Les utilisateurs **ne disparaissent plus** ! Le système est maintenant connecté à la **vraie base de données Supabase**.

### Avant ❌
- Utilisateurs stockés en mémoire (useState)
- Disparaissent au rechargement de la page
- Données "mockées" / fausses

### Après ✅
- Utilisateurs stockés dans Supabase Auth
- Persistent après rechargement
- Vraie authentification
- Profils utilisateurs dans la base de données

---

## 🚀 Comment Créer Vos 2 Utilisateurs de Test

### Étape 1 : Accéder à la Gestion des Utilisateurs

1. Connectez-vous à votre application
2. Allez dans **Admin** (dans le menu latéral)
3. Cliquez sur **Gestion des utilisateurs**

### Étape 2 : Créer le Premier Utilisateur

1. Cliquez sur le bouton **"Nouvel utilisateur"** (bouton bleu en haut à droite)
2. Remplissez le formulaire :
   ```
   Nom complet: Jean Dupont
   Email: jean.dupont@test.com
   Mot de passe: Test123456
   Rôle: Utilisateur (ou Manager/Administrateur selon vos besoins)
   ```
3. Cliquez sur **"Créer"**
4. ✅ L'utilisateur est créé dans Supabase !

### Étape 3 : Créer le Deuxième Utilisateur

Répétez l'opération avec un autre email :
```
Nom complet: Marie Martin
Email: marie.martin@test.com
Mot de passe: Test123456
Rôle: Manager
```

---

## 🎮 Fonctionnalités Disponibles

### ✨ Création
- Nom complet
- Email unique
- Mot de passe sécurisé
- Rôle (Admin, Manager, Utilisateur)
- Auto-confirmation email (pas besoin d'email de vérification)

### ✏️ Modification
- Changer le nom
- Changer l'email
- Réinitialiser le mot de passe (optionnel)
- Changer le rôle

### 🔄 Activation/Désactivation
- Basculer entre Actif et Inactif
- Les utilisateurs inactifs ne peuvent pas se connecter

### 🗑️ Suppression
- Supprimer un utilisateur de la base de données
- Protection : impossible de supprimer un administrateur

---

## 🔐 Connexion avec les Nouveaux Utilisateurs

Une fois créés, vos utilisateurs peuvent se connecter :

1. Déconnectez-vous de votre compte actuel
2. Sur la page de login, entrez :
   - Email: `jean.dupont@test.com`
   - Mot de passe: `Test123456`
3. Cliquez sur **Se connecter**

---

## 📊 Informations Affichées

Pour chaque utilisateur, vous verrez :
- ✅ Nom et initiales (avatar)
- ✅ Email
- ✅ Rôle (Admin, Manager, Utilisateur)
- ✅ Statut (Actif/Inactif)
- ✅ Date de création
- ✅ Dernière activité

---

## 🔧 Backend API Routes

Les routes suivantes ont été créées dans `/supabase/functions/server/index.tsx` :

### POST `/make-server-9031a145/users/create`
Créer un nouvel utilisateur
```json
{
  "name": "Jean Dupont",
  "email": "jean.dupont@test.com",
  "password": "Test123456",
  "role": "user"
}
```

### GET `/make-server-9031a145/users/list`
Récupérer tous les utilisateurs

### PUT `/make-server-9031a145/users/:userId`
Modifier un utilisateur existant

### DELETE `/make-server-9031a145/users/:userId`
Supprimer un utilisateur

### POST `/make-server-9031a145/users/:userId/toggle-status`
Activer/Désactiver un utilisateur

---

## 🎨 Interface Utilisateur

### Stats en Temps Réel
- **Total** : Nombre total d'utilisateurs
- **Actifs** : Utilisateurs avec statut actif
- **Admins** : Nombre d'administrateurs
- **Managers** : Nombre de gestionnaires

### Recherche
Barre de recherche pour filtrer par nom ou email

### Actions Disponibles
- **Voir** : Informations détaillées
- **Éditer** : Modifier les informations
- **Activer/Désactiver** : Changer le statut
- **Supprimer** : Retirer de la base de données

---

## ⚡ Stockage des Données

### Supabase Auth (auth.users)
- Email
- Mot de passe (hashé)
- Metadata (nom, rôle)
- Statut de confirmation
- Dates de création et connexion

### Table user_profiles
- ID (référence à auth.users)
- Nom complet
- Statut en ligne
- Dernière activité

---

## 🐛 Dépannage

### L'utilisateur n'apparaît pas après création
1. Vérifiez la console du navigateur (F12) pour les erreurs
2. Vérifiez que le serveur Edge Function répond
3. Rafraîchissez la page (F5)

### Impossible de créer un utilisateur
- Vérifiez que l'email est unique
- Vérifiez que le mot de passe fait au moins 6 caractères
- Vérifiez la connexion réseau

### L'utilisateur a disparu
Ce problème est maintenant **résolu** ! Les utilisateurs sont stockés dans Supabase et persistent.

---

## 📝 Notes Importantes

1. ✅ **Les utilisateurs sont maintenant réels** - Plus de données mockées
2. ✅ **Persistance garantie** - Les données survivent au rechargement
3. ✅ **Authentification Supabase** - Utilise l'API Auth officielle
4. ✅ **Auto-confirmation email** - Pas besoin de serveur SMTP
5. ✅ **Profils automatiques** - Créés automatiquement avec chaque utilisateur

---

## 🎯 Prochaines Étapes

Maintenant que vous pouvez créer des utilisateurs réels :

1. **Créez vos 2 utilisateurs de test**
2. **Testez la connexion avec chacun**
3. **Gérez les accès aux entreprises** via le CompanyAccessManager
4. **Testez les différents rôles** (Admin, Manager, Utilisateur)

---

## 💡 Conseils

- Utilisez des mots de passe forts en production
- Assignez les bons rôles selon les besoins
- Désactivez les utilisateurs au lieu de les supprimer (pour garder l'historique)
- Vérifiez régulièrement les utilisateurs actifs

---

**Créé le : 05 janvier 2026**  
**Dernière mise à jour : 05 janvier 2026**
