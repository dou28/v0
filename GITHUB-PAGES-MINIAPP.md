# Mini App Telegram — GitHub Pages

L’interface de la Mini App est servie par **GitHub Pages** pour éviter les problèmes d’affichage (texte brut) avec Supabase.

## Fichiers concernés

- **`index.html`** (à la racine de ce dépôt) : interface Mini App (Flotte, Maintenance, Carburant, Historique).  
  `API_BASE` pointe en dur vers : `https://pqfatdcrzmvqlolnmxkb.supabase.co/functions/v1/telegram-webhook`

- **Supabase** : les requêtes GET sur `/functions/v1/telegram-webhook` (sans `?list=...`) redirigent vers l’URL GitHub Pages.  
  Tu peux définir le secret `TELEGRAM_MINI_APP_GITHUB_PAGES_URL` (ex. `https://ton-pseudo.github.io/ton-depot/`) pour que la redirection pointe vers ta page.

## Activer GitHub Pages

1. Sur GitHub.com → ton dépôt → **Settings** → **Pages**.
2. **Source** : Branch **main** (ou master), dossier **/ (root)**.
3. **Save**. L’URL sera du type : `https://<ton-pseudo>.github.io/<nom-depot>/`

## BotFather

Dans Telegram, avec **@BotFather** :

- `/setwebapp` → choisis ton bot → colle l’URL GitHub Pages (ex. `https://ton-pseudo.github.io/ton-depot/`).

Si tu préfères que le bouton du bot ouvre d’abord l’Edge Function (qui redirige vers GitHub Pages), utilise :

`https://pqfatdcrzmvqlolnmxkb.supabase.co/functions/v1/telegram-webhook`

(et configure le secret `TELEGRAM_MINI_APP_GITHUB_PAGES_URL` avec ton URL GitHub Pages).
