// Serveur backend pour CopilotKit
// Lancer avec: node copilotkit-server.js
// Nécessite: npm install @copilotkit/runtime groq-sdk express cors dotenv

const express = require('express');
const cors = require('cors');
const { CopilotRuntime, GroqAdapter, copilotRuntimeNodeExpressEndpoint } = require('@copilotkit/runtime');
const { Groq } = require('groq-sdk');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Configuration Groq
const groq = new Groq({ 
  apiKey: process.env.GROQ_API_KEY 
});

if (!groq.apiKey) {
  console.warn('⚠️  GROQ_API_KEY non configurée. Le bot ne fonctionnera pas.');
  console.warn('   Ajoutez GROQ_API_KEY dans votre fichier .env');
}

const serviceAdapter = new GroqAdapter({
  groq,
  model: "llama3-groq-8b-8192-tool-use-preview",
});

// Créer le runtime
const runtime = new CopilotRuntime({
  serviceAdapter,
});

// Créer le handler Express pour CopilotKit
let copilotHandler;
try {
  copilotHandler = copilotRuntimeNodeExpressEndpoint({
    endpoint: '/api/copilotkit',
    runtime,
    serviceAdapter,
  });
  console.log('✅ Handler CopilotKit créé avec succès');
} catch (error) {
  console.warn('⚠️  copilotRuntimeNodeExpressEndpoint non disponible');
  console.warn('   Erreur:', error.message);
  copilotHandler = null;
}

// Route CopilotKit - Handler Express (toutes les méthodes HTTP et sous-routes)
app.all('/api/copilotkit*', async (req, res) => {
  try {
    console.log('📥 Requête CopilotKit reçue:', req.method, req.path);
    
    if (copilotHandler) {
      // Utiliser le handler officiel Express
      return copilotHandler(req, res);
    } else {
      // Fallback: réponse simple
      console.warn('⚠️  Utilisation du mode fallback');
      res.status(200).json({ 
        message: 'CopilotKit endpoint active',
        note: 'Handler non disponible, vérifiez la version de @copilotkit/runtime'
      });
    }
  } catch (error) {
    console.error('❌ Erreur CopilotKit:', error.message);
    console.error('Stack:', error.stack);
    res.status(500).json({ 
      error: error.message,
      details: error.toString()
    });
  }
});

// Route de santé
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'copilotkit-server' });
});

app.listen(PORT, () => {
  console.log(`🚀 Serveur CopilotKit démarré sur http://localhost:${PORT}`);
  console.log(`📡 Endpoint: http://localhost:${PORT}/api/copilotkit`);
  if (!groq.apiKey) {
    console.warn('⚠️  GROQ_API_KEY manquante - configurez-la pour activer le bot');
  } else {
    console.log('✅ GROQ_API_KEY configurée');
  }
});
