# 📊 STATISTIQUES MULTI-ENTREPRISES TAXI

**Date :** 11 Janvier 2026

---

## 🎯 **VUE D'ENSEMBLE**

Le système affiche maintenant **deux niveaux de statistiques** :
1. **📊 Statistiques Globales** : Total de TOUTES les entreprises réunies
2. **🏢 Statistiques par Entreprise** : Détail pour chaque entreprise individuellement

---

## 📊 **STATISTIQUES GLOBALES**

### **Où les voir ?**
En haut de la page "Gestion des Compagnies de Taxi", en mode "Liste"

### **Ce qui est affiché :**

```
┌───────────────────────────────────────────────────────────────┐
│ 📊 Statistiques Globales                                      │
│ Total de 3 entreprises • 35 véhicules                         │
├───────────────────────────────────────────────────────────────┤
│  [35]    [20]     [10]    [5]     [8]    [25]   [8]    [2]   │
│ Total  5 Places 7 Places 9 Places TPMR   Taxi  Relais  LOTI  │
└───────────────────────────────────────────────────────────────┘
```

### **Détail des indicateurs :**

**🚗 Total** : Nombre total de véhicules de toutes les entreprises
- Exemple : 35 véhicules

**👥 5 Places** : Nombre de véhicules 5 places (toutes entreprises)
- Exemple : 20 véhicules 5 places

**👥 7 Places** : Nombre de véhicules 7 places (toutes entreprises)
- Exemple : 10 véhicules 7 places

**👥 9 Places** : Nombre de véhicules 9 places (toutes entreprises)
- Exemple : 5 véhicules 9 places

**♿ TPMR** : Nombre de véhicules adaptés (toutes entreprises)
- Exemple : 8 véhicules TPMR

**🚕 Taxi** : Nombre de véhicules type "Taxi" (toutes entreprises)
- Exemple : 25 taxis

**🔄 Relais** : Nombre de véhicules type "Relais" (toutes entreprises)
- Exemple : 8 relais

**🚙 LOTI** : Nombre de véhicules type "LOTI" (toutes entreprises)
- Exemple : 2 LOTI

---

## 🏢 **STATISTIQUES PAR ENTREPRISE**

### **Où les voir ?**
Dans la carte de chaque entreprise, sous les informations principales

### **Ce qui est affiché :**

```
┌─────────────────────────────────────────────────────────────┐
│ 🏢 Taxi Parisien Pro                                        │
├─────────────────────────────────────────────────────────────┤
│ SIRET : 123 456 789 00012                                   │
│ Siège : 15 Avenue des Champs-Élysées                        │
│                                                             │
│ 📞 Personnes concernées                                     │
│ • DUPONT Jean • 01 23 45 67 89                              │
│                                                             │
│ 🚗 Statistiques de la flotte                                │
│ ┌────────────────────────────────────────────────────────┐ │
│ │ [15]   [10]    [3]    [2]    [3]   [12]   [2]   [1]   │ │
│ │Total 5 places 7 places 9 places TPMR  Taxi  Relais LOTI│ │
│ └────────────────────────────────────────────────────────┘ │
│                                                             │
│ 📋 Véhicules (15)                                           │
│ • Peugeot 508 (AB-123-CD) - Taxi - 5 places               │
│ • Renault Talisman (EF-456-GH) - Taxi - 5 places          │
│ ...                                                         │
└─────────────────────────────────────────────────────────────┘
```

### **Détail pour chaque entreprise :**

**📊 Total** : Nombre de véhicules de CETTE entreprise uniquement

**👥 Places** : Répartition des places (5/7/9) pour CETTE entreprise

**♿ TPMR** : Nombre de véhicules adaptés de CETTE entreprise

**🚕 Type** : Répartition Taxi/Relais/LOTI pour CETTE entreprise

---

## 💡 **EXEMPLES CONCRETS**

### **Exemple 1 : 3 Entreprises**

#### **Entreprise 1 : Taxi Parisien Pro**
```
Statistiques :
├─ Total : 15 véhicules
├─ 5 places : 10
├─ 7 places : 3
├─ 9 places : 2
├─ TPMR : 3
├─ Taxi : 12
├─ Relais : 2
└─ LOTI : 1
```

#### **Entreprise 2 : Taxi Lyonnais Express**
```
Statistiques :
├─ Total : 8 véhicules
├─ 5 places : 5
├─ 7 places : 2
├─ 9 places : 1
├─ TPMR : 2
├─ Taxi : 6
├─ Relais : 2
└─ LOTI : 0
```

#### **Entreprise 3 : Taxi Méditerranée**
```
Statistiques :
├─ Total : 12 véhicules
├─ 5 places : 7
├─ 7 places : 3
├─ 9 places : 2
├─ TPMR : 4
├─ Taxi : 10
├─ Relais : 1
└─ LOTI : 1
```

---

### **📊 Statistiques Globales (Total des 3 entreprises)**
```
Total : 35 véhicules (15 + 8 + 12)
├─ 5 places : 22 (10 + 5 + 7)
├─ 7 places : 8 (3 + 2 + 3)
├─ 9 places : 5 (2 + 1 + 2)
├─ TPMR : 9 (3 + 2 + 4)
├─ Taxi : 28 (12 + 6 + 10)
├─ Relais : 5 (2 + 2 + 1)
└─ LOTI : 2 (1 + 0 + 1)
```

---

## 🎨 **AFFICHAGE VISUEL**

### **Cartes colorées :**
Chaque type de statistique a sa propre couleur :

- **🔵 Bleu** : Total
- **🟢 Vert** : 5 places
- **🟣 Violet** : 7 places
- **🟠 Orange** : 9 places
- **🔷 Indigo** : TPMR
- **🔵 Cyan** : Taxi
- **🩷 Rose** : Relais
- **🟢 Sarcelle** : LOTI

---

## 📊 **CALCUL DES STATISTIQUES**

### **Code des statistiques globales :**
```typescript
const fleetStats = useMemo(() => {
  const allVehicles = companies.flatMap(c => c.vehicles);
  return {
    total: allVehicles.length,
    seats5: allVehicles.filter(v => v.seats === 5).length,
    seats7: allVehicles.filter(v => v.seats === 7).length,
    seats9: allVehicles.filter(v => v.seats === 9).length,
    tpmr: allVehicles.filter(v => v.isTpmr).length,
    taxi: allVehicles.filter(v => v.titleType === 'taxi').length,
    relais: allVehicles.filter(v => v.titleType === 'relais').length,
    loti: allVehicles.filter(v => v.titleType === 'loti').length,
  };
}, [companies]);
```

### **Code des statistiques par entreprise :**
```typescript
const getCompanyStats = (company: TaxiCompany) => {
  const vehicles = company.vehicles;
  
  return {
    seats5: vehicles.filter(v => v.seats === 5).length,
    seats7: vehicles.filter(v => v.seats === 7).length,
    seats9: vehicles.filter(v => v.seats === 9).length,
    tpmr: vehicles.filter(v => v.isTpmr).length,
    taxi: vehicles.filter(v => v.titleType === "taxi").length,
    relais: vehicles.filter(v => v.titleType === "relais").length,
    loti: vehicles.filter(v => v.titleType === "loti").length,
    total: vehicles.length,
  };
};
```

---

## ⚡ **COMMENT UTILISER**

### **1️⃣ Voir les statistiques globales**
1. Allez dans "Gestion des Compagnies de Taxi"
2. Assurez-vous d'être en mode "Liste" (bouton en haut)
3. Les statistiques globales s'affichent en haut
4. Vous voyez : "Total de X entreprises • Y véhicules"

### **2️⃣ Voir les statistiques d'une entreprise**
1. Faites défiler jusqu'à la carte de l'entreprise
2. Sous les informations principales
3. Section "🚗 Statistiques de la flotte"
4. Vous voyez les chiffres pour cette entreprise uniquement

### **3️⃣ Comparer les entreprises**
1. Regardez les statistiques globales en haut
2. Puis les statistiques de chaque entreprise
3. Vous pouvez voir quelle entreprise a le plus de véhicules, TPMR, etc.

---

## 🔄 **MISE À JOUR AUTOMATIQUE**

### **Les statistiques se mettent à jour automatiquement quand :**
- ✅ Vous ajoutez un véhicule à une entreprise
- ✅ Vous supprimez un véhicule
- ✅ Vous modifiez un véhicule (places, type, TPMR)
- ✅ Vous créez une nouvelle entreprise
- ✅ Vous supprimez une entreprise

**Pas besoin de recharger la page !**

---

## 📋 **RÉSUMÉ**

### **Ce que vous pouvez voir maintenant :**

**✅ Vue d'ensemble globale**
- Total de toutes les entreprises
- Tous les véhicules réunis
- Statistiques agrégées

**✅ Vue détaillée par entreprise**
- Combien de véhicules par entreprise
- Répartition par type et places
- Comparaison entre entreprises

**✅ Visualisation claire**
- Cartes colorées
- Chiffres bien visibles
- Organisation logique

---

## 🎯 **AVANTAGES**

**📊 Pilotage global**
- Voir d'un coup d'œil toute la flotte
- Identifier les tendances
- Prendre des décisions stratégiques

**🏢 Gestion par entreprise**
- Suivre chaque entreprise individuellement
- Identifier les besoins spécifiques
- Optimiser la répartition

**📈 Analyse et reporting**
- Chiffres clairs et précis
- Mise à jour en temps réel
- Export facile (capture d'écran)

---

**VOS STATISTIQUES SONT PRÊTES !** 📊✨

**RECHARGEZ L'APPLICATION POUR LES VOIR !** 🚀
