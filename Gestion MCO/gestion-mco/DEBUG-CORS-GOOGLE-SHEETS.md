# 🔍 Debug CORS - Google Sheets Edge Function

## ❌ Problème actuel

L'erreur CORS persiste même après avoir utilisé `supabase.functions.invoke()`.

## 🔍 Vérifications à faire

### 1. Vérifier que la fonction est bien déployée

Allez dans votre **Supabase Dashboard** :
- https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/functions
- Vérifiez que `google-sheets` apparaît dans la liste
- Cliquez dessus pour voir les logs

### 2. Vérifier les logs de la fonction

Dans le dashboard Supabase :
1. Allez dans **Edge Functions** → **google-sheets**
2. Cliquez sur **Logs**
3. Essayez de créer un Sheet depuis l'application
4. Vérifiez si des logs apparaissent

**Si aucun log n'apparaît** : La requête n'arrive pas à la fonction (problème de routage ou CORS avant la fonction).

**Si des logs apparaissent** : Le problème est dans la fonction elle-même.

### 3. Tester la fonction directement

Dans le dashboard Supabase :
1. Allez dans **Edge Functions** → **google-sheets**
2. Cliquez sur **Invoke**
3. Testez avec ce body :
```json
{
  "organizationId": "votre-org-id",
  "organizationName": "Test",
  "action": "get-or-create"
}
```

### 4. Vérifier la configuration CORS dans Supabase

Parfois, Supabase a des paramètres CORS au niveau du projet. Vérifiez :
- **Settings** → **API** → **CORS**
- Assurez-vous que `http://localhost:5173` est dans la liste des origines autorisées

### 5. Solution alternative : Utiliser fetch avec les bons headers

Si `supabase.functions.invoke()` ne fonctionne pas, essayons avec fetch direct mais avec les bons headers :

```typescript
const { supabase } = await import("@/utils/supabase/client");
const { data: { session } } = await supabase.auth.getSession();

const response = await fetch(
  `https://pqfatdcrzmvqlolnmxkb.supabase.co/functions/v1/google-sheets`,
  {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${session?.access_token}`,
      "apikey": "votre-anon-key",
    },
    body: JSON.stringify({
      organizationId,
      organizationName,
      action: 'get-or-create',
    }),
  }
);
```

## 🆘 Si rien ne fonctionne

1. **Vérifiez les logs** dans Supabase Dashboard
2. **Testez la fonction** directement depuis le dashboard
3. **Vérifiez que la fonction est bien déployée** (dernière version)
4. **Vérifiez les secrets** : `GOOGLE_DRIVE_CREDENTIALS`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
