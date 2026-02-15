import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Plus, Trash2 } from "lucide-react";

export interface CustomField {
  id: string;
  label: string;
  value: string;
}

interface CustomFieldsEditorProps {
  fields: CustomField[];
  onChange: (fields: CustomField[]) => void;
  userRole?: string;
}

export function CustomFieldsEditor({ fields, onChange, userRole }: CustomFieldsEditorProps) {
  // Le bouton "Ajouter un champ" est visible pour tous les utilisateurs
  // Seule la suppression peut être restreinte aux admins si nécessaire
  const isAdmin = userRole === 'admin';

  const handleAddField = () => {
    const newField: CustomField = {
      id: `custom-${Date.now()}`,
      label: '',
      value: ''
    };
    onChange([...fields, newField]);
  };

  const handleUpdateLabel = (id: string, label: string) => {
    onChange(fields.map(field =>
      field.id === id ? { ...field, label } : field
    ));
  };

  const handleUpdateValue = (id: string, value: string) => {
    onChange(fields.map(field =>
      field.id === id ? { ...field, value } : field
    ));
  };

  const handleDeleteField = (id: string) => {
    onChange(fields.filter(field => field.id !== id));
  };

  return (
    <div className="border-t pt-4 mt-4">
      <div className="flex justify-between items-center mb-3">
        <h4 className="font-medium">📝 Champs personnalisés</h4>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={handleAddField}
          className="shadow-3d"
        >
          <Plus className="h-4 w-4 mr-1" />
          Ajouter un champ
        </Button>
      </div>

      {fields.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-4">
          Aucun champ personnalisé. Cliquez sur "Ajouter un champ" pour en créer.
        </p>
      ) : (
        <div className="space-y-3">
          {fields.map((field) => (
            <div key={field.id} className="flex gap-2 items-start">
              <div className="flex-1 grid grid-cols-2 gap-2">
                <Input
                  placeholder="Nom du champ"
                  value={field.label}
                  onChange={(e) => handleUpdateLabel(field.id, e.target.value)}
                  className="shadow-3d"
                />
                <Input
                  placeholder="Valeur"
                  value={field.value}
                  onChange={(e) => handleUpdateValue(field.id, e.target.value)}
                  className="shadow-3d"
                />
              </div>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                onClick={() => handleDeleteField(field.id)}
                className="text-destructive hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
