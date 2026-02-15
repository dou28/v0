// Script temporaire pour vérifier le webhook Telegram
const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;

if (!BOT_TOKEN) {
  console.error("❌ TELEGRAM_BOT_TOKEN non défini");
  process.exit(1);
}

async function checkWebhook() {
  const url = `https://api.telegram.org/bot${BOT_TOKEN}/getWebhookInfo`;
  const res = await fetch(url);
  const data = await res.json();
  
  console.log("📡 Webhook Info:");
  console.log(JSON.stringify(data, null, 2));
  
  if (data.result?.url) {
    console.log("\n✅ Webhook URL actuelle:", data.result.url);
  } else {
    console.log("\n⚠️ Aucun webhook configuré");
  }
}

checkWebhook().catch(console.error);
