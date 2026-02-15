# 🏥 GUIDE D'UTILISATION - SCANNER DE SANTÉ IA

**Composant** : `VehicleHealthScanner.tsx`  
**IA** : Groq Llama 3.3 70B  
**Base de données** : `vehicle_health_scores`

---

## 📋 FONCTIONNALITÉS

### 1. **Jauge Circulaire Dynamique (0-100%)**
- 🟢 **Vert (80-100%)** : Excellent / Bon
- 🟠 **Orange (50-79%)** : Moyen
- 🔴 **Rouge (0-49%)** : Mauvais / Critique

### 2. **Analyse IA Complète**
L'IA Groq analyse 4 dimensions :

#### A. Score Maintenance (40%)
- Proximité vidange (pénalité si < 1000 km)
- Proximité révision (pénalité si < 2000 km)
- Proximité distribution (pénalité si < 5000 km)

#### B. Score Historique Pannes (30%)
- Nombre de réparations sur 12 mois
- Coûts totaux interventions
- Fréquence pannes récurrentes

#### C. Score Ratio KM/Âge (20%)
- Kilométrage moyen par an
- Détection usure excessive (> 40000 km/an)
- Détection sous-utilisation (< 5000 km/an)

#### D. Score Documents (10%)
- Validité contrôle technique
- Proximité expiration CT

### 3. **Recommandations IA Personnalisées**
- 3+ recommandations actionnables
- Actions prioritaires (urgence high/medium/low)
- Prédictions pannes futures

### 4. **Animation "Scan en Cours"**
- Loader animé pendant 2 secondes
- Transition fluide vers résultats

### 5. **Persistance Base de Données**
- Sauvegarde automatique dans `vehicle_health_scores`
- Historique des scores pour suivi évolution

---

## 🚀 INTÉGRATION DANS DASHBOARD

### Exemple 1 : Remplacement Bouton Diagnostics

```tsx
import { VehicleHealthScanner } from '@/components/features/VehicleHealthScanner';

// Dans votre composant Dashboard ou VehicleCard
<VehicleHealthScanner
  vehicleId={vehicle.id}
  vehicleData={{
    marque: vehicle.marque,
    modele: vehicle.modele,
    immatriculation: vehicle.immatriculation,
    km_actuel: vehicle.km_actuel,
    annee: vehicle.annee,
    prochaine_vidange_km: vehicle.prochaine_vidange_km,
    prochaine_revision_km: vehicle.prochaine_revision_km,
    prochaine_distribution_km: vehicle.prochaine_distribution_km,
    controle_technique: vehicle.controle_technique,
  }}
  organizationId={organizationId}
/>
```

### Exemple 2 : Intégration dans Card Véhicule

```tsx
<Card>
  <CardHeader>
    <CardTitle>{vehicle.marque} {vehicle.modele}</CardTitle>
  </CardHeader>
  <CardContent>
    <p>Kilométrage : {vehicle.km_actuel} km</p>
    
    {/* Bouton Scanner IA */}
    <VehicleHealthScanner
      vehicleId={vehicle.id}
      vehicleData={vehicle}
      organizationId={organizationId}
    />
  </CardContent>
</Card>
```

### Exemple 3 : Intégration dans Dialog Détails Véhicule

```tsx
<Dialog>
  <DialogContent>
    <DialogHeader>
      <DialogTitle>Détails Véhicule</DialogTitle>
    </DialogHeader>
    
    {/* Informations véhicule */}
    <div className="space-y-4">
      <p>Marque : {vehicle.marque}</p>
      <p>Modèle : {vehicle.modele}</p>
      
      {/* Scanner Santé IA */}
      <div className="mt-6">
        <VehicleHealthScanner
          vehicleId={vehicle.id}
          vehicleData={vehicle}
          organizationId={organizationId}
        />
      </div>
    </div>
  </DialogContent>
</Dialog>
```

---

## 📊 STRUCTURE DONNÉES SAUVEGARDÉES

Chaque scan est sauvegardé dans `vehicle_health_scores` :

```sql
{
  id: UUID,
  vehicle_id: UUID,
  organization_id: UUID,
  
  -- Scores
  health_score: 85,              -- Score global 0-100
  health_level: 'good',           -- excellent/good/average/poor/critical
  maintenance_score: 90,
  breakdown_history_score: 80,
  km_age_ratio_score: 85,
  documents_score: 85,
  
  -- Recommandations IA
  ai_recommendations: [
    "Planifier vidange dans 500 km",
    "Vérifier état pneus",
    "Contrôle technique dans 2 mois"
  ],
  
  -- Actions prioritaires
  priority_actions: [
    {
      action: "Vidange urgente",
      urgency: "high",
      reason: "Dépassement seuil kilométrique"
    }
  ],
  
  -- Prédictions
  predicted_next_breakdown_km: 125000,
  predicted_next_breakdown_type: "Alternateur",
  breakdown_probability: 65.5,
  
  -- Métadonnées
  calculated_at: "2026-02-06T22:15:00Z",
  calculated_by: "groq_ai"
}
```

---

## 🎨 PERSONNALISATION

### Modifier Intervalles Maintenance

Dans `calculateMaintenanceScore()` :

```tsx
// Vidange tous les 10000 km au lieu de 15000
if (kmAvantVidange < 0) score -= 30;
else if (kmAvantVidange < 500) score -= 15; // Plus strict
```

### Modifier Seuils Scores

Dans `calculateHealthScore()` :

```tsx
// Score global personnalisé
const score = Math.round(
  maintenanceScore * 0.5 +      // 50% maintenance (au lieu de 40%)
  breakdownHistoryScore * 0.25 + // 25% historique
  kmAgeRatioScore * 0.15 +       // 15% ratio KM
  documentsScore * 0.1           // 10% documents
);
```

### Modifier Niveaux de Santé

```tsx
// Niveaux plus stricts
if (score >= 95) level = 'excellent';      // Au lieu de 90
else if (score >= 80) level = 'good';      // Au lieu de 70
else if (score >= 60) level = 'average';   // Au lieu de 50
```

---

## 🧪 TESTS RECOMMANDÉS

### Test 1 : Véhicule Neuf
```tsx
vehicleData = {
  km_actuel: 5000,
  annee: "2026",
  prochaine_vidange_km: 20000,
  prochaine_revision_km: 35000,
}
// Résultat attendu : Score > 90% (Excellent)
```

### Test 2 : Véhicule en Retard Maintenance
```tsx
vehicleData = {
  km_actuel: 150000,
  prochaine_vidange_km: 145000,  // En retard !
  prochaine_revision_km: 140000, // En retard !
}
// Résultat attendu : Score < 50% (Mauvais/Critique)
```

### Test 3 : Véhicule Usure Excessive
```tsx
vehicleData = {
  km_actuel: 300000,
  annee: "2020", // 6 ans
  // 300000 / 6 = 50000 km/an (très élevé)
}
// Résultat attendu : Score KM/Âge faible (40%)
```

---

## 🔧 DÉPANNAGE

### Erreur : "Clé API Groq manquante"
**Solution** : Vérifier `.env`
```bash
VITE_GROQ_API_KEY=gsk_...
```

### Erreur : "Table vehicle_health_scores not found"
**Solution** : Exécuter le script SQL
```sql
-- Dans Supabase SQL Editor
CREATE_VEHICLE_HEALTH_SCORES_TABLE.sql
```

### Score toujours 100%
**Vérification** :
- Les colonnes `prochaine_vidange_km`, `prochaine_revision_km` sont-elles renseignées ?
- Les triggers de recalcul automatique sont-ils actifs ?

### IA ne répond pas
**Vérification** :
- Quota Groq API atteint ?
- Connexion internet OK ?
- Logs console pour erreurs

---

## 📈 ÉVOLUTIONS FUTURES

### Phase 1 (Semaine prochaine)
- [ ] Afficher historique scores (graphique évolution)
- [ ] Comparaison score avec moyenne flotte
- [ ] Export PDF rapport santé

### Phase 2 (Mois prochain)
- [ ] Notifications automatiques si score < 50%
- [ ] Planification maintenance automatique
- [ ] Intégration calendrier (Google Calendar)

### Phase 3 (3 mois)
- [ ] Machine Learning sur historique pannes
- [ ] Prédictions encore plus précises
- [ ] Recommandations garages selon score

---

## 🎯 BONNES PRATIQUES

1. **Scanner régulièrement** : 1 fois par mois minimum
2. **Suivre recommandations IA** : Prioriser actions "high urgency"
3. **Comparer scores** : Identifier véhicules problématiques
4. **Historique** : Analyser évolution pour détecter dégradation
5. **Maintenance préventive** : Agir avant que score devienne critique

---

**🚀 Le Scanner de Santé IA est maintenant opérationnel !**

**Prochaine étape** : Intégrer dans Dashboard et tester sur véhicules réels.
