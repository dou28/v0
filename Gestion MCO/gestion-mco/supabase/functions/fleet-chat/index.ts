// ============================================================================
// FLEET-CHAT - Chatbot IA multi-fonctions (Groq Llama 3 / Gemini)
// Accès lecture/écriture flotte : véhicules, entretiens, crédits
// ============================================================================

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const GROQ_API = "https://api.groq.com/openai/v1/chat/completions";
const GEMINI_API = "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface FleetChatRequest {
  message: string;
  history?: Array<{ role: "user" | "assistant"; content: string }>;
  context: {
    vehicles: Array<Record<string, unknown>>;
    interventions: Array<Record<string, unknown>>;
  };
}

interface FleetChatAction {
  type: "update_vehicle_km" | "update_vehicle_field";
  vehicleId?: string;
  immatriculation?: string;
  addKm?: number;
  setKm?: number;
  field?: string;
  value?: string | number;
}

interface FleetChatResponse {
  reply: string;
  actions?: FleetChatAction[];
}

function buildSystemPrompt(): string {
  return `Tu es un assistant IA expert en gestion de flotte automobile (MCO). Tu as accès aux données de la flotte en temps réel.

## CAPACITÉS
- Répondre aux questions techniques : révision, vidange, CT, kilométrage, type d'huile, pneus, par véhicule (marque/modèle/immat).
- Répondre aux questions financières : TVA payée ce mois, crédits en cours, mensualités, fin de crédit.
- **Score de Santé Financière** : Sur demande ("score santé financière", "rentabilité véhicule", etc.), calcule par véhicule un indicateur en comparant le coût total (crédit + maintenance) au revenu ou à l'usage. Formule : coût = mensualité crédit × 12 (ou équivalent annuel) + somme des coûts d'interventions du véhicule sur la période pertinente ; si un revenu/chiffre d'affaires lié au véhicule est fourni par l'utilisateur, donne un score (ex. 1-10 ou pourcentage) et un conseil (ex. "Véhicule rentable", "Coûts élevés par rapport au revenu"). Si le revenu n'est pas renseigné, indique le coût annuel total et propose à l'utilisateur de renseigner le revenu pour obtenir le score.
- Proposer des ACTIONS exécutables : ajouter des km au compteur d'un véhicule, mettre à jour un champ.

## RÈGLES
- Réponds toujours en français, de façon claire et professionnelle.
- Pour identifier un véhicule, utilise l'immatriculation ou le modèle (ex: "Partner", "Berlingo"). Les données reçues contiennent id, immatriculation, marque, modele, km_actuel, etc.
- Si tu ne trouves pas une donnée, dis "Non renseigné" ou "Aucun véhicule correspondant".
- Pour les ACTIONS : retourne un JSON avec "reply" (ta réponse à l'utilisateur) et "actions" (liste d'actions à exécuter côté app).

## FORMAT DE RÉPONSE (JSON strict)
Retourne UNIQUEMENT un objet JSON valide, sans markdown ni texte autour :
{
  "reply": "Ta réponse formatée pour l'utilisateur (peut contenir des sauts de ligne).",
  "actions": [
    { "type": "update_vehicle_km", "immatriculation": "AB-123-CD", "addKm": 500 }
  ]
}

Types d'actions supportées :
- update_vehicle_km : { "type": "update_vehicle_km", "vehicleId" ou "immatriculation", "addKm": number } — ajoute des km au compteur.
- update_vehicle_km : { "type": "update_vehicle_km", "vehicleId" ou "immatriculation", "setKm": number } — fixe le compteur à une valeur.
- update_vehicle_field : { "type": "update_vehicle_field", "vehicleId" ou "immatriculation", "field": "nom_champ", "value": valeur }

Si aucune action à effectuer, "actions" doit être un tableau vide [] ou absent.`;
}

function buildUserContent(req: FleetChatRequest): string {
  const { message, context } = req;
  let block = `## QUESTION UTILISATEUR\n${message}\n\n`;

  if (context.vehicles?.length) {
    block += `## VÉHICULES (${context.vehicles.length})\n`;
    context.vehicles.slice(0, 50).forEach((v: Record<string, unknown>) => {
      const immat = v.immatriculation ?? v.plate_number ?? "—";
      const marque = v.marque ?? "—";
      const modele = v.modele ?? "—";
      const km = v.km_actuel ?? v.kmActuel ?? v.km ?? 0;
      const prochaineVidange = v.prochaine_vidange_km ?? "—";
      const ct = v.controle_technique ?? "—";
      const creditEnd = v.creditEndDate ?? v.credit_end_date ?? "—";
      const creditType = v.creditType ?? v.credit_type ?? "—";
      const creditHT = v.creditAmountHT ?? v.credit_amount_ht ?? "—";
      const creditTVA = v.creditTVA ?? v.credit_tva ?? "—";
      block += `- ${marque} ${modele} | ${immat} | id: ${v.id} | km: ${km} | prochaine vidange: ${prochaineVidange} | CT: ${ct} | Crédit: ${creditType} fin: ${creditEnd} HT: ${creditHT} TVA: ${creditTVA}\n`;
    });
    block += "\n";
  }

  if (context.interventions?.length) {
    block += `## INTERVENTIONS RÉCENTES (${context.interventions.length}) — vehicle_id pour agréger coûts par véhicule\n`;
    context.interventions.slice(0, 80).forEach((i: Record<string, unknown>) => {
      const date = i.date ?? i.created_at ?? "—";
      const type = i.type ?? "—";
      const cout = i.cout ?? "—";
      const vehicleId = i.vehicle_id ?? i.vehiculeId ?? "—";
      const desc = (i.description as string)?.slice(0, 50) ?? "—";
      block += `- vehicle_id: ${vehicleId} | ${date} | ${type} | ${cout} € | ${desc}\n`;
    });
    block += "\n";
  }

  return block;
}

async function callGroq(
  systemPrompt: string,
  userContent: string,
  history: FleetChatRequest["history"]
): Promise<string> {
  const apiKey = Deno.env.get("GROQ_API_KEY");
  if (!apiKey) throw new Error("GROQ_API_KEY manquante");

  const messages: Array<{ role: string; content: string }> = [
    { role: "system", content: systemPrompt },
    ...(history ?? []).map((h) => ({ role: h.role, content: h.content })),
    { role: "user", content: userContent },
  ];

  const res = await fetch(GROQ_API, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      messages,
      temperature: 0.4,
      max_tokens: 800,
      response_format: { type: "json_object" },
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Groq API ${res.status}: ${err}`);
  }

  const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
  const content = data.choices?.[0]?.message?.content?.trim();
  if (!content) throw new Error("Réponse Groq vide");
  return content;
}

async function callGemini(
  systemPrompt: string,
  userContent: string,
  _history: FleetChatRequest["history"]
): Promise<string> {
  const apiKey = Deno.env.get("GEMINI_API_KEY");
  if (!apiKey) throw new Error("GEMINI_API_KEY manquante");

  const fullPrompt = `${systemPrompt}\n\n---\n\n${userContent}`;
  const url = `${GEMINI_API}?key=${apiKey}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: fullPrompt }] }],
      generationConfig: {
        temperature: 0.4,
        maxOutputTokens: 800,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Gemini API ${res.status}: ${err}`);
  }

  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!text) throw new Error("Réponse Gemini vide");
  return text;
}

function parseResponse(raw: string): FleetChatResponse {
  const cleaned = raw.replace(/^```json\s*/i, "").replace(/\s*```\s*$/i, "").trim();
  const parsed = JSON.parse(cleaned) as { reply?: string; actions?: FleetChatAction[] };
  return {
    reply: typeof parsed.reply === "string" ? parsed.reply : "Réponse invalide.",
    actions: Array.isArray(parsed.actions) ? parsed.actions : undefined,
  };
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const body = (await req.json()) as FleetChatRequest;
    const { message, context } = body;
    if (!message?.trim() || !context) {
      return new Response(
        JSON.stringify({ error: "message et context requis" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const systemPrompt = buildSystemPrompt();
    const userContent = buildUserContent(body);

    const provider = Deno.env.get("FLEET_CHAT_AI_PROVIDER") || "groq";
    let raw: string;
    if (provider === "gemini") {
      raw = await callGemini(systemPrompt, userContent, body.history);
    } else {
      raw = await callGroq(systemPrompt, userContent, body.history);
    }

    const response = parseResponse(raw);

    return new Response(JSON.stringify(response), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Erreur inconnue";
    return new Response(
      JSON.stringify({ error: message, reply: `Désolé, une erreur s'est produite : ${message}. Réessayez.` }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
