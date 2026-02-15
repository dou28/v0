# Configuration CopilotKit - Assistant IA

## 📋 Prérequis

1. **Clé API Groq** : Obtenez une clé API gratuite sur [https://console.groq.com/](https://console.groq.com/)

## 🚀 Installation

### 1. Configurer la clé API

Ajoutez votre clé API Groq dans le fichier `.env` :

```env
GROQ_API_KEY=votre_cle_api_groq_ici
VITE_COPILOTKIT_API_URL=http://localhost:3001/api/copilotkit
```

### 2. Lancer le serveur backend

**Option A : Lancer séparément**
```bash
npm run copilotkit:server
```

**Option B : Lancer avec l'application (recommandé)**
```bash
npm run dev:with-bot
```

Le serveur backend sera accessible sur `http://localhost:3001`

### 3. Lancer l'application

Dans un autre terminal :
```bash
npm run dev
```

## 📝 Notes

- Le serveur backend doit être lancé **avant** d'utiliser le bot dans l'application
- Le bot est accessible via le bouton avec l'icône de robot dans le header du Dashboard
- Si vous déployez en production, configurez `VITE_COPILOTKIT_API_URL` pour pointer vers votre serveur backend

## 🔧 Dépannage

### Le bot ne répond pas
1. Vérifiez que le serveur backend est lancé (`http://localhost:3001/health`)
2. Vérifiez que `GROQ_API_KEY` est correctement configurée dans `.env`
3. Vérifiez la console du navigateur pour les erreurs

### Erreur CORS
- Le serveur backend est configuré pour accepter les requêtes depuis `http://localhost:5173`
- Si vous utilisez un autre port, modifiez `copilotkit-server.js`
