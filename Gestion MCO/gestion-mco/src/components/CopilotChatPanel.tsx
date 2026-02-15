"use client";
import { useState } from "react";
import { Bot, X } from "lucide-react";
import { Button } from "./ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "./ui/sheet";
// CopilotKit DÉSACTIVÉ - Remplacé par ChatAssistant (GlobalFeatures)
// import "@copilotkit/react-ui/styles.css";
// import {
//   CopilotChat,
//   CopilotKitCSSProperties,
// } from "@copilotkit/react-ui";

const INSTRUCTIONS = `Vous êtes un assistant IA pour la gestion de flotte de véhicules. Vous aidez les utilisateurs à :
- Gérer leurs véhicules, chauffeurs et interventions
- Suivre les maintenances et réparations
- Organiser les documents et factures
- Répondre aux questions sur la gestion de flotte
- Créer et modifier des interventions de maintenance

Répondez de manière claire et professionnelle en français.`;

function CopilotChatPanelInner({ organizationId }: { organizationId?: string }) {
  const [open, setOpen] = useState(false);
  
  // Note: useCopilotChatSuggestions a été retiré pour éviter les erreurs
  // si CopilotKit n'est pas correctement initialisé

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className="relative h-10 w-10 rounded-full bg-gradient-to-br from-purple-500 to-cyan-500 hover:from-purple-600 hover:to-cyan-600 text-white border-0 shadow-lg hover:shadow-xl transition-all duration-300"
        >
          <Bot className="h-5 w-5" />
        </Button>
      </SheetTrigger>
      <SheetContent
        side="right"
        className="w-full sm:w-[540px] p-0 overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900"
      >
        <div className="h-full flex flex-col">
          <SheetHeader className="px-6 pt-6 pb-4 border-b border-slate-700">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center">
                  <Bot className="h-5 w-5 text-white" />
                </div>
                <div>
                  <SheetTitle className="text-white text-xl font-bold">
                    Assistant IA
                  </SheetTitle>
                  <SheetDescription className="text-slate-400 text-sm">
                    Gestion de flotte intelligente
                  </SheetDescription>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setOpen(false)}
                className="text-slate-400 hover:text-white hover:bg-slate-700"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
          </SheetHeader>
          <div
            className="flex-1 overflow-hidden px-6 py-4"
            style={
              {
                "--copilot-kit-primary-color": "#8b5cf6",
                "--copilot-kit-background-color": "rgba(15, 23, 42, 0.8)",
                "--copilot-kit-response-button-background-color": "rgba(139, 92, 246, 0.2)",
                "--copilot-kit-response-button-color": "#fff",
                "--copilot-kit-separator-color": "rgba(148, 163, 184, 0.2)",
                "--copilot-kit-muted-color": "#cbd5e1",
                backdropFilter: "blur(10px)",
                WebkitBackdropFilter: "blur(10px)",
              } as CopilotKitCSSProperties
            }
          >
            <CopilotChat
              instructions={INSTRUCTIONS}
              labels={{
                title: "Assistant IA",
                initial:
                  "Bonjour ! 👋 Je suis votre assistant IA pour la gestion de flotte. Je peux vous aider à gérer vos véhicules, chauffeurs, interventions et documents. Comment puis-je vous aider aujourd'hui ?",
              }}
            />
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

// Wrapper avec ErrorBoundary pour rendre CopilotKit optionnel
export function CopilotChatPanel({ organizationId }: { organizationId?: string }) {
  // Vérifier si CopilotKit est activé
  const copilotEnabled = import.meta.env.VITE_COPILOTKIT_ENABLED !== 'false';
  
  if (!copilotEnabled) {
    return null; // Ne pas afficher le bouton si désactivé
  }

  // Essayer de rendre le composant, mais ne pas planter l'app si CopilotKit n'est pas disponible
  try {
    return <CopilotChatPanelInner organizationId={organizationId} />;
  } catch (error) {
    // Si CopilotKit n'est pas disponible, ne rien afficher
    console.log('ℹ️ CopilotKit non disponible, bouton désactivé');
    return null;
  }
}
