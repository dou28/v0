import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Search, X, Car, Users, Building2, MapPin, Wrench, Calendar, ChevronRight,
  FileText, File, FileSpreadsheet, FileImage, User, Gauge, Euro, TrendingUp,
  History, CheckCircle2, Phone, Mail, Stethoscope, Shield, CreditCard, GraduationCap
} from "lucide-react";
import { Input } from "./ui/input";
import { Card } from "./ui/card";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Card3D } from "./Card3D";
import { supabase } from "../lib/supabase";
import { useData } from "../contexts/DataContext";
import { toast } from "sonner";
import * as searchService from "@/services/searchService";
import { formatDateFr, formatMontant } from "@/utils/formatters";

interface SearchResult {
  id: string;
  type: "vehicle" | "driver" | "company" | "trip" | "maintenance" | "document";
  title: string;
  subtitle: string;
  details: string[];
  metadata?: Record<string, string>;
  source?: string;
  documentType?: string;
  rawData?: any; // Données brutes pour affichage détaillé
}

const typeConfig = {
  vehicle: { icon: Car, label: "Véhicule", color: "from-blue-500 to-blue-600" },
  driver: { icon: Users, label: "Chauffeur", color: "from-green-500 to-green-600" },
  company: { icon: Building2, label: "Entreprise", color: "from-purple-500 to-purple-600" },
  trip: { icon: MapPin, label: "Trajet", color: "from-orange-500 to-orange-600" },
  maintenance: { icon: Wrench, label: "Maintenance", color: "from-red-500 to-red-600" },
  document: { icon: FileText, label: "Document", color: "from-indigo-500 to-indigo-600" },
};

const documentIcons: Record<string, any> = {
  pdf: FileText,
  word: File,
  excel: FileSpreadsheet,
  image: FileImage,
};

export function GlobalSearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedResult, setSelectedResult] = useState<SearchResult | null>(null);
  const [detailItem, setDetailItem] = useState<SearchResult | null>(null);
  const [editItem, setEditItem] = useState<SearchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const { organizationId, interventions } = useData();

  // États pour le déplacement et redimensionnement
  const [modalPosition, setModalPosition] = useState(() => {
    const saved = localStorage.getItem('globalSearchModalPosition');
    if (saved) return JSON.parse(saved);
    // Position centrée par défaut avec une taille plus grande
    const defaultWidth = Math.min(1000, window.innerWidth * 0.9);
    const defaultHeight = Math.min(700, window.innerHeight * 0.85);
    return {
      x: (window.innerWidth - defaultWidth) / 2,
      y: (window.innerHeight - defaultHeight) / 2
    };
  });
  const [modalSize, setModalSize] = useState(() => {
    const saved = localStorage.getItem('globalSearchModalSize');
    if (saved) return JSON.parse(saved);
    // Taille par défaut plus grande pour être lisible
    return {
      width: Math.min(1000, window.innerWidth * 0.9),
      height: Math.min(700, window.innerHeight * 0.85)
    };
  });
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [resizeStart, setResizeStart] = useState({ x: 0, y: 0, width: 0, height: 0 });

  // Helper functions for vehicle stats (liaison par id, plaque ou VIN)
  const getVehicleInterventions = (vehicle: { id: string; immatriculation?: string; vin?: string }) => {
    const id = vehicle.id;
    const immat = (vehicle.immatriculation ?? "").trim();
    const vin = (vehicle.vin ?? "").trim();
    return interventions.filter(
      (int) =>
        int.vehiculeId === id ||
        (immat && (int as { vehicle_immatriculation?: string }).vehicle_immatriculation === immat) ||
        (vin && (int as { vehicle_vin?: string }).vehicle_vin === vin)
    );
  };

  const getTotalDepenses = (vehicle: { id: string; immatriculation?: string; vin?: string }) => {
    return getVehicleInterventions(vehicle).reduce((sum, int) => sum + (Number(int.cout) || 0), 0);
  };

  const getDepensesThisMonth = (vehicle: { id: string; immatriculation?: string; vin?: string }) => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    const ints = getVehicleInterventions(vehicle);
    return ints
      .filter((int) => {
        const intDate = new Date((int as { date?: string; created_at?: string }).date ?? (int as { created_at?: string }).created_at ?? 0);
        return intDate.getMonth() === currentMonth && intDate.getFullYear() === currentYear;
      })
      .reduce((sum, int) => sum + (Number(int.cout) || 0), 0);
  };

  const getStatusColor = (statut: string) => {
    switch (statut) {
      case "En service":
      case "Disponible":
        return "bg-green-500/10 text-green-600 border-green-500/20";
      case "Maintenance":
        return "bg-orange-500/10 text-orange-600 border-orange-500/20";
      case "En route":
        return "bg-blue-500/10 text-blue-600 border-blue-500/20";
      case "En congé":
        return "bg-orange-500/10 text-orange-600 border-orange-500/20";
      case "Indisponible":
      case "Hors service":
        return "bg-red-500/10 text-red-600 border-red-500/20";
      default:
        return "bg-gray-500/10 text-gray-600 border-gray-500/20";
    }
  };

  useEffect(() => {
    const search = async () => {
      if (query.length < 2 || !organizationId) {
        setResults([]);
        setIsOpen(false);
        return;
      }

      setLoading(true);
      try {
        const results = await searchService.globalSearch(organizationId, query);
        setResults(results);
        setIsOpen(true);
      } catch (error) {
        // Erreur gérée silencieusement (pas de log pour éviter la pollution)
      } finally {
        setLoading(false);
      }
    };

    const debounce = setTimeout(search, 300);
    return () => clearTimeout(debounce);
  }, [query, organizationId]);

  const groupedResults = results.reduce((acc, result) => {
    if (!acc[result.type]) {
      acc[result.type] = [];
    }
    acc[result.type].push(result);
    return acc;
  }, {} as Record<string, SearchResult[]>);

  const handleClear = () => {
    setQuery("");
    setResults([]);
    setIsOpen(false);
    setSelectedResult(null);
    setDetailItem(null);
    setEditItem(null);
  };

  const handleSelectResult = (result: SearchResult) => {
    // Pour l'instant, on affiche juste les détails dans une modal
    setSelectedResult(result);
    setIsOpen(false); // Fermer les résultats de recherche
    setQuery(""); // Effacer la recherche
  };

  const handleCloseAll = () => {
    setQuery("");
    setResults([]);
    setIsOpen(false);
    setSelectedResult(null);
    setDetailItem(null);
    setEditItem(null);
  };

  // Fonctions de déplacement
  const handleMouseDownDrag = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('.modal-header')) {
      setIsDragging(true);
      setDragStart({ x: e.clientX - modalPosition.x, y: e.clientY - modalPosition.y });
      e.preventDefault();
    }
  };

  const handleMouseMoveDrag = (e: MouseEvent) => {
    if (isDragging) {
      const newX = e.clientX - dragStart.x;
      const newY = e.clientY - dragStart.y;
      setModalPosition({ x: newX, y: newY });
    }
  };

  const handleMouseUpDrag = () => {
    if (isDragging) {
      setIsDragging(false);
      localStorage.setItem('globalSearchModalPosition', JSON.stringify(modalPosition));
    }
  };

  // Fonctions de redimensionnement
  const handleMouseDownResize = (e: React.MouseEvent) => {
    setIsResizing(true);
    setResizeStart({
      x: e.clientX,
      y: e.clientY,
      width: modalSize.width,
      height: modalSize.height
    });
    e.preventDefault();
    e.stopPropagation();
  };

  const handleMouseMoveResize = (e: MouseEvent) => {
    if (isResizing) {
      const deltaX = e.clientX - resizeStart.x;
      const deltaY = e.clientY - resizeStart.y;
      const newWidth = Math.max(400, resizeStart.width + deltaX);
      const newHeight = Math.max(300, resizeStart.height + deltaY);
      setModalSize({ width: newWidth, height: newHeight });
    }
  };

  const handleMouseUpResize = () => {
    if (isResizing) {
      setIsResizing(false);
      localStorage.setItem('globalSearchModalSize', JSON.stringify(modalSize));
    }
  };

  // Effet pour écouter les mouvements de souris
  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMoveDrag);
      document.addEventListener('mouseup', handleMouseUpDrag);
      return () => {
        document.removeEventListener('mousemove', handleMouseMoveDrag);
        document.removeEventListener('mouseup', handleMouseUpDrag);
      };
    }
  }, [isDragging, dragStart, modalPosition]);

  useEffect(() => {
    if (isResizing) {
      document.addEventListener('mousemove', handleMouseMoveResize);
      document.addEventListener('mouseup', handleMouseUpResize);
      return () => {
        document.removeEventListener('mousemove', handleMouseMoveResize);
        document.removeEventListener('mouseup', handleMouseUpResize);
      };
    }
  }, [isResizing, resizeStart, modalSize]);

  return (
    <>
      <div className="relative w-full max-w-2xl">
        <motion.div
          initial={{ scale: 0.95 }}
          animate={{ scale: 1 }}
          className="relative"
        >
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground z-10" />
          <Input
            type="text"
            placeholder="Rechercher (immatriculation, chauffeur, client, document...)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-12 pr-12 h-12 shadow-3d-strong backdrop-blur-md bg-white/10 border border-white/20 focus:glow-effect-strong transition-all"
          />
          {query && (
            <motion.button
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={handleClear}
              className="absolute right-4 top-1/2 -translate-y-1/2 z-10"
            >
              <X className="h-5 w-5 text-muted-foreground hover:text-foreground transition-colors" />
            </motion.button>
          )}
        </motion.div>

        {/* Résultats de recherche */}
        <AnimatePresence>
          {isOpen && (results.length > 0 || loading) && (
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              className="absolute top-full mt-2 w-full z-50"
            >
              <Card className="max-h-[600px] overflow-y-auto shadow-3d-strong backdrop-blur-md bg-white/10 border border-white/20">
                <div className="p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-muted-foreground">
                      {loading ? "Recherche en cours..." : `${results.length} résultat${results.length > 1 ? "s" : ""} trouvé${results.length > 1 ? "s" : ""}`}
                    </p>
                    <Button variant="ghost" size="sm" onClick={handleClear}>
                      Fermer
                    </Button>
                  </div>

                  {!loading && Object.entries(groupedResults).map(([type, items]) => {
                    const config = typeConfig[type as keyof typeof typeConfig] || typeConfig.document;
                    return (
                      <div key={type} className="space-y-2">
                        <div className="flex items-center gap-2 px-2">
                          <div className={`p-2 rounded-lg bg-gradient-to-br ${config.color}`}>
                            <config.icon className="h-4 w-4 text-white" />
                          </div>
                          <h3 className="font-medium">{config.label}s</h3>
                          <Badge variant="secondary">{items.length}</Badge>
                        </div>

                        <div className="space-y-2">
                          {items.map((item) => (
                            <motion.div
                              key={item.id}
                              whileHover={{ scale: 1.01, x: 5 }}
                              className="cursor-pointer"
                              onClick={() => handleSelectResult(item)}
                            >
                              <Card className="p-3 hover:bg-accent transition-colors border">
                                <div className="flex items-start justify-between gap-3">
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                                      {item.type === "document" && item.documentType && (
                                        <div className={`p-1.5 rounded-md bg-gradient-to-br ${
                                          item.documentType === "pdf" ? "from-red-500 to-red-600" :
                                          item.documentType === "word" ? "from-blue-500 to-blue-600" :
                                          item.documentType === "excel" ? "from-green-500 to-green-600" :
                                          "from-purple-500 to-purple-600"
                                        }`}>
                                          {(() => {
                                            const DocIcon = documentIcons[item.documentType || 'pdf'] || FileText;
                                            return <DocIcon className="h-3 w-3 text-white" />;
                                          })()}
                                        </div>
                                      )}
                                      <p className="font-medium truncate">{item.title}</p>
                                      {item.metadata?.statut && (
                                        <Badge variant="outline" className="text-xs">
                                          {item.metadata.statut}
                                        </Badge>
                                      )}
                                    </div>
                                    <p className="text-sm text-muted-foreground mb-2">
                                      {item.subtitle}
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                      {item.details.slice(0, 2).map((detail, idx) => (
                                        <span
                                          key={idx}
                                          className="text-xs px-2 py-1 rounded-md bg-secondary text-secondary-foreground"
                                        >
                                          {detail}
                                        </span>
                                      ))}
                                    </div>
                                  </div>
                                  <ChevronRight className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                                </div>
                              </Card>
                            </motion.div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>
            </motion.div>
          )}

          {isOpen && results.length === 0 && query.length >= 2 && !loading && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="absolute top-full mt-2 w-full z-50"
            >
              <Card className="p-8 text-center shadow-3d-strong backdrop-blur-md bg-white/10 border border-white/20">
                <Search className="h-12 w-12 mx-auto mb-3 text-muted-foreground opacity-50" />
                <p className="text-muted-foreground">Aucun résultat pour "{query}"</p>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Détails du résultat sélectionné */}
      <AnimatePresence>
        {selectedResult && !detailItem && !editItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[9999] bg-background/90 backdrop-blur-md flex items-end justify-center pb-4"
            onClick={handleCloseAll}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl"
            >
              <Card className="shadow-2xl border-2 bg-card overflow-hidden max-h-[85vh] flex flex-col">
                <div className={`p-3 bg-gradient-to-br ${(typeConfig[selectedResult.type] || typeConfig.document).color} text-white`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 flex-1 min-w-0">
                      <div className="p-1.5 bg-white/20 rounded-lg backdrop-blur-sm shrink-0">
                        {(() => {
                          const Icon = (typeConfig[selectedResult.type] || typeConfig.document).icon;
                          return <Icon className="h-5 w-5" />;
                        })()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <Badge variant="secondary" className="mb-1 bg-white/90 text-gray-900 text-xs px-2 py-0">
                          {(typeConfig[selectedResult.type] || typeConfig.document).label}
                        </Badge>
                        <h2 className="text-base font-bold mb-0.5 break-words">{selectedResult.title}</h2>
                        <p className="text-xs text-white/90">{selectedResult.subtitle}</p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={handleCloseAll}
                      className="text-white hover:bg-white/20 shrink-0 h-7 w-7"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                <div className="p-4 space-y-3 overflow-y-auto flex-1">
                  {/* Photo du véhicule si c'est un véhicule */}
                  {selectedResult.type === 'vehicle' && selectedResult.rawData?.photo && (
                    <div className="w-full h-40 rounded-lg overflow-hidden bg-muted">
                      <img
                        src={selectedResult.rawData.photo}
                        alt={selectedResult.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}

                  {/* Informations du véhicule */}
                  {selectedResult.type === 'vehicle' && selectedResult.rawData && (
                    <div className="grid grid-cols-2 gap-2">
                      <div className="p-2 rounded-lg bg-muted/50 border">
                        <p className="text-[10px] text-muted-foreground mb-0.5">Statut</p>
                        <p className="text-xs font-semibold">{selectedResult.rawData.statut || 'N/A'}</p>
                      </div>
                      <div className="p-2 rounded-lg bg-muted/50 border">
                        <p className="text-[10px] text-muted-foreground mb-0.5">Type</p>
                        <p className="text-xs font-semibold">{selectedResult.rawData.type || 'N/A'}</p>
                      </div>
                      <div className="p-2 rounded-lg bg-muted/50 border">
                        <p className="text-[10px] text-muted-foreground mb-0.5">KM Actuel</p>
                        <p className="text-xs font-semibold">{selectedResult.rawData.kmActuel || 0} km</p>
                      </div>
                      <div className="p-2 rounded-lg bg-muted/50 border">
                        <p className="text-[10px] text-muted-foreground mb-0.5">Places</p>
                        <p className="text-xs font-semibold">{selectedResult.rawData.nombre_places || 'N/A'}</p>
                      </div>
                      {selectedResult.rawData.finition && (
                        <div className="p-2 rounded-lg bg-muted/50 border">
                          <p className="text-[10px] text-muted-foreground mb-0.5">Finition</p>
                          <p className="text-xs font-semibold">{selectedResult.rawData.finition}</p>
                        </div>
                      )}
                      {selectedResult.rawData.couleur && (
                        <div className="p-2 rounded-lg bg-muted/50 border">
                          <p className="text-[10px] text-muted-foreground mb-0.5">Couleur</p>
                          <p className="text-xs font-semibold">{selectedResult.rawData.couleur}</p>
                        </div>
                      )}
                      {selectedResult.rawData.controle_technique && (
                        <div className="col-span-2 p-2 rounded-lg bg-muted/50 border">
                          <p className="text-[10px] text-muted-foreground mb-0.5">Contrôle Technique</p>
                          <p className="text-xs font-semibold">{formatDateFr(selectedResult.rawData.controle_technique)}</p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Affichage par défaut pour les autres types */}
                  {selectedResult.type !== 'vehicle' && (
                    <>
                      <div>
                        <h3 className="text-xs font-semibold mb-2 flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5" />
                          Détails
                        </h3>
                        <div className="space-y-1.5">
                          {selectedResult.details.map((detail, idx) => (
                            <div
                              key={idx}
                              className="flex items-start gap-2 p-2 rounded-lg bg-muted/50 border"
                            >
                              <div className="w-1 h-1 rounded-full bg-primary mt-1.5 shrink-0" />
                              <p className="text-xs flex-1">{detail}</p>
                            </div>
                          ))}
                        </div>
                      </div>

                      {selectedResult.metadata && Object.keys(selectedResult.metadata).length > 0 && (
                        <div>
                          <h3 className="text-xs font-semibold mb-2">Informations complémentaires</h3>
                          <div className="grid grid-cols-2 gap-2">
                            {Object.entries(selectedResult.metadata).map(([key, value]) => (
                              <div key={key} className="p-2 rounded-lg bg-muted/50 border">
                                <p className="text-[10px] text-muted-foreground mb-0.5 capitalize font-medium">
                                  {key}
                                </p>
                                <p className="text-xs font-semibold">{value}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>

                <div className="p-3 border-t bg-muted/20">
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      className="flex-1 shadow-lg text-xs"
                      onClick={() => {
                        setDetailItem(selectedResult);
                        setSelectedResult(null);
                        setQuery("");
                      }}
                    >
                      Voir détails
                    </Button>
                    <Button
                      variant="default"
                      className="flex-1 shadow-lg text-xs"
                      onClick={() => {
                        setEditItem(selectedResult);
                        setSelectedResult(null);
                        setQuery("");
                      }}
                    >
                      Modifier
                    </Button>
                    <Button
                      variant="secondary"
                      className="flex-1 shadow-lg text-xs"
                      onClick={handleCloseAll}
                    >
                      Fermer
                    </Button>
                  </div>
                </div>
              </Card>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal de détails complet (lecture seule) */}
      <AnimatePresence>
        {detailItem && detailItem.type === 'vehicle' && detailItem.rawData && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-background/90 backdrop-blur-sm flex items-center justify-center"
            onClick={handleCloseAll}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              onClick={(e) => e.stopPropagation()}
              onMouseDown={handleMouseDownDrag}
              style={{
                position: 'absolute',
                left: `${modalPosition.x}px`,
                top: `${modalPosition.y}px`,
                width: `${modalSize.width}px`,
                height: `${modalSize.height}px`,
                cursor: isDragging ? 'grabbing' : 'default'
              }}
              className="overflow-hidden"
            >
              <Card3D intensity="high">
                <Card className="shadow-3d-strong border-2 overflow-hidden h-full flex flex-col bg-background">
                  {/* Photo Header */}
                  <div className="modal-header relative h-32 overflow-hidden bg-gradient-to-br from-blue-500 to-blue-600 cursor-grab active:cursor-grabbing flex-shrink-0">
                    {detailItem.rawData.photo ? (
                      <img
                        src={detailItem.rawData.photo}
                        alt={`${detailItem.rawData.marque} ${detailItem.rawData.modele}`}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Car className="h-16 w-16 text-white opacity-50" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                    <div className="absolute bottom-3 left-3 text-white">
                      <Badge className="mb-1 bg-white/20 backdrop-blur-sm border-0 text-xs">
                        {detailItem.rawData.immatriculation}
                      </Badge>
                      <h2 className="text-lg font-bold mb-0.5">
                        {detailItem.rawData.marque} {detailItem.rawData.modele}
                      </h2>
                      <p className="text-xs text-white/90">{detailItem.rawData.type}</p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={handleCloseAll}
                      className="absolute top-2 right-2 text-white hover:bg-white/20 h-8 w-8"
                    >
                      <X className="h-5 w-5" />
                    </Button>
                  </div>

                  {/* Content */}
                  <div className="p-4 space-y-4 overflow-y-auto flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="outline" className={getStatusColor(detailItem.rawData.statut)}>
                        {detailItem.rawData.statut}
                      </Badge>
                      {detailItem.rawData.isTaxi && (
                        <Badge className="bg-yellow-500 text-white">
                          🚕 Taxi
                        </Badge>
                      )}
                      {detailItem.rawData.isTpmr && (
                        <Badge className="bg-blue-500 text-white">
                          ♿ TPMR
                        </Badge>
                      )}
                    </div>

                    {/* Statistiques financières */}
                    <div className="grid grid-cols-3 gap-2">
                      <Card key="stat-total" className="p-2 bg-gradient-to-br from-blue-500/10 to-blue-600/10 border-blue-500/20">
                        <div className="flex items-center gap-1 mb-1">
                          <TrendingUp className="h-3 w-3 text-blue-600" />
                          <p className="text-[10px] text-muted-foreground">Dépenses totales</p>
                        </div>
                        <p className="text-sm font-bold">{formatMontant(getTotalDepenses(detailItem.rawData))} €</p>
                      </Card>
                      <Card key="stat-month" className="p-2 bg-gradient-to-br from-green-500/10 to-green-600/10 border-green-500/20">
                        <div className="flex items-center gap-1 mb-1">
                          <Euro className="h-3 w-3 text-green-600" />
                          <p className="text-[10px] text-muted-foreground">Ce mois</p>
                        </div>
                        <p className="text-sm font-bold">{formatMontant(getDepensesThisMonth(detailItem.rawData))} €</p>
                      </Card>
                      <Card key="stat-interventions" className="p-2 bg-gradient-to-br from-purple-500/10 to-purple-600/10 border-purple-500/20">
                        <div className="flex items-center gap-1 mb-1">
                          <History className="h-3 w-3 text-purple-600" />
                          <p className="text-[10px] text-muted-foreground">Interventions</p>
                        </div>
                        <p className="text-sm font-bold">{getVehicleInterventions(detailItem.rawData).length}</p>
                      </Card>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div key="chauffeur" className="p-2 rounded-lg bg-secondary/50">
                        <div className="flex items-center gap-1 text-muted-foreground mb-0.5">
                          <User className="h-3 w-3" />
                          <span className="text-[10px]">Chauffeur</span>
                        </div>
                        <p className="text-xs font-medium">{detailItem.rawData.chauffeur || "Non assigné"}</p>
                      </div>
                      <div key="kilometrage" className="p-2 rounded-lg bg-secondary/50">
                        <div className="flex items-center gap-1 text-muted-foreground mb-0.5">
                          <Gauge className="h-3 w-3" />
                          <span className="text-[10px]">Kilométrage</span>
                        </div>
                        <p className="text-xs font-medium">{detailItem.rawData.km}</p>
                      </div>
                      <div key="annee" className="p-2 rounded-lg bg-secondary/50">
                        <div className="flex items-center gap-1 text-muted-foreground mb-0.5">
                          <Calendar className="h-3 w-3" />
                          <span className="text-[10px]">Année</span>
                        </div>
                        <p className="text-xs font-medium">{detailItem.rawData.annee_mise_circulation || "Non renseigné"}</p>
                      </div>
                      <div key="controle-technique" className="p-2 rounded-lg bg-secondary/50">
                        <div className="flex items-center gap-1 text-muted-foreground mb-0.5">
                          <Wrench className="h-3 w-3" />
                          <span className="text-[10px]">Contrôle technique</span>
                        </div>
                        <p className="text-xs font-medium">{detailItem.rawData.controle_technique ? formatDateFr(detailItem.rawData.controle_technique) : "Non renseigné"}</p>
                      </div>
                      {detailItem.rawData.isTaxi && detailItem.rawData.date_vp && (
                        <div key="date-vp" className="p-2 rounded-lg bg-secondary/50">
                          <div className="flex items-center gap-1 text-muted-foreground mb-0.5">
                            <Calendar className="h-3 w-3" />
                            <span className="text-[10px]">Date VP</span>
                          </div>
                          <p className="text-xs font-medium">{detailItem.rawData.date_vp}</p>
                        </div>
                      )}
                      {detailItem.rawData.nombre_places && (
                        <div key="nombre-places" className="p-2 rounded-lg bg-secondary/50">
                          <div className="flex items-center gap-1 text-muted-foreground mb-0.5">
                            <CheckCircle2 className="h-3 w-3" />
                            <span className="text-[10px]">Places</span>
                          </div>
                          <p className="text-xs font-medium">{detailItem.rawData.nombre_places || "Non renseigné"}</p>
                        </div>
                      )}
                    </div>

                    {/* Section: Pneus et Huile moteur */}
                    {(detailItem.rawData.frontTireSize || detailItem.rawData.rearTireSize || detailItem.rawData.engineOilType || detailItem.rawData.engineOilCapacity) && (
                      <div className="space-y-2">
                        <h3 className="text-xs font-semibold flex items-center gap-1">
                          <Wrench className="h-3 w-3" />
                          Informations techniques
                        </h3>

                        <div className="grid grid-cols-2 gap-2">
                          {/* Pneus */}
                          {(detailItem.rawData.frontTireSize || detailItem.rawData.rearTireSize) && (
                            <div key="pneus-info" className="col-span-2 p-2 rounded-lg bg-gradient-to-br from-blue-500/10 to-blue-600/10 border border-blue-500/20">
                              <div className="flex items-center gap-1 mb-1">
                                <Gauge className="h-3 w-3 text-blue-600" />
                                <span className="text-[10px] font-medium">Pneus</span>
                              </div>
                              <div className="grid grid-cols-2 gap-2">
                                {detailItem.rawData.frontTireSize && (
                                  <div key="tire-front">
                                    <p className="text-[9px] text-muted-foreground">Avant</p>
                                    <p className="font-mono text-[10px]">{detailItem.rawData.frontTireSize}</p>
                                  </div>
                                )}
                                {detailItem.rawData.rearTireSize && (
                                  <div key="tire-rear">
                                    <p className="text-[9px] text-muted-foreground">Arrière</p>
                                    <p className="font-mono text-[10px]">{detailItem.rawData.rearTireSize}</p>
                                  </div>
                                )}
                              </div>
                            </div>
                          )}

                          {/* Huile moteur */}
                          {(detailItem.rawData.engineOilType || detailItem.rawData.engineOilCapacity) && (
                            <div key="huile-info" className="col-span-2 p-2 rounded-lg bg-gradient-to-br from-amber-500/10 to-amber-600/10 border border-amber-500/20">
                              <div className="flex items-center gap-1 mb-1">
                                <Wrench className="h-3 w-3 text-amber-600" />
                                <span className="text-[10px] font-medium">Huile moteur</span>
                              </div>
                              <div className="grid grid-cols-2 gap-2">
                                {detailItem.rawData.engineOilType && (
                                  <div key="oil-type">
                                    <p className="text-[9px] text-muted-foreground">Type</p>
                                    <p className="font-mono text-[10px]">{detailItem.rawData.engineOilType}</p>
                                  </div>
                                )}
                                {detailItem.rawData.engineOilCapacity && (
                                  <div key="oil-capacity">
                                    <p className="text-[9px] text-muted-foreground">Capacité</p>
                                    <p className="font-mono text-[10px]">{detailItem.rawData.engineOilCapacity}</p>
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                  {/* Handle de redimensionnement */}
                  <div
                    onMouseDown={handleMouseDownResize}
                    className="absolute bottom-0 right-0 w-4 h-4 cursor-se-resize bg-primary/20 hover:bg-primary/40 transition-colors"
                    style={{
                      clipPath: 'polygon(100% 0, 100% 100%, 0 100%)',
                      borderBottomRightRadius: '0.5rem'
                    }}
                  />
                </Card>
              </Card3D>
            </motion.div>
          </motion.div>
        )}

        {detailItem && detailItem.type === 'driver' && detailItem.rawData && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-background/90 backdrop-blur-sm flex items-center justify-center"
            onClick={handleCloseAll}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              onClick={(e) => e.stopPropagation()}
              onMouseDown={handleMouseDownDrag}
              style={{
                position: 'absolute',
                left: `${modalPosition.x}px`,
                top: `${modalPosition.y}px`,
                width: `${modalSize.width}px`,
                height: `${modalSize.height}px`,
                cursor: isDragging ? 'grabbing' : 'default'
              }}
              className="overflow-hidden"
            >
              <Card3D intensity="high">
                <Card className="shadow-3d-strong border-2 overflow-hidden h-full flex flex-col bg-background">
                  {/* Header */}
                  <div className="modal-header p-3 bg-gradient-to-br from-green-500 to-green-600 text-white cursor-grab active:cursor-grabbing flex-shrink-0">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                          <User className="h-4 w-4" />
                        </div>
                        <div>
                          <h2 className="text-base font-bold mb-0.5">{detailItem.rawData.prenom} {detailItem.rawData.nom}</h2>
                          <p className="text-xs text-white/90">
                            Depuis le {detailItem.rawData.dateEntree ? formatDateFr(detailItem.rawData.dateEntree) : "N/A"}
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={handleCloseAll}
                        className="text-white hover:bg-white/20 h-7 w-7"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Content */}
                  <div className="p-4 space-y-3 overflow-y-auto flex-1">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className={getStatusColor(detailItem.rawData.statut)}>
                        {detailItem.rawData.statut}
                      </Badge>
                      {detailItem.rawData.isTaxi && (
                        <Badge className="bg-yellow-500/10 text-yellow-600 border-yellow-500/20">
                          🚕 Chauffeur de taxi
                        </Badge>
                      )}
                    </div>

                    {/* Informations générales */}
                    <div className="grid grid-cols-2 gap-2">
                      <Card className="p-2 bg-secondary/50">
                        <div className="flex items-center gap-1 mb-0.5">
                          <Phone className="h-3 w-3 text-muted-foreground" />
                          <span className="text-[10px] text-muted-foreground">Téléphone</span>
                        </div>
                        <p className="text-xs font-medium">{detailItem.rawData.tel}</p>
                      </Card>
                      <Card className="p-2 bg-secondary/50">
                        <div className="flex items-center gap-1 mb-0.5">
                          <Mail className="h-3 w-3 text-muted-foreground" />
                          <span className="text-[10px] text-muted-foreground">Email</span>
                        </div>
                        <p className="text-xs font-medium truncate">{detailItem.rawData.email}</p>
                      </Card>
                      <Card className="p-2 bg-secondary/50">
                        <div className="flex items-center gap-1 mb-0.5">
                          <FileText className="h-3 w-3 text-muted-foreground" />
                          <span className="text-[10px] text-muted-foreground">Véhicule</span>
                        </div>
                        <p className="text-xs font-medium">{detailItem.rawData.vehicule || "Non assigné"}</p>
                      </Card>
                      <Card className="p-2 bg-secondary/50">
                        <div className="flex items-center gap-1 mb-0.5">
                          <Calendar className="h-3 w-3 text-muted-foreground" />
                          <span className="text-[10px] text-muted-foreground">Date d'entrée</span>
                        </div>
                        <p className="text-xs font-medium">
                          {detailItem.rawData.dateEntree ? formatDateFr(detailItem.rawData.dateEntree) : "Non renseignée"}
                        </p>
                      </Card>
                    </div>

                    {/* Visites médicales et techniques */}
                    <div>
                      <h3 className="text-xs font-semibold mb-2 flex items-center gap-1">
                        <Stethoscope className="h-3 w-3" />
                        Visites obligatoires
                      </h3>
                      <div className="grid grid-cols-2 gap-2">
                        <Card className="p-2 bg-blue-500/10 border-blue-500/20">
                          <div className="flex items-center gap-1 mb-1">
                            <Stethoscope className="h-3 w-3 text-blue-600" />
                            <span className="text-[10px] text-muted-foreground">Visite médicale</span>
                          </div>
                          <p className="text-xs font-medium">
                            {detailItem.rawData.visite_medicale
                              ? formatDateFr(detailItem.rawData.visite_medicale)
                              : "Non renseignée"}
                          </p>
                        </Card>
                        <Card className="p-2 bg-purple-500/10 border-purple-500/20">
                          <div className="flex items-center gap-1 mb-1">
                            <Shield className="h-3 w-3 text-purple-600" />
                            <span className="text-[10px] text-muted-foreground">Visite SISTEL</span>
                          </div>
                          <p className="text-xs font-medium">
                            {detailItem.rawData.visite_sistel
                              ? formatDateFr(detailItem.rawData.visite_sistel)
                              : "Non renseignée"}
                          </p>
                        </Card>
                      </div>
                    </div>

                    {/* Informations taxi */}
                    {detailItem.rawData.isTaxi && (
                      <div>
                        <h3 className="text-xs font-semibold mb-2 flex items-center gap-1">
                          <CreditCard className="h-3 w-3" />
                          Informations taxi
                        </h3>
                        <div className="space-y-2">
                          <Card className="p-2 bg-yellow-500/10 border-yellow-500/20">
                            <div className="flex items-center gap-1 mb-1">
                              <GraduationCap className="h-3 w-3 text-yellow-600" />
                              <span className="text-[10px] text-muted-foreground">FCO</span>
                            </div>
                            <p className="text-xs font-medium">
                              {detailItem.rawData.fco_date
                                ? `Valide jusqu'au ${formatDateFr(detailItem.rawData.fco_date)}`
                                : "Non renseignée"}
                            </p>
                          </Card>
                          <Card className="p-2 bg-green-500/10 border-green-500/20">
                            <div className="flex items-center gap-1 mb-1">
                              <CreditCard className="h-3 w-3 text-green-600" />
                              <span className="text-[10px] text-muted-foreground">Carte pro</span>
                            </div>
                            <p className="text-xs font-medium mb-0.5">
                              {detailItem.rawData.carte_pro_numero || "Non renseignée"}
                            </p>
                            <p className="text-[10px] text-muted-foreground">
                              {detailItem.rawData.carte_pro_validite
                                ? `Valide jusqu'au ${formatDateFr(detailItem.rawData.carte_pro_validite)}`
                                : ""}
                            </p>
                          </Card>
                        </div>
                      </div>
                    )}

                    {/* Champs personnalisés */}
                    {detailItem.rawData.custom_fields && detailItem.rawData.custom_fields.length > 0 && (
                      <div className="border-t pt-2">
                        <h3 className="text-xs font-semibold mb-2">📝 Champs personnalisés</h3>
                        <div className="grid grid-cols-2 gap-2">
                          {detailItem.rawData.custom_fields.map((field: any) => (
                            <Card key={field.id} className="p-2 bg-secondary/50">
                              <p className="text-[10px] text-muted-foreground mb-0.5">{field.label}</p>
                              <p className="font-mono text-xs">{field.value}</p>
                            </Card>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  {/* Handle de redimensionnement */}
                  <div
                    onMouseDown={handleMouseDownResize}
                    className="absolute bottom-0 right-0 w-4 h-4 cursor-se-resize bg-primary/20 hover:bg-primary/40 transition-colors"
                    style={{
                      clipPath: 'polygon(100% 0, 100% 100%, 0 100%)',
                      borderBottomRightRadius: '0.5rem'
                    }}
                  />
                </Card>
              </Card3D>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal d'édition */}
      <AnimatePresence>
        {editItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[10000] bg-background/95 backdrop-blur-md flex items-center justify-center p-4"
            onClick={handleCloseAll}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md"
            >
              <Card className="shadow-2xl border-2 bg-card overflow-hidden">
                <div className={`p-6 bg-gradient-to-br ${(typeConfig[editItem.type] || typeConfig.document).color} text-white text-center`}>
                  <div className="flex items-center justify-center mb-2">
                    {(() => {
                      const Icon = (typeConfig[editItem.type] || typeConfig.document).icon;
                      return <Icon className="h-12 w-12" />;
                    })()}
                  </div>
                  <h2 className="text-xl font-bold mb-2">Modifier {editItem.title}</h2>
                  <p className="text-sm text-white/90">{editItem.subtitle}</p>
                </div>
                <div className="p-6 text-center space-y-4">
                  <p className="text-muted-foreground">
                    Pour modifier cet élément, rendez-vous dans la section correspondante :
                  </p>
                  <div className="p-4 bg-muted/50 rounded-lg">
                    <p className="font-medium text-lg">
                      {editItem.type === 'vehicle' && '🚗 Véhicules'}
                      {editItem.type === 'driver' && '👤 Chauffeurs'}
                      {editItem.type === 'company' && '🏢 Clients'}
                      {editItem.type === 'document' && '📄 Documents'}
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Utilisez le menu de navigation pour accéder à la section et modifier les détails complets
                    </p>
                  </div>
                  <Button
                    onClick={handleCloseAll}
                    className="w-full shadow-3d-strong"
                  >
                    Compris
                  </Button>
                </div>
              </Card>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}