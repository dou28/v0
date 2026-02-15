# 🚀 INSTALLATION DU NOUVEAU SYSTÈME "MÉCANIQUE ET CARROSSERIE 2"

## 📋 STRUCTURE DES TABLES

### 1️⃣ **clients**
- `id` : Identifiant unique (UUID)
- `nom` : Nom du client
- `telephone` : Numéro de téléphone
- `email` : Email
- `created_at` : Date de création
- `updated_at` : Date de mise à jour

### 2️⃣ **vehicules**
- `id` : Identifiant unique (UUID)
- `plaque` : Plaque d'immatriculation (unique)
- `marque` : Marque du véhicule
- `modele` : Modèle du véhicule
- `client_id` : Lien vers le client (Foreign Key)
- `created_at` : Date de création
- `updated_at` : Date de mise à jour

### 3️⃣ **interventions**
- `id` : Identifiant unique (UUID)
- `type` : Type d'intervention (`mecanique` ou `carrosserie`)
- `vehicule_id` : Lien vers le véhicule (Foreign Key)
- `descriptif` : Description de l'intervention
- `pieces` : Liste des pièces utilisées
- `prix_pieces` : Prix total des pièces
- `temps_estime` : Temps estimé en minutes
- `taux_horaire` : Taux horaire du technicien
- `technicien` : Nom du technicien
- `statut` : Statut (`en_cours` ou `fini`)
- `created_at` : Date de création
- `updated_at` : Date de mise à jour

### 4️⃣ **notes**
- `id` : Identifiant unique (UUID)
- `contenu` : Contenu de la note
- `date` : Date de la note
- `created_at` : Date de création
- `updated_at` : Date de mise à jour

---

## 🔧 INSTALLATION

### **ÉTAPE 1 : EXÉCUTER LE SCRIPT SQL**

1. **Allez** sur [Supabase SQL Editor](https://supabase.com/dashboard/project/_/sql)
2. **Copiez** tout le contenu de `supabase-scripts/NOUVEAU-SYSTEME-MECANIQUE-CARROSSERIE-2.sql`
3. **Collez** dans l'éditeur SQL
4. **Exécutez** (Bouton "Run" ou `Ctrl+Enter`)

---

### **✅ RÉSULTAT ATTENDU**

Vous devriez voir :

```
✅ TABLES CRÉÉES
- clients (6 colonnes)
- interventions (11 colonnes)
- notes (5 colonnes)
- vehicules (7 colonnes)

✅ FOREIGN KEYS
- vehicules.client_id → clients.id
- interventions.vehicule_id → vehicules.id
```

---

## 🎯 VÉRIFICATION

### **Vérifier les tables dans Table Editor**

1. **Allez** sur "Table Editor" dans Supabase
2. **Vérifiez** que vous avez 4 nouvelles tables :
   - `clients`
   - `vehicules`
   - `interventions`
   - `notes`

---

## 📊 EXEMPLES D'UTILISATION

### **Ajouter un client**
```sql
INSERT INTO clients (nom, telephone, email)
VALUES ('Dupont Jean', '0612345678', 'jean.dupont@email.com');
```

### **Ajouter un véhicule**
```sql
INSERT INTO vehicules (plaque, marque, modele, client_id)
VALUES ('AB-123-CD', 'Renault', 'Clio', 'uuid-du-client');
```

### **Ajouter une intervention**
```sql
INSERT INTO interventions (
  type, 
  vehicule_id, 
  descriptif, 
  pieces, 
  prix_pieces, 
  temps_estime, 
  taux_horaire, 
  technicien, 
  statut
)
VALUES (
  'mecanique',
  'uuid-du-vehicule',
  'Révision complète',
  'Filtre à huile, Huile moteur',
  45.50,
  120,
  50.00,
  'Pierre Martin',
  'en_cours'
);
```

### **Ajouter une note**
```sql
INSERT INTO notes (contenu)
VALUES ('Rappeler le client Dupont pour la livraison');
```

---

## 🔍 REQUÊTES UTILES

### **Lister tous les clients avec leurs véhicules**
```sql
SELECT 
  c.nom,
  c.telephone,
  v.plaque,
  v.marque,
  v.modele
FROM clients c
LEFT JOIN vehicules v ON v.client_id = c.id
ORDER BY c.nom;
```

### **Lister les interventions en cours**
```sql
SELECT 
  i.type,
  i.descriptif,
  v.plaque,
  c.nom as client,
  i.technicien,
  i.created_at
FROM interventions i
JOIN vehicules v ON v.id = i.vehicule_id
JOIN clients c ON c.id = v.client_id
WHERE i.statut = 'en_cours'
ORDER BY i.created_at DESC;
```

---

## 🎉 TERMINÉ !

Votre système "Mécanique et Carrosserie 2" est prêt à être utilisé ! 🚀
