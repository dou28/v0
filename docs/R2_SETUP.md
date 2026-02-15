# Configuration de Cloudflare R2 pour le stockage de fichiers

## 📋 Variables d'environnement requises

Vous devez configurer les variables d'environnement suivantes dans votre projet Supabase :

### R2_BUCKET_NAME
**Nom du bucket uniquement** (PAS l'URL complète du dashboard)

Exemple : `fichiers-mon-site`

⚠️ **IMPORTANT** : Ne mettez PAS l'URL complète comme :
```
❌ https://dash.cloudflare.com/5996fdb721151625137983402a033b9a/r2/default/buckets/fichiers-mon-site
```

Utilisez seulement :
```
✅ fichiers-mon-site
```

### R2_ACCESS_KEY_ID
Votre Access Key ID Cloudflare R2

Exemple : `29b71e7dda9d384226f455d8eeed23ab`

### R2_SECRET_ACCESS_KEY
Votre Secret Access Key Cloudflare R2

Exemple : `0836c3763840cbd222bcefce2282ddf4ff5e7d149d0a2e724c8e0bda50e39562`

### R2_ENDPOINT
L'endpoint de votre bucket R2

Format : `https://<ACCOUNT_ID>.r2.cloudflarestorage.com`

Exemple : `https://5996fdb721151625137983402a033b9a.r2.cloudflarestorage.com`

---

## 🚀 Routes API disponibles

### 1. Upload de fichier
```
POST /make-server-9031a145/r2/upload
Content-Type: multipart/form-data

Body:
- file: (fichier binaire)

Réponse:
{
  "success": true,
  "fileUrl": "uploads/1234567890-fichier.pdf",
  "signedUrl": "https://...",
  "fileName": "fichier.pdf",
  "fileSize": 12345,
  "contentType": "application/pdf"
}
```

### 2. Obtenir une signed URL
```
GET /make-server-9031a145/r2/signed-url/:fileKey?expiresIn=3600

Exemple:
GET /make-server-9031a145/r2/signed-url/uploads%2F1234567890-fichier.pdf

Réponse:
{
  "success": true,
  "signedUrl": "https://...",
  "expiresIn": 3600
}
```

### 3. Supprimer un fichier
```
DELETE /make-server-9031a145/r2/delete/:fileKey

Réponse:
{
  "success": true,
  "message": "Fichier supprimé avec succès"
}
```

### 4. Vérifier si un fichier existe
```
GET /make-server-9031a145/r2/exists/:fileKey

Réponse:
{
  "exists": true
}
```

### 5. Lister les fichiers
```
GET /make-server-9031a145/r2/list?prefix=uploads/

Réponse:
{
  "success": true,
  "files": [
    "uploads/1234567890-fichier1.pdf",
    "uploads/1234567891-fichier2.xlsx"
  ]
}
```

---

## 📝 Exemple d'utilisation dans le frontend

```typescript
// Upload d'un fichier
async function uploadFile(file: File) {
  const formData = new FormData();
  formData.append('file', file);
  
  const response = await fetch(
    `https://${projectId}.supabase.co/functions/v1/make-server-9031a145/r2/upload`,
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${publicAnonKey}`
      },
      body: formData
    }
  );
  
  const result = await response.json();
  console.log('Fichier uploadé:', result.signedUrl);
  return result;
}

// Obtenir une signed URL pour afficher un fichier
async function getFileUrl(fileKey: string) {
  const encodedKey = encodeURIComponent(fileKey);
  
  const response = await fetch(
    `https://${projectId}.supabase.co/functions/v1/make-server-9031a145/r2/signed-url/${encodedKey}`,
    {
      headers: {
        'Authorization': `Bearer ${publicAnonKey}`
      }
    }
  );
  
  const result = await response.json();
  return result.signedUrl;
}

// Supprimer un fichier
async function deleteFile(fileKey: string) {
  const encodedKey = encodeURIComponent(fileKey);
  
  const response = await fetch(
    `https://${projectId}.supabase.co/functions/v1/make-server-9031a145/r2/delete/${encodedKey}`,
    {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${publicAnonKey}`
      }
    }
  );
  
  const result = await response.json();
  console.log('Fichier supprimé:', result.message);
}
```

---

## 🔒 Sécurité - Signed URLs

Les fichiers sont stockés dans R2 et ne sont **PAS publiquement accessibles**.

Pour afficher/télécharger un fichier, vous devez :
1. Soit utiliser la `signedUrl` retournée lors de l'upload (valide 7 jours)
2. Soit générer une nouvelle `signedUrl` via l'endpoint `/r2/signed-url/:fileKey`

Les signed URLs expirent automatiquement après la durée spécifiée (par défaut 1 heure).

---

## ✅ Checklist de configuration

- [ ] Créer un bucket R2 dans votre dashboard Cloudflare
- [ ] Générer une paire de clés API R2 (Access Key ID + Secret Access Key)
- [ ] Configurer les 4 variables d'environnement dans Supabase
- [ ] Vérifier que `R2_BUCKET_NAME` contient UNIQUEMENT le nom du bucket
- [ ] Tester l'upload d'un fichier via l'API
- [ ] Vérifier que la signed URL générée fonctionne

---

## 🐛 Dépannage

### Erreur "Access Denied"
- Vérifiez que votre Access Key ID et Secret Access Key sont corrects
- Vérifiez que la clé API a les permissions sur le bucket

### Erreur "NoSuchBucket"
- Vérifiez que `R2_BUCKET_NAME` contient uniquement le nom du bucket (ex: `fichiers-mon-site`)
- Vérifiez que le bucket existe dans votre compte Cloudflare

### Erreur "Invalid endpoint"
- Vérifiez que `R2_ENDPOINT` est au format `https://<ACCOUNT_ID>.r2.cloudflarestorage.com`
- L'ACCOUNT_ID se trouve dans l'URL de votre dashboard Cloudflare

---

## 📚 Ressources

- [Documentation Cloudflare R2](https://developers.cloudflare.com/r2/)
- [Guide AWS SDK S3 (compatible R2)](https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/clients/client-s3/)
