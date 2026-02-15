/**
 * Conversion d'image en WebP côté client pour optimiser le stockage et l'affichage.
 * Utilisé pour les photos véhicules (Local-First, pas de round-trip serveur).
 */

const DEFAULT_QUALITY = 0.85;
const MAX_DIMENSION = 1200;

/**
 * Convertit un File image en data URL WebP (optimisation taille + format).
 * @param file - Fichier image (JPEG, PNG, etc.)
 * @param quality - Qualité WebP 0–1 (défaut 0.85)
 * @returns Promise<string> - data:image/webp;base64,... ou data URL d'origine en cas d'échec
 */
export function fileToWebPDataUrl(
  file: File,
  quality: number = DEFAULT_QUALITY
): Promise<string> {
  return new Promise((resolve) => {
    const img = document.createElement('img');
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      try {
        const canvas = document.createElement('canvas');
        let { width, height } = img;
        if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
          const r = Math.min(MAX_DIMENSION / width, MAX_DIMENSION / height);
          width = Math.round(width * r);
          height = Math.round(height * r);
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          fallbackDataUrl(file, resolve);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const webp = canvas.toDataURL('image/webp', quality);
        resolve(webp || '');
      } catch {
        fallbackDataUrl(file, resolve);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      fallbackDataUrl(file, resolve);
    };
    img.src = url;
  });
}

function fallbackDataUrl(file: File, resolve: (url: string) => void): void {
  const reader = new FileReader();
  reader.onloadend = () => resolve((reader.result as string) || '');
  reader.readAsDataURL(file);
}
