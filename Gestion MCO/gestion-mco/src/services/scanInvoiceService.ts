/**
 * Service d'appel à l'Edge Function scan-invoice pour extraction IA d'une facture (image).
 */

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

/**
 * Envoie l'image (base64) à l'Edge Function scan-invoice et retourne les données extraites.
 * @param imageBase64 - Image en base64 (avec ou sans préfixe data:image/...;base64,)
 * @param mimeType - Optionnel, défaut image/jpeg
 */
export async function scanInvoice(
  imageBase64: string,
  mimeType?: string
): Promise<ScanInvoiceResult> {
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !anonKey) {
    throw new Error("Configuration Supabase manquante");
  }

  const { data: { session } } = await import("@/utils/supabase/client").then((m) => m.supabase.auth.getSession());
  const token = session?.access_token;
  if (!token) {
    throw new Error("Session expirée. Veuillez vous reconnecter.");
  }

  const url = `${supabaseUrl}/functions/v1/scan-invoice`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      apikey: anonKey,
    },
    body: JSON.stringify({
      imageBase64: imageBase64.replace(/^data:image\/\w+;base64,/, ""),
      mimeType: mimeType || "image/jpeg",
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error((err as { error?: string }).error || `Erreur ${res.status}`);
  }

  return res.json() as Promise<ScanInvoiceResult>;
}
