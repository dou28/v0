#!/usr/bin/env -S deno run --allow-env --allow-net

const BOT_TOKEN = Deno.env.get("TELEGRAM_BOT_TOKEN");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "https://pqfatdcrzmvqlolnmxkb.supabase.co";

if (!BOT_TOKEN) {
  console.error("❌ TELEGRAM_BOT_TOKEN non défini");
  Deno.exit(1);
}

const WEBHOOK_URL = `${SUPABASE_URL}/functions/v1/telegram-webhook`;

console.log("🔄 Configuration du webhook Telegram...");
console.log("📍 URL cible:", WEBHOOK_URL);

const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/setWebhook`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ url: WEBHOOK_URL }),
});

const data = await res.json();
console.log("\n📡 Résultat:");
console.log(JSON.stringify(data, null, 2));

if (data.ok) {
  console.log("\n✅ Webhook configuré avec succès!");
  console.log("🔍 Vérification...");
  
  const infoRes = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/getWebhookInfo`);
  const info = await infoRes.json();
  console.log("\n📋 Info webhook:");
  console.log(JSON.stringify(info.result, null, 2));
} else {
  console.error("\n❌ Erreur:", data.description);
  Deno.exit(1);
}
