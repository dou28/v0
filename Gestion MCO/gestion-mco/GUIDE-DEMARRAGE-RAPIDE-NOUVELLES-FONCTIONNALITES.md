# 🎯 GUIDE DE DÉMARRAGE RAPIDE - Nouvelles Fonctionnalités

## 📌 VUE D'ENSEMBLE

Vous disposez maintenant de **4 améliorations majeures** immédiatement utilisables :

### ✅ 1. RÔLE "LECTEUR" 
👁️ Utilisateurs en lecture seule (voir sans modifier)

### ✅ 2. NOTIFICATIONS INTELLIGENTES 
🔔 Alertes automatiques CT, Vidanges, Anniversaires, etc.

### ✅ 3. INTERFACE "GÉRER L'ACCÈS" RÉPARÉE
✨ Modal propre et centrée (plus de barre noire)

### ✅ 4. FORMATAGE AUTOMATIQUE
🔤 Majuscules automatiques sur noms/prénoms/immatriculations

---

## 🚀 INSTALLATION EN 3 MINUTES

### ÉTAPE 1 : Base de données (2 min)

1. Ouvrez **Supabase Dashboard** → **SQL Editor**
2. Copiez/collez le contenu de `supabase-scripts/add-reader-role.sql`
3. Cliquez sur **RUN**

```sql
-- Contenu du fichier (copier/coller dans Supabase)
ALTER TABLE user_profiles
ADD CONSTRAINT user_profiles_role_check
CHECK (role IN ('admin', 'manager', 'user', 'reader'));

ALTER TABLE organization_members
ADD CONSTRAINT organization_members_role_check
CHECK (role IN ('creator', 'admin', 'member', 'reader'));
```

### ÉTAPE 2 : Intégrer les notifications (1 min)

Dans votre **Dashboard principal** ou **Navbar**, ajoutez :

```tsx
import { NotificationsPanel } from "@/components/NotificationsPanel";

// Exemple d'intégration dans un header :
<header className="flex items-center justify-between p-4">
  <h1>Mon Tableau de Bord</h1>
  
  {/* Ajoutez ici le panneau de notifications */}
  <NotificationsPanel organizationId={currentOrgId} />
</header>
```

**C'est tout !** 🎉

---

## 🎮 UTILISATION

### 1. Créer un utilisateur "Lecteur"

**Via l'interface** :
1. Allez dans **Gestion des utilisateurs**
2. Cliquez sur **Nouvel utilisateur**
3. Sélectionnez le rôle **"Lecteur (Lecture seule)"**
4. Remplissez les informations et sauvegardez

**Résultat** :
- ✅ L'utilisateur peut voir tous les dashboards
- ✅ Il peut consulter véhicules et chauffeurs
- ❌ Tous les boutons "Modifier/Supprimer/Ajouter" sont cachés

### 2. Consulter les notifications

1. Cliquez sur l'icône 🔔 (Bell) dans la barre de navigation
2. Un panneau latéral s'ouvre avec :
   - **Résumé** : Nombre d'alertes urgentes et prioritaires
   - **Liste** : Toutes les notifications triées par priorité
   - **Détails** : Message complet avec jours/km restants

**Exemples de notifications** :

```
🚨 Contrôle Technique EXPIRÉ
Le CT du véhicule AB-123-CD est expiré depuis 5 jours !

🛢️ Vidange à prévoir
Vidange du véhicule XY-789-ZT dans 2 500 km (Kilométrage actuel: 147 500 km)

🎂 Anniversaire aujourd'hui !
C'est l'anniversaire de Jean Dupont aujourd'hui !

📋 FCO à renouveler
FCO de Marie Martin expire dans 15 jours (25/01/2026) (Carte pro: 1234567890)
```

### 3. Gérer les accès d'entreprise

1. Dans **Sélection d'organisation**, cliquez sur **"Gérer les accès"**
2. Une **modal centrée** s'ouvre (plus de barre noire !)
3. Vous pouvez :
   - Voir tous les membres
   - Ajouter de nouveaux utilisateurs
   - Modifier les rôles
   - Retirer des membres

### 4. Formatage automatique des noms

**Méthode 1 : CSS automatique**

Ajoutez simplement `data-format="name"` à vos inputs :

```tsx
<Input 
  data-format="name" 
  placeholder="Nom du chauffeur"
/>
```

**Méthode 2 : Fonction JavaScript**

Utilisez `formatName()` avant la sauvegarde :

```tsx
import { formatName } from "@/utils/formatters";

const handleSave = () => {
  const formatted = formatName(inputValue); // "jean dupont" → "Jean Dupont"
  saveToDatabase(formatted);
};
```

**Méthode 3 : Classes CSS**

Appliquez la classe sur l'affichage :

```tsx
<span className="driver-name">{driverName}</span>
```

---

## 📊 RÈGLES DES NOTIFICATIONS

### Véhicules

| Type | Délai | Priorité |
|------|-------|----------|
| **CT / Visite Périodique** | 30 jours avant | Medium → High → Urgent |
| **Vidange** | 5 000 km avant | Medium → High → Urgent |
| **Distribution** | 40 000 km avant | Medium → High → Urgent |
| **Courroie Accessoires** | 20 000 km avant | Medium → High → Urgent |

### Chauffeurs

| Type | Délai | Priorité |
|------|-------|----------|
| **Anniversaire** | Jour J | Low |
| **Visite Médicale** | 30 jours avant | Medium → High → Urgent |
| **SISTEL (Taxi)** | 30 jours avant | Medium → High → Urgent |
| **FCO** | 30 jours avant | Medium → High → Urgent |
| **Carte Pro** | 30 jours avant | Medium → High → Urgent |

**Code couleur** :
- 🔴 URGENT (≤7 jours ou ≤1000 km)
- 🟠 Prioritaire (≤15 jours ou ≤2500 km)
- 🟡 Moyen (≤30 jours ou ≤5000 km)
- 🔵 Info (Anniversaires, etc.)

---

## 🎨 PERSONNALISATION

### Modifier la fréquence de rafraîchissement

Par défaut, les notifications se rafraîchissent **toutes les 5 minutes**.

Pour changer cela, éditez `src/hooks/useNotifications.ts` (ligne 418) :

```typescript
// Rafraîchir toutes les 5 minutes (300 000 ms)
const interval = setInterval(loadNotifications, 5 * 60 * 1000);

// Pour 10 minutes :
const interval = setInterval(loadNotifications, 10 * 60 * 1000);

// Pour 1 minute (tests) :
const interval = setInterval(loadNotifications, 1 * 60 * 1000);
```

### Modifier les seuils d'alerte

Éditez `src/hooks/useNotifications.ts` :

```typescript
// Exemple : Alerte vidange à 10 000 km au lieu de 5 000 km
if (kmAvantVidange <= 10000 && kmAvantVidange >= 0) {
  // ... créer notification
}

// Exemple : Alerte CT à 60 jours au lieu de 30 jours
if (daysRemaining <= 60 && daysRemaining >= 0) {
  // ... créer notification
}
```

---

## ⚙️ PERMISSIONS DU RÔLE LECTEUR

### Utiliser les permissions dans votre code

```tsx
import { usePermissions } from "@/hooks/usePermissions";

function MonComposant() {
  const { canEdit, isReader, hasPermission } = usePermissions(userRole);

  return (
    <div>
      {/* Afficher le contenu à tout le monde */}
      <VehicleList vehicles={vehicles} />
      
      {/* Cacher les boutons aux lecteurs */}
      {canEdit() && (
        <Button onClick={handleEdit}>Modifier</Button>
      )}
      
      {/* Afficher un message aux lecteurs */}
      {isReader() && (
        <Alert>Vous êtes en mode lecture seule</Alert>
      )}
      
      {/* Vérifier une permission spécifique */}
      {hasPermission('edit_vehicles') && (
        <Button onClick={handleDelete}>Supprimer</Button>
      )}
    </div>
  );
}
```

---

## 🔍 EXEMPLE COMPLET

Voici un exemple d'intégration complète dans un Dashboard :

```tsx
import { NotificationsPanel } from "@/components/NotificationsPanel";
import { usePermissions } from "@/hooks/usePermissions";
import { formatName } from "@/utils/formatters";

function Dashboard({ userRole, organizationId, user }) {
  const { canEdit, isReader } = usePermissions(userRole);

  return (
    <div className="min-h-screen">
      {/* Header avec notifications */}
      <header className="flex items-center justify-between p-4 border-b">
        <h1 className="text-2xl font-bold">Tableau de Bord</h1>
        
        <div className="flex items-center gap-4">
          {/* Afficher les notifications */}
          <NotificationsPanel organizationId={organizationId} />
          
          {/* Afficher le nom de l'utilisateur formaté */}
          <span className="capitalize-names">{formatName(user.name)}</span>
          
          {/* Badge si lecteur */}
          {isReader() && (
            <Badge variant="outline">👁️ Lecture seule</Badge>
          )}
        </div>
      </header>

      {/* Contenu */}
      <main className="p-6">
        <VehiclesList />
        
        {/* Boutons d'action (cachés pour les lecteurs) */}
        {canEdit() && (
          <div className="flex gap-2 mt-4">
            <Button onClick={handleAdd}>Ajouter un véhicule</Button>
            <Button onClick={handleImport}>Importer</Button>
          </div>
        )}
      </main>
    </div>
  );
}
```

---

## 📝 CHAMPS REQUIS POUR LES NOTIFICATIONS

Pour que les notifications fonctionnent, assurez-vous que vos tables contiennent ces champs :

### Table `vehicles`
```sql
- immatriculation (string)
- ct_date (date) -- Pour alerte CT
- visite_periodique (date) -- Pour taxis
- kilometrage (number) -- Kilométrage actuel
- dernier_vidange_km (number)
- intervalle_vidange (number) -- Ex: 15000
- dernier_distribution_km (number)
- intervalle_distribution (number) -- Ex: 120000
- dernier_courroie_accessoires_km (number)
- intervalle_courroie_accessoires (number) -- Ex: 60000
```

### Table `drivers`
```sql
- nom (string)
- prenom (string)
- date_naissance (date) -- Pour anniversaires
- visite_medicale_date (date)
- sistel_date (date) -- Pour taxis
- fco_date (date)
- carte_pro_date (date)
- carte_pro_numero (string) -- Affiché dans les notifications
```

---

## 🎉 FÉLICITATIONS !

Votre application est maintenant équipée de :
- ✅ Gestion fine des permissions (4 rôles)
- ✅ Système de notifications intelligent et automatique
- ✅ Interface professionnelle et moderne
- ✅ Formatage automatique des données

**Besoin d'aide ?** Consultez le fichier `AMELIORATIONS-MAJEURES-2026-01-10.md` pour plus de détails techniques.

---

*Guide créé le 10 janvier 2026*  
*Gestion MCO - Version 2.0*
