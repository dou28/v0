import { createContext, useContext, useState, ReactNode } from "react";

export type ViewType =
  | "dashboard"
  | "my-account"
  | "edit-mode"
  | "user-management"
  | "settings"
  | "history"
  | "access"
  | "online-users";

interface NavigationContextType {
  currentView: ViewType;
  setCurrentView: (view: ViewType) => void;
  goToDashboard: () => void;
}

const NavigationContext = createContext<NavigationContextType | undefined>(undefined);

export function NavigationProvider({ children }: { children: ReactNode }) {
  const [currentView, setCurrentView] = useState<ViewType>("dashboard");

  const goToDashboard = () => setCurrentView("dashboard");

  return (
    <NavigationContext.Provider value={{ currentView, setCurrentView, goToDashboard }}>
      {children}
    </NavigationContext.Provider>
  );
}

export function useNavigation() {
  const context = useContext(NavigationContext);
  if (!context) {
    // Retourner des fonctions vides au lieu de throw pour éviter les crashes
    console.warn("useNavigation used outside NavigationProvider, using fallback");
    return {
      currentView: "dashboard" as ViewType,
      setCurrentView: () => {},
      goToDashboard: () => {},
    };
  }
  return context;
}
