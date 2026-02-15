/**
 * Service d'appel scan-invoice pour extraction IA d'une facture (image).
 * In this demo, we provide the interfaces and a mock implementation.
 * Replace with real Supabase Edge Function calls in production.
 */

export interface ScanInvoicePrestation {
  label: string;
  category:
    | "entretien"
    | "reparation"
    | "pneus"
    | "controle_technique"
    | "mecanique"
    | "freinage"
    | "liaison_au_sol"
    | "electronique"
    | "carrosserie"
    | "autre";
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
 * Mock scan invoice for demo. In production, send imageBase64
 * to your Supabase Edge Function `scan-invoice`.
 */
export async function scanInvoice(
  imageBase64: string,
  _mimeType?: string
): Promise<ScanInvoiceResult> {
  // Simulate AI scan delay
  await new Promise((resolve) => setTimeout(resolve, 2500));

  return {
    date: new Date().toISOString().split("T")[0],
    kilometrage: Math.floor(Math.random() * 50000) + 50000,
    garageName: "GARAGE CENTRAL AUTO",
    prestations: [
      { label: "Vidange moteur 5W30", category: "entretien" },
      { label: "Remplacement filtre huile", category: "entretien" },
      { label: "Controle freins", category: "freinage" },
    ],
    amountHT: 185.0,
    tvaAmount: 37.0,
    totalTTC: 222.0,
    vehicleImmat: null,
    description: `Entretien standard: vidange, remplacement filtre huile, controle des freins. [DEMO - base64 length: ${imageBase64.length}]`,
  };
}
