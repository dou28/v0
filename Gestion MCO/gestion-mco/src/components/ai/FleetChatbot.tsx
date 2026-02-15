/**
 * Chatbot IA multi-fonctions : lecture/écriture flotte (véhicules, entretiens, crédits)
 * Moteur : Groq (Llama 3) ou Google Gemini (fallback si VITE_GEMINI_API_KEY)
 */

import { useState, useRef, useEffect } from "react";
import { MessageCircle, X, Send, Loader2, Minimize2, Maximize2, Sparkles } from "lucide-react";
import { useData } from "@/contexts/DataContext";
import { toast } from "sonner";
import { formatKilometrage } from "@/utils/formatters";
import type { Vehicle } from "@/contexts/DataContext";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

interface AIResponse {
  message: string;
  action?: "none" | "update_km" | "add_intervention";
  action_params?: {
    vehicle_immat?: string;
    vehicle_marque_modele?: string;
    km_to_add?: number;
    intervention_type?: string;
    intervention_cout?: number;
    intervention_lieu?: string;
  };
}

function buildFleetContext(vehicles: Vehicle[], interventions: { vehiculeId: string; type?: string; cout?: number; date?: string; kilometrage?: number }[]): string {
  let ctx = "## VÉHICULES DE LA FLOTTE\n";
  for (const v of vehicles.slice(0, 50)) {
    const km = Number(v.kmActuel ?? v.km ?? 0) || 0;
    const revKm = Number(v.derniere_revision_km ?? 0) || 0;
    const revInterval = Number(v.intervalle_revision_km ?? 0) || 15000;
    const vidKm = Number(v.derniere_vidange_km ?? 0) || 0;
    const vidInterval = Number(v.intervalle_vidange_km ?? 0) || 15000;
    ctx += `- ${v.immatriculation} | ${v.marque} ${v.modele} | km: ${km} | révision: ${revKm} (intervalle ${revInterval}) | vidange: ${vidKm} (intervalle ${vidInterval})`;
    if (v.hasCredit && v.creditEndDate) ctx += ` | crédit jusqu'au ${v.creditEndDate}`;
    if (v.creditTVA != null) ctx += ` | TVA crédit: ${v.creditTVA} €`;
    ctx += ` | id: ${v.id}\n`;
  }
  ctx += "\n## DERNIÈRES INTERVENTIONS (résumé)\n";
  for (const i of interventions.slice(0, 30)) {
    ctx += `- véhicule_id: ${i.vehiculeId} | type: ${i.type ?? "?"} | coût: ${i.cout ?? "?"} € | date: ${i.date ?? "?"} | km: ${i.kilometrage ?? "?"}\n`;
  }
  return ctx;
}

function findVehicleByImmatOrName(vehicles: Vehicle[], immat?: string, marqueModele?: string): Vehicle | null {
  if (immat) {
    const n = immat.toUpperCase().replace(/\s/g, "").replace(/-/g, "");
    const found = vehicles.find(
      (v) =>
        v.immatriculation?.toUpperCase().replace(/\s/g, "").replace(/-/g, "") === n ||
        v.immatriculation?.toUpperCase().includes(immat.toUpperCase())
    );
    if (found) return found;
  }
  if (marqueModele) {
    const parts = marqueModele.toLowerCase().split(/\s+/).filter(Boolean);
    return (
      vehicles.find((v) => {
        const full = `${v.marque} ${v.modele}`.toLowerCase();
        return parts.every((p) => full.includes(p));
      }) ?? null
    );
  }
  return null;
}

export function FleetChatbot() {
  const {
    vehicles,
    interventions,
    organizationId,
    updateVehicle,
    addIntervention,
    refreshData,
  } = useData();
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      role: "assistant",
      content: "Bonjour ! Je peux répondre à vos questions sur la flotte (révisions, km, crédits, TVA) et effectuer des actions (ex. « Ajoute 500 km au Berlingo »).",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (isOpen && !isMinimized) inputRef.current?.focus();
  }, [isOpen, isMinimized]);

  const runAction = async (response: AIResponse): Promise<boolean> => {
    if (!response.action || response.action === "none" || !response.action_params) return false;
    const params = response.action_params;
    const vehicle = findVehicleByImmatOrName(vehicles, params.vehicle_immat, params.vehicle_marque_modele);
    if (!vehicle) {
      toast.error("Véhicule non trouvé pour l'action.");
      return false;
    }

    if (response.action === "update_km" && params.km_to_add != null && params.km_to_add > 0) {
      const current = Number(vehicle.kmActuel ?? vehicle.km ?? 0) || 0;
      const next = current + params.km_to_add;
      try {
        await updateVehicle(vehicle.id, { km_actuel: next });
        await refreshData?.();
        toast.success(`${params.km_to_add} km ajoutés au compteur de ${vehicle.marque} ${vehicle.modele}. Nouveau total : ${formatKilometrage(next)} km.`);
        return true;
      } catch (e) {
        toast.error("Erreur lors de la mise à jour du kilométrage.");
        return false;
      }
    }

    if (response.action === "add_intervention" && organizationId) {
      try {
        await addIntervention({
          vehiculeId: vehicle.id,
          vehicle_immatriculation: vehicle.immatriculation,
          vehicle_vin: vehicle.vin,
          type: params.intervention_type ?? "Entretien",
          description: "Intervention créée depuis l'assistant IA.",
          cout: params.intervention_cout ?? 0,
          lieu: params.intervention_lieu ?? "",
          date: new Date().toISOString().split("T")[0],
          kilometrage: vehicle.kmActuel ?? undefined,
          factures: [],
        });
        await refreshData?.();
        toast.success(`Intervention enregistrée pour ${vehicle.marque} ${vehicle.modele}.`);
        return true;
      } catch (e) {
        toast.error("Erreur lors de l'ajout de l'intervention.");
        return false;
      }
    }
    return false;
  };

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;
    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: input,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMessage]);
    const userInput = input;
    setInput("");
    setIsLoading(true);

    const groqKey = import.meta.env.VITE_GROQ_API_KEY;
    const geminiKey = import.meta.env.VITE_GEMINI_API_KEY;

    try {
      const fleetContext = buildFleetContext(vehicles, interventions);
      const systemPrompt = `Tu es un assistant IA pour la gestion de flotte (véhicules, entretiens, crédits). Tu as accès aux données ci-dessous.

RÈGLES:
- Réponds en français, de façon concise et utile.
- Pour les questions techniques: utilise les km, révisions, vidanges des véhicules.
- Pour les questions financières: utilise les crédits, TVA (creditTVA), interventions.
- Si l'utilisateur demande d'effectuer une action (ex. "ajoute 500 km au Berlingo", "enregistre une révision pour le Partner à 800€"), retourne un JSON avec "action" et "action_params".

FORMAT DE RÉPONSE (JSON uniquement, pas de texte avant/après):
{
  "message": "Ta réponse en français pour l'utilisateur",
  "action": "none" | "update_km" | "add_intervention",
  "action_params": {
    "vehicle_immat": "AA-123-BB" (optionnel, si plaque connue),
    "vehicle_marque_modele": "Berlingo" ou "Peugeot Partner" (optionnel, pour identifier le véhicule),
    "km_to_add": 500 (pour update_km),
    "intervention_type": "Révision",
    "intervention_cout": 800,
    "intervention_lieu": "Garage X"
  }
}
Si aucune action demandée, mets "action": "none" et "action_params": {}.

DONNÉES FLOTTE:
${fleetContext}

QUESTION UTILISATEUR:
${userInput}`;

      let aiResponse: AIResponse = { message: "Désolé, aucune clé API configurée (VITE_GROQ_API_KEY ou VITE_GEMINI_API_KEY)." };

      if (groqKey) {
        const Groq = (await import("groq-sdk")).default;
        const groq = new Groq({ apiKey: groqKey, dangerouslyAllowBrowser: true });
        const completion = await groq.chat.completions.create({
          model: "llama-3.3-70b-versatile",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userInput + "\n\n[Contexte flotte]\n" + fleetContext.slice(0, 8000) },
          ],
          temperature: 0.3,
          max_tokens: 600,
        });
        const text = completion.choices[0]?.message?.content?.trim() ?? "";
        try {
          const parsed = JSON.parse(text.replace(/^[\s\S]*?\{/, "{").replace(/\}[\s\S]*$/, "}"));
          aiResponse = {
            message: parsed.message ?? text,
            action: parsed.action ?? "none",
            action_params: parsed.action_params ?? {},
          };
        } catch {
          aiResponse = { message: text || "Réponse invalide.", action: "none" };
        }
      } else if (geminiKey) {
        try {
          const { GoogleGenerativeAI } = await import("@google/generative-ai");
          const genAI = new GoogleGenerativeAI(geminiKey);
          const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
          const result = await model.generateContent(systemPrompt + "\n\n" + userInput);
          const resp = result.response;
          const text = resp.text()?.trim() ?? "";
          try {
            const jsonStr = text.replace(/^[\s\S]*?\{/, "{").replace(/\}[\s\S]*$/, "}");
            const parsed = JSON.parse(jsonStr);
            aiResponse = {
              message: parsed.message ?? text,
              action: parsed.action ?? "none",
              action_params: parsed.action_params ?? {},
            };
          } catch {
            aiResponse = { message: text || "Réponse invalide.", action: "none" };
          }
        } catch (e) {
          aiResponse = { message: "Erreur Gemini. Vérifiez VITE_GEMINI_API_KEY.", action: "none" };
        }
      }

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: aiResponse.message,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, assistantMessage]);
      await runAction(aiResponse);
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : "Erreur inattendue.";
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content: `Erreur : ${errMsg}. Réessayez.`,
          timestamp: new Date(),
        },
      ]);
      toast.error("Erreur assistant IA");
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <>
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-20 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-lg hover:shadow-xl transition-all hover:scale-105"
          title="Assistant IA Flotte (Groq / Gemini)"
        >
          <Sparkles className="h-6 w-6" aria-hidden />
        </button>
      )}
      {isOpen && (
        <div
          className={`fixed bottom-6 right-20 z-50 flex flex-col bg-zinc-950 border border-zinc-800 rounded-xl shadow-2xl ${
            isMinimized ? "h-14 w-80" : "h-[520px] w-[380px]"
          }`}
        >
          <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3 bg-gradient-to-r from-violet-600 to-fuchsia-600 rounded-t-xl">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-white" aria-hidden />
              <div>
                <span className="font-semibold text-white">Assistant IA Flotte</span>
                <p className="text-xs text-white/80">Données + actions</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setIsMinimized(!isMinimized)} className="text-white/80 hover:text-white">
                {isMinimized ? <Maximize2 className="h-4 w-4" /> : <Minimize2 className="h-4 w-4" />}
              </button>
              <button type="button" onClick={() => setIsOpen(false)} className="text-white/80 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
          {!isMinimized && (
            <>
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {messages.map((m) => (
                  <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                    <div
                      className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${
                        m.role === "user" ? "bg-violet-600 text-white" : "bg-zinc-800 text-zinc-100"
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{m.content}</p>
                    </div>
                  </div>
                ))}
                {isLoading && (
                  <div className="flex justify-start">
                    <div className="bg-zinc-800 rounded-lg px-3 py-2">
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
              <div className="border-t border-zinc-800 p-3">
                <div className="flex gap-2">
                  <input
                    ref={inputRef}
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyPress}
                    placeholder="Question ou action (ex. : ajoute 500 km au Berlingo)"
                    disabled={isLoading}
                    className="flex-1 bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-violet-500"
                  />
                  <button
                    type="button"
                    onClick={sendMessage}
                    disabled={!input.trim() || isLoading}
                    className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-600 text-white hover:bg-violet-700 disabled:opacity-50 shrink-0"
                  >
                    {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}
