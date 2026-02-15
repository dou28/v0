# 🚨 ERREUR ? LISEZ CECI !

## ⚡ SOLUTIONS RAPIDES

### Erreur 1 : "infinite recursion"
```
infinite recursion detected in policy for relation "organization_members"
```

**Solution :**
1. Ouvrez Supabase Dashboard → SQL Editor
2. Exécutez `/fix-rls-NOW.sql`
3. Rechargez (Ctrl+Shift+R)

### Erreur 2 : "Cannot coerce the result to a single JSON object"
```
Error fetching user profile: {
  "code": "PGRST116",
  "message": "Cannot coerce the result to a single JSON object"
}
```

**Solution :**
1. Ouvrez Supabase Dashboard → SQL Editor
2. Exécutez `/fix-user-profile-complete.sql`
3. Rechargez (Ctrl+Shift+R)

### Les deux erreurs ?

**Exécutez dans l'ordre :**
1. `/fix-rls-NOW.sql`
2. `/fix-user-profile-complete.sql`
3. Rechargez (Ctrl+Shift+R)

---

## 📚 Guides disponibles

| Guide | Quand l'utiliser |
|-------|------------------|
| **[START-HERE.md](./START-HERE.md)** | ⭐ Vous avez une erreur |
| **[FIX-MAINTENANT.md](./FIX-MAINTENANT.md)** | Guide détaillé de correction |
| **[QUICK-START.md](./QUICK-START.md)** | Installation rapide (première fois) |
| **[TROUBLESHOOTING.md](./TROUBLESHOOTING.md)** | Autres problèmes |
| **[INDEX.md](./INDEX.md)** | Liste de TOUS les fichiers |

---

## 🔧 Scripts SQL

| Script | Usage |
|--------|-------|
| **`/fix-rls-NOW.sql`** | ⚡ Correction de l'erreur actuelle |
| `/setup-supabase-complete.sql` | Installation complète |

---

## ✅ Après la correction

Une fois l'erreur corrigée, vous aurez :
- ✅ Authentification fonctionnelle
- ✅ Gestion des organisations
- ✅ Système de rôles
- ✅ Base de données persistante

---

**⚡ EXÉCUTEZ `/fix-rls-NOW.sql` MAINTENANT ! ⚡**

Voir [START-HERE.md](./START-HERE.md) pour les détails complets.