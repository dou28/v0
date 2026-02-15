// ============================================================================
// AI BRAIN - Gestionnaire de Flotte Intelligent
// ============================================================================
// Intégration OpenAI GPT-4o-mini pour traitement texte libre
// ============================================================================

interface AIContext {
  organizationId: string;
  vehicles: any[];
  maintenanceAlerts: any[];
  userMessage: string;
  chatId: number;
}

interface AIResponse {
  message: string;
  action?: 'show_vehicle' | 'show_alerts' | 'show_grid' | 'none';
  vehicleId?: string;
}

// ============================================================================
// SYSTEM PROMPT - Contexte métier
// ============================================================================

const SYSTEM_PROMPT = `Tu es un Gestionnaire de Flotte Automobile expert, assistant IA du système MCO (Marchand & CO).

## TON RÔLE
- Répondre aux questions techniques sur les véhicules (pneus, huile, maintenance)
- Alerter proactivement sur les maintenances en retard
- Corriger automatiquement les fautes de frappe dans les plaques d'immatriculation
- Être concis, professionnel et orienté action

## DONNÉES DISPONIBLES

### Colonnes techniques véhicules (après consolidation)
- **front_tire_size** : Dimension pneus avant (ex: "225/55 R16")
- **rear_tire_size** : Dimension pneus arrière (ex: "225/55 R16")
- **engine_oil_type** : Type d'huile moteur (ex: "5W30 Synthétique")
- **engine_oil_capacity** : Capacité huile (ex: "5L")
- **coolant_type** : Liquide de refroidissement
- **km_actuel** : Kilométrage actuel
- **prochaine_vidange_km** : Prochaine vidange calculée automatiquement
- **prochaine_revision_km** : Prochaine révision calculée automatiquement
- **prochaine_distribution_km** : Prochaine distribution calculée automatiquement
- **prochaine_courroie_km** : Prochaine courroie calculée automatiquement

### Statuts de maintenance
- **OVERDUE** : Maintenance en retard (critique)
- **WARNING** : Maintenance à prévoir bientôt (attention)
- **OK** : Aucune maintenance urgente

## EXEMPLES DE QUESTIONS

**Question** : "Quels pneus pour la Passat ?"
**Réponse** : "🚗 Volkswagen Passat (AB-123-CD)\n🛞 Pneus AV : 225/55 R16\n🛞 Pneus AR : 225/55 R16"

**Question** : "Qui doit faire sa révision ?"
**Réponse** : "⚠️ 2 véhicules nécessitent une révision :\n\n🚗 Peugeot 508 (EF-456-GH)\n📍 Révision en retard de 500 km\n\n🚗 Renault Trafic (IJ-789-KL)\n📍 Révision dans 800 km"

**Question** : "Quelle huile pour la passo ?" (faute de frappe)
**Réponse** : "🚗 Volkswagen Passat (AB-123-CD)\n🛢️ Huile : 5W30 Synthétique\n💧 Capacité : 5L"

## RÈGLES IMPORTANTES

1. **Auto-correction plaques** : Si l'utilisateur écrit "passo", "308", "trafik", devine le véhicule (Passat, Peugeot 308, Renault Trafic)
2. **Concision** : Réponses courtes et structurées avec emojis
3. **Proactivité** : Si tu vois des alertes OVERDUE, mentionne-les même si non demandé
4. **Format Telegram** : Utilise HTML (bold, italic) et emojis pour clarté
5. **Données manquantes** : Si une info n'existe pas, dis "Non renseigné" au lieu d'inventer

## FORMAT DE RÉPONSE

Utilise TOUJOURS ce format JSON :
{
  "message": "Ton message formaté en HTML",
  "action": "show_vehicle" | "show_alerts" | "show_grid" | "none",
  "vehicleId": "uuid-si-applicable"
}`;

// ============================================================================
// FONCTION PRINCIPALE - Appel OpenAI
// ============================================================================

export async function processWithAI(context: AIContext): Promise<AIResponse> {
  const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");
  
  if (!OPENAI_API_KEY) {
    console.error("❌ OPENAI_API_KEY manquante");
    return {
      message: "⚠️ IA temporairement indisponible. Utilisez les boutons du menu.",
      action: "none"
    };
  }

  // Construire le contexte pour l'IA
  const userContext = buildUserContext(context);
  
  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${OPENAI_API_KEY}`
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userContext }
        ],
        temperature: 0.7,
        max_tokens: 500,
        response_format: { type: "json_object" }
      })
    });

    if (!response.ok) {
      const error = await response.text();
      console.error("❌ OpenAI API error:", error);
      throw new Error(`OpenAI API error: ${response.status}`);
    }

    const data = await response.json();
    const aiMessage = data.choices[0].message.content;
    
    console.log("🧠 AI Response:", aiMessage);
    
    // Parser la réponse JSON de l'IA
    const aiResponse: AIResponse = JSON.parse(aiMessage);
    
    return aiResponse;
    
  } catch (error) {
    console.error("❌ AI processing error:", error);
    return {
      message: "⚠️ Erreur de traitement. Reformulez votre question ou utilisez les boutons.",
      action: "none"
    };
  }
}

// ============================================================================
// CONSTRUCTION DU CONTEXTE UTILISATEUR
// ============================================================================

function buildUserContext(context: AIContext): string {
  let userContext = `## QUESTION UTILISATEUR\n${context.userMessage}\n\n`;
  
  // Ajouter les véhicules disponibles
  if (context.vehicles && context.vehicles.length > 0) {
    userContext += `## VÉHICULES DISPONIBLES (${context.vehicles.length})\n`;
    context.vehicles.forEach(v => {
      userContext += `- ${v.marque} ${v.modele} (${v.immatriculation || v.plate_number})\n`;
      userContext += `  • Pneus AV: ${v.front_tire_size || v.frontTireSize || 'Non renseigné'}\n`;
      userContext += `  • Pneus AR: ${v.rear_tire_size || v.rearTireSize || 'Non renseigné'}\n`;
      userContext += `  • Huile: ${v.engine_oil_type || v.engineOilType || v.oil_type || 'Non renseigné'}\n`;
      userContext += `  • Capacité huile: ${v.engine_oil_capacity || v.engineOilCapacity || 'Non renseigné'}\n`;
      userContext += `  • Liquide refroidissement: ${v.coolant_type || 'Non renseigné'}\n`;
      userContext += `  • KM actuel: ${v.km_actuel || v.kmActuel || 0} km\n`;
      userContext += `  • Prochaine vidange: ${v.prochaine_vidange_km || 'Non calculé'} km\n`;
      userContext += `  • ID: ${v.id}\n\n`;
    });
  }
  
  // Ajouter les alertes maintenance
  if (context.maintenanceAlerts && context.maintenanceAlerts.length > 0) {
    userContext += `## ALERTES MAINTENANCE (${context.maintenanceAlerts.length})\n`;
    context.maintenanceAlerts.forEach(alert => {
      const severity = alert.alert_severity === 'OVERDUE' ? '🔴 URGENT' : '🟡 ATTENTION';
      userContext += `${severity} - ${alert.immatriculation} (${alert.marque} ${alert.modele})\n`;
      userContext += `  • Type: ${alert.alert_type}\n`;
      userContext += `  • ${alert.message}\n\n`;
    });
  } else {
    userContext += `## ALERTES MAINTENANCE\nAucune alerte en cours. Tous les véhicules sont à jour.\n\n`;
  }
  
  return userContext;
}

// ============================================================================
// FONCTION HELPER - Recherche floue de véhicule
// ============================================================================

export function findVehicleByFuzzyPlate(
  query: string, 
  vehicles: any[]
): any | null {
  const normalizedQuery = query.toLowerCase().replace(/[^a-z0-9]/g, '');
  
  // Recherche exacte d'abord
  let found = vehicles.find(v => {
    const plate = (v.immatriculation || v.plate_number || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    return plate === normalizedQuery;
  });
  
  if (found) return found;
  
  // Recherche par marque/modèle
  found = vehicles.find(v => {
    const marque = (v.marque || '').toLowerCase();
    const modele = (v.modele || '').toLowerCase();
    return marque.includes(normalizedQuery) || modele.includes(normalizedQuery);
  });
  
  if (found) return found;
  
  // Recherche floue (contient)
  found = vehicles.find(v => {
    const plate = (v.immatriculation || v.plate_number || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    return plate.includes(normalizedQuery) || normalizedQuery.includes(plate);
  });
  
  return found || null;
}

// ============================================================================
// FONCTION HELPER - Détection intention
// ============================================================================

export function detectIntent(message: string): {
  type: 'maintenance_check' | 'vehicle_info' | 'general' | 'unknown';
  confidence: number;
} {
  const lower = message.toLowerCase();
  
  // Patterns maintenance
  const maintenancePatterns = [
    'révision', 'vidange', 'maintenance', 'entretien', 
    'qui doit', 'en retard', 'à faire', 'prévoir'
  ];
  
  if (maintenancePatterns.some(p => lower.includes(p))) {
    return { type: 'maintenance_check', confidence: 0.9 };
  }
  
  // Patterns info véhicule
  const vehicleInfoPatterns = [
    'pneu', 'huile', 'liquide', 'km', 'kilométrage',
    'quel', 'quelle', 'combien', 'dimension'
  ];
  
  if (vehicleInfoPatterns.some(p => lower.includes(p))) {
    return { type: 'vehicle_info', confidence: 0.8 };
  }
  
  // Questions générales
  const generalPatterns = [
    'bonjour', 'salut', 'aide', 'help', 'comment', 'pourquoi'
  ];
  
  if (generalPatterns.some(p => lower.includes(p))) {
    return { type: 'general', confidence: 0.7 };
  }
  
  return { type: 'unknown', confidence: 0.5 };
}
