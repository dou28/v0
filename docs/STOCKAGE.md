# Guide de Configuration du Stockage Supabase

## 📋 Table des matières
1. [Vue d'ensemble](#vue-densemble)
2. [Architecture du stockage](#architecture-du-stockage)
3. [Configuration des buckets](#configuration-des-buckets)
4. [Politiques de sécurité](#politiques-de-sécurité)
5. [Structure des dossiers](#structure-des-dossiers)
6. [Intégration Frontend](#intégration-frontend)
7. [Gestion des fichiers](#gestion-des-fichiers)
8. [Optimisation et bonnes pratiques](#optimisation-et-bonnes-pratiques)

---

## 🎯 Vue d'ensemble

Le système de stockage gère tous les fichiers de l'application :
- **Documents** : PDF, Excel, Word
- **Images** : Photos de véhicules, avatars utilisateurs, logos
- **Factures** : Factures générées en PDF
- **Pièces jointes** : Documents liés aux interventions

### Types de fichiers supportés
```typescript
type FileType = 
  | 'pdf'           // Documents PDF
  | 'excel'         // .xlsx, .xls
  | 'word'          // .docx, .doc
  | 'image'         // .jpg, .png, .webp, .svg
  | 'csv'           // Fichiers CSV
  | 'zip'           // Archives
  | 'other';        // Autres types
```

---

## 🏗️ Architecture du stockage

### Buckets principaux
1. **documents** : Documents professionnels (privé)
2. **images** : Photos et images (privé)
3. **avatars** : Photos de profil (public)
4. **invoices** : Factures générées (privé)
5. **temp** : Fichiers temporaires (privé, nettoyage auto)

### Structure hiérarchique
```
supabase-storage/
├── documents/
│   ├── {organization_id}/
│   │   ├── vehicles/
│   │   │   ├── {vehicle_id}/
│   │   │   │   ├── insurance_2024.pdf
│   │   │   │   ├── maintenance_report.pdf
│   │   │   │   └── carte_grise.pdf
│   │   ├── drivers/
│   │   │   ├── {driver_id}/
│   │   │   │   ├── license.pdf
│   │   │   │   └── contract.pdf
│   │   ├── clients/
│   │   │   ├── {client_id}/
│   │   │   │   ├── contract.pdf
│   │   │   │   └── documents.zip
│   │   ├── work_orders/
│   │   │   ├── {work_order_id}/
│   │   │   │   ├── photos_before/
│   │   │   │   ├── photos_after/
│   │   │   │   └── estimate.pdf
│   │   └── general/
│   │       ├── contracts.pdf
│   │       └── policies.pdf
│
├── images/
│   ├── {organization_id}/
│   │   ├── vehicles/
│   │   │   ├── {vehicle_id}/
│   │   │   │   ├── front.jpg
│   │   │   │   ├── back.jpg
│   │   │   │   └── interior.jpg
│   │   ├── work_orders/
│   │   │   └── {work_order_id}/
│   │   │       ├── damage_01.jpg
│   │   │       └── damage_02.jpg
│   │   └── company/
│   │       ├── logo.png
│   │       └── header.jpg
│
├── avatars/
│   ├── {user_id}.jpg
│   └── {user_id}.png
│
├── invoices/
│   ├── {organization_id}/
│   │   ├── 2024/
│   │   │   ├── 01/
│   │   │   │   ├── INV-2024-001.pdf
│   │   │   │   └── INV-2024-002.pdf
│   │   │   ├── 02/
│   │   │   └── 03/
│   │   ├── 2025/
│   │   └── archives/
│
└── temp/
    ├── {user_id}/
    │   ├── upload_temp_123.pdf
    │   └── processing_456.xlsx
```

---

## ⚙️ Configuration des buckets

### 1. Bucket `documents` (Privé)
Documents professionnels avec accès contrôlé par organisation.

```sql
-- Créer le bucket
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'documents',
  'documents',
  false,  -- Privé
  52428800,  -- 50 MB max
  ARRAY[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/msword',
    'application/vnd.ms-excel',
    'text/csv',
    'application/zip',
    'application/x-zip-compressed'
  ]
);
```

---

### 2. Bucket `images` (Privé)
Photos et images liées aux véhicules, interventions, etc.

```sql
-- Créer le bucket
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'images',
  'images',
  false,  -- Privé
  10485760,  -- 10 MB max
  ARRAY[
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'image/svg+xml',
    'image/gif'
  ]
);
```

---

### 3. Bucket `avatars` (Public)
Photos de profil des utilisateurs - accès public.

```sql
-- Créer le bucket
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'avatars',
  'avatars',
  true,  -- Public
  2097152,  -- 2 MB max
  ARRAY[
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp'
  ]
);
```

---

### 4. Bucket `invoices` (Privé)
Factures générées en PDF.

```sql
-- Créer le bucket
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'invoices',
  'invoices',
  false,  -- Privé
  5242880,  -- 5 MB max
  ARRAY['application/pdf']
);
```

---

### 5. Bucket `temp` (Privé)
Fichiers temporaires (uploads en cours, traitement).

```sql
-- Créer le bucket
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'temp',
  'temp',
  false,  -- Privé
  104857600,  -- 100 MB max
  ARRAY[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'image/jpeg',
    'image/png'
  ]
);
```

---

## 🔒 Politiques de sécurité

### Politiques pour le bucket `documents`

#### SELECT - Télécharger des documents
```sql
CREATE POLICY "Users can download their organization documents"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'documents' 
    AND auth.uid() IN (
      SELECT om.user_id 
      FROM organization_members om
      WHERE om.organization_id::text = (storage.foldername(name))[1]
    )
  );
```

#### INSERT - Uploader des documents
```sql
CREATE POLICY "Users can upload documents to their organization"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'documents'
    AND auth.uid() IN (
      SELECT om.user_id 
      FROM organization_members om
      WHERE om.organization_id::text = (storage.foldername(name))[1]
    )
  );
```

#### UPDATE - Modifier les métadonnées
```sql
CREATE POLICY "Users can update their organization documents metadata"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'documents'
    AND auth.uid() IN (
      SELECT om.user_id 
      FROM organization_members om
      WHERE om.organization_id::text = (storage.foldername(name))[1]
    )
  );
```

#### DELETE - Supprimer des documents
```sql
CREATE POLICY "Admins can delete documents"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'documents'
    AND auth.uid() IN (
      SELECT om.user_id 
      FROM organization_members om
      WHERE om.organization_id::text = (storage.foldername(name))[1]
      AND om.role IN ('creator', 'admin')
    )
  );
```

---

### Politiques pour le bucket `images`

```sql
-- SELECT - Voir les images
CREATE POLICY "Users can view their organization images"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'images'
    AND auth.uid() IN (
      SELECT om.user_id 
      FROM organization_members om
      WHERE om.organization_id::text = (storage.foldername(name))[1]
    )
  );

-- INSERT - Uploader des images
CREATE POLICY "Users can upload images to their organization"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'images'
    AND auth.uid() IN (
      SELECT om.user_id 
      FROM organization_members om
      WHERE om.organization_id::text = (storage.foldername(name))[1]
    )
  );

-- DELETE - Supprimer des images
CREATE POLICY "Users can delete their organization images"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'images'
    AND auth.uid() IN (
      SELECT om.user_id 
      FROM organization_members om
      WHERE om.organization_id::text = (storage.foldername(name))[1]
    )
  );
```

---

### Politiques pour le bucket `avatars` (Public)

```sql
-- SELECT - Tout le monde peut voir les avatars (bucket public)
CREATE POLICY "Anyone can view avatars"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'avatars');

-- INSERT - Les utilisateurs peuvent uploader leur propre avatar
CREATE POLICY "Users can upload their own avatar"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- UPDATE - Les utilisateurs peuvent modifier leur propre avatar
CREATE POLICY "Users can update their own avatar"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- DELETE - Les utilisateurs peuvent supprimer leur propre avatar
CREATE POLICY "Users can delete their own avatar"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
```

---

### Politiques pour le bucket `invoices`

```sql
-- SELECT - Voir les factures de son organisation
CREATE POLICY "Users can view their organization invoices"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'invoices'
    AND auth.uid() IN (
      SELECT om.user_id 
      FROM organization_members om
      WHERE om.organization_id::text = (storage.foldername(name))[1]
    )
  );

-- INSERT - Seuls les admins peuvent créer des factures
CREATE POLICY "Admins can create invoices"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'invoices'
    AND auth.uid() IN (
      SELECT om.user_id 
      FROM organization_members om
      WHERE om.organization_id::text = (storage.foldername(name))[1]
      AND om.role IN ('creator', 'admin')
    )
  );

-- DELETE - Seuls les créateurs peuvent supprimer des factures
CREATE POLICY "Creators can delete invoices"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'invoices'
    AND auth.uid() IN (
      SELECT om.user_id 
      FROM organization_members om
      WHERE om.organization_id::text = (storage.foldername(name))[1]
      AND om.role = 'creator'
    )
  );
```

---

### Politiques pour le bucket `temp`

```sql
-- SELECT - Les utilisateurs peuvent voir leurs fichiers temporaires
CREATE POLICY "Users can view their temp files"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'temp'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- INSERT - Les utilisateurs peuvent uploader dans temp
CREATE POLICY "Users can upload to temp"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'temp'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- DELETE - Les utilisateurs peuvent supprimer leurs fichiers temp
CREATE POLICY "Users can delete their temp files"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'temp'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
```

---

## 📂 Structure des dossiers

### Fonction helper pour générer les chemins

```sql
-- Fonction pour générer un chemin de fichier standard
CREATE OR REPLACE FUNCTION generate_storage_path(
  p_bucket TEXT,
  p_organization_id UUID,
  p_category TEXT,
  p_entity_id UUID DEFAULT NULL,
  p_filename TEXT DEFAULT NULL
) RETURNS TEXT AS $$
DECLARE
  v_path TEXT;
BEGIN
  -- Construire le chemin selon le bucket
  CASE p_bucket
    WHEN 'documents', 'images' THEN
      IF p_entity_id IS NOT NULL THEN
        v_path := format('%s/%s/%s/%s', p_organization_id, p_category, p_entity_id, COALESCE(p_filename, ''));
      ELSE
        v_path := format('%s/%s/%s', p_organization_id, p_category, COALESCE(p_filename, ''));
      END IF;
    
    WHEN 'invoices' THEN
      v_path := format('%s/%s/%s/%s', 
        p_organization_id,
        EXTRACT(YEAR FROM CURRENT_DATE),
        LPAD(EXTRACT(MONTH FROM CURRENT_DATE)::TEXT, 2, '0'),
        COALESCE(p_filename, '')
      );
    
    WHEN 'avatars' THEN
      v_path := format('%s/%s', auth.uid(), COALESCE(p_filename, ''));
    
    WHEN 'temp' THEN
      v_path := format('%s/%s', auth.uid(), COALESCE(p_filename, ''));
    
    ELSE
      RAISE EXCEPTION 'Unknown bucket: %', p_bucket;
  END CASE;
  
  RETURN v_path;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

---

## 🔧 Intégration Frontend

### 1. Service de gestion du stockage

Créer `/lib/storage.ts` :

```typescript
import { supabase } from './supabase';

export class StorageService {
  /**
   * Upload un fichier vers Supabase Storage
   */
  static async uploadFile(
    bucket: 'documents' | 'images' | 'avatars' | 'invoices' | 'temp',
    path: string,
    file: File,
    options?: {
      cacheControl?: string;
      contentType?: string;
      upsert?: boolean;
    }
  ) {
    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(path, file, {
        cacheControl: options?.cacheControl || '3600',
        contentType: options?.contentType || file.type,
        upsert: options?.upsert || false,
      });

    if (error) {
      console.error('Upload error:', error);
      throw error;
    }

    return data;
  }

  /**
   * Télécharger un fichier
   */
  static async downloadFile(bucket: string, path: string) {
    const { data, error } = await supabase.storage
      .from(bucket)
      .download(path);

    if (error) {
      console.error('Download error:', error);
      throw error;
    }

    return data;
  }

  /**
   * Obtenir l'URL publique d'un fichier
   */
  static getPublicUrl(bucket: string, path: string) {
    const { data } = supabase.storage
      .from(bucket)
      .getPublicUrl(path);

    return data.publicUrl;
  }

  /**
   * Obtenir une URL signée (temporaire) pour un fichier privé
   */
  static async getSignedUrl(
    bucket: string,
    path: string,
    expiresIn: number = 3600 // 1 heure par défaut
  ) {
    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUrl(path, expiresIn);

    if (error) {
      console.error('Signed URL error:', error);
      throw error;
    }

    return data.signedUrl;
  }

  /**
   * Supprimer un fichier
   */
  static async deleteFile(bucket: string, path: string) {
    const { data, error } = await supabase.storage
      .from(bucket)
      .remove([path]);

    if (error) {
      console.error('Delete error:', error);
      throw error;
    }

    return data;
  }

  /**
   * Supprimer plusieurs fichiers
   */
  static async deleteFiles(bucket: string, paths: string[]) {
    const { data, error } = await supabase.storage
      .from(bucket)
      .remove(paths);

    if (error) {
      console.error('Bulk delete error:', error);
      throw error;
    }

    return data;
  }

  /**
   * Lister les fichiers dans un dossier
   */
  static async listFiles(bucket: string, path: string) {
    const { data, error } = await supabase.storage
      .from(bucket)
      .list(path, {
        limit: 100,
        offset: 0,
        sortBy: { column: 'name', order: 'asc' },
      });

    if (error) {
      console.error('List error:', error);
      throw error;
    }

    return data;
  }

  /**
   * Déplacer/renommer un fichier
   */
  static async moveFile(
    bucket: string,
    fromPath: string,
    toPath: string
  ) {
    const { data, error } = await supabase.storage
      .from(bucket)
      .move(fromPath, toPath);

    if (error) {
      console.error('Move error:', error);
      throw error;
    }

    return data;
  }

  /**
   * Copier un fichier
   */
  static async copyFile(
    bucket: string,
    fromPath: string,
    toPath: string
  ) {
    const { data, error } = await supabase.storage
      .from(bucket)
      .copy(fromPath, toPath);

    if (error) {
      console.error('Copy error:', error);
      throw error;
    }

    return data;
  }
}
```

---

### 2. Helper pour générer les chemins

Créer `/lib/storage-paths.ts` :

```typescript
/**
 * Générateurs de chemins de stockage
 */
export class StoragePaths {
  /**
   * Chemin pour un document de véhicule
   */
  static vehicleDocument(
    organizationId: string,
    vehicleId: string,
    filename: string
  ): string {
    return `${organizationId}/vehicles/${vehicleId}/${filename}`;
  }

  /**
   * Chemin pour une image de véhicule
   */
  static vehicleImage(
    organizationId: string,
    vehicleId: string,
    filename: string
  ): string {
    return `${organizationId}/vehicles/${vehicleId}/${filename}`;
  }

  /**
   * Chemin pour un document de chauffeur
   */
  static driverDocument(
    organizationId: string,
    driverId: string,
    filename: string
  ): string {
    return `${organizationId}/drivers/${driverId}/${filename}`;
  }

  /**
   * Chemin pour un document de client
   */
  static clientDocument(
    organizationId: string,
    clientId: string,
    filename: string
  ): string {
    return `${organizationId}/clients/${clientId}/${filename}`;
  }

  /**
   * Chemin pour un document d'ordre de travail
   */
  static workOrderDocument(
    organizationId: string,
    workOrderId: string,
    filename: string
  ): string {
    return `${organizationId}/work_orders/${workOrderId}/${filename}`;
  }

  /**
   * Chemin pour une image d'ordre de travail
   */
  static workOrderImage(
    organizationId: string,
    workOrderId: string,
    type: 'before' | 'after' | 'progress',
    filename: string
  ): string {
    return `${organizationId}/work_orders/${workOrderId}/photos_${type}/${filename}`;
  }

  /**
   * Chemin pour une facture
   */
  static invoice(
    organizationId: string,
    invoiceNumber: string
  ): string {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    return `${organizationId}/${year}/${month}/${invoiceNumber}.pdf`;
  }

  /**
   * Chemin pour un avatar utilisateur
   */
  static avatar(userId: string, extension: string = 'jpg'): string {
    return `${userId}/avatar.${extension}`;
  }

  /**
   * Chemin pour un fichier temporaire
   */
  static temp(userId: string, filename: string): string {
    return `${userId}/${filename}`;
  }

  /**
   * Chemin pour un document général de l'organisation
   */
  static organizationDocument(
    organizationId: string,
    category: string,
    filename: string
  ): string {
    return `${organizationId}/general/${category}/${filename}`;
  }

  /**
   * Chemin pour le logo de l'organisation
   */
  static organizationLogo(organizationId: string): string {
    return `${organizationId}/company/logo.png`;
  }
}
```

---

### 3. Hook React pour l'upload de fichiers

Créer `/hooks/useFileUpload.ts` :

```typescript
import { useState } from 'react';
import { StorageService } from '../lib/storage';
import { toast } from 'sonner@2.0.3';

export function useFileUpload() {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const uploadFile = async (
    bucket: 'documents' | 'images' | 'avatars' | 'invoices' | 'temp',
    path: string,
    file: File
  ) => {
    setUploading(true);
    setProgress(0);

    try {
      // Simuler la progression (Supabase ne fournit pas de vraie progression)
      const progressInterval = setInterval(() => {
        setProgress((prev) => Math.min(prev + 10, 90));
      }, 200);

      const result = await StorageService.uploadFile(bucket, path, file);

      clearInterval(progressInterval);
      setProgress(100);

      toast.success('Fichier uploadé avec succès');
      
      return result;
    } catch (error) {
      console.error('Upload error:', error);
      toast.error('Erreur lors de l\'upload du fichier');
      throw error;
    } finally {
      setUploading(false);
      setTimeout(() => setProgress(0), 1000);
    }
  };

  const uploadMultipleFiles = async (
    bucket: 'documents' | 'images' | 'avatars' | 'invoices' | 'temp',
    files: Array<{ path: string; file: File }>
  ) => {
    setUploading(true);
    const results = [];

    try {
      for (let i = 0; i < files.length; i++) {
        const { path, file } = files[i];
        setProgress(Math.round(((i + 1) / files.length) * 100));
        
        const result = await StorageService.uploadFile(bucket, path, file);
        results.push(result);
      }

      toast.success(`${files.length} fichier(s) uploadé(s) avec succès`);
      return results;
    } catch (error) {
      console.error('Bulk upload error:', error);
      toast.error('Erreur lors de l\'upload des fichiers');
      throw error;
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  return {
    uploading,
    progress,
    uploadFile,
    uploadMultipleFiles,
  };
}
```

---

### 4. Composant d'upload avec drag & drop

Créer `/components/FileUploader.tsx` :

```typescript
import { useState, useRef } from 'react';
import { Card } from './ui/card';
import { Button } from './ui/button';
import { Upload, X, File, Image, FileText, FileSpreadsheet } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useFileUpload } from '../hooks/useFileUpload';
import { StoragePaths } from '../lib/storage-paths';

interface FileUploaderProps {
  bucket: 'documents' | 'images' | 'avatars' | 'invoices' | 'temp';
  organizationId: string;
  category: string;
  entityId?: string;
  onUploadComplete?: (paths: string[]) => void;
  acceptedTypes?: string;
  maxFiles?: number;
  maxSizeMB?: number;
}

export function FileUploader({
  bucket,
  organizationId,
  category,
  entityId,
  onUploadComplete,
  acceptedTypes,
  maxFiles = 10,
  maxSizeMB = 10,
}: FileUploaderProps) {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { uploading, progress, uploadMultipleFiles } = useFileUpload();

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const files = Array.from(e.dataTransfer.files);
    addFiles(files);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      addFiles(files);
    }
  };

  const addFiles = (files: File[]) => {
    // Vérifier le nombre de fichiers
    if (selectedFiles.length + files.length > maxFiles) {
      alert(`Maximum ${maxFiles} fichiers autorisés`);
      return;
    }

    // Vérifier la taille
    const oversized = files.filter(f => f.size > maxSizeMB * 1024 * 1024);
    if (oversized.length > 0) {
      alert(`Certains fichiers dépassent ${maxSizeMB}MB`);
      return;
    }

    setSelectedFiles([...selectedFiles, ...files]);
  };

  const removeFile = (index: number) => {
    setSelectedFiles(selectedFiles.filter((_, i) => i !== index));
  };

  const handleUpload = async () => {
    if (selectedFiles.length === 0) return;

    const uploads = selectedFiles.map((file) => {
      let path: string;
      
      // Générer le chemin selon la catégorie
      if (entityId) {
        path = `${organizationId}/${category}/${entityId}/${file.name}`;
      } else {
        path = `${organizationId}/${category}/${file.name}`;
      }

      return { path, file };
    });

    try {
      const results = await uploadMultipleFiles(bucket, uploads);
      onUploadComplete?.(results.map(r => r.path));
      setSelectedFiles([]);
    } catch (error) {
      console.error('Upload failed:', error);
    }
  };

  const getFileIcon = (file: File) => {
    if (file.type.startsWith('image/')) return <Image className="h-5 w-5" />;
    if (file.type.includes('pdf')) return <FileText className="h-5 w-5" />;
    if (file.type.includes('sheet') || file.type.includes('excel'))
      return <FileSpreadsheet className="h-5 w-5" />;
    return <File className="h-5 w-5" />;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  return (
    <Card className="p-6 shadow-3d-strong border-2">
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-lg p-8 text-center transition-all ${
          isDragging
            ? 'border-primary bg-primary/5 scale-105'
            : 'border-border hover:border-primary/50'
        }`}
      >
        <Upload className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
        <h3 className="mb-2">Glissez vos fichiers ici</h3>
        <p className="text-sm text-muted-foreground mb-4">
          ou cliquez pour parcourir
        </p>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={acceptedTypes}
          onChange={handleFileSelect}
          className="hidden"
        />
        <Button
          onClick={() => fileInputRef.current?.click()}
          variant="outline"
          disabled={uploading}
        >
          Sélectionner des fichiers
        </Button>
        <p className="text-xs text-muted-foreground mt-4">
          Max {maxFiles} fichiers • {maxSizeMB}MB par fichier
        </p>
      </div>

      {/* Liste des fichiers sélectionnés */}
      {selectedFiles.length > 0 && (
        <div className="mt-6 space-y-2">
          <h4 className="font-medium mb-3">
            Fichiers sélectionnés ({selectedFiles.length})
          </h4>
          <AnimatePresence>
            {selectedFiles.map((file, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="flex items-center gap-3 p-3 bg-accent/30 rounded-lg"
              >
                {getFileIcon(file)}
                <div className="flex-1 min-w-0">
                  <div className="font-medium truncate">{file.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {formatFileSize(file.size)}
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => removeFile(index)}
                  className="h-8 w-8 p-0"
                  disabled={uploading}
                >
                  <X className="h-4 w-4" />
                </Button>
              </motion.div>
            ))}
          </AnimatePresence>

          {/* Barre de progression */}
          {uploading && (
            <div className="mt-4">
              <div className="flex justify-between text-sm mb-2">
                <span>Upload en cours...</span>
                <span>{progress}%</span>
              </div>
              <div className="h-2 bg-accent rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-primary"
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.3 }}
                />
              </div>
            </div>
          )}

          {/* Bouton d'upload */}
          <div className="flex justify-end gap-2 mt-4">
            <Button
              variant="outline"
              onClick={() => setSelectedFiles([])}
              disabled={uploading}
            >
              Annuler
            </Button>
            <Button onClick={handleUpload} disabled={uploading}>
              {uploading ? 'Upload en cours...' : 'Uploader'}
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
```

---

## 🗑️ Nettoyage automatique des fichiers temporaires

### Fonction Edge pour nettoyer les fichiers temp

```sql
-- Fonction pour nettoyer les fichiers temp de plus de 24h
CREATE OR REPLACE FUNCTION cleanup_temp_files()
RETURNS void AS $$
BEGIN
  DELETE FROM storage.objects
  WHERE bucket_id = 'temp'
    AND created_at < NOW() - INTERVAL '24 hours';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Programmer l'exécution quotidienne avec pg_cron (si disponible)
-- SELECT cron.schedule('cleanup-temp-files', '0 2 * * *', 'SELECT cleanup_temp_files()');
```

---

## 📊 Optimisation et bonnes pratiques

### 1. Compression d'images côté client

```typescript
import imageCompression from 'browser-image-compression';

export async function compressImage(file: File): Promise<File> {
  const options = {
    maxSizeMB: 1,
    maxWidthOrHeight: 1920,
    useWebWorker: true,
  };

  try {
    const compressedFile = await imageCompression(file, options);
    return compressedFile;
  } catch (error) {
    console.error('Compression error:', error);
    return file;
  }
}
```

### 2. Génération de miniatures

```typescript
export async function generateThumbnail(
  file: File,
  maxSize: number = 200
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    img.onload = () => {
      const ratio = Math.min(maxSize / img.width, maxSize / img.height);
      canvas.width = img.width * ratio;
      canvas.height = img.height * ratio;

      ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to generate thumbnail'));
      }, 'image/jpeg', 0.8);
    };

    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}
```

### 3. Cache des URLs signées

```typescript
const signedUrlCache = new Map<string, { url: string; expiresAt: number }>();

export async function getCachedSignedUrl(
  bucket: string,
  path: string
): Promise<string> {
  const cacheKey = `${bucket}/${path}`;
  const cached = signedUrlCache.get(cacheKey);

  if (cached && cached.expiresAt > Date.now()) {
    return cached.url;
  }

  const url = await StorageService.getSignedUrl(bucket, path, 3600);
  signedUrlCache.set(cacheKey, {
    url,
    expiresAt: Date.now() + 3500 * 1000, // 5 min avant expiration
  });

  return url;
}
```

### 4. Gestion des métadonnées

```sql
-- Table pour stocker les métadonnées enrichies des fichiers
CREATE TABLE file_metadata (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  storage_path TEXT NOT NULL UNIQUE,
  bucket TEXT NOT NULL,
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  
  -- Métadonnées
  original_filename TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  mime_type TEXT NOT NULL,
  file_hash TEXT, -- SHA256 pour déduplication
  
  -- Classification
  category TEXT,
  tags TEXT[],
  description TEXT,
  
  -- Relations
  related_to_type TEXT,
  related_to_id UUID,
  
  -- Sécurité
  uploaded_by UUID REFERENCES auth.users(id),
  is_public BOOLEAN DEFAULT FALSE,
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Indexation full-text
  search_vector tsvector
);

-- Index
CREATE INDEX idx_file_metadata_org ON file_metadata(organization_id);
CREATE INDEX idx_file_metadata_bucket ON file_metadata(bucket);
CREATE INDEX idx_file_metadata_related ON file_metadata(related_to_type, related_to_id);
CREATE INDEX idx_file_metadata_search ON file_metadata USING GIN(search_vector);
CREATE INDEX idx_file_metadata_tags ON file_metadata USING GIN(tags);

-- Trigger pour mettre à jour le search_vector
CREATE TRIGGER update_file_search_vector
  BEFORE INSERT OR UPDATE ON file_metadata
  FOR EACH ROW
  EXECUTE FUNCTION tsvector_update_trigger(
    search_vector, 'pg_catalog.french',
    original_filename, description
  );
```

---

## 🔍 Recherche de fichiers

```typescript
export async function searchFiles(
  organizationId: string,
  query: string,
  filters?: {
    bucket?: string;
    category?: string;
    tags?: string[];
    relatedToType?: string;
  }
) {
  let queryBuilder = supabase
    .from('file_metadata')
    .select('*')
    .eq('organization_id', organizationId);

  if (query) {
    queryBuilder = queryBuilder.textSearch('search_vector', query);
  }

  if (filters?.bucket) {
    queryBuilder = queryBuilder.eq('bucket', filters.bucket);
  }

  if (filters?.category) {
    queryBuilder = queryBuilder.eq('category', filters.category);
  }

  if (filters?.tags && filters.tags.length > 0) {
    queryBuilder = queryBuilder.contains('tags', filters.tags);
  }

  if (filters?.relatedToType) {
    queryBuilder = queryBuilder.eq('related_to_type', filters.relatedToType);
  }

  const { data, error } = await queryBuilder.order('created_at', {
    ascending: false,
  });

  return { data, error };
}
```

---

## 📈 Statistiques de stockage

```sql
-- Vue pour les statistiques de stockage par organisation
CREATE VIEW organization_storage_stats AS
SELECT 
  fm.organization_id,
  fm.bucket,
  COUNT(*) as file_count,
  SUM(fm.file_size) as total_size_bytes,
  ROUND(SUM(fm.file_size)::numeric / 1024 / 1024, 2) as total_size_mb,
  MAX(fm.created_at) as last_upload
FROM file_metadata fm
GROUP BY fm.organization_id, fm.bucket;

-- Fonction pour obtenir les stats
CREATE OR REPLACE FUNCTION get_storage_stats(p_organization_id UUID)
RETURNS TABLE (
  bucket TEXT,
  file_count BIGINT,
  total_size_mb NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    oss.bucket,
    oss.file_count,
    oss.total_size_mb
  FROM organization_storage_stats oss
  WHERE oss.organization_id = p_organization_id;
END;
$$ LANGUAGE plpgsql;
```

---

## 🎯 Checklist d'intégration

- [ ] Créer les 5 buckets (documents, images, avatars, invoices, temp)
- [ ] Configurer les limites de taille et types MIME
- [ ] Appliquer toutes les politiques de sécurité RLS
- [ ] Créer la table `file_metadata`
- [ ] Implémenter le service StorageService
- [ ] Créer les helpers StoragePaths
- [ ] Développer le composant FileUploader
- [ ] Tester l'upload de chaque type de fichier
- [ ] Tester les permissions par rôle
- [ ] Configurer le nettoyage automatique des fichiers temp
- [ ] Ajouter la compression d'images
- [ ] Implémenter la recherche de fichiers
- [ ] Tester la génération d'URLs signées
- [ ] Vérifier les quotas de stockage

---

## 💾 Quotas et limites

### Limites Supabase (Plan gratuit)
- **Stockage total** : 1 GB
- **Bande passante** : 2 GB/mois
- **Taille max fichier** : 50 MB

### Limites recommandées par bucket
- **documents** : 50 MB par fichier
- **images** : 10 MB par fichier
- **avatars** : 2 MB par fichier
- **invoices** : 5 MB par fichier
- **temp** : 100 MB par fichier

---

## 🚀 Prêt pour la production !

Ce guide complet vous permet de gérer tous les aspects du stockage de fichiers avec Supabase. Tous les scripts SQL sont prêts à être exécutés et le code TypeScript est prêt à l'emploi !
