import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import { ThemeProvider } from "./components/ThemeProvider";
import { NavigationProvider } from "./contexts/NavigationContext.tsx";
import { EditModeProvider } from "./contexts/EditModeContext.tsx";
import { QueryProvider } from "./providers/QueryProvider";
import { CopilotKit } from "@copilotkit/react-core";
import { COPILOTKIT_API_URL } from "./api/copilotkit-server";
import "./index.css";
import "./styles/fixes.css";
import "./App.css";

// CopilotKit DÉSACTIVÉ - Remplacé par le nouveau ChatBot IA (GlobalFeatures)
// L'ancien système CopilotKit (icône en bas à gauche) est maintenant obsolète
const CopilotKitWrapper = ({ children }: { children: React.ReactNode }) => {
  // Toujours désactivé - utiliser le nouveau ChatBot IA à la place
  return <>{children}</>;
};

createRoot(document.getElementById("root")!).render(
  <QueryProvider>
    <ThemeProvider defaultTheme="system" storageKey="app-theme">
      <NavigationProvider>
        <EditModeProvider>
          <CopilotKitWrapper>
            <App />
          </CopilotKitWrapper>
        </EditModeProvider>
      </NavigationProvider>
    </ThemeProvider>
  </QueryProvider>
);
  