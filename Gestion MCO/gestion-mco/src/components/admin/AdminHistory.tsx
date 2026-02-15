import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Card } from "../ui/card";
import { Card3D } from "../Card3D";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Badge } from "../ui/badge";
import {
  History,
  Search,
  Filter,
  Download,
  Trash2,
  User,
  Car,
  Building2,
  UserCircle2,
  Plus,
  Edit2,
  Eye,
  AlertTriangle,
  X,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { supabase } from "../../lib/supabase";
import { useOrganizations } from "../../hooks/useOrganizations";
import { formatDateFr, formatDateTimeFr } from "@/utils/formatters";

interface HistoryEntry {
  id: string;
  action: string; // "create" | "update" | "delete" | "view" etc.
  entity: string; // "user" | "vehicle" etc.
  entityId: string;
  entityName: string;
  userId: string;
  userName: string;
  timestamp: string;
  details?: string;
}

export function AdminHistory() {
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [filteredHistory, setFilteredHistory] = useState<HistoryEntry[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterAction, setFilterAction] = useState<string>("all");
  const [filterEntity, setFilterEntity] = useState<string>("all");
  const { currentOrganizationId } = useOrganizations();

  useEffect(() => {
    const fetchHistory = async () => {
      if (!currentOrganizationId) return;

      try {
        const { data, error } = await supabase
          .from('activity_history')
          .select(`
            *,
            profiles:user_id (
              first_name,
              last_name,
              email
            )
          `)
          .eq('organization_id', currentOrganizationId)
          .order('created_at', { ascending: false })
          .limit(100);

        if (error) throw error;

        const mappedHistory: HistoryEntry[] = (data || []).map((item: any) => ({
          id: item.id,
          action: item.action_type?.toLowerCase() || 'unknown',
          entity: item.entity_type?.toLowerCase() || 'unknown',
          entityId: item.entity_id || '',
          entityName: item.details || 'Élément', // Souvent le nom est dans les détails ou on ne l'a pas
          userId: item.user_id,
          userName: item.profiles ? `${item.profiles.first_name || ''} ${item.profiles.last_name || ''}`.trim() || item.profiles.email : 'Utilisateur inconnu',
          timestamp: item.created_at,
          details: item.details
        }));

        setHistory(mappedHistory);
        setFilteredHistory(mappedHistory);
      } catch (error) {
        console.error("Error fetching history:", error);
      }
    };

    fetchHistory();
  }, [currentOrganizationId]);

  // Filtrage
  useEffect(() => {
    let filtered = history;

    if (searchQuery) {
      filtered = filtered.filter(
        (entry) =>
          entry.entityName.toLowerCase().includes(searchQuery.toLowerCase()) ||
          entry.userName.toLowerCase().includes(searchQuery.toLowerCase()) ||
          entry.details?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (filterAction !== "all") {
      filtered = filtered.filter((entry) => entry.action === filterAction);
    }

    if (filterEntity !== "all") {
      filtered = filtered.filter((entry) => entry.entity === filterEntity);
    }

    setFilteredHistory(filtered);
  }, [searchQuery, filterAction, filterEntity, history]);

  const handleResetFilters = () => {
    setSearchQuery("");
    setFilterAction("all");
    setFilterEntity("all");
  };

  const getActionBadge = (action: string) => {
    const normalizedAction = action.toLowerCase();
    if (normalizedAction.includes('create') || normalizedAction.includes('add')) {
        return (
          <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
            <Plus className="h-3 w-3 mr-1" />
            Création
          </Badge>
        );
    }
    if (normalizedAction.includes('update') || normalizedAction.includes('edit')) {
        return (
          <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30">
            <Edit2 className="h-3 w-3 mr-1" />
            Modification
          </Badge>
        );
    }
    if (normalizedAction.includes('delete') || normalizedAction.includes('remove')) {
        return (
          <Badge className="bg-red-500/20 text-red-400 border-red-500/30">
            <Trash2 className="h-3 w-3 mr-1" />
            Suppression
          </Badge>
        );
    }
    if (normalizedAction.includes('view') || normalizedAction.includes('read')) {
        return (
          <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/30">
            <Eye className="h-3 w-3 mr-1" />
            Consultation
          </Badge>
        );
    }
    return <Badge>{action}</Badge>;
  };

  const getEntityIcon = (entity: string) => {
    const normalizedEntity = entity.toLowerCase();
    if (normalizedEntity.includes('user')) return <User className="h-4 w-4" />;
    if (normalizedEntity.includes('vehicle')) return <Car className="h-4 w-4" />;
    if (normalizedEntity.includes('driver')) return <UserCircle2 className="h-4 w-4" />;
    if (normalizedEntity.includes('org')) return <Building2 className="h-4 w-4" />;
    return <AlertTriangle className="h-4 w-4" />;
  };

  const getEntityLabel = (entity: string) => {
    const normalizedEntity = entity.toLowerCase();
    if (normalizedEntity.includes('user')) return "Utilisateur";
    if (normalizedEntity.includes('vehicle')) return "Véhicule";
    if (normalizedEntity.includes('driver')) return "Chauffeur";
    if (normalizedEntity.includes('org')) return "Organisation";
    return entity;
  };

  const handleExport = () => {
    const dataStr = JSON.stringify(filteredHistory, null, 2);
    const dataBlob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `historique_${new Date().toISOString()}.json`;
    link.click();
  };


  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl tracking-tight flex items-center gap-2">
            <History className="h-8 w-8" />
            Historique des actions
          </h2>
          <p className="text-muted-foreground">
            Toutes les actions effectuées dans le système (réservé aux admins)
          </p>
        </div>
        <Button onClick={handleExport} variant="outline" className="shadow-3d">
          <Download className="mr-2 h-4 w-4" />
          Exporter
        </Button>
      </div>

      {/* Filtres */}
      <Card className="p-4 glass-card">
        <div className="flex gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Rechercher dans l'historique..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          <Select value={filterAction} onValueChange={setFilterAction}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Type d'action" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Toutes les actions</SelectItem>
              <SelectItem value="create">Création</SelectItem>
              <SelectItem value="update">Modification</SelectItem>
              <SelectItem value="delete">Suppression</SelectItem>
              <SelectItem value="view">Consultation</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterEntity} onValueChange={setFilterEntity}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Type d'entité" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Toutes les entités</SelectItem>
              <SelectItem value="user">Utilisateurs</SelectItem>
              <SelectItem value="vehicle">Véhicules</SelectItem>
              <SelectItem value="driver">Chauffeurs</SelectItem>
              <SelectItem value="organization">Organisations</SelectItem>
            </SelectContent>
          </Select>
          {(searchQuery || filterAction !== "all" || filterEntity !== "all") && (
            <Button variant="ghost" onClick={handleResetFilters} className="px-3">
              <X className="h-4 w-4 mr-2" />
              Réinitialiser
            </Button>
          )}
        </div>
      </Card>

      {/* Statistiques rapides */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card3D className="glass-card p-6">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-xl bg-green-500/20">
              <Plus className="h-6 w-6 text-green-400" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Créations</p>
              <p className="text-2xl font-bold">
                {history.filter((h) => h.action === "create").length}
              </p>
            </div>
          </div>
        </Card3D>

        <Card3D className="glass-card p-6">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-xl bg-blue-500/20">
              <Edit2 className="h-6 w-6 text-blue-400" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Modifications</p>
              <p className="text-2xl font-bold">
                {history.filter((h) => h.action === "update").length}
              </p>
            </div>
          </div>
        </Card3D>

        <Card3D className="glass-card p-6">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-xl bg-red-500/20">
              <Trash2 className="h-6 w-6 text-red-400" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Suppressions</p>
              <p className="text-2xl font-bold">
                {history.filter((h) => h.action === "delete").length}
              </p>
            </div>
          </div>
        </Card3D>

        <Card3D className="glass-card p-6">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-xl bg-purple-500/20">
              <Eye className="h-6 w-6 text-purple-400" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Consultations</p>
              <p className="text-2xl font-bold">
                {history.filter((h) => h.action === "view").length}
              </p>
            </div>
          </div>
        </Card3D>
      </div>

      {/* Timeline de l'historique */}
      <Card className="glass-card">
        <div className="p-6 space-y-4">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Historique détaillé
          </h3>

          <AnimatePresence>
            {filteredHistory.length === 0 ? (
              <div className="text-center p-12 text-muted-foreground">
                Aucune action trouvée
              </div>
            ) : (
              <div className="space-y-3">
                {filteredHistory.map((entry, index) => (
                  <motion.div
                    key={entry.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <Card className="p-4 hover:bg-accent/50 transition-colors border-border/50">
                      <div className="flex items-start gap-4">
                        {/* Icône d'entité */}
                        <div className="mt-1">
                          <div className="p-2 rounded-lg bg-primary/10">
                            {getEntityIcon(entry.entity)}
                          </div>
                        </div>

                        {/* Contenu */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-4 mb-2">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                {getActionBadge(entry.action)}
                                <Badge variant="outline">
                                  {getEntityLabel(entry.entity)}
                                </Badge>
                              </div>
                              <h4 className="font-semibold mt-2">
                                {entry.entityName}
                              </h4>
                            </div>
                            <div className="text-right">
                              <p className="text-xs text-muted-foreground">
                                {formatDateFr(entry.timestamp)}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {formatDateTimeFr(entry.timestamp).split(' ')[1] || ''}
                              </p>
                            </div>
                          </div>

                          {entry.details && (
                            <p className="text-sm text-muted-foreground mb-2">
                              {entry.details}
                            </p>
                          )}

                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <User className="h-3 w-3" />
                            <span>Par: {entry.userName}</span>
                          </div>
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                ))}
              </div>
            )}
          </AnimatePresence>
        </div>
      </Card>
    </div>
  );
}
