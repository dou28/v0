/**
 * ============================================================================
 * Service: Google Drive
 * Description: Service client pour interagir avec l'Edge Function Google Drive
 * ⚠️ Ce service ne contient AUCUN credential - tout passe par l'Edge Function
 * ============================================================================
 */

const GOOGLE_DRIVE_UPLOAD_URL = import.meta.env.VITE_GOOGLE_DRIVE_UPLOAD_URL;
const DEFAULT_FOLDER_ID = import.meta.env.VITE_GOOGLE_DRIVE_DEFAULT_FOLDER_ID;

import { logWarning } from "@/utils/secureLogger";

if (!GOOGLE_DRIVE_UPLOAD_URL) {
  logWarning("VITE_GOOGLE_DRIVE_UPLOAD_URL not configured in .env");
}

if (!DEFAULT_FOLDER_ID) {
  logWarning("VITE_GOOGLE_DRIVE_DEFAULT_FOLDER_ID not configured in .env");
}

export interface GoogleDriveUploadResult {
  fileId: string;
  webViewLink: string;
}

/**
 * Upload un fichier vers Google Drive via l'Edge Function sécurisée
 */
export async function uploadToGoogleDrive(
  file: File,
  folderId?: string,
  fileName?: string
): Promise<GoogleDriveUploadResult> {
  if (!GOOGLE_DRIVE_UPLOAD_URL) {
    throw new Error("Google Drive upload URL not configured. Please set VITE_GOOGLE_DRIVE_UPLOAD_URL in .env");
  }

  const targetFolderId = folderId || DEFAULT_FOLDER_ID;

  if (!targetFolderId) {
    throw new Error("No folder ID provided and no default folder configured");
  }

  // Log sécurisé (pas de nom de fichier dans les logs)

  const formData = new FormData();
  formData.append("file", file);
  formData.append("folderId", targetFolderId);
  if (fileName) {
    formData.append("fileName", fileName);
  }

  try {
    const response = await fetch(`${GOOGLE_DRIVE_UPLOAD_URL}/upload`, {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || "Failed to upload file to Google Drive");
    }

    const result = await response.json();
    return {
      fileId: result.fileId,
      webViewLink: result.webViewLink,
    };
  } catch (error) {
    await logError("Erreur upload Google Drive", error);
    throw error;
  }
}

/**
 * Supprime un fichier de Google Drive
 */
export async function deleteFromGoogleDrive(fileId: string): Promise<void> {
  if (!GOOGLE_DRIVE_UPLOAD_URL) {
    throw new Error("Google Drive upload URL not configured");
  }

  try {
    const response = await fetch(`${GOOGLE_DRIVE_UPLOAD_URL}/delete/${fileId}`, {
      method: "DELETE",
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || "Failed to delete file from Google Drive");
    }
  } catch (error) {
    await logError("Erreur suppression Google Drive", error);
    throw error;
  }
}

/**
 * Obtient un lien de téléchargement pour un fichier Google Drive
 */
export async function getGoogleDriveDownloadLink(fileId: string): Promise<string> {
  if (!GOOGLE_DRIVE_UPLOAD_URL) {
    throw new Error("Google Drive upload URL not configured");
  }

  try {
    const response = await fetch(`${GOOGLE_DRIVE_UPLOAD_URL}/download/${fileId}`, {
      method: "GET",
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || "Failed to get download link");
    }

    const result = await response.json();
    return result.downloadLink;
  } catch (error) {
    await logError("Erreur récupération lien téléchargement Google Drive", error);
    throw error;
  }
}

/**
 * Génère un lien de vue directe vers un fichier Google Drive
 */
export function getGoogleDriveViewLink(fileId: string): string {
  return `https://drive.google.com/file/d/${fileId}/view`;
}

/**
 * Génère un lien d'aperçu vers un fichier Google Drive
 */
export function getGoogleDrivePreviewLink(fileId: string): string {
  return `https://drive.google.com/file/d/${fileId}/preview`;
}

/**
 * Vérifie si le service Google Drive est configuré
 */
export function isGoogleDriveConfigured(): boolean {
  return !!(GOOGLE_DRIVE_UPLOAD_URL && DEFAULT_FOLDER_ID);
}
