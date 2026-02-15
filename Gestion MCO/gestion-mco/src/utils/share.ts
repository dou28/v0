/**
 * Partage natif (Web Share API) ou fallback copie presse-papier.
 * @param text - Texte à partager / copier
 * @param url - URL optionnelle (pour Share API)
 * @returns true si partage ou copie a réussi
 */
export async function handleShare(text: string, url?: string): Promise<boolean> {
  if (typeof navigator === "undefined") return false;

  const shareData: { text: string; url?: string; title?: string } = { text };
  if (url) shareData.url = url;

  if (typeof navigator.share === "function") {
    try {
      await navigator.share(shareData);
      return true;
    } catch (e) {
      if ((e as Error).name === "AbortError") return false;
      // Fallback sur copie
    }
  }

  try {
    await navigator.clipboard.writeText(url ? `${text}\n${url}` : text);
    return true;
  } catch {
    return false;
  }
}

/** Texte de partage pour une voiture d'occasion. */
export function getShareText(make: string, model: string, score: number): string {
  return `Regarde cette ${make} ${model} sur notre plateforme. Score de fiabilité expert : ${score}/100 !`;
}
