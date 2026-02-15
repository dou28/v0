import { createContext, useContext, useState, ReactNode } from "react";

export interface HistoryEntry {
  id: string;
  action: "add" | "edit" | "delete";
  targetType: "user" | "organization";
  timestamp: Date;
  performedBy: string;
  targetUser: string;
  details: string;
  previousData?: any;
  newData?: any;
}

interface HistoryContextType {
  history: HistoryEntry[];
  addHistoryEntry: (entry: Omit<HistoryEntry, "id" | "timestamp">) => void;
  clearHistory: () => void;
  removeHistoryEntry: (id: string) => void;
}

const HistoryContext = createContext<HistoryContextType | undefined>(undefined);

export function HistoryProvider({ children }: { children: ReactNode }) {
  const [history, setHistory] = useState<HistoryEntry[]>([
    {
      id: "h1",
      action: "add",
      targetType: "user",
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24),
      performedBy: "Duncan Cordier",
      targetUser: "Pierre Dubois",
      details: "Ajout de l'utilisateur avec le rôle Administrateur",
      newData: {
        name: "Pierre Dubois",
        email: "pierre.dubois@example.com",
        role: "admin",
      },
    },
    {
      id: "h2",
      action: "edit",
      targetType: "user",
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 5),
      performedBy: "Marie Martin",
      targetUser: "Jean Dupont",
      details: "Modification du rôle de Administrateur à Membre",
      previousData: {
        role: "admin",
      },
      newData: {
        role: "member",
      },
    },
    {
      id: "h3",
      action: "delete",
      targetType: "user",
      timestamp: new Date(Date.now() - 1000 * 60 * 30),
      performedBy: "Duncan Cordier",
      targetUser: "Lucas Bernard",
      details: "Suppression de l'utilisateur",
      previousData: {
        name: "Lucas Bernard",
        email: "lucas.bernard@example.com",
        role: "member",
      },
    },
  ]);

  const addHistoryEntry = (entry: Omit<HistoryEntry, "id" | "timestamp">) => {
    const newEntry: HistoryEntry = {
      ...entry,
      id: `h-${Date.now()}-${Math.random()}`,
      timestamp: new Date(),
    };
    setHistory((prev) => [newEntry, ...prev]);
  };

  const clearHistory = () => {
    setHistory([]);
  };

  const removeHistoryEntry = (id: string) => {
    setHistory((prev) => prev.filter((entry) => entry.id !== id));
  };

  return (
    <HistoryContext.Provider
      value={{ history, addHistoryEntry, clearHistory, removeHistoryEntry }}
    >
      {children}
    </HistoryContext.Provider>
  );
}

export function useHistory() {
  const context = useContext(HistoryContext);
  if (context === undefined) {
    throw new Error("useHistory must be used within a HistoryProvider");
  }
  return context;
}
