import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const BOT_TOKEN = Deno.env.get("TELEGRAM_BOT_TOKEN") ?? "";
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

async function sendTelegram(chatId: string, text: string) {
  await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML" }),
  });
}

function parseDate(dateStr: string | null): Date | null {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? null : d;
}

function daysDiff(date: Date): number {
  const now = new Date();
  const diff = date.getTime() - now.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

serve(async (req) => {
  try {
    console.log("🔔 Validity Alerts - Starting check...");

    // Récupérer tous les admins avec leur chat_id
    const admins = await supabaseGet<Array<{ telegram_id: string; chat_id: string; organization_id: string }>>(
      "telegram_admin?select=telegram_id,chat_id,organization_id"
    );

    if (!admins?.length) {
      console.log("No admins found");
      return new Response(JSON.stringify({ ok: true, message: "No admins" }), {
        headers: { "Content-Type": "application/json" },
      });
    }

    // Grouper par organisation
    const orgAdmins = new Map<string, string[]>();
    for (const admin of admins) {
      if (!admin.chat_id) continue;
      if (!orgAdmins.has(admin.organization_id)) {
        orgAdmins.set(admin.organization_id, []);
      }
      orgAdmins.get(admin.organization_id)!.push(admin.chat_id);
    }

    let totalAlerts = 0;

    // Pour chaque organisation
    for (const [orgId, chatIds] of orgAdmins.entries()) {
      const alerts: string[] = [];

      // 1. Vérifier les chauffeurs
      const drivers = await supabaseGet<any[]>(
        `drivers?select=id,nom,prenom,carte_pro_validite,fco_date,visite_medicale&organization_id=eq.${orgId}&is_deleted=eq.false`
      );

      for (const driver of drivers || []) {
        const name = `${driver.prenom || ""} ${driver.nom || ""}`.trim();

        // Carte Pro
        const cartePro = parseDate(driver.carte_pro_validite);
        if (cartePro) {
          const days = daysDiff(cartePro);
          if (days < 0) {
            alerts.push(`🚨 <b>${name}</b> : Carte Pro <b>EXPIRÉE</b> depuis ${Math.abs(days)} jours`);
          } else if (days <= 30) {
            alerts.push(`⚠️ <b>${name}</b> : Carte Pro expire dans <b>${days} jours</b>`);
          }
        }

        // FCO
        const fco = parseDate(driver.fco_date);
        if (fco) {
          const days = daysDiff(fco);
          if (days < 0) {
            alerts.push(`🚨 <b>${name}</b> : FCO <b>EXPIRÉ</b> depuis ${Math.abs(days)} jours`);
          } else if (days <= 60) {
            alerts.push(`⚠️ <b>${name}</b> : FCO expire dans <b>${days} jours</b>`);
          }
        }

        // Visite Médicale
        const visite = parseDate(driver.visite_medicale);
        if (visite) {
          const days = daysDiff(visite);
          if (days < 0) {
            alerts.push(`🚨 <b>${name}</b> : Visite Médicale <b>EXPIRÉE</b> depuis ${Math.abs(days)} jours`);
          } else if (days <= 30) {
            alerts.push(`⚠️ <b>${name}</b> : Visite Médicale expire dans <b>${days} jours</b>`);
          }
        }
      }

      // 2. Vérifier les véhicules (Contrôle Technique)
      const vehicles = await supabaseGet<any[]>(
        `vehicles?select=id,immatriculation,plate_number,controle_technique&organization_id=eq.${orgId}`
      );

      for (const vehicle of vehicles || []) {
        const plate = vehicle.plate_number || vehicle.immatriculation || "—";
        const ct = parseDate(vehicle.controle_technique);
        if (ct) {
          const days = daysDiff(ct);
          if (days < 0) {
            alerts.push(`🚨 <b>${plate}</b> : Contrôle Technique <b>EXPIRÉ</b> depuis ${Math.abs(days)} jours`);
          } else if (days <= 30) {
            alerts.push(`⚠️ <b>${plate}</b> : Contrôle Technique expire dans <b>${days} jours</b>`);
          }
        }
      }

      // Envoyer les alertes
      if (alerts.length > 0) {
        const message = `🔔 <b>Alertes de Validité</b>\n\n${alerts.join("\n")}\n\n<i>💡 Mettez à jour vos documents rapidement pour rester en conformité.</i>`;
        
        for (const chatId of chatIds) {
          try {
            await sendTelegram(chatId, message);
            totalAlerts++;
          } catch (error) {
            console.error(`Failed to send to ${chatId}:`, error);
          }
        }
      }
    }

    console.log(`✅ Sent ${totalAlerts} alerts`);
    return new Response(JSON.stringify({ ok: true, alerts: totalAlerts }), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error in validity-alerts:", error);
    return new Response(JSON.stringify({ ok: false, error: String(error) }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
});
