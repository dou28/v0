import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Card } from "./ui/card";
import { Card3D } from "./Card3D";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import {
  Plus,
  Edit2,
  Trash2,
  Save,
  X,
  LayoutGrid,
  TrendingUp,
  Users,
  DollarSign,
  Package,
  AlertCircle,
  BarChart,
  PieChart,
  Car,
  Wrench,
  Calendar,
  FileText,
} from "lucide-react";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";

interface Widget {
  id: string;
  title: string;
  description: string;
  icon: string;
  color: string;
  value: string;
  enabled: boolean;
}

const iconOptions = [
  { value: "TrendingUp", label: "Tendance", Icon: TrendingUp },
  { value: "Users", label: "Utilisateurs", Icon: Users },
  { value: "DollarSign", label: "Argent", Icon: DollarSign },
  { value: "Package", label: "Colis", Icon: Package },
  { value: "AlertCircle", label: "Alerte", Icon: AlertCircle },
  { value: "BarChart", label: "Graphique Barre", Icon: BarChart },
  { value: "PieChart", label: "Graphique Camembert", Icon: PieChart },
  { value: "Car", label: "Voiture", Icon: Car },
  { value: "Wrench", label: "Clé", Icon: Wrench },
  { value: "Calendar", label: "Calendrier", Icon: Calendar },
  { value: "FileText", label: "Document", Icon: FileText },
];

const colorOptions = [
  { value: "blue", label: "Bleu", class: "from-blue-500 to-blue-600" },
  { value: "green", label: "Vert", class: "from-green-500 to-green-600" },
  { value: "red", label: "Rouge", class: "from-red-500 to-red-600" },
  { value: "purple", label: "Violet", class: "from-purple-500 to-purple-600" },
  { value: "orange", label: "Orange", class: "from-orange-500 to-orange-600" },
  { value: "pink", label: "Rose", class: "from-pink-500 to-pink-600" },
  { value: "indigo", label: "Indigo", class: "from-indigo-500 to-indigo-600" },
  { value: "teal", label: "Turquoise", class: "from-teal-500 to-teal-600" },
];

export function EditMode() {
  const [widgets, setWidgets] = useState<Widget[]>([
    {
      id: "1",
      title: "Revenus totaux",
      description: "Chiffre d'affaires du mois",
      icon: "DollarSign",
      color: "green",
      value: "45 280 €",
      enabled: true,
    },
    {
      id: "2",
      title: "Véhicules actifs",
      description: "Nombre de véhicules en service",
      icon: "Car",
      color: "blue",
      value: "24",
      enabled: true,
    },
    {
      id: "3",
      title: "Interventions",
      description: "Nombre d'interventions ce mois",
      icon: "Wrench",
      color: "orange",
      value: "156",
      enabled: true,
    },
    {
      id: "4",
      title: "Clients actifs",
      description: "Clients ayant utilisé le service",
      icon: "Users",
      color: "purple",
      value: "89",
      enabled: true,
    },
  ]);

  const [showDialog, setShowDialog] = useState(false);
  const [editingWidget, setEditingWidget] = useState<Widget | null>(null);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    icon: "TrendingUp",
    color: "blue",
    value: "",
  });

  const handleAdd = () => {
    setEditingWidget(null);
    setFormData({
      title: "",
      description: "",
      icon: "TrendingUp",
      color: "blue",
      value: "",
    });
    setShowDialog(true);
  };

  const handleEdit = (widget: Widget) => {
    setEditingWidget(widget);
    setFormData({
      title: widget.title,
      description: widget.description,
      icon: widget.icon,
      color: widget.color,
      value: widget.value,
    });
    setShowDialog(true);
  };

  const handleSave = () => {
    if (!formData.title || !formData.value) {
      toast.error("Veuillez remplir tous les champs obligatoires");
      return;
    }

    if (editingWidget) {
      setWidgets(
        widgets.map((w) =>
          w.id === editingWidget.id
            ? { ...w, ...formData }
            : w
        )
      );
      toast.success("Encadré modifié avec succès");
    } else {
      const newWidget: Widget = {
        id: Date.now().toString(),
        ...formData,
        enabled: true,
      };
      setWidgets([...widgets, newWidget]);
      toast.success("Encadré créé avec succès");
    }

    setShowDialog(false);
  };

  const handleDelete = (id: string) => {
    if (confirm("Êtes-vous sûr de vouloir supprimer cet encadré ?")) {
      setWidgets(widgets.filter((w) => w.id !== id));
      toast.success("Encadré supprimé");
    }
  };

  const handleToggle = (id: string) => {
    setWidgets(
      widgets.map((w) =>
        w.id === id ? { ...w, enabled: !w.enabled } : w
      )
    );
    const widget = widgets.find((w) => w.id === id);
    toast.success(
      widget?.enabled
        ? "Encadré désactivé"
        : "Encadré activé"
    );
  };

  const getIcon = (iconName: string) => {
    const icon = iconOptions.find((i) => i.value === iconName);
    return icon ? icon.Icon : TrendingUp;
  };

  const getColorClass = (colorName: string) => {
    const color = colorOptions.find((c) => c.value === colorName);
    return color ? color.class : "from-blue-500 to-blue-600";
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl tracking-tight">Mode édition</h2>
          <p className="text-muted-foreground">
            Personnalisez les encadrés de votre tableau de bord
          </p>
        </div>
        <Button onClick={handleAdd} className="shadow-3d-strong">
          <Plus className="mr-2 h-4 w-4" />
          Nouvel encadré
        </Button>
      </div>

      {/* Widgets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <AnimatePresence>
          {widgets.map((widget, index) => {
            const IconComponent = getIcon(widget.icon);
            return (
              <motion.div
                key={widget.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ delay: index * 0.05 }}
              >
                <Card3D>
                  <Card
                    className={`p-6 shadow-3d-strong border-2 glass-morphism relative ${
                      !widget.enabled ? "opacity-50" : ""
                    }`}
                  >
                    {/* Actions */}
                    <div className="absolute top-3 right-3 flex gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 w-7 p-0"
                        onClick={() => handleEdit(widget)}
                      >
                        <Edit2 className="h-3 w-3" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 w-7 p-0"
                        onClick={() => handleToggle(widget.id)}
                      >
                        {widget.enabled ? (
                          <X className="h-3 w-3 text-orange-600" />
                        ) : (
                          <Save className="h-3 w-3 text-green-600" />
                        )}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 w-7 p-0"
                        onClick={() => handleDelete(widget.id)}
                      >
                        <Trash2 className="h-3 w-3 text-red-600" />
                      </Button>
                    </div>

                    {/* Widget Content */}
                    <div className="flex items-start gap-4 mt-2">
                      <div
                        className={`p-3 rounded-xl bg-gradient-to-br ${getColorClass(
                          widget.color
                        )} shadow-3d-strong`}
                      >
                        <IconComponent className="h-6 w-6 text-white" />
                      </div>
                      <div className="flex-1">
                        <p className="text-2xl mb-1">{widget.value}</p>
                        <p className="font-medium mb-1">{widget.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {widget.description}
                        </p>
                      </div>
                    </div>
                  </Card>
                </Card3D>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Dialog */}
      <AnimatePresence>
        {showDialog && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-transparent backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setShowDialog(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl"
            >
              <Card className="p-6 shadow-3d-strong border-2">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-2xl">
                    {editingWidget ? "Modifier l'encadré" : "Nouvel encadré"}
                  </h3>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setShowDialog(false)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>

                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="title">
                        Titre <span className="text-red-500">*</span>
                      </Label>
                      <Input
                        id="title"
                        placeholder="Ex: Revenus totaux"
                        value={formData.title}
                        onChange={(e) =>
                          setFormData({ ...formData, title: e.target.value })
                        }
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="value">
                        Valeur <span className="text-red-500">*</span>
                      </Label>
                      <Input
                        id="value"
                        placeholder="Ex: 45 280 €"
                        value={formData.value}
                        onChange={(e) =>
                          setFormData({ ...formData, value: e.target.value })
                        }
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      placeholder="Ex: Chiffre d'affaires du mois"
                      value={formData.description}
                      onChange={(e) =>
                        setFormData({ ...formData, description: e.target.value })
                      }
                      rows={3}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="icon">Icône</Label>
                      <Select
                        value={formData.icon}
                        onValueChange={(value) =>
                          setFormData({ ...formData, icon: value })
                        }
                      >
                        <SelectTrigger id="icon">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {iconOptions.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              <div className="flex items-center gap-2">
                                <option.Icon className="h-4 w-4" />
                                {option.label}
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="color">Couleur</Label>
                      <Select
                        value={formData.color}
                        onValueChange={(value) =>
                          setFormData({ ...formData, color: value })
                        }
                      >
                        <SelectTrigger id="color">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {colorOptions.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              <div className="flex items-center gap-2">
                                <div
                                  className={`h-4 w-4 rounded bg-gradient-to-br ${option.class}`}
                                />
                                {option.label}
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Preview */}
                  <div className="space-y-2">
                    <Label>Aperçu</Label>
                    <Card className="p-4 bg-accent/50">
                      <div className="flex items-start gap-4">
                        <div
                          className={`p-3 rounded-xl bg-gradient-to-br ${getColorClass(
                            formData.color
                          )} shadow-3d-strong`}
                        >
                          {(() => {
                            const IconComponent = getIcon(formData.icon);
                            return <IconComponent className="h-6 w-6 text-white" />;
                          })()}
                        </div>
                        <div className="flex-1">
                          <p className="text-2xl mb-1">
                            {formData.value || "45 280 €"}
                          </p>
                          <p className="font-medium mb-1">
                            {formData.title || "Titre de l'encadré"}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {formData.description || "Description de l'encadré"}
                          </p>
                        </div>
                      </div>
                    </Card>
                  </div>
                </div>

                <div className="flex justify-end gap-3 mt-6">
                  <Button variant="outline" onClick={() => setShowDialog(false)}>
                    Annuler
                  </Button>
                  <Button onClick={handleSave} className="shadow-3d-strong">
                    <Save className="mr-2 h-4 w-4" />
                    {editingWidget ? "Modifier" : "Créer"}
                  </Button>
                </div>
              </Card>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
