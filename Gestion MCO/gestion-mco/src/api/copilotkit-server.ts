// Configuration de l'URL de l'API CopilotKit
// Par défaut, pointe vers le serveur backend local
// Pour la production, configurez VITE_COPILOTKIT_API_URL dans .env

export const COPILOTKIT_API_URL = 
  import.meta.env.VITE_COPILOTKIT_API_URL || 
  'http://localhost:3001/api/copilotkit';
