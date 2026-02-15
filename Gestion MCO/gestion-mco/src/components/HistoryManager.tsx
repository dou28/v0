import { useState, useEffect } from "react";
import { supabase } from "@/utils/supabase/client";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import { formatDateTimeFr } from "@/utils/formatters";
import { motion, AnimatePresence } from "motion/react";
import { Card } from "./ui/card";
import { Card3D } from "./Card3D";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Badge } from "./ui/badge";
import {
  History as HistoryIcon,
  Search,
  RotateCcw,
  Edit2,
  Trash2,
  Plus,
  Building2,
  Filter,
  Calendar,
} from "lucide-react";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";

interface HistoryEntry {
  id: string;
  timestamp: string;
  user: string;
  action: "create" | "update" | "delete";
  entity: "vehicle" | "driver" | "company" | "document" | "user";
  entityName: string;
  companyName: string;
  changes?: string;
  canRestore: boolean;
}

const actionLabels = {
  create: "Création",
  update: "Modification",
  delete: "Suppression",
};

const actionColors = {
  create: "bg-green-500/10 text-green-600 border-green-500/20",
  update: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  delete: "bg-red-500/10 text-red-600 border-red-500/20",
};

const actionIcons = {
  create: Plus,
  update: Edit2,
  delete: Trash2,
};

const entityLabels = {
  vehicle: "Véhicule",
  driver: "Chauffeur",
  company: "Entreprise",
  document: "Document",
  user: "Utilisateur",
};

export function HistoryManager() {
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  // Charger l'historique depuis Supabase
  useEffect(() => {
    const fetchHistory = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('activity_history')
          .select('*')
          .order('timestamp', { ascending: false });

        if (error) throw error;

        if (data) {
          const mappedEntries: HistoryEntry[] = data.map(item => ({
            id: item.id,
            timestamp: item.timestamp ? formatDateTimeFr(item.timestamp) : "Date inconnue",
            user: item.performed_by_name || "Système",
            action: (item.action === 'create' || item.action === 'add') ? 'create' : (item.action === 'delete' ? 'delete' : 'update'),
            entity: item.target_type || 'system', 
            entityName: item.target_name || "Inconnu",
            companyName: "Global", // À adapter si la table a company_id
            changes: item.details,
            canRestore: false // Pas de rollback automatique pour l'instant
          }));
          setEntries(mappedEntries);
        }
      } catch (err) {
        console.error("Erreur historique:", err);
        toast.error("Impossible de charger l'historique");
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, []);

  const [searchTerm, setSearchTerm] = useState("");
  const [filterAction, setFilterAction] = useState<string>("all");
  const [filterEntity, setFilterEntity] = useState<string>("all");
  const [filterCompany, setFilterCompany] = useState<string>("all");

  const companies = Array.from(new Set(entries.map((e) => e.companyName)));

  const filteredEntries = entries.filter((entry) => {
    const matchesSearch =
      entry.entityName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      entry.user.toLowerCase().includes(searchTerm.toLowerCase()) ||
      entry.companyName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesAction = filterAction === "all" || entry.action === filterAction;
    const matchesEntity = filterEntity === "all" || entry.entity === filterEntity;
    const matchesCompany = filterCompany === "all" || entry.companyName === filterCompany;

    return matchesSearch && matchesAction && matchesEntity && matchesCompany;
  });

  const handleRestore = (entry: HistoryEntry) => {
    if (!entry.canRestore) {
      toast.error("Cette modification ne peut pas être annulée");
      return;
    }

    if (confirm(`Êtes-vous sûr de vouloir restaurer cette modification ?\n\n${entry.changes}`)) {
      toast.success(`${entityLabels[entry.entity]} "${entry.entityName}" restauré avec succès`);
    }
  };

  const handleClearFilters = () => {
    setSearchTerm("");
    setFilterAction("all");
    setFilterEntity("all");
    setFilterCompany("all");
    toast.success("Filtres réinitialisés");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h2 className="text-3xl tracking-tight">Historique des modifications</h2>
            <Badge className="bg-red-500/10 text-red-600 border-red-500/20 border">
              Admin uniquement
            </Badge>
          </div>
          <p className="text-muted-foreground">
            Consultez et restaurez toutes les modifications effectuées
          </p>
        </div>
        <Button onClick={handleClearFilters} variant="outline" className="shadow-3d-strong">
          <Filter className="mr-2 h-4 w-4" />
          Réinitialiser les filtres
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card3D>
          <Card className="p-4 shadow-3d-strong border-2 glass-morphism">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-3d-strong">
                <HistoryIcon className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total</p>
                <p className="text-2xl">{entries.length}</p>
              </div>
            </div>
          </Card>
        </Card3D>

        <Card3D>
          <Card className="p-4 shadow-3d-strong border-2 glass-morphism">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-gradient-to-br from-green-500 to-green-600 rounded-xl shadow-3d-strong">
                <Plus className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Créations</p>
                <p className="text-2xl">
                  {entries.filter((e) => e.action === "create").length}
                </p>
              </div>
            </div>
          </Card>
        </Card3D>

        <Card3D>
          <Card className="p-4 shadow-3d-strong border-2 glass-morphism">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-3d-strong">
                <Edit2 className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Modifications</p>
                <p className="text-2xl">
                  {entries.filter((e) => e.action === "update").length}
                </p>
              </div>
            </div>
          </Card>
        </Card3D>

        <Card3D>
          <Card className="p-4 shadow-3d-strong border-2 glass-morphism">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-gradient-to-br from-red-500 to-red-600 rounded-xl shadow-3d-strong">
                <Trash2 className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Suppressions</p>
                <p className="text-2xl">
                  {entries.filter((e) => e.action === "delete").length}
                </p>
              </div>
            </div>
          </Card>
        </Card3D>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Rechercher..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        <Select value={filterAction} onValueChange={setFilterAction}>
          <SelectTrigger>
            <SelectValue placeholder="Type d'action" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes les actions</SelectItem>
            <SelectItem value="create">Créations</SelectItem>
            <SelectItem value="update">Modifications</SelectItem>
            <SelectItem value="delete">Suppressions</SelectItem>
          </SelectContent>
        </Select>

        <Select value={filterEntity} onValueChange={setFilterEntity}>
          <SelectTrigger>
            <SelectValue placeholder="Type d'entité" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes les entités</SelectItem>
            <SelectItem value="vehicle">Véhicules</SelectItem>
            <SelectItem value="driver">Chauffeurs</SelectItem>
            <SelectItem value="company">Entreprises</SelectItem>
            <SelectItem value="document">Documents</SelectItem>
            <SelectItem value="user">Utilisateurs</SelectItem>
          </SelectContent>
        </Select>

        <Select value={filterCompany} onValueChange={setFilterCompany}>
          <SelectTrigger>
            <SelectValue placeholder="Entreprise" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes les entreprises</SelectItem>
            {companies.map((company) => (
              <SelectItem key={company} value={company}>
                {company}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* History List */}
      <div className="space-y-3">
        <AnimatePresence>
          {filteredEntries.map((entry, index) => {
            const ActionIcon = actionIcons[entry.action];
            return (
              <motion.div
                key={entry.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ delay: index * 0.02 }}
              >
                <Card3D>
                  <Card className="p-4 shadow-3d-strong border-2 glass-morphism hover:border-primary/50 transition-colors">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-4 flex-1">
                        <div
                          className={`p-2 rounded-lg ${
                            entry.action === "create"
                              ? "bg-green-500/10"
                              : entry.action === "update"
                              ? "bg-blue-500/10"
                              : "bg-red-500/10"
                          }`}
                        >
                          <ActionIcon
                            className={`h-4 w-4 ${
                              entry.action === "create"
                                ? "text-green-600"
                                : entry.action === "update"
                                ? "text-blue-600"
                                : "text-red-600"
                            }`}
                          />
                        </div>

                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge className={`${actionColors[entry.action]} border text-xs`}>
                              {actionLabels[entry.action]}
                            </Badge>
                            <Badge variant="outline" className="text-xs">
                              {entityLabels[entry.entity]}
                            </Badge>
                            <span className="font-medium">{entry.entityName}</span>
                          </div>

                          <div className="flex items-center gap-4 text-sm text-muted-foreground mb-2">
                            <div className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {entry.timestamp}
                            </div>
                            <span>•</span>
                            <span>Par {entry.user}</span>
                            <span>•</span>
                            <div className="flex items-center gap-1">
                              <Building2 className="h-3 w-3" />
                              {entry.companyName}
                            </div>
                          </div>

                          {entry.changes && (
                            <p className="text-sm bg-accent/50 rounded px-2 py-1">
                              {entry.changes}
                            </p>
                          )}
                        </div>
                      </div>

                      {entry.canRestore && entry.action !== "create" && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleRestore(entry)}
                          className="shadow-3d-strong"
                        >
                          <RotateCcw className="mr-2 h-3 w-3" />
                          Restaurer
                        </Button>
                      )}
                    </div>
                  </Card>
                </Card3D>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {filteredEntries.length === 0 && (
          <Card className="p-12 text-center">
            <HistoryIcon className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-xl mb-2">Aucun résultat</h3>
            <p className="text-muted-foreground">
              Aucune entrée ne correspond à vos critères de recherche
            </p>
          </Card>
        )}
      </div>
    </div>
  );
}
