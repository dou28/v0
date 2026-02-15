# 🚀 Déploiement Vercel - Mini App Telegram

## ✅ Modifications effectuées

Le fichier `vercel.json` a été mis à jour avec les headers nécessaires pour Telegram WebView :
- `X-Frame-Options: ALLOWALL`
- `Content-Security-Policy: frame-ancestors 'self' https://*.telegram.org https://web.telegram.org`

## 📋 Commandes à exécuter dans Git Bash ou PowerShell

Ouvre **Git Bash** ou **PowerShell** dans le dossier du projet et exécute :

```bash
# 1. Vérifier l'état Git
git status

# 2. Ajouter tous les fichiers modifiés
git add .

# 3. Créer un commit
git commit -m "feat: Add Telegram WebView iframe headers to vercel.json"

# 4. Pousser vers GitHub (déclenche le redéploiement Vercel)
git push origin main
```

## 🔄 Alternative : Redéploiement manuel via Dashboard Vercel

Si Git ne fonctionne pas, redéploie manuellement :

1. Va sur https://vercel.com/dashboard
2. Clique sur ton projet **"gestion-marchand-co-final"**
3. Onglet **"Deployments"**
4. Sur le dernier déploiement, clique **⋯** → **"Redeploy"**
5. Coche **"Use existing Build Cache"** → Clique **"Redeploy"**

## ⏱️ Après le redéploiement (2-3 minutes)

### Teste les 2 boutons dans Telegram :

#### 1. Menu Button natif (☰)
- Ouvre le bot Telegram
- Clique sur le bouton **"Ouvrir"** à côté du champ de texte
- ✅ Devrait ouvrir la **nouvelle version** du site

#### 2. Bouton clavier (📱)
- Clique `📱 Ouvrir la Mini App`
- Clique `🚀 Ouvrir la Mini App`
- ✅ Devrait ouvrir le site **sans HTML brut**

## 🔍 Si le cache Telegram persiste

Après le redéploiement, si tu vois toujours l'ancienne version :

1. **Ferme complètement Telegram** (pas juste minimiser)
2. **Réouvre Telegram**
3. **Teste à nouveau**

Ou vide le cache :
- Settings → Data and Storage → Clear Cache
- Redémarre Telegram

## ✅ Vérification des headers

Pour vérifier que les headers sont bien appliqués après déploiement :

```bash
curl -I https://gestion-marchand-co-final.vercel.app
```

Tu devrais voir dans la réponse :
```
X-Frame-Options: ALLOWALL
Content-Security-Policy: frame-ancestors 'self' https://*.telegram.org https://web.telegram.org
```

## 📊 Récapitulatif de toutes les fonctionnalités déployées aujourd'hui

### ✅ Corrections
- **Liste chauffeurs** : Filtre `is_deleted=false` + colonnes `nom`/`prenom`
- **Fiche chauffeur** : Affichage complet (carte pro, FCO, visite médicale, etc.)
- **Mini App** : Headers Telegram + redirection HTTP 302

### 🚀 Nouvelles fonctionnalités
1. **📊 Statistiques** : Compteurs véhicules/chauffeurs par organisation
2. **🔔 Alertes automatiques** : Edge Function `validity-alerts` (voir `CRON_SETUP.md`)
3. **📄 Export PDF** : Edge Function `export-pdf` prête
4. **🕐 Historique** : Activité récente + restauration/suppression définitive

---

**Exécute les commandes Git ci-dessus pour déclencher le redéploiement Vercel !** 🚀
