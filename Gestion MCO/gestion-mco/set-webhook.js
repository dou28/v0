// Force Telegram webhook to point to the correct Supabase Edge Function
const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const SUPABASE_URL = process.env.SUPABASE_URL || "https://pqfatdcrzmvqlolnmxkb.supabase.co";

if (!BOT_TOKEN) {
  console.error("❌ TELEGRAM_BOT_TOKEN non défini");
  process.exit(1);
}

const WEBHOOK_URL = `${SUPABASE_URL}/functions/v1/telegram-webhook`;

async function setWebhook() {
  console.log("🔄 Configuration du webhook Telegram...");
  console.log("📍 URL:", WEBHOOK_URL);
  
  const url = `https://api.telegram.org/bot${BOT_TOKEN}/setWebhook`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url: WEBHOOK_URL })
  });
  
  const data = await res.json();
  console.log("\n📡 Résultat:");
  console.log(JSON.stringify(data, null, 2));
  
  if (data.ok) {
    console.log("\n✅ Webhook configuré avec succès!");
  } else {
    console.error("\n❌ Erreur:", data.description);
  }
}

setWebhook().catch(console.error);
