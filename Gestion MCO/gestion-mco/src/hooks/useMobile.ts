import { useState, useEffect } from "react";

const MOBILE_BREAKPOINT = 768;

/**
 * Détecte si l'écran est en mode mobile (< 768px).
 * Utilisé pour afficher les cartes au lieu du tableau sur la page Flotte.
 */
export function useMobile(): boolean {
  const [isMobile, setIsMobile] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.innerWidth < MOBILE_BREAKPOINT;
  });

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return isMobile;
}
