# Edge Function : fleet-chat

Chatbot IA multi-fonctions pour la gestion de flotte (questions techniques/financières + actions).

## Modèle

- **Par défaut** : Groq (Llama 3.3 70B) — gratuit, rapide.
- **Optionnel** : Google Gemini 1.5 Flash — définir `FLEET_CHAT_AI_PROVIDER=gemini` et `GEMINI_API_KEY`.

## Secrets Supabase

À configurer dans le projet Supabase (Settings → Edge Functions → Secrets) :

| Secret | Obligatoire | Description |
|--------|-------------|-------------|
| `GROQ_API_KEY` | Oui (si provider = groq) | Clé API Groq (https://console.groq.com) |
| `GEMINI_API_KEY` | Oui (si provider = gemini) | Clé API Google AI Studio |
| `FLEET_CHAT_AI_PROVIDER` | Non | `groq` (défaut) ou `gemini` |

## Déploiement — sans Docker

Aucun Docker n’est nécessaire : le déploiement envoie la fonction vers le cloud Supabase.

**Option A – Script PowerShell (recommandé)**  
À la racine du projet (`gestion-mco`) :

```powershell
.\deploy-fleet-chat.ps1
```

**Option B – Commandes manuelles avec npx**  
(Pas besoin d’installer Supabase CLI en global.)

```powershell
# Connexion (une fois)
npx --yes supabase@latest login

# Lier le projet (une fois)
npx --yes supabase@latest link --project-ref pqfatdcrzmvqlolnmxkb

# Déployer la fonction
npx --yes supabase@latest functions deploy fleet-chat
```

**Option C – Avec Supabase CLI déjà installé (Scoop, etc.)**

```powershell
supabase login
supabase link --project-ref pqfatdcrzmvqlolnmxkb
supabase functions deploy fleet-chat
```

## Utilisation

L’app envoie un `POST` avec le JWT utilisateur et un body :

```json
{
  "message": "Quand est la révision du Partner ?",
  "history": [],
  "context": {
    "vehicles": [...],
    "interventions": [...]
  }
}
```

Réponse : `{ "reply": "...", "actions": [] }` avec éventuelles actions (ex. `update_vehicle_km`) exécutées côté client.
