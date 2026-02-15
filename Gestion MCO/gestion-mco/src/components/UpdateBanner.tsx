import { RefreshCw } from 'lucide-react';
import { Button } from './ui/button';

interface UpdateBannerProps {
  onRefresh: () => void;
  refreshing?: boolean;
  /** true = détection polling ; bannière visuellement « allumée » (même message) */
  updateAvailable?: boolean;
}

/**
 * Bannière fixe en haut : affichée uniquement quand une nouvelle version est détectée.
 * Au clic sur Actualiser → vide le cache et recharge.
 */
export function UpdateBanner({ onRefresh, refreshing, updateAvailable }: UpdateBannerProps) {
  if (!updateAvailable) return null;

  const message = "Mise à jour disponible";

  return (
    <div
      className="fixed top-0 left-0 right-0 z-[9999] flex items-center justify-center px-4 py-2.5 text-amber-950 shadow-lg backdrop-blur-sm bg-amber-400 animate-pulse"
      role="alert"
    >
      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 max-w-2xl">
        <span className="text-sm font-medium">{message}</span>
        <Button
          size="sm"
          variant="secondary"
          className="shrink-0 bg-amber-900 text-amber-50 hover:bg-amber-800 font-semibold"
          onClick={onRefresh}
          disabled={refreshing}
          aria-label="Actualiser la page pour charger la mise à jour"
        >
          <RefreshCw className={`h-4 w-4 mr-1.5 ${refreshing ? 'animate-spin' : ''}`} aria-hidden />
          Actualiser
        </Button>
      </div>
    </div>
  );
}
