import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import {
  GripVertical,
  Trash2,
  Edit,
  Plus,
  TrendingUp,
  Calendar,
  Wrench,
  FileText,
  Save,
  X,
  StickyNote,
} from "lucide-react";
import { Badge } from "./ui/badge";
import { toast } from "sonner";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

export interface Category {
  id: string;
  label: string;
  icon: any;
  order: number;
  isDefault: boolean;
  isActive: boolean;
}

interface CategoryEditorProps {
  categories: Category[];
  onUpdateCategories: (categories: Category[]) => void;
}

// Composant Sortable pour chaque catégorie
function SortableCategory({
  category,
  index,
  editingCategory,
  setEditingCategory,
  handleToggleCategory,
  handleRenameCategory,
  handleRemoveCategory,
}: {
  category: Category;
  index: number;
  editingCategory: Category | null;
  setEditingCategory: (cat: Category | null) => void;
  handleToggleCategory: (id: string) => void;
  handleRenameCategory: (id: string, label: string) => void;
  handleRemoveCategory: (id: string) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: category.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div ref={setNodeRef} style={style}>
      <Card className="p-4 hover:shadow-3d-strong transition-all group">
        <div className="flex items-center gap-4">
          <div
            {...attributes}
            {...listeners}
            className="cursor-grab active:cursor-grabbing touch-none"
          >
            <GripVertical className="h-5 w-5 text-muted-foreground" />
          </div>

          <div className="p-3 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600">
            <category.icon className="h-5 w-5 text-white" />
          </div>

          <div className="flex-1">
            {editingCategory?.id === category.id ? (
              <div className="flex items-center gap-2">
                <Input
                  defaultValue={category.label}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      handleRenameCategory(
                        category.id,
                        e.currentTarget.value
                      );
                    } else if (e.key === "Escape") {
                      setEditingCategory(null);
                    }
                  }}
                  autoFocus
                  className="max-w-xs"
                />
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => {
                    const input = document.querySelector(`input[defaultValue="${category.label}"]`) as HTMLInputElement;
                    handleRenameCategory(category.id, input?.value || category.label);
                  }}
                >
                  <Save className="h-4 w-4" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => setEditingCategory(null)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span className="font-medium">{category.label}</span>
                <Badge variant={category.isDefault ? "default" : "secondary"}>
                  {category.isDefault ? "Par défaut" : category.isActive ? "Actif" : "Masqué"}
                </Badge>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
            {editingCategory?.id !== category.id && (
              <>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => setEditingCategory(category)}
                  disabled={category.isDefault}
                >
                  <Edit className="h-4 w-4" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => handleToggleCategory(category.id)}
                >
                  {category.isActive ? (
                    <span className="text-xs">Masquer</span>
                  ) : (
                    <span className="text-xs">Afficher</span>
                  )}
                </Button>
                {!category.isDefault && (
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => handleRemoveCategory(category.id)}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}

export function CategoryEditor({ categories, onUpdateCategories }: CategoryEditorProps) {
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [showAddDialog, setShowAddDialog] = useState(false);

  // Catégories prédéfinies disponibles
  const availableCategories = [
    { id: "statistics", label: "Statistiques", icon: TrendingUp },
    { id: "planning", label: "Planning", icon: Calendar },
    { id: "maintenance", label: "Maintenance", icon: Wrench },
    { id: "invoicing", label: "Facturation", icon: FileText },
    { id: "notes", label: "Notes", icon: StickyNote },
  ];

  const handleToggleCategory = (categoryId: string) => {
    const updated = categories.map((cat) =>
      cat.id === categoryId ? { ...cat, isActive: !cat.isActive } : cat
    );
    onUpdateCategories(updated);
    toast.success("Catégorie mise à jour");
  };

  const handleRenameCategory = (categoryId: string, newLabel: string) => {
    if (!newLabel.trim()) {
      toast.error("Le nom ne peut pas être vide");
      return;
    }
    const updated = categories.map((cat) =>
      cat.id === categoryId ? { ...cat, label: newLabel } : cat
    );
    onUpdateCategories(updated);
    setEditingCategory(null);
    toast.success("Catégorie renommée");
  };

  const handleAddCategory = (categoryId: string) => {
    const categoryTemplate = availableCategories.find((c) => c.id === categoryId);
    if (!categoryTemplate) return;

    const existing = categories.find((c) => c.id === categoryId);
    if (existing) {
      toast.error("Cette catégorie existe déjà");
      return;
    }

    const newCategory: Category = {
      id: categoryTemplate.id,
      label: categoryTemplate.label,
      icon: categoryTemplate.icon,
      order: categories.length,
      isDefault: false,
      isActive: true,
    };

    onUpdateCategories([...categories, newCategory]);
    setShowAddDialog(false);
    toast.success("Catégorie ajoutée");
  };

  const handleRemoveCategory = (categoryId: string) => {
    const category = categories.find((c) => c.id === categoryId);
    if (category?.isDefault) {
      toast.error("Impossible de supprimer une catégorie par défaut");
      return;
    }
    const updated = categories.filter((cat) => cat.id !== categoryId);
    onUpdateCategories(updated);
    toast.success("Catégorie supprimée");
  };

  // Drag & Drop
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = categories.findIndex((cat) => cat.id === active.id);
      const newIndex = categories.findIndex((cat) => cat.id === over.id);

      const reordered = arrayMove(categories, oldIndex, newIndex).map((cat, idx) => ({
        ...cat,
        order: idx,
      }));

      onUpdateCategories(reordered);
      toast.success("Ordre modifié");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl tracking-tight">Gestion des catégories</h2>
          <p className="text-muted-foreground">
            Personnalisez votre menu de navigation
          </p>
        </div>
        <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
          <Button
            className="shadow-3d-strong hover:glow-effect-strong"
            onClick={() => setShowAddDialog(true)}
          >
            <Plus className="mr-2 h-4 w-4" />
            Ajouter une catégorie
          </Button>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <Card className="p-6 shadow-3d-strong border-2 glass-morphism">
          <h3 className="text-xl mb-4">Catégories actives</h3>
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={categories.map(c => c.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-3">
                {categories.map((category, index) => (
                  <SortableCategory
                    key={category.id}
                    category={category}
                    index={index}
                    editingCategory={editingCategory}
                    setEditingCategory={setEditingCategory}
                    handleToggleCategory={handleToggleCategory}
                    handleRenameCategory={handleRenameCategory}
                    handleRemoveCategory={handleRemoveCategory}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        </Card>
      </motion.div>

      {/* Dialogue d'ajout de catégorie */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="shadow-3d-strong">
          <DialogHeader>
            <DialogTitle>Ajouter une catégorie</DialogTitle>
            <DialogDescription>
              Choisissez une catégorie prédéfinie à ajouter à votre menu
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-2 gap-4 py-4">
            {availableCategories
              .filter((cat) => !categories.find((c) => c.id === cat.id))
              .map((category) => (
                <motion.div
                  key={category.id}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Card
                    className="p-4 cursor-pointer hover:shadow-3d-strong transition-all text-center"
                    onClick={() => handleAddCategory(category.id)}
                  >
                    <div className="flex flex-col items-center gap-2">
                      <div className="p-3 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600">
                        <category.icon className="h-6 w-6 text-white" />
                      </div>
                      <p className="font-medium">{category.label}</p>
                    </div>
                  </Card>
                </motion.div>
              ))}

            {availableCategories.filter(
              (cat) => !categories.find((c) => c.id === cat.id)
            ).length === 0 && (
              <div className="col-span-2 text-center text-muted-foreground py-8">
                Toutes les catégories disponibles sont déjà ajoutées
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddDialog(false)}>
              Fermer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}