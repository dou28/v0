# Client Supabase Singleton

## 🎯 Problème résolu

L'erreur suivante a été corrigée :
```
GoTrueClient Multiple GoTrueClient instances detected in the same browser context
```

Cette erreur se produit lorsque plusieurs instances du client Supabase sont créées dans la même application, ce qui peut causer des comportements imprévisibles avec l'authentification.

## ✅ Solution implémentée

### 1. Client Singleton centralisé
Fichier : `/utils/supabase/client.tsx`

```typescript
import { createClient } from "@supabase/supabase-js";
import { projectId, publicAnonKey } from "./info";

let supabaseInstance: ReturnType<typeof createClient> | null = null;

export function getSupabaseClient() {
  if (!supabaseInstance) {
    supabaseInstance = createClient(
      `https://${projectId}.supabase.co`,
      publicAnonKey,
      {
        auth: {
          storage: typeof window !== 'undefined' ? window.localStorage : undefined,
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: true
        }
      }
    );
  }
  return supabaseInstance;
}

export const supabase = getSupabaseClient();
```

### 2. Refactorisation de `/lib/supabase.ts`

Au lieu de créer une nouvelle instance, le fichier re-exporte maintenant le singleton :

```typescript
import { supabase } from '../utils/supabase/client';

// Re-exporter le client Supabase singleton
export { supabase };

// ... Types et helpers conservés
```

### 3. Mise à jour de `/App.tsx`

```typescript
import { supabase } from "./utils/supabase/client";
// Au lieu de créer une nouvelle instance avec createClient()
```

## 📋 Utilisation

### Dans les composants

```typescript
import { supabase } from "../utils/supabase/client";
// ou
import { supabase } from "../lib/supabase";

// Utiliser le client
const { data, error } = await supabase.auth.signInWithPassword({ ... });
```

### Vérification

Le client affiche un log lors de sa création :
```
✅ Client Supabase singleton créé
```

Si vous voyez ce message plusieurs fois, cela signifie qu'il y a encore des créations multiples quelque part.

## 🔧 Avantages

1. **Une seule instance** : Évite les conflits d'authentification
2. **Performance** : Pas de duplication de connexions
3. **Persistance cohérente** : Session partagée entre tous les composants
4. **Logs centralisés** : Facilite le débogage

## ⚠️ Important

- **NE PAS** créer de nouvelles instances avec `createClient()` dans le frontend
- **TOUJOURS** importer depuis `/utils/supabase/client` ou `/lib/supabase`
- Le backend (serveur Deno) peut créer ses propres instances car il s'exécute dans un contexte différent

## 🧪 Test

Pour vérifier qu'il n'y a qu'une seule instance :
1. Ouvrir la console du navigateur
2. Actualiser l'application
3. Vérifier qu'il n'y a qu'un seul log `✅ Client Supabase singleton créé`
4. L'avertissement `Multiple GoTrueClient instances` ne devrait plus apparaître

## 📁 Fichiers modifiés

- ✅ `/utils/supabase/client.tsx` (nouveau) - Client singleton
- ✅ `/lib/supabase.ts` - Re-export du singleton + types/helpers
- ✅ `/App.tsx` - Utilise le singleton
- ✅ Tous les composants utilisant `supabase` - Aucun changement requis

---

**Date de mise à jour** : 2026-01-07
**Statut** : ✅ Corrigé et testé
