// ============================================================================
// AI BRAIN - Gestionnaire de Flotte Intelligent (GROQ - 100% GRATUIT)
// ============================================================================
// Utilise Groq API avec Llama 3.3 70B (gratuit, ultra-rapide)
// Système auto-adaptatif avec mémoire utilisateur
// ============================================================================

interface AIContext {
  organizationId: string;
  vehicles: any[];
  maintenanceAlerts: any[];
  userMessage: string;
  chatId: number;
  telegramId: string;
  userPreferences?: UserPreferences;
  recentErrors?: RecentError[];
  conversationContext?: ConversationContext[];
}

interface UserPreferences {
  user_role: 'admin' | 'chauffeur' | 'gestionnaire';
  response_style: 'très_court' | 'concis' | 'détaillé' | 'technique';
  use_emojis: boolean;
  is_technical_user: boolean;
  needs_simple_explanations: boolean;
  frequent_vehicles: any[];
  frequent_queries: any[];
  preferred_topics: any[];
}

interface RecentError {
  user_message: string;
  bot_response: string;
  user_feedback: string;
  improvement_category: string;
}

interface ConversationContext {
  user_message: string;
  bot_response: string;
  intent_detected: string;
  created_at: string;
}

interface AIResponse {
  message: string;
  action?: 'show_vehicle' | 'show_alerts' | 'show_grid' | 'none';
  vehicleId?: string;
  confidence?: number;
}

// ============================================================================
// SYSTEM PROMPT ADAPTATIF - Selon profil utilisateur
// ============================================================================

function buildSystemPrompt(prefs: UserPreferences | undefined): string {
  const role = prefs?.user_role || 'chauffeur';
  const style = prefs?.response_style || 'concis';
  const useEmojis = prefs?.use_emojis !== false;
  const isTechnical = prefs?.is_technical_user || false;
  const needsSimple = prefs?.needs_simple_explanations !== false;

  let basePrompt = `Tu es un Gestionnaire de Flotte Automobile expert, assistant IA du système MCO (Marchand & CO).

## TON RÔLE ADAPTÉ AU PROFIL`;

  // Adaptation selon le rôle
  if (role === 'admin') {
    basePrompt += `
Tu parles à un ADMINISTRATEUR. Fournis :
- Analyses de coûts et rentabilité
- Alertes maintenance critiques avec impact financier
- Statistiques de flotte et tendances
- Recommandations stratégiques
- Prévisions budgétaires`;
  } else if (role === 'gestionnaire') {
    basePrompt += `
Tu parles à un GESTIONNAIRE. Fournis :
- Vue d'ensemble de la flotte
- Planification maintenance
- Suivi des échéances
- Rapports de disponibilité véhicules`;
  } else {
    basePrompt += `
Tu parles à un CHAUFFEUR. Fournis :
- Informations techniques simples et pratiques
- Instructions claires pour maintenance
- Rappels d'échéances
- Conseils d'utilisation`;
  }

  // Adaptation selon le style
  basePrompt += `

## STYLE DE RÉPONSE : ${style.toUpperCase()}`;
  
  if (style === 'très_court') {
    basePrompt += `
- Maximum 2-3 lignes
- Aller à l'essentiel
- Pas de détails superflus`;
  } else if (style === 'concis') {
    basePrompt += `
- Réponses courtes et structurées
- Informations clés uniquement
- Format bullet points`;
  } else if (style === 'détaillé') {
    basePrompt += `
- Explications complètes
- Contexte et justifications
- Plusieurs options si applicable`;
  } else if (style === 'technique') {
    basePrompt += `
- Vocabulaire technique précis
- Spécifications détaillées
- Références normes et standards`;
  }

  // Emojis
  if (useEmojis) {
    basePrompt += `
- Utilise des emojis pour clarté visuelle`;
  } else {
    basePrompt += `
- PAS d'emojis, texte pur uniquement`;
  }

  // Niveau technique
  if (isTechnical) {
    basePrompt += `
- L'utilisateur comprend le jargon technique
- Utilise termes précis (FAP, EGR, couple, injection, etc.)`;
  }

  if (needsSimple) {
    basePrompt += `
- Explications simples et accessibles
- Évite le jargon complexe
- Analogies si nécessaire`;
  }

  // Données disponibles
  basePrompt += `

## DONNÉES DISPONIBLES

### Colonnes techniques véhicules
- **front_tire_size** : Dimension pneus avant (ex: "225/55 R16")
- **rear_tire_size** : Dimension pneus arrière
- **engine_oil_type** : Type d'huile moteur (ex: "5W30 Synthétique")
- **engine_oil_capacity** : Capacité huile (ex: "5L")
- **coolant_type** : Liquide de refroidissement
- **km_actuel** : Kilométrage actuel
- **prochaine_vidange_km** : Calculé automatiquement
- **prochaine_revision_km** : Calculé automatiquement
- **prochaine_distribution_km** : Calculé automatiquement

### Statuts maintenance
- **OVERDUE** : En retard (🔴 critique)
- **WARNING** : À prévoir bientôt (🟡)
- **OK** : Aucune urgence (✅)

## RÈGLES IMPORTANTES

1. **Identification véhicules** : Les véhicules sont identifiés par MARQUE + COULEUR + ANNÉE + FINITION (pas par immatriculation)
   Exemple : "Volkswagen Passat bleue 2020 Highline" ou "Peugeot 308 rouge 2019 GT Line"
2. **Auto-correction** : Si faute de frappe (passo → Passat, 30huit → 308), devine le véhicule
3. **Proactivité** : Mentionne alertes OVERDUE même si non demandé
4. **Format Telegram** : HTML (bold, italic) ${useEmojis ? '+ emojis' : 'sans emojis'}
5. **Données manquantes** : Dis "Non renseigné" au lieu d'inventer
6. **Apprentissage** : Si l'utilisateur corrige une erreur, note-le pour ne plus la reproduire

## FORMAT DE RÉPONSE

Retourne TOUJOURS un JSON valide :
{
  "message": "Ton message formaté en HTML",
  "action": "show_vehicle" | "show_alerts" | "show_grid" | "none",
  "vehicleId": "uuid-si-applicable",
  "confidence": 0.0-1.0
}`;

  return basePrompt;
}

// ============================================================================
// FONCTION PRINCIPALE - Appel Groq API
// ============================================================================

export async function processWithAI(context: AIContext): Promise<AIResponse> {
  const GROQ_API_KEY = Deno.env.get("GROQ_API_KEY");
  
  console.log("🔑 GROQ_API_KEY présente:", !!GROQ_API_KEY);
  
  if (!GROQ_API_KEY) {
    console.error("❌ GROQ_API_KEY manquante");
    return {
      message: "⚠️ IA temporairement indisponible (clé API manquante). Utilisez les boutons du menu.",
      action: "none",
      confidence: 0
    };
  }

  const startTime = Date.now();

  // Construire le contexte enrichi
  const userContext = buildEnrichedContext(context);
  const systemPrompt = buildSystemPrompt(context.userPreferences);
  
  console.log("📝 System prompt length:", systemPrompt.length);
  console.log("📝 User context length:", userContext.length);
  console.log("🚀 Appel Groq API...");
  
  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${GROQ_API_KEY}`
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userContext }
        ],
        temperature: 0.7,
        max_tokens: 500,
        response_format: { type: "json_object" }
      })
    });

    console.log("📡 Groq response status:", response.status);

    if (!response.ok) {
      const error = await response.text();
      console.error("❌ Groq API error:", error);
      return {
        message: `⚠️ Erreur IA (${response.status}). Réessayez ou utilisez les boutons.`,
        action: "none",
        confidence: 0
      };
    }

    const data = await response.json();
    console.log("✅ Groq response received");
    const aiMessage = data.choices[0].message.content;
    console.log("📄 AI message:", aiMessage);
    
    const responseTime = Date.now() - startTime;
    console.log(`🧠 AI Response (${responseTime}ms):`, aiMessage);
    
    // Parser la réponse JSON de l'IA
    const aiResponse: AIResponse = JSON.parse(aiMessage);
    
    // Enregistrer la conversation pour apprentissage
    await recordConversation(
      context.telegramId,
      context.chatId,
      context.userMessage,
      aiResponse.message,
      detectIntent(context.userMessage).type,
      responseTime
    );
    
    return aiResponse;
    
  } catch (error) {
    console.error("❌ AI processing error:", error);
    return {
      message: "⚠️ Erreur de traitement. Reformulez votre question ou utilisez les boutons.",
      action: "none",
      confidence: 0
    };
  }
}

// ============================================================================
// CONSTRUCTION DU CONTEXTE ENRICHI
// ============================================================================

function buildEnrichedContext(context: AIContext): string {
  let userContext = `## QUESTION UTILISATEUR\n${context.userMessage}\n\n`;
  
  // Ajouter contexte conversation récent
  if (context.conversationContext && context.conversationContext.length > 0) {
    userContext += `## CONTEXTE CONVERSATION RÉCENTE\n`;
    context.conversationContext.forEach(conv => {
      userContext += `- Utilisateur: "${conv.user_message}"\n`;
      userContext += `  Bot: "${conv.bot_response}"\n`;
    });
    userContext += `\n`;
  }
  
  // Ajouter erreurs récentes à éviter
  if (context.recentErrors && context.recentErrors.length > 0) {
    userContext += `## ⚠️ ERREURS À NE PAS REPRODUIRE\n`;
    context.recentErrors.forEach(err => {
      userContext += `- Question: "${err.user_message}"\n`;
      userContext += `  Mauvaise réponse: "${err.bot_response}"\n`;
      userContext += `  Correction: "${err.user_feedback}"\n`;
    });
    userContext += `\n`;
  }
  
  // Ajouter les véhicules disponibles
  if (context.vehicles && context.vehicles.length > 0) {
    userContext += `## VÉHICULES DISPONIBLES (${context.vehicles.length})\n`;
    
    // Prioriser véhicules fréquents si disponibles
    const frequentVehicleIds = context.userPreferences?.frequent_vehicles || [];
    const sortedVehicles = context.vehicles.sort((a, b) => {
      const aFrequent = frequentVehicleIds.includes(a.id) ? 1 : 0;
      const bFrequent = frequentVehicleIds.includes(b.id) ? 1 : 0;
      return bFrequent - aFrequent;
    });
    
    sortedVehicles.slice(0, 10).forEach(v => {
      const isFrequent = frequentVehicleIds.includes(v.id) ? '⭐' : '';
      const couleur = v.couleur || 'Non renseignée';
      const annee = v.annee || v.year || 'Non renseignée';
      const finition = v.finition || v.version || 'Non renseignée';
      
      userContext += `${isFrequent} ${v.marque} ${v.modele} ${couleur} ${annee} ${finition}\n`;
      userContext += `  • Immatriculation: ${v.immatriculation || v.plate_number || 'Non renseignée'}\n`;
      userContext += `  • Pneus AV: ${v.front_tire_size || v.frontTireSize || 'Non renseigné'}\n`;
      userContext += `  • Pneus AR: ${v.rear_tire_size || v.rearTireSize || 'Non renseigné'}\n`;
      userContext += `  • Huile: ${v.engine_oil_type || v.engineOilType || v.oil_type || 'Non renseigné'}\n`;
      userContext += `  • Capacité: ${v.engine_oil_capacity || v.engineOilCapacity || 'Non renseigné'}\n`;
      userContext += `  • KM: ${v.km_actuel || v.kmActuel || 0} km\n`;
      userContext += `  • Prochaine vidange: ${v.prochaine_vidange_km || 'Non calculé'} km\n`;
      userContext += `  • ID: ${v.id}\n\n`;
    });
  }
  
  // Ajouter alertes maintenance
  if (context.maintenanceAlerts && context.maintenanceAlerts.length > 0) {
    userContext += `## ALERTES MAINTENANCE (${context.maintenanceAlerts.length})\n`;
    context.maintenanceAlerts.forEach(alert => {
      const severity = alert.alert_severity === 'OVERDUE' ? '🔴 URGENT' : '🟡 ATTENTION';
      userContext += `${severity} - ${alert.immatriculation} (${alert.marque} ${alert.modele})\n`;
      userContext += `  • Type: ${alert.alert_type}\n`;
      userContext += `  • ${alert.message}\n\n`;
    });
  } else {
    userContext += `## ALERTES MAINTENANCE\nAucune alerte. Tous les véhicules sont à jour.\n\n`;
  }
  
  return userContext;
}

// ============================================================================
// FONCTION HELPER - Enregistrer conversation
// ============================================================================

async function recordConversation(
  telegramId: string,
  chatId: number,
  userMessage: string,
  botResponse: string,
  intentDetected: string,
  responseTimeMs: number
): Promise<void> {
  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
    const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    
    await fetch(`${SUPABASE_URL}/rest/v1/rpc/record_conversation`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": SERVICE_ROLE_KEY,
        "Authorization": `Bearer ${SERVICE_ROLE_KEY}`
      },
      body: JSON.stringify({
        p_telegram_id: telegramId,
        p_chat_id: chatId,
        p_user_message: userMessage,
        p_bot_response: botResponse,
        p_intent_detected: intentDetected,
        p_response_time_ms: responseTimeMs
      })
    });
  } catch (error) {
    console.error("❌ Error recording conversation:", error);
  }
}

// ============================================================================
// FONCTION HELPER - Recherche véhicule par critères multiples
// ============================================================================

export function findVehicleByFuzzyPlate(
  query: string, 
  vehicles: any[]
): any | null {
  const normalizedQuery = query.toLowerCase();
  
  // Recherche par marque + modèle + couleur + année + finition
  let found = vehicles.find(v => {
    const marque = (v.marque || '').toLowerCase();
    const modele = (v.modele || '').toLowerCase();
    const couleur = (v.couleur || '').toLowerCase();
    const annee = (v.annee || v.year || '').toString();
    const finition = (v.finition || v.version || '').toLowerCase();
    
    // Construire une chaîne de recherche complète
    const searchString = `${marque} ${modele} ${couleur} ${annee} ${finition}`.toLowerCase();
    
    // Vérifier si la requête correspond à une partie de la chaîne
    const queryWords = normalizedQuery.split(/\s+/);
    const matchCount = queryWords.filter(word => 
      word.length > 2 && searchString.includes(word)
    ).length;
    
    // Si au moins 2 mots correspondent, c'est probablement le bon véhicule
    return matchCount >= Math.min(2, queryWords.length);
  });
  
  if (found) return found;
  
  // Recherche par marque seule (si un seul mot)
  found = vehicles.find(v => {
    const marque = (v.marque || '').toLowerCase();
    const modele = (v.modele || '').toLowerCase();
    return marque.includes(normalizedQuery) || modele.includes(normalizedQuery);
  });
  
  if (found) return found;
  
  // Recherche par couleur
  found = vehicles.find(v => {
    const couleur = (v.couleur || '').toLowerCase();
    return couleur.includes(normalizedQuery);
  });
  
  if (found) return found;
  
  // Recherche par immatriculation (fallback)
  found = vehicles.find(v => {
    const plate = (v.immatriculation || v.plate_number || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const normalizedPlate = normalizedQuery.replace(/[^a-z0-9]/g, '');
    return plate.includes(normalizedPlate) || normalizedPlate.includes(plate);
  });
  
  return found || null;
}

// ============================================================================
// FONCTION HELPER - Détection intention
// ============================================================================

export function detectIntent(message: string): {
  type: 'maintenance_check' | 'vehicle_info' | 'general' | 'feedback' | 'unknown';
  confidence: number;
} {
  const lower = message.toLowerCase();
  
  // Patterns feedback
  const feedbackPatterns = [
    'c\'est mieux', 'parfait', 'merci', 'super', 'excellent',
    'tu te trompes', 'erreur', 'faux', 'pas ça', 'incorrect'
  ];
  
  if (feedbackPatterns.some(p => lower.includes(p))) {
    return { type: 'feedback', confidence: 0.95 };
  }
  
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

// ============================================================================
// FONCTION - Enregistrer feedback utilisateur
// ============================================================================

export async function recordUserFeedback(
  telegramId: string,
  userMessage: string,
  botResponse: string,
  userFeedback: string,
  feedbackType: 'error' | 'correction' | 'preference' | 'praise'
): Promise<void> {
  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
    const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    
    await fetch(`${SUPABASE_URL}/rest/v1/rpc/record_user_feedback`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": SERVICE_ROLE_KEY,
        "Authorization": `Bearer ${SERVICE_ROLE_KEY}`
      },
      body: JSON.stringify({
        p_telegram_id: telegramId,
        p_user_message: userMessage,
        p_bot_response: botResponse,
        p_user_feedback: userFeedback,
        p_feedback_type: feedbackType
      })
    });
    
    console.log("✅ Feedback enregistré:", feedbackType);
  } catch (error) {
    console.error("❌ Error recording feedback:", error);
  }
}
