import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const SUPABASE_URL = (Deno.env.get("SUPABASE_URL") ?? "").replace(/\/$/, "");
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

function supabaseHeaders(): Record<string, string> {
  return {
    apikey: SERVICE_ROLE_KEY,
    Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
    "Content-Type": "application/json",
  };
}

async function supabaseGet<T>(path: string): Promise<T> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { headers: supabaseHeaders() });
  if (!res.ok) throw new Error(`Supabase GET ${res.status}`);
  return (await res.json()) as T;
}

function generateDriverPDF(driver: any): string {
  const name = `${driver.prenom || ""} ${driver.nom || ""}`.trim();
  const isTaxi = driver.isTaxi ? "Oui" : "Non";
  
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Fiche Chauffeur - ${name}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: Arial, sans-serif; padding: 40px; background: #fff; }
    .header { border-bottom: 3px solid #2563eb; padding-bottom: 20px; margin-bottom: 30px; }
    .header h1 { color: #1e40af; font-size: 28px; }
    .header .subtitle { color: #64748b; margin-top: 5px; }
    .section { margin-bottom: 25px; }
    .section-title { color: #1e40af; font-size: 18px; margin-bottom: 15px; border-bottom: 2px solid #e2e8f0; padding-bottom: 8px; }
    .field { display: flex; margin-bottom: 12px; }
    .field-label { font-weight: bold; color: #475569; width: 180px; }
    .field-value { color: #1e293b; }
    .badge { display: inline-block; padding: 4px 12px; border-radius: 4px; font-size: 14px; font-weight: 600; }
    .badge-yes { background: #dcfce7; color: #166534; }
    .badge-no { background: #fee2e2; color: #991b1b; }
    .footer { margin-top: 50px; padding-top: 20px; border-top: 1px solid #e2e8f0; text-align: center; color: #94a3b8; font-size: 12px; }
  </style>
</head>
<body>
  <div class="header">
    <h1>👤 Fiche Chauffeur</h1>
    <div class="subtitle">Document généré le ${new Date().toLocaleDateString("fr-FR")}</div>
  </div>

  <div class="section">
    <div class="section-title">Informations Personnelles</div>
    <div class="field"><span class="field-label">Nom complet :</span><span class="field-value">${name}</span></div>
    <div class="field"><span class="field-label">Téléphone :</span><span class="field-value">${driver.tel || "—"}</span></div>
    <div class="field"><span class="field-label">Email :</span><span class="field-value">${driver.email || "—"}</span></div>
    <div class="field"><span class="field-label">Date de naissance :</span><span class="field-value">${driver.date_naissance || "—"}</span></div>
    <div class="field"><span class="field-label">Statut :</span><span class="field-value">${driver.statut || "—"}</span></div>
    <div class="field"><span class="field-label">Date d'entrée :</span><span class="field-value">${driver.dateEntree || "—"}</span></div>
  </div>

  <div class="section">
    <div class="section-title">Activité Taxi</div>
    <div class="field"><span class="field-label">Chauffeur Taxi :</span><span class="badge ${driver.isTaxi ? "badge-yes" : "badge-no"}">${isTaxi}</span></div>
  </div>

  <div class="section">
    <div class="section-title">Documents Professionnels</div>
    <div class="field"><span class="field-label">Carte Professionnelle :</span><span class="field-value">${driver.carte_pro_numero || "—"}</span></div>
    <div class="field"><span class="field-label">Validité Carte Pro :</span><span class="field-value">${driver.carte_pro_validite || "—"}</span></div>
    <div class="field"><span class="field-label">FCO :</span><span class="field-value">${driver.fco_date || "—"}</span></div>
    <div class="field"><span class="field-label">Visite Médicale :</span><span class="field-value">${driver.visite_medicale || "—"}</span></div>
    <div class="field"><span class="field-label">Visite Sistel :</span><span class="field-value">${driver.visite_sistel || "—"}</span></div>
  </div>

  <div class="footer">
    <p>Document confidentiel - Gestion de Flotte MCO</p>
  </div>
</body>
</html>`;
}

function generateVehiclePDF(vehicle: any): string {
  const plate = vehicle.plate_number || vehicle.immatriculation || "—";
  
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Fiche Véhicule - ${plate}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: Arial, sans-serif; padding: 40px; background: #fff; }
    .header { border-bottom: 3px solid #2563eb; padding-bottom: 20px; margin-bottom: 30px; }
    .header h1 { color: #1e40af; font-size: 28px; }
    .header .subtitle { color: #64748b; margin-top: 5px; }
    .section { margin-bottom: 25px; }
    .section-title { color: #1e40af; font-size: 18px; margin-bottom: 15px; border-bottom: 2px solid #e2e8f0; padding-bottom: 8px; }
    .field { display: flex; margin-bottom: 12px; }
    .field-label { font-weight: bold; color: #475569; width: 200px; }
    .field-value { color: #1e293b; }
    .footer { margin-top: 50px; padding-top: 20px; border-top: 1px solid #e2e8f0; text-align: center; color: #94a3b8; font-size: 12px; }
  </style>
</head>
<body>
  <div class="header">
    <h1>🚗 Fiche Technique Véhicule</h1>
    <div class="subtitle">Document généré le ${new Date().toLocaleDateString("fr-FR")}</div>
  </div>

  <div class="section">
    <div class="section-title">Identification</div>
    <div class="field"><span class="field-label">Plaque :</span><span class="field-value">${plate}</span></div>
    <div class="field"><span class="field-label">Marque :</span><span class="field-value">${vehicle.marque || "—"}</span></div>
    <div class="field"><span class="field-label">Modèle :</span><span class="field-value">${vehicle.modele || "—"}</span></div>
  </div>

  <div class="section">
    <div class="section-title">Informations Techniques</div>
    <div class="field"><span class="field-label">Huile Moteur :</span><span class="field-value">${vehicle.engineOilType || vehicle.engine_oil_type || vehicle.oil_type || "—"}</span></div>
    <div class="field"><span class="field-label">Liquide de Refroidissement :</span><span class="field-value">${vehicle.coolant_type || "—"}</span></div>
    <div class="field"><span class="field-label">Pneu Avant :</span><span class="field-value">${vehicle.frontTireSize || vehicle.dimension_pneu_avant || "—"}</span></div>
    <div class="field"><span class="field-label">Pneu Arrière :</span><span class="field-value">${vehicle.rearTireSize || vehicle.dimension_pneu_arriere || "—"}</span></div>
  </div>

  <div class="footer">
    <p>Document confidentiel - Gestion de Flotte MCO</p>
  </div>
</body>
</html>`;
}

serve(async (req) => {
  try {
    const url = new URL(req.url);
    const type = url.searchParams.get("type"); // "driver" or "vehicle"
    const id = url.searchParams.get("id");
    const orgId = url.searchParams.get("org");

    if (!type || !id || !orgId) {
      return new Response("Missing parameters", { status: 400 });
    }

    let html = "";
    let filename = "";

    if (type === "driver") {
      const drivers = await supabaseGet<any[]>(
        `drivers?select=*&id=eq.${id}&organization_id=eq.${orgId}&limit=1`
      );
      if (!drivers?.[0]) {
        return new Response("Driver not found", { status: 404 });
      }
      html = generateDriverPDF(drivers[0]);
      filename = `chauffeur_${drivers[0].nom || "fiche"}.html`;
    } else if (type === "vehicle") {
      const vehicles = await supabaseGet<any[]>(
        `vehicles?select=*&id=eq.${id}&organization_id=eq.${orgId}&limit=1`
      );
      if (!vehicles?.[0]) {
        return new Response("Vehicle not found", { status: 404 });
      }
      html = generateVehiclePDF(vehicles[0]);
      filename = `vehicule_${vehicles[0].plate_number || vehicles[0].immatriculation || "fiche"}.html`;
    } else {
      return new Response("Invalid type", { status: 400 });
    }

    return new Response(html, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error("Error in export-pdf:", error);
    return new Response(String(error), { status: 500 });
  }
});
