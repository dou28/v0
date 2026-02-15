import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand, HeadObjectCommand } from 'npm:@aws-sdk/client-s3';
import { getSignedUrl } from 'npm:@aws-sdk/s3-request-presigner';

// Configuration du client R2
// IMPORTANT: R2_BUCKET_NAME doit contenir uniquement le nom du bucket (ex: "fichiers-mon-site")
// PAS l'URL complète du dashboard Cloudflare
const r2Client = new S3Client({
  region: 'auto',
  endpoint: Deno.env.get('R2_ENDPOINT'),
  credentials: {
    accessKeyId: Deno.env.get('R2_ACCESS_KEY_ID') || '',
    secretAccessKey: Deno.env.get('R2_SECRET_ACCESS_KEY') || '',
  },
});

const BUCKET_NAME = Deno.env.get('R2_BUCKET_NAME') || '';

// Validation du bucket name
if (BUCKET_NAME.includes('http') || BUCKET_NAME.includes('/')) {
  console.error('❌ ERREUR DE CONFIGURATION R2:');
  console.error('R2_BUCKET_NAME contient une URL au lieu du nom du bucket');
  console.error('Valeur actuelle:', BUCKET_NAME);
  console.error('✅ Correction: Utilisez uniquement le nom du bucket (ex: "fichiers-mon-site")');
  console.error('📖 Consultez /FIX-R2-BUCKET-NAME.md pour les instructions détaillées');
}

/**
 * Upload un fichier vers Cloudflare R2
 */
export async function uploadFile(
  file: Uint8Array,
  fileName: string,
  contentType: string
): Promise<{ success: boolean; fileUrl?: string; signedUrl?: string; error?: string }> {
  try {
    const key = `uploads/${Date.now()}-${fileName}`;

    const command = new PutObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
      Body: file,
      ContentType: contentType,
    });

    await r2Client.send(command);

    // Générer une signed URL valide pour 7 jours
    const signedUrl = await getSignedUrl(
      r2Client,
      new GetObjectCommand({
        Bucket: BUCKET_NAME,
        Key: key,
      }),
      { expiresIn: 604800 } // 7 jours
    );

    return {
      success: true,
      fileUrl: key,
      signedUrl,
    };
  } catch (error) {
    console.error('Error uploading file to R2:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Récupère une signed URL pour un fichier
 */
export async function getFileSignedUrl(
  fileKey: string,
  expiresIn: number = 3600 // 1 heure par défaut
): Promise<{ success: boolean; signedUrl?: string; error?: string }> {
  try {
    const command = new GetObjectCommand({
      Bucket: BUCKET_NAME,
      Key: fileKey,
    });

    const signedUrl = await getSignedUrl(r2Client, command, { expiresIn });

    return {
      success: true,
      signedUrl,
    };
  } catch (error) {
    console.error('Error generating signed URL:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Supprime un fichier de R2
 */
export async function deleteFile(fileKey: string): Promise<{ success: boolean; error?: string }> {
  try {
    console.log('🗑️ [R2 Service] Suppression fichier...');
    console.log('   - Bucket:', BUCKET_NAME);
    console.log('   - Key:', fileKey);
    
    const command = new DeleteObjectCommand({
      Bucket: BUCKET_NAME,
      Key: fileKey,
    });

    const result = await r2Client.send(command);
    console.log('✅ [R2 Service] Réponse DeleteObjectCommand:', result);
    console.log('✅ [R2 Service] Fichier supprimé avec succès');

    return { success: true };
  } catch (error) {
    console.error('❌ [R2 Service] Erreur suppression:', error);
    console.error('   - Bucket:', BUCKET_NAME);
    console.error('   - Key:', fileKey);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Vérifie si un fichier existe
 */
export async function fileExists(fileKey: string): Promise<{ exists: boolean; error?: string }> {
  try {
    const command = new HeadObjectCommand({
      Bucket: BUCKET_NAME,
      Key: fileKey,
    });

    const response = await r2Client.send(command);
    
    // S'assurer que la réponse est bien traitée
    if (response) {
      return { exists: true };
    }
    
    return { exists: false };
  } catch (error: any) {
    // NotFound = le fichier n'existe pas (ce n'est pas une erreur)
    if (error?.name === 'NotFound' || error?.$metadata?.httpStatusCode === 404) {
      return { exists: false };
    }
    
    // Autres erreurs
    console.error('❌ Error checking file existence:', error);
    return {
      exists: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Liste tous les fichiers dans un dossier
 */
export async function listFiles(
  prefix: string = 'uploads/'
): Promise<{ success: boolean; files?: string[]; error?: string }> {
  try {
    const { ListObjectsV2Command } = await import('npm:@aws-sdk/client-s3');
    
    const command = new ListObjectsV2Command({
      Bucket: BUCKET_NAME,
      Prefix: prefix,
    });

    const response = await r2Client.send(command);
    const files = response.Contents?.map((obj) => obj.Key || '') || [];

    return {
      success: true,
      files,
    };
  } catch (error) {
    console.error('Error listing files:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}