import { createContext, useContext, useState, ReactNode } from "react";

interface EditModeSettings {
  allowDashboardEdit: boolean;
  allowBudgetEdit: boolean;
  allowCategoryEdit: boolean;
  allowTransactionEdit: boolean;
  showAdvancedTools: boolean;
}

interface EditModeContextType {
  isEditMode: boolean;
  setIsEditMode: (value: boolean) => void;
  settings: EditModeSettings;
  setSettings: (settings: EditModeSettings) => void;
  toggleEditMode: () => void;
}

const defaultSettings: EditModeSettings = {
  allowDashboardEdit: false,
  allowBudgetEdit: true,
  allowCategoryEdit: true,
  allowTransactionEdit: true,
  showAdvancedTools: false,
};

const EditModeContext = createContext<EditModeContextType | undefined>(undefined);

export function EditModeProvider({ children }: { children: ReactNode }) {
  const [isEditMode, setIsEditMode] = useState(false);
  const [settings, setSettings] = useState<EditModeSettings>(defaultSettings);

  const toggleEditMode = () => setIsEditMode(!isEditMode);

  return (
    <EditModeContext.Provider
      value={{ isEditMode, setIsEditMode, settings, setSettings, toggleEditMode }}
    >
      {children}
    </EditModeContext.Provider>
  );
}

export function useEditMode() {
  const context = useContext(EditModeContext);
  if (!context) {
    // Retourner des valeurs par défaut au lieu de throw
    console.warn("useEditMode used outside EditModeProvider, using fallback");
    return {
      isEditMode: false,
      setIsEditMode: () => {},
      settings: defaultSettings,
      setSettings: () => {},
      toggleEditMode: () => {},
    };
  }
  return context;
}
