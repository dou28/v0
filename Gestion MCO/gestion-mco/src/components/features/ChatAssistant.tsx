import { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, Loader2, Minimize2, Maximize2, Sparkles } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import Groq from 'groq-sdk';

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

interface AIResponse {
  message: string;
  action?: 'show_vehicle' | 'show_alerts' | 'show_grid' | 'none';
  vehicleId?: string;
  confidence?: number;
}

interface UserPreferences {
  user_role?: 'admin' | 'chauffeur' | 'gestionnaire';
  response_style?: 'très_court' | 'concis' | 'détaillé' | 'technique';
  use_emojis?: boolean;
  is_technical_user?: boolean;
  needs_simple_explanations?: boolean;
  frequent_vehicles?: string[];
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface ChatAssistantProps {
  currentContext?: {
    type: 'vehicle' | 'driver' | 'maintenance' | 'dashboard';
    data?: any;
  };
}

export function ChatAssistant({ currentContext }: ChatAssistantProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content: '👋 Bonjour ! Je suis votre assistant IA pour la gestion de flotte. Comment puis-je vous aider ?',
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (isOpen && !isMinimized) {
      inputRef.current?.focus();
    }
  }, [isOpen, isMinimized]);

  // ============================================================================
  // SYSTEM PROMPT ADAPTATIF (comme Bot Telegram)
  // ============================================================================
  
  const buildSystemPrompt = (prefs?: UserPreferences): string => {
    const role = prefs?.user_role || 'gestionnaire';
    const style = prefs?.response_style || 'concis';
    const useEmojis = prefs?.use_emojis !== false;
    const isTechnical = prefs?.is_technical_user || false;

    let basePrompt = `Tu es un Gestionnaire de Flotte Automobile expert, assistant IA du système MCO (Marchand & CO).

## TON RÔLE ADAPTÉ AU PROFIL`;

    if (role === 'admin') {
      basePrompt += `
Tu parles à un ADMINISTRATEUR. Fournis :
- Analyses de coûts et rentabilité
- Alertes maintenance critiques avec impact financier
- Statistiques de flotte et tendances
- Recommandations stratégiques`;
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
- Rappels d'échéances`;
    }

    basePrompt += `

## STYLE DE RÉPONSE : ${style.toUpperCase()}`;
    
    if (style === 'très_court') {
      basePrompt += `
- Maximum 2-3 lignes
- Aller à l'essentiel`;
    } else if (style === 'concis') {
      basePrompt += `
- Réponses courtes et structurées
- Informations clés uniquement`;
    } else if (style === 'détaillé') {
      basePrompt += `
- Explications complètes
- Contexte et justifications`;
    }

    if (useEmojis) {
      basePrompt += `
- Utilise des emojis pour clarté visuelle`;
    }

    if (isTechnical) {
      basePrompt += `
- L'utilisateur comprend le jargon technique`;
    }

    basePrompt += `

## RÈGLES IMPORTANTES

1. **Identification véhicules** : Les véhicules sont identifiés par MARQUE + COULEUR + ANNÉE + FINITION
   Exemple : "Volkswagen Passat bleue 2020 Highline"
2. **Auto-correction** : Si faute de frappe (passo → Passat), devine le véhicule
3. **Proactivité** : Mentionne alertes critiques même si non demandé
4. **Données manquantes** : Dis "Non renseigné" au lieu d'inventer

## FORMAT DE RÉPONSE

Retourne TOUJOURS un JSON valide :
{
  "message": "Ton message ${useEmojis ? 'avec emojis' : 'sans emojis'}",
  "action": "show_vehicle" | "show_alerts" | "show_grid" | "none",
  "vehicleId": "uuid-si-applicable",
  "confidence": 0.0-1.0
}`;

    return basePrompt;
  };

  // ============================================================================
  // CONTEXTE ENRICHI (comme Bot Telegram)
  // ============================================================================
  
  const buildEnrichedContext = async (userMessage: string): Promise<string> => {
    let context = `## QUESTION UTILISATEUR
${userMessage}

`;
    
    // Ajouter contexte page actuelle
    if (currentContext) {
      context += `## CONTEXTE PAGE ACTUELLE
`;
      switch (currentContext.type) {
        case 'vehicle':
          context += `L'utilisateur consulte : ${currentContext.data?.marque} ${currentContext.data?.modele} (${currentContext.data?.immatriculation})

`;
          break;
        case 'driver':
          context += `L'utilisateur consulte le chauffeur : ${currentContext.data?.prenom} ${currentContext.data?.nom}

`;
          break;
        case 'maintenance':
          context += `L'utilisateur consulte les alertes de maintenance

`;
          break;
      }
    }
    
    // Récupérer véhicules
    const { data: vehicles } = await supabase
      .from('vehicles')
      .select('*')
      .limit(10);
    
    if (vehicles && vehicles.length > 0) {
      context += `## VÉHICULES DISPONIBLES (${vehicles.length})
`;
      vehicles.forEach(v => {
        const couleur = v.couleur || 'Non renseignée';
        const annee = v.annee || 'Non renseignée';
        const finition = v.finition || 'Non renseignée';
        
        context += `${v.marque} ${v.modele} ${couleur} ${annee} ${finition}
`;
        context += `  • Immatriculation: ${v.immatriculation || 'Non renseignée'}
`;
        context += `  • Pneus AV: ${v.front_tire_size || v.frontTireSize || 'Non renseigné'}
`;
        context += `  • Pneus AR: ${v.rear_tire_size || v.rearTireSize || 'Non renseigné'}
`;
        context += `  • Huile: ${v.engine_oil_type || v.engineOilType || v.oil_type || 'Non renseigné'}
`;
        context += `  • KM: ${v.km_actuel || 0} km
`;
        context += `  • ID: ${v.id}

`;
      });
    }
    
    // Récupérer alertes maintenance
    try {
      const { data: alerts } = await supabase
        .rpc('get_maintenance_alerts')
        .limit(10);
      
      if (alerts && alerts.length > 0) {
        context += `## ALERTES MAINTENANCE (${alerts.length})
`;
        alerts.forEach((alert: any) => {
          const severity = alert.alert_severity === 'OVERDUE' ? '🔴 URGENT' : '🟡 ATTENTION';
          context += `${severity} - ${alert.immatriculation} (${alert.marque} ${alert.modele})
`;
          context += `  • ${alert.message}

`;
        });
      } else {
        context += `## ALERTES MAINTENANCE
Aucune alerte. Tous les véhicules sont à jour.

`;
      }
    } catch (error) {
      context += `## ALERTES MAINTENANCE
Données non disponibles.

`;
    }
    
    return context;
  };

  // ============================================================================
  // DÉTECTION INTENTION (comme Bot Telegram)
  // ============================================================================
  
  const detectIntent = (message: string): string => {
    const lower = message.toLowerCase();
    
    const maintenancePatterns = ['révision', 'vidange', 'maintenance', 'entretien', 'qui doit', 'en retard'];
    if (maintenancePatterns.some(p => lower.includes(p))) return 'maintenance_check';
    
    const vehicleInfoPatterns = ['pneu', 'huile', 'liquide', 'km', 'kilométrage', 'quel', 'quelle', 'combien'];
    if (vehicleInfoPatterns.some(p => lower.includes(p))) return 'vehicle_info';
    
    const generalPatterns = ['bonjour', 'salut', 'aide', 'help', 'comment'];
    if (generalPatterns.some(p => lower.includes(p))) return 'general';
    
    return 'unknown';
  };

  // ============================================================================
  // ENVOI MESSAGE AVEC IA AVANCÉE (fusion Bot Telegram)
  // ============================================================================
  
  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    const userInput = input;
    setInput('');
    setIsLoading(true);

    try {
      // Détecter intention
      const intent = detectIntent(userInput);
      console.log('🎯 Intention détectée:', intent);
      
      // Construire contexte enrichi
      const enrichedContext = await buildEnrichedContext(userInput);
      
      // Construire system prompt adaptatif
      const userPrefs: UserPreferences = {
        user_role: 'gestionnaire',
        response_style: 'concis',
        use_emojis: true,
        is_technical_user: false,
        needs_simple_explanations: true,
      };
      
      const systemPrompt = buildSystemPrompt(userPrefs);

      // Appel Groq AI avec format JSON
      const groqApiKey = import.meta.env.VITE_GROQ_API_KEY;
      
      if (!groqApiKey) {
        throw new Error('Clé API Groq manquante');
      }

      const groq = new Groq({
        apiKey: groqApiKey,
        dangerouslyAllowBrowser: true,
      });

      const startTime = Date.now();
      
      const chatCompletion = await groq.chat.completions.create({
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: enrichedContext },
        ],
        model: 'llama-3.3-70b-versatile',
        temperature: 0.7,
        max_tokens: 500,
        response_format: { type: 'json_object' },
      });

      const responseTime = Date.now() - startTime;
      console.log(`🧠 AI Response (${responseTime}ms)`);

      // Parser réponse JSON
      const aiResponseText = chatCompletion.choices[0]?.message?.content || '{"message":"Erreur","action":"none"}';
      const aiResponse: AIResponse = JSON.parse(aiResponseText);
      
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: aiResponse.message,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, assistantMessage]);
      
      // Enregistrer conversation pour apprentissage
      try {
        await supabase.rpc('record_conversation', {
          p_telegram_id: 'dashboard_user',
          p_chat_id: 0,
          p_user_message: userInput,
          p_bot_response: aiResponse.message,
          p_intent_detected: intent,
          p_response_time_ms: responseTime,
        });
      } catch (err) {
        console.log('Conversation recording skipped:', err);
      }
      
      // Exécuter action si suggérée
      if (aiResponse.action === 'show_vehicle' && aiResponse.vehicleId) {
        console.log('🚗 Action suggérée: Afficher véhicule', aiResponse.vehicleId);
        // Navigation vers véhicule (à implémenter si besoin)
      } else if (aiResponse.action === 'show_alerts') {
        console.log('⚠️ Action suggérée: Afficher alertes');
      }
      
    } catch (error) {
      console.error('Erreur Groq AI:', error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: '⚠️ Erreur lors de la génération de la réponse. Veuillez réessayer.',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <>
      {/* Bouton flottant */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-110 group"
          title="Assistant IA Groq (Llama 3.3 70B)"
        >
          <Sparkles className="h-6 w-6 group-hover:animate-pulse" />
        </button>
      )}

      {/* Widget Chat */}
      {isOpen && (
        <div
          className={`fixed bottom-6 right-6 z-50 flex flex-col bg-zinc-950 border border-zinc-800 rounded-lg shadow-2xl transition-all duration-200 ${
            isMinimized ? 'h-14 w-80' : 'h-[600px] w-96'
          }`}
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3 bg-gradient-to-r from-blue-600 to-purple-600 rounded-t-lg">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-white" />
              <div>
                <span className="font-semibold text-white">Assistant IA</span>
                <p className="text-xs text-white/70">Groq Llama 3.3 70B</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsMinimized(!isMinimized)}
                className="text-white/80 hover:text-white transition-colors"
              >
                {isMinimized ? (
                  <Maximize2 className="h-4 w-4" />
                ) : (
                  <Minimize2 className="h-4 w-4" />
                )}
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="text-white/80 hover:text-white transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {!isMinimized && (
            <>
              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[80%] rounded-lg px-4 py-2 ${
                        message.role === 'user'
                          ? 'bg-blue-600 text-white'
                          : 'bg-zinc-800 text-zinc-100'
                      }`}
                    >
                      <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                      <span className="text-xs opacity-70 mt-1 block">
                        {message.timestamp.toLocaleTimeString('fr-FR', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  </div>
                ))}
                {isLoading && (
                  <div className="flex justify-start">
                    <div className="bg-zinc-800 text-zinc-100 rounded-lg px-4 py-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Input */}
              <div className="border-t border-zinc-800 p-4">
                <div className="flex items-center gap-2">
                  <input
                    ref={inputRef}
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder="Posez votre question..."
                    disabled={isLoading}
                    className="flex-1 bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:opacity-50"
                  />
                  <button
                    onClick={sendMessage}
                    disabled={!input.trim() || isLoading}
                    className="flex items-center justify-center h-9 w-9 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {isLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                  </button>
                </div>
                <p className="text-xs text-zinc-500 mt-2">
                  Appuyez sur Entrée pour envoyer
                </p>
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}
