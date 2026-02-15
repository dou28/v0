/**
 * Détecte si l'application tourne sur Android/Capacitor
 * Utile pour appliquer des corrections spécifiques au scroll mobile
 */
export function isAndroid(): boolean {
  if (typeof window === 'undefined') return false;
  
  return (
    (window as any).Capacitor?.getPlatform() === 'android' ||
    /android/i.test(navigator.userAgent)
  );
}
