// ============================================================================
// SCAN-INVOICE - Extraction IA d'une facture (image) : date, km, garage, prestations, HT, TVA
// Utilise Gemini 1.5 Flash avec vision pour OCR + structuration
// ============================================================================

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const GEMINI_API = "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

export interface ScanInvoicePrestation {
  label: string;
  category: "entretien" | "reparation" | "pneus" | "controle_technique" | "mecanique" | "freinage" | "liaison_au_sol" | "electronique" | "carrosserie" | "autre";
}

export interface ScanInvoiceResult {
  date: string | null;
  kilometrage: number | null;
  garageName: string | null;
  prestations: ScanInvoicePrestation[];
  amountHT: number | null;
  tvaAmount: number | null;
  totalTTC: number | null;
  vehicleImmat: string | null;
  description: string;
}

const SYSTEM_PROMPT = `Tu es un assistant qui analyse des factures d'entretien automobile (garage, révision, vidange, etc.).
À partir de l'image fournie, extrais UNIQUEMENT les informations présentes sur le document et retourne un JSON valide.

Règles :
- date : au format ISO YYYY-MM-DD si trouvée, sinon null
- kilometrage : nombre entier (ex: 125000), sinon null
- garageName : nom du garage ou de l'enseigne (en-tête / pied de page), sinon null
- prestations : liste des prestations avec pour chacune :
  - label : libellé exact ou résumé (ex: "Remplacement kit distribution", "Vidange huile moteur")
  - category : une seule parmi : entretien, reparation, pneus, controle_technique, mecanique, freinage, liaison_au_sol, electronique, carrosserie, autre
- amountHT : montant HT en euros (nombre), sinon null
- tvaAmount : montant TVA en euros (nombre), sinon null
- totalTTC : total TTC en euros (nombre), sinon null
- vehicleImmat : immatriculation si visible sur la facture, sinon null
- description : résumé court des travaux (une phrase à partir des prestations)

Retourne UNIQUEMENT un objet JSON, sans markdown ni texte autour.`;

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
    const body = (await req.json()) as {
      imageBase64?: string;
      mimeType?: string;
    };
    const imageBase64 = body.imageBase64?.replace(/^data:image\/\w+;base64,/, "") ?? "";
    const mimeType = body.mimeType || "image/jpeg";

    if (!imageBase64) {
      return new Response(
        JSON.stringify({ error: "imageBase64 requis" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const apiKey = Deno.env.get("GEMINI_API_KEY");
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: "GEMINI_API_KEY manquante" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const url = `${GEMINI_API}?key=${apiKey}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [
              { text: SYSTEM_PROMPT },
              {
                inlineData: {
                  mimeType: mimeType.startsWith("image/") ? mimeType : "image/jpeg",
                  data: imageBase64,
                },
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 1024,
          responseMimeType: "application/json",
        },
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      return new Response(
        JSON.stringify({ error: `Gemini API ${res.status}: ${err}` }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!text) {
      return new Response(
        JSON.stringify({ error: "Réponse Gemini vide" }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const cleaned = text.replace(/^```json\s*/i, "").replace(/\s*```\s*$/i, "").trim();
    const parsed = JSON.parse(cleaned) as ScanInvoiceResult;

    const result: ScanInvoiceResult = {
      date: parsed.date ?? null,
      kilometrage: typeof parsed.kilometrage === "number" ? parsed.kilometrage : (typeof parsed.kilometrage === "string" ? parseInt(parsed.kilometrage, 10) || null : null),
      garageName: parsed.garageName ?? null,
      prestations: Array.isArray(parsed.prestations) ? parsed.prestations : [],
      amountHT: typeof parsed.amountHT === "number" ? parsed.amountHT : (typeof parsed.amountHT === "string" ? parseFloat(parsed.amountHT) || null : null),
      tvaAmount: typeof parsed.tvaAmount === "number" ? parsed.tvaAmount : (typeof parsed.tvaAmount === "string" ? parseFloat(parsed.tvaAmount) || null : null),
      totalTTC: typeof parsed.totalTTC === "number" ? parsed.totalTTC : (typeof parsed.totalTTC === "string" ? parseFloat(parsed.totalTTC) || null : null),
      vehicleImmat: parsed.vehicleImmat ?? null,
      description: typeof parsed.description === "string" ? parsed.description : (Array.isArray(parsed.prestations) ? parsed.prestations.map((p: { label?: string }) => p.label).filter(Boolean).join(", ") : ""),
    };

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
