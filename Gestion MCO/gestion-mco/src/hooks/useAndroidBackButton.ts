/**
 * Hook pour gérer le bouton retour Android
 * Règle 500 : Ferme les modales avant de quitter l'app
 */

import { useEffect, useRef } from 'react';
import { loadCapacitorApp } from '@/utils/capacitor-loader';

interface UseAndroidBackButtonOptions {
  onBack?: () => boolean; // Retourne true si l'action a été gérée (ne pas quitter l'app)
  enabled?: boolean;
}

/**
 * Gère le bouton retour physique d'Android
 * Si une modale est ouverte, la ferme au lieu de quitter l'app
 */
export function useAndroidBackButton({ onBack, enabled = true }: UseAndroidBackButtonOptions = {}) {
  const handlerRef = useRef<((event: any) => void) | null>(null);

  useEffect(() => {
    if (!enabled) return;

    // Vérifier si on est sur Android/Capacitor
    const isAndroid = typeof window !== 'undefined' && (
      (window as any).Capacitor?.getPlatform() === 'android' ||
      /android/i.test(navigator.userAgent)
    );

    if (!isAndroid) return;

    // Importer Capacitor dynamiquement pour éviter les erreurs sur Web
    const setupBackButton = async () => {
      try {
        // Vérifier si Capacitor est disponible avant d'importer
        if (typeof window === 'undefined' || !(window as any).Capacitor) {
          return;
        }
        
        // Charger le module de manière vraiment dynamique
        const capacitorApp = await loadCapacitorApp();
        if (!capacitorApp) return;
        const { App } = capacitorApp;
        
        const handler = async (event: any) => {
          // Si un handler personnalisé est fourni, l'appeler d'abord
          if (onBack) {
            const handled = onBack();
            if (handled) {
              // L'action a été gérée (ex: modale fermée), ne pas quitter l'app
              return;
            }
          }

          // Vérifier s'il y a des modales ouvertes (dialogs)
          const modals = document.querySelectorAll('[role="dialog"]:not([aria-hidden="true"])');
          if (modals.length > 0) {
            // Fermer la dernière modale ouverte
            const lastModal = modals[modals.length - 1] as HTMLElement;
            const closeButton = lastModal.querySelector('[data-close-dialog], [aria-label*="close" i], [aria-label*="fermer" i]');
            if (closeButton) {
              (closeButton as HTMLElement).click();
              return;
            }
            // Sinon, masquer la modale
            lastModal.setAttribute('aria-hidden', 'true');
            lastModal.style.display = 'none';
            return;
          }

          // Aucune modale, quitter l'app normalement
          // Capacitor gère automatiquement la sortie
        };

        const listener = await App.addListener('backButton', handler);
        handlerRef.current = handler;

        return () => {
          listener.remove();
        };
      } catch (error) {
        // Capacitor non disponible (mode Web), ignorer silencieusement
      }
    };

    const cleanup = setupBackButton();

    return () => {
      cleanup.then(cleanupFn => cleanupFn?.());
    };
  }, [enabled, onBack]);
}
