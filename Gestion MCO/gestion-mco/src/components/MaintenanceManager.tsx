import { useState, useEffect } from "react";
import { supabase } from "@/utils/supabase/client";
import { motion } from "motion/react";
import { Card } from "./ui/card";
import { Card3D } from "./Card3D";
import { Wrench, AlertTriangle, CheckCircle, Calendar, Plus, Loader2, Upload, X } from "lucide-react";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { toast } from "sonner";
import { useData } from "../contexts/DataContext";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "./ui/dialog";
import { Label } from "./ui/label";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { formatDateFr } from "@/utils/formatters";

// Fonction utilitaire pour capitaliser les mots
const capitalizeWords = (str: string): string => {
  if (!str) return str;
  return str.split(' ').map(word =>
    word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
  ).join(' ');
};

export function MaintenanceManager() {
  const { interventions, refreshInterventions, organizationId } = useData();
  const [loading, setLoading] = useState(false);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [prestations, setPrestations] = useState<any[]>([]);
  const [selectedPrestations, setSelectedPrestations] = useState<any[]>([]);
  const [showDialog, setShowDialog] = useState(false);
  const [formData, setFormData] = useState<any>({
    clientId: "",
    vehiculeId: "",
    type: "",
    date: "",
    kilometrage: 0,
    description: "",
    lieu: "",
    pieces: "",
    cout: 0,
    factures: []
  });
  const [uploadingFiles, setUploadingFiles] = useState(false);
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const maintenancesPerPage = 10;

  // Charger les véhicules, clients et prestations
  useEffect(() => {
    const fetchData = async () => {
      if (!organizationId) return;
      
      // Véhicules
      const { data: vehiclesData, error: vehiclesError } = await supabase
        .from('vehicles')
        .select('id, immatriculation, marque, modele, client_id, organization_id')
        .eq('organization_id', organizationId);
      
      if (vehiclesError) {
        console.error('Erreur chargement véhicules:', vehiclesError);
      } else {
        console.log('Véhicules chargés pour maintenance:', vehiclesData?.length);
        if (vehiclesData) setVehicles(vehiclesData);
      }

      // Clients
      const { data: clientsData, error: clientsError } = await supabase
        .from('clients')
        .select('id, nom, prenom, nom_entreprise, taux_tva, appliquer_tva, actif')
        .eq('organization_id', organizationId)
        .eq('actif', true);
      
      if (clientsError) {
        console.error('Erreur chargement clients:', clientsError);
      } else {
        console.log('Clients chargés:', clientsData?.length);
        if (clientsData) setClients(clientsData);
      }

      // Prestations
      const { data: prestationsData, error: prestationsError } = await supabase
        .from('prestations')
        .select('id, nom, categorie, prix_ht, prix_ttc, tva_taux, duree_estimee, actif')
        .eq('organization_id', organizationId)
        .eq('actif', true)
        .order('categorie', { ascending: true })
        .order('nom', { ascending: true });
      
      if (prestationsError) {
        console.error('Erreur chargement prestations:', prestationsError);
      } else {
        console.log('Prestations chargées:', prestationsData?.length);
        if (prestationsData) setPrestations(prestationsData);
      }
    };
    fetchData();
  }, [organizationId]);

  // Calcul automatique HT/TTC
  const calculateTotals = () => {
    const totalHT = selectedPrestations.reduce((sum, p) => sum + p.prix_ht, 0);
    const client = clients.find(c => c.id === formData.clientId);
    
    if (!client || !client.appliquer_tva) {
      // Pas de TVA
      return { totalHT, totalTTC: totalHT, tva: 0 };
    }
    
    const tva = totalHT * (client.taux_tva / 100);
    const totalTTC = totalHT + tva;
    
    return { totalHT, totalTTC, tva };
  };

  // Ajouter une prestation
  const handleAddPrestation = (prestationId: string) => {
    const prestation = prestations.find(p => p.id === prestationId);
    if (prestation && !selectedPrestations.find(p => p.id === prestationId)) {
      setSelectedPrestations([...selectedPrestations, prestation]);
    }
  };

  // Retirer une prestation
  const handleRemovePrestation = (prestationId: string) => {
    setSelectedPrestations(selectedPrestations.filter(p => p.id !== prestationId));
  };

  // Filtrer les véhicules par client
  const filteredVehicles = formData.clientId
    ? vehicles.filter(v => v.client_id === formData.clientId)
    : vehicles;

  const getStatusColor = (status: string) => {
    switch (status) {
      case "urgent": return "bg-red-500/10 text-red-600 border-red-500/20";
      case "in_progress": return "bg-blue-500/10 text-blue-600 border-blue-500/20";
      case "scheduled": return "bg-orange-500/10 text-orange-600 border-orange-500/20";
      case "completed": return "bg-green-500/10 text-green-600 border-green-500/20";
      default: return "bg-gray-500/10 text-gray-600";
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "urgent": return "Urgent";
      case "in_progress": return "En cours";
      case "scheduled": return "Planifié";
      case "completed": return "Terminé";
      default: return status || "Inconnu";
    }
  };

  // Convertir les interventions en format maintenance
  const maintenances = interventions.map(i => {
    const vehicle = vehicles.find(v => v.id === i.vehiculeId);
    return {
      id: i.id,
      vehicle: vehicle ? vehicle.immatriculation : "Véhicule inconnu",
      type: i.type,
      date: i.date,
      status: i.status || "scheduled",
      priority: i.priority || "medium",
      description: i.description
    };
  });

  // Pagination logic
  const totalPages = Math.ceil(maintenances.length / maintenancesPerPage);
  const startIndex = (currentPage - 1) * maintenancesPerPage;
  const endIndex = startIndex + maintenancesPerPage;
  const paginatedMaintenances = maintenances.slice(startIndex, endIndex);

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case "urgent": return <AlertTriangle className="h-5 w-5 text-red-600" />;
      case "high": return <AlertTriangle className="h-5 w-5 text-orange-600" />;
      default: return <Wrench className="h-5 w-5 text-blue-600" />;
    }
  };

  const stats = [
    { label: "Total Interventions", value: maintenances.length.toString(), color: "from-blue-500 to-blue-600" },
    { label: "Coût Total", value: interventions.reduce((acc, i) => acc + (i.cout || 0), 0) + " €", color: "from-purple-500 to-purple-600" },
  ];

  // Fonction pour uploader les factures
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploadingFiles(true);
    try {
      const uploadedFactures = [];

      for (const file of Array.from(files)) {
        const fileExt = file.name.split('.').pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
        const filePath = `factures/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('documents')
          .upload(filePath, file);

        if (uploadError) {
          toast.error(`Erreur upload ${file.name}: ${uploadError.message}`);
          continue;
        }

        // Obtenir l'URL signée
        const { data: urlData } = await supabase.storage
          .from('documents')
          .createSignedUrl(filePath, 60 * 60 * 24 * 365); // 1 an

        if (urlData?.signedUrl) {
          uploadedFactures.push({
            name: file.name,
            path: filePath,
            url: urlData.signedUrl
          });
        }
      }

      setFormData({
        ...formData,
        factures: [...(formData.factures || []), ...uploadedFactures]
      });
      toast.success(`${uploadedFactures.length} facture(s) uploadée(s)`);
    } catch (error: any) {
      toast.error("Erreur lors de l'upload: " + error.message);
    } finally {
      setUploadingFiles(false);
    }
  };

  // Fonction pour supprimer une facture
  const removeFacture = (index: number) => {
    const newFactures = [...formData.factures];
    newFactures.splice(index, 1);
    setFormData({ ...formData, factures: newFactures });
  };

  // Fonction pour sauvegarder l'intervention
  const handleSaveIntervention = async () => {
    if (!formData.clientId || !formData.vehiculeId || !formData.type || !formData.date) {
      toast.error("Veuillez remplir les champs obligatoires (Client, Véhicule, Type, Date)");
      return;
    }

    setLoading(true);
    try {
      // Récupérer l'organization_id depuis localStorage
      const selectedOrgData = localStorage.getItem('selectedOrg');
      const organizationId = selectedOrgData ? JSON.parse(selectedOrgData).id : null;

      if (!organizationId) {
        throw new Error("Organization ID manquant");
      }

      // Calcul du coût total (prestations + coût manuel)
      const { totalHT, totalTTC } = calculateTotals();
      const coutTotal = totalTTC + (formData.cout || 0);

      // Préparer la description des prestations
      const prestationsDescription = selectedPrestations.length > 0
        ? `Prestations:\n${selectedPrestations.map(p => `- ${p.nom} (${p.prix_ht}€ HT)`).join('\n')}\n\n`
        : '';

      // Normaliser le type d'intervention (en minuscules pour respecter la contrainte CHECK)
      const normalizeType = (type: string): string => {
        const normalized = type.toLowerCase().trim();
        const typeMap: Record<string, string> = {
          'vidange': 'vidange',
          'révision': 'revision',
          'revision': 'revision',
          'controle technique': 'controle_technique',
          'contrôle technique': 'controle_technique',
          'réparation': 'reparation',
          'reparation': 'reparation',
          'entretien': 'entretien',
          'mecanique': 'mecanique',
          'mécanique': 'mecanique',
          'carrosserie': 'carrosserie',
          'maintenance': 'mecanique',
          'autre': 'autre'
        };
        return typeMap[normalized] || normalized || 'autre';
      };

      const { error } = await supabase.from('interventions').insert({
        organization_id: organizationId,
        client_id: formData.clientId,
        vehicule_id: formData.vehiculeId,
        vehiculeId: formData.vehiculeId, // Compatibilité
        type: normalizeType(formData.type),
        date: formData.date,
        kilometrage: formData.kilometrage || 0,
        description: prestationsDescription + (formData.description || ''),
        lieu: formData.lieu,
        pieces: formData.pieces,
        cout: coutTotal,
        cout_total: coutTotal,
        factures: formData.factures,
        status: 'scheduled',
        priority: 'medium',
        // Stocker les prestations en JSON
        prestations_json: JSON.stringify(selectedPrestations.map(p => ({
          id: p.id,
          nom: p.nom,
          prix_ht: p.prix_ht,
          prix_ttc: p.prix_ttc
        })))
      });

      if (error) throw error;

      toast.success("Ordre de Réparation créé avec succès !");
      setShowDialog(false);
      setFormData({
        clientId: "",
        vehiculeId: "",
        type: "",
        date: "",
        kilometrage: 0,
        description: "",
        lieu: "",
        pieces: "",
        cout: 0,
        factures: []
      });
      setSelectedPrestations([]);
      if (refreshInterventions) refreshInterventions();
    } catch (error: any) {
      console.error("Erreur sauvegarde intervention:", error);
      toast.error("Erreur: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 w-full">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl tracking-tight">Maintenance</h2>
          <p className="text-muted-foreground">Gérez les maintenances de votre flotte</p>
        </div>
        <Button className="shadow-3d-strong" onClick={() => setShowDialog(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Ajouter
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {stats.map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <Card3D>
              <Card className="p-6 shadow-3d-strong border-2 glass-morphism">
                <p className="text-sm text-muted-foreground mb-2">{stat.label}</p>
                <p className="text-3xl tracking-tight">{stat.value}</p>
              </Card>
            </Card3D>
          </motion.div>
        ))}
      </div>

      {/* Liste */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
        <Card3D>
          <Card className="p-6 shadow-3d-strong border-2 glass-morphism">
            <h3 className="text-xl mb-4">Historique des maintenances</h3>
            <div className="space-y-3">
              {maintenances.length > 0 ? paginatedMaintenances.map((maintenance, index) => (
                <motion.div
                  key={maintenance.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Card className="p-4 hover:shadow-3d-strong transition-all">
                    <div className="flex items-start gap-4">
                      <div className="p-3 rounded-xl bg-gradient-to-br from-purple-500 to-pink-600">
                        {getPriorityIcon(maintenance.priority)}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <h4 className="font-medium">{maintenance.type}</h4>
                            <p className="text-sm text-muted-foreground mt-1">{maintenance.description}</p>
                          </div>
                          <Badge className={getStatusColor(maintenance.status)}>
                            {getStatusLabel(maintenance.status)}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground mt-3">
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {formatDateFr(maintenance.date)}
                          </div>
                          <div className="flex items-center gap-1">
                            <Wrench className="h-3 w-3" />
                            {maintenance.vehicle}
                          </div>
                        </div>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              )) : (
                <p className="text-center text-muted-foreground py-8">Aucune maintenance enregistrée.</p>
              )}
            </div>
            
            {/* Pagination Controls */}
            {maintenances.length > maintenancesPerPage && (
              <div className="flex items-center justify-between mt-6 pt-4 border-t">
                <div className="text-sm text-muted-foreground">
                  Affichage de {startIndex + 1} à {Math.min(endIndex, maintenances.length)} sur {maintenances.length} maintenance{maintenances.length > 1 ? 's' : ''}
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                    disabled={currentPage === 1}
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Précédent
                  </Button>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      let pageNum;
                      if (totalPages <= 5) {
                        pageNum = i + 1;
                      } else if (currentPage <= 3) {
                        pageNum = i + 1;
                      } else if (currentPage >= totalPages - 2) {
                        pageNum = totalPages - 4 + i;
                      } else {
                        pageNum = currentPage - 2 + i;
                      }
                      return (
                        <Button
                          key={pageNum}
                          variant={currentPage === pageNum ? "default" : "outline"}
                          size="sm"
                          onClick={() => setCurrentPage(pageNum)}
                          className="min-w-[40px]"
                        >
                          {pageNum}
                        </Button>
                      );
                    })}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                    disabled={currentPage === totalPages}
                  >
                    Suivant
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </Card3D>
      </motion.div>

      {/* Dialog Ajout/Modification Intervention */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="glass-morphism border-2 shadow-3d-strong max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Ajouter une intervention</DialogTitle>
            <DialogDescription>
              Renseignez les informations de l'intervention
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Client */}
            <div className="space-y-2">
              <Label htmlFor="client" className="text-purple-300">Client *</Label>
              <select
                id="client"
                value={formData.clientId}
                onChange={(e) => {
                  setFormData({ ...formData, clientId: e.target.value, vehiculeId: "" });
                }}
                className="w-full h-12 px-4 py-2 text-base rounded-lg border-2 border-purple-400 bg-gradient-to-r from-slate-800 to-slate-900 text-white hover:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-600 transition-all shadow-lg font-medium"
                style={{
                  color: 'white',
                  backgroundColor: '#1e293b'
                }}
              >
                <option value="" style={{ backgroundColor: '#1e293b', color: 'white' }}>👤 Sélectionnez un client</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id} style={{ backgroundColor: '#1e293b', color: 'white' }}>
                    {c.type === 'professionnel' && c.nom_entreprise 
                      ? `🏢 ${c.nom_entreprise}`
                      : `👤 ${c.nom} ${c.prenom || ""}`.trim()}
                  </option>
                ))}
              </select>
            </div>

            {/* Véhicule (filtré par client) */}
            <div className="space-y-2">
              <Label htmlFor="vehicule">Véhicule *</Label>
              <select
                id="vehicule"
                value={formData.vehiculeId}
                onChange={(e) => setFormData({ ...formData, vehiculeId: e.target.value })}
                disabled={!formData.clientId}
                className="w-full h-12 px-4 py-2 text-base rounded-lg border-2 border-blue-400 bg-gradient-to-r from-slate-800 to-slate-900 text-white hover:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-600 transition-all shadow-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                style={{
                  color: 'white',
                  backgroundColor: '#1e293b'
                }}
              >
                <option value="" style={{ backgroundColor: '#1e293b', color: 'white' }}>
                  {formData.clientId ? '🚗 Sélectionnez un véhicule' : '⚠️ Sélectionnez d\'abord un client'}
                </option>
                {filteredVehicles.map((v) => (
                  <option key={v.id} value={v.id} style={{ backgroundColor: '#1e293b', color: 'white' }}>
                    {v.immatriculation} - {v.marque} {v.modele}
                  </option>
                ))}
              </select>
              {formData.clientId && filteredVehicles.length === 0 && (
                <p className="text-xs text-orange-400 mt-1">⚠️ Aucun véhicule lié à ce client</p>
              )}
            </div>

            {/* Type et Date */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="type">Type *</Label>
                <select
                  id="type"
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                  className="w-full h-12 px-4 py-2 text-base rounded-lg border-2 border-purple-400 bg-gradient-to-r from-slate-800 to-slate-900 text-white hover:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-600 transition-all shadow-lg font-medium"
                  style={{
                    color: 'white',
                    backgroundColor: '#1e293b'
                  }}
                >
                  <option value="" style={{ backgroundColor: '#1e293b', color: 'white' }}>🔧 Sélectionnez le type</option>
                  <option value="Révision" style={{ backgroundColor: '#1e293b', color: 'white' }}>🔍 Révision</option>
                  <option value="Vidange" style={{ backgroundColor: '#1e293b', color: 'white' }}>🛢️ Vidange</option>
                  <option value="Freins" style={{ backgroundColor: '#1e293b', color: 'white' }}>🛑 Freins</option>
                  <option value="Pneus" style={{ backgroundColor: '#1e293b', color: 'white' }}>🛞 Pneus</option>
                  <option value="Distribution" style={{ backgroundColor: '#1e293b', color: 'white' }}>⚙️ Distribution</option>
                  <option value="Courroie" style={{ backgroundColor: '#1e293b', color: 'white' }}>🔗 Courroie</option>
                  <option value="Climatisation" style={{ backgroundColor: '#1e293b', color: 'white' }}>❄️ Climatisation</option>
                  <option value="Contrôle technique" style={{ backgroundColor: '#1e293b', color: 'white' }}>✅ Contrôle technique</option>
                  <option value="Batterie" style={{ backgroundColor: '#1e293b', color: 'white' }}>🔋 Batterie</option>
                  <option value="Amortisseurs" style={{ backgroundColor: '#1e293b', color: 'white' }}>⬇️ Amortisseurs</option>
                  <option value="Échappement" style={{ backgroundColor: '#1e293b', color: 'white' }}>💨 Échappement</option>
                  <option value="Autre" style={{ backgroundColor: '#1e293b', color: 'white' }}>📝 Autre</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="date">Date *</Label>
                <Input
                  id="date"
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                />
              </div>
            </div>

            {/* Kilométrage */}
            <div className="space-y-2">
              <Label htmlFor="kilometrage">Kilométrage</Label>
              <Input
                id="kilometrage"
                type="number"
                placeholder="150000"
                value={formData.kilometrage}
                onChange={(e) => setFormData({ ...formData, kilometrage: parseInt(e.target.value) || 0 })}
                className="shadow-3d-strong"
              />
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder="Détails de l'intervention..."
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: capitalizeWords(e.target.value) })}
                rows={3}
              />
            </div>

            {/* Liste rapide lieux */}
            <div className="space-y-2">
              <Label htmlFor="lieu-rapide">Sélection rapide du lieu</Label>
              <select
                id="lieu-rapide"
                onChange={(e) => {
                  if (e.target.value) {
                    setFormData({ ...formData, lieu: e.target.value });
                  }
                }}
                className="w-full h-12 px-4 py-2 text-base rounded-lg border-2 border-green-400 bg-gradient-to-r from-slate-800 to-slate-900 text-white hover:border-green-500 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-600 transition-all shadow-lg font-medium"
                style={{
                  color: 'white',
                  backgroundColor: '#1e293b'
                }}
              >
                <option value="" style={{ backgroundColor: '#1e293b', color: 'white' }}>📍 Sélection rapide</option>
                <option value="AJM Performances" style={{ backgroundColor: '#1e293b', color: 'white' }}>AJM Performances</option>
                <option value="CAGÉ MÉCANIQUE" style={{ backgroundColor: '#1e293b', color: 'white' }}>CAGÉ MÉCANIQUE</option>
                <option value="SKODA" style={{ backgroundColor: '#1e293b', color: 'white' }}>SKODA</option>
                <option value="VOLKSWAGEN" style={{ backgroundColor: '#1e293b', color: 'white' }}>VOLKSWAGEN</option>
                <option value="FORD CHERON" style={{ backgroundColor: '#1e293b', color: 'white' }}>FORD CHERON</option>
                <option value="PNEU MALIN" style={{ backgroundColor: '#1e293b', color: 'white' }}>PNEU MALIN</option>
                <option value="JUPITER PNEU" style={{ backgroundColor: '#1e293b', color: 'white' }}>JUPITER PNEU</option>
              </select>
            </div>

            {/* Lieu (saisie libre) */}
            <div className="space-y-2">
              <Label htmlFor="lieu">Lieu</Label>
              <Input
                id="lieu"
                placeholder="Garage, atelier..."
                value={formData.lieu}
                onChange={(e) => setFormData({ ...formData, lieu: capitalizeWords(e.target.value) })}
              />
            </div>

            {/* Pièces changées */}
            <div className="space-y-2">
              <Label htmlFor="pieces">Pièces changées</Label>
              <Textarea
                id="pieces"
                placeholder="Liste des pièces..."
                value={formData.pieces}
                onChange={(e) => setFormData({ ...formData, pieces: capitalizeWords(e.target.value) })}
                rows={2}
              />
            </div>

            {/* Prestations */}
            <div className="space-y-3 p-4 rounded-lg border-2 border-purple-400/30 bg-purple-500/5">
              <Label className="text-purple-300 font-semibold text-lg">Prestations du catalogue</Label>
              
              {/* Sélection prestation */}
              <div className="space-y-2">
                <Label htmlFor="add-prestation" className="text-sm">Ajouter une prestation</Label>
                <select
                  id="add-prestation"
                  onChange={(e) => {
                    if (e.target.value) {
                      handleAddPrestation(e.target.value);
                      e.target.value = "";
                    }
                  }}
                  className="w-full h-10 px-3 py-2 text-sm rounded-lg border border-purple-400/30 bg-white/5 text-white hover:border-purple-500/50 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all"
                  style={{
                    color: 'white',
                    backgroundColor: '#1e293b'
                  }}
                >
                  <option value="" style={{ backgroundColor: '#1e293b', color: 'white' }}>+ Ajouter une prestation</option>
                  {prestations
                    .filter(p => !selectedPrestations.find(sp => sp.id === p.id))
                    .map((p) => (
                      <option key={p.id} value={p.id} style={{ backgroundColor: '#1e293b', color: 'white' }}>
                        {p.nom} - {p.prix_ht.toFixed(2)}€ HT ({p.categorie})
                      </option>
                    ))}
                </select>
              </div>

              {/* Liste des prestations sélectionnées */}
              {selectedPrestations.length > 0 && (
                <div className="space-y-2">
                  <Label className="text-sm text-purple-300">Prestations sélectionnées</Label>
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {selectedPrestations.map((prestation) => (
                      <div
                        key={prestation.id}
                        className="flex items-center justify-between p-3 rounded-lg bg-white/5 border border-purple-400/20 hover:bg-white/10 transition-all"
                      >
                        <div className="flex-1">
                          <p className="text-sm font-medium text-white">{prestation.nom}</p>
                          <p className="text-xs text-purple-300 capitalize">{prestation.categorie} • {prestation.duree_estimee}h</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-semibold text-purple-400">{prestation.prix_ht.toFixed(2)}€ HT</span>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => handleRemovePrestation(prestation.id)}
                            className="hover:bg-red-500/20 hover:text-red-400 h-8 w-8 p-0"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Calcul Total */}
              {selectedPrestations.length > 0 && (() => {
                const { totalHT, totalTTC, tva } = calculateTotals();
                const client = clients.find(c => c.id === formData.clientId);
                return (
                  <div className="mt-4 p-4 rounded-lg bg-gradient-to-br from-purple-600/20 to-blue-600/20 border border-purple-400/30">
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-purple-300">Total HT</span>
                        <span className="font-semibold text-white">{totalHT.toFixed(2)}€</span>
                      </div>
                      {client?.appliquer_tva && (
                        <>
                          <div className="flex justify-between text-sm">
                            <span className="text-purple-300">TVA ({client.taux_tva}%)</span>
                            <span className="font-semibold text-blue-400">{tva.toFixed(2)}€</span>
                          </div>
                          <div className="h-px bg-purple-400/30 my-2"></div>
                          <div className="flex justify-between text-lg">
                            <span className="font-bold text-purple-300">Total TTC</span>
                            <span className="font-bold text-green-400">{totalTTC.toFixed(2)}€</span>
                          </div>
                        </>
                      )}
                      {!client?.appliquer_tva && (
                        <div className="flex justify-between text-lg">
                          <span className="font-bold text-purple-300">Total</span>
                          <span className="font-bold text-green-400">{totalHT.toFixed(2)}€</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Coût manuel (optionnel, en plus des prestations) */}
            <div className="space-y-2">
              <Label htmlFor="cout" className="text-sm text-gray-400">Coût supplémentaire (€) <span className="text-xs">(optionnel)</span></Label>
              <Input
                id="cout"
                type="number"
                placeholder="0"
                value={formData.cout}
                onChange={(e) => setFormData({ ...formData, cout: parseFloat(e.target.value) || 0 })}
                className="bg-white/5 border-gray-600"
              />
            </div>

            {/* Factures */}
            <div className="space-y-2">
              <Label>Factures</Label>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => document.getElementById('facture-input')?.click()}
                  disabled={uploadingFiles}
                >
                  {uploadingFiles ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="mr-2 h-4 w-4" />
                  )}
                  {uploadingFiles ? "Upload en cours..." : "Ajouter des factures"}
                </Button>
                <input
                  id="facture-input"
                  type="file"
                  multiple
                  accept=".pdf,.jpg,.jpeg,.png"
                  className="hidden"
                  onChange={handleFileUpload}
                />
              </div>
              {Array.isArray(formData.factures) && formData.factures.length > 0 && (
                <div className="mt-2 space-y-2">
                  {(formData.factures as Array<{ name?: string }>).map((facture, index) => (
                    <div key={index} className="flex items-center justify-between p-2 bg-muted rounded">
                      <span className="text-sm">{facture.name ?? 'Facture'}</span>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => removeFacture(index)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowDialog(false);
                setFormData({
                  clientId: "",
                  vehiculeId: "",
                  type: "",
                  date: "",
                  kilometrage: 0,
                  description: "",
                  lieu: "",
                  pieces: "",
                  cout: 0,
                  factures: []
                });
                setSelectedPrestations([]);
              }}
            >
              Annuler
            </Button>
            <Button
              onClick={handleSaveIntervention}
              disabled={loading}
              className="shadow-3d-strong"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Enregistrement...
                </>
              ) : (
                "Enregistrer"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
