/**
 * Utilitaire pour Haptic Feedback (vibrations)
 * Règle 500 : Vibration légère lors des validations réussies
 */

import { loadCapacitorHaptics } from './capacitor-loader';

/**
 * Déclenche une vibration légère (succès)
 * Règle 500 : Utilisé lors de la validation réussie d'un formulaire
 */
export async function hapticSuccess(): Promise<void> {
  if (typeof window === 'undefined') return;

  const isAndroid = (window as any).Capacitor?.getPlatform() === 'android' ||
                    /android/i.test(navigator.userAgent);

  if (!isAndroid) return;

  // Vérifier si Capacitor est disponible avant d'importer
  if (typeof window === 'undefined' || !(window as any).Capacitor) {
    return;
  }

  try {
    // Import dynamique avec vérification de disponibilité
    const capacitorHaptics = await import('@capacitor/haptics').catch(() => null);
    if (!capacitorHaptics) return;
    const { Haptics, ImpactStyle } = capacitorHaptics;
    await Haptics.impact({ style: ImpactStyle.Light });
  } catch (error) {
    // Capacitor Haptics non disponible, ignorer silencieusement
  }
}

/**
 * Déclenche une vibration moyenne (warning)
 */
export async function hapticWarning(): Promise<void> {
  if (typeof window === 'undefined') return;

  const isAndroid = (window as any).Capacitor?.getPlatform() === 'android' ||
                    /android/i.test(navigator.userAgent);

  if (!isAndroid) return;

  // Vérifier si Capacitor est disponible avant d'importer
  if (typeof window === 'undefined' || !(window as any).Capacitor) {
    return;
  }

  try {
    // Charger le module de manière vraiment dynamique
    const capacitorHaptics = await loadCapacitorHaptics();
    if (!capacitorHaptics) return;
    const { Haptics, ImpactStyle } = capacitorHaptics;
    await Haptics.impact({ style: ImpactStyle.Medium });
  } catch (error) {
    // Capacitor Haptics non disponible, ignorer silencieusement
  }
}

/**
 * Déclenche une vibration forte (erreur)
 */
export async function hapticError(): Promise<void> {
  if (typeof window === 'undefined') return;

  const isAndroid = (window as any).Capacitor?.getPlatform() === 'android' ||
                    /android/i.test(navigator.userAgent);

  if (!isAndroid) return;

  // Vérifier si Capacitor est disponible avant d'importer
  if (typeof window === 'undefined' || !(window as any).Capacitor) {
    return;
  }

  try {
    // Charger le module de manière vraiment dynamique
    const capacitorHaptics = await loadCapacitorHaptics();
    if (!capacitorHaptics) return;
    const { Haptics, ImpactStyle } = capacitorHaptics;
    await Haptics.impact({ style: ImpactStyle.Heavy });
  } catch (error) {
    // Capacitor Haptics non disponible, ignorer silencieusement
  }
}
