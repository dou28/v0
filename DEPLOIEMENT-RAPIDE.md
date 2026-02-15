# ⚡ DÉPLOIEMENT RAPIDE - 3 Commandes

## 🚀 Option 1 : Script Automatique (Recommandé)

```powershell
# Déploiement complet automatique
.\deploy.ps1

# Options disponibles
.\deploy.ps1 -SkipTests      # Sauter les tests
.\deploy.ps1 -SkipSQL        # Sauter le rappel SQL
.\deploy.ps1 -SkipVercel     # Sauter Vercel (build seulement)
```

## 🚀 Option 2 : Commandes Manuelles

### 1. Build
```powershell
cd "Gestion MCO\gestion-mco"
npm run build
```

### 2. Déployer sur Vercel
```powershell
vercel --prod
```

### 3. Exécuter les scripts SQL dans Supabase
- Ouvrir Supabase SQL Editor
- Exécuter : `supabase-scripts/FIX-RLS-VEHICLES-UPDATE.sql`

## ✅ Vérification Rapide

1. Ouvrir l'application déployée
2. Se connecter
3. Ouvrir le Diagnostic Center
4. Vérifier que les 4 tests passent ✅

---

**C'est tout !** 🎉
