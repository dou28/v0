import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Card } from "./ui/card";
import { Card3D } from "./Card3D";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { supabase } from "../lib/supabase";
import { useData } from "../contexts/DataContext";
import {
  Building2,
  Plus,
  Edit2,
  Trash2,
  Phone,
  Mail,
  MapPin,
  FileText,
  CreditCard,
  Users,
  Car,
  Map,
  Eye,
} from "lucide-react";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "./ui/dialog";
import { toast } from "sonner";
import { TaxiFleetMap } from "./TaxiFleetMap";
import { UserMenu } from "./UserMenu";
import { MyAccount } from "./MyAccount";
import { EditMode } from "./EditMode";
import { UserManagement } from "./UserManagement";
import { Settings as SettingsManager } from "./Settings";
import { HistoryManager } from "./HistoryManager";

export interface TaxiCompany {
  id: string;
  name: string;
  contacts: { nom: string; prenom: string; telephone: string }[];
  phones: string[];
  emails: string[];
  headquarters: string;
  siret: string;
  proCards: { name: string; number: string }[];
  vehicles: TaxiVehicle[];
}

export interface TaxiVehicle {
  id: string;
  companyId: string;
  model: string;
  registration: string;
  titleType: "relais" | "taxi" | "loti";
  isTpmr: boolean;
  adsCommune?: string;
  adsPostalCode?: string;
  seats: number;
  departureCity: string;
  departureCityPostalCode?: string;
  departureLat?: number;
  departureLng?: number;
}

interface TaxiFleetDashboardProps {
  organizationName?: string;
  userEmail?: string;
  onLogout?: () => void;
  onBackToOrgs?: () => void;
  userTheme?: string;
  onThemeChange?: (theme: 'light' | 'dark' | 'system') => void;
}

export function TaxiFleetDashboard({
  organizationName,
  userEmail,
  onLogout,
  onBackToOrgs,
  userTheme,
  onThemeChange
}: TaxiFleetDashboardProps = {}) {
  const { vehicles, addVehicle, updateVehicle, deleteVehicle, organizationId } = useData();
  const [taxiCompanies, setTaxiCompanies] = useState<any[]>([]);
  const [loadingCompanies, setLoadingCompanies] = useState(true);

  // Charger les entreprises de taxi depuis Supabase
  const fetchTaxiCompanies = async () => {
    if (!organizationId) return;
    
    setLoadingCompanies(true);
    try {
      const { data, error } = await supabase
        .from('taxi_companies')
        .select('*')
        .eq('organization_id', organizationId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setTaxiCompanies(data || []);
    } catch (error) {
      console.error('Erreur chargement entreprises taxi:', error);
      toast.error('Erreur lors du chargement des entreprises');
    } finally {
      setLoadingCompanies(false);
    }
  };

  // Charger au montage et quand organizationId change
  useMemo(() => {
    fetchTaxiCompanies();
  }, [organizationId]);

  // Transformation des entreprises de taxi depuis la base de données
  const companies = useMemo<TaxiCompany[]>(() => {
    return taxiCompanies.map(tc => {
      // Récupérer les véhicules de cette entreprise
      const companyVehicles: TaxiVehicle[] = vehicles
        .filter(v => v.taxi_company_id === tc.id)
        .map(v => ({
          id: v.id,
          companyId: tc.id,
          model: `${v.marque} ${v.modele}`,
          registration: v.immatriculation,
          titleType: (v.type === 'relais' || v.type === 'loti') ? v.type : 'taxi',
          isTpmr: v.isTpmr,
          seats: v.nombre_places || 4,
          departureCity: v.departure_city || "Non renseigné",
          departureCityPostalCode: v.departure_city_postal_code,
          adsCommune: v.ads_commune,
          adsPostalCode: v.ads_postal_code,
          departureLat: v.departure_lat,
          departureLng: v.departure_lng,
        }));

      // Formater les contacts
      const contacts = tc.contacts || [];
      const formattedContacts = Array.isArray(contacts) ? contacts.map((c: any) => {
        if (typeof c === 'object' && c !== null && ('nom' in c || 'prenom' in c || 'telephone' in c)) {
          return c;
        }
        if (typeof c === 'string') {
          return { nom: '', prenom: '', telephone: c };
        }
        return { nom: '', prenom: '', telephone: '' };
      }) : [];

      // Extraire les téléphones des contacts
      const phones = formattedContacts
        .map(c => c.telephone)
        .filter(t => t && t.trim() !== '');

      // Extraire les emails (si présents dans les données)
      const emails = tc.emails || [];

      return {
        id: tc.id,
        name: tc.name,
        contacts: formattedContacts,
        phones: phones,
        emails: Array.isArray(emails) ? emails : [],
        headquarters: tc.headquarters || "Non renseigné",
        siret: tc.siret || "Non renseigné",
        proCards: tc.pro_cards || [],
        vehicles: companyVehicles
      };
    });
  }, [taxiCompanies, vehicles]);

  // Calculer les statistiques globales (toutes entreprises)
  const fleetStats = useMemo(() => {
    const allVehicles = companies.flatMap(c => c.vehicles);
    return {
      total: allVehicles.length,
      seats5: allVehicles.filter(v => v.seats === 5).length,
      seats7: allVehicles.filter(v => v.seats === 7).length,
      seats9: allVehicles.filter(v => v.seats === 9).length,
      tpmr: allVehicles.filter(v => v.isTpmr).length,
      taxi: allVehicles.filter(v => v.titleType === 'taxi').length,
      relais: allVehicles.filter(v => v.titleType === 'relais').length,
      loti: allVehicles.filter(v => v.titleType === 'loti').length,
    };
  }, [companies]);

  const [selectedCompany, setSelectedCompany] = useState<TaxiCompany | null>(null);
  const [showCompanyDialog, setShowCompanyDialog] = useState(false);
  const [showVehicleDialog, setShowVehicleDialog] = useState(false);
  const [editingCompany, setEditingCompany] = useState<TaxiCompany | null>(null);
  const [editingVehicle, setEditingVehicle] = useState<TaxiVehicle | null>(null);
  const [viewMode, setViewMode] = useState<"list" | "map">("list");
  const [currentView, setCurrentView] = useState<"dashboard" | "my-account" | "edit-mode" | "user-management" | "settings" | "history">("dashboard");

  // Form states for company
  const [formCompany, setFormCompany] = useState({
    name: "",
    contacts: [{ nom: "", prenom: "", telephone: "" }],
    phones: [""],
    emails: [""],
    headquarters: "",
    siret: "",
    proCards: [{ name: "", number: "" }],
  });

  // Form states for vehicle
  const [formVehicle, setFormVehicle] = useState({
    marque: "",
    model: "",
    registration: "",
    titleType: "taxi" as "relais" | "taxi" | "loti",
    isTpmr: false,
    adsCommune: "",
    adsPostalCode: "",
    seats: 4,
    departureCity: "",
    departureCityPostalCode: "",
  });

  const handleAddCompany = () => {
    setFormCompany({
      name: "",
      contacts: [{ nom: "", prenom: "", telephone: "" }],
      phones: [""],
      emails: [""],
      headquarters: "",
      siret: "",
      proCards: [{ name: "", number: "" }],
    });
    setEditingCompany(null);
    setShowCompanyDialog(true);
  };

  const handleEditCompany = (company: TaxiCompany) => {
    setEditingCompany(company);
    setFormCompany({
      name: company.name,
      contacts: company.contacts,
      phones: company.phones,
      emails: company.emails,
      headquarters: company.headquarters,
      siret: company.siret,
      proCards: company.proCards,
    });
    setShowCompanyDialog(true);
  };

  // Fonction pour formater les numéros de téléphone (espace tous les 2 chiffres)
  const formatPhone = (phone: string): string => {
    // Retirer tous les caractères non numériques
    const cleaned = phone.replace(/\D/g, '');
    // Ajouter un espace tous les 2 chiffres
    return cleaned.replace(/(\d{2})(?=\d)/g, '$1 ');
  };

  // Fonction pour capitaliser la première lettre
  const capitalizeFirst = (text: string): string => {
    if (!text) return text;
    return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
  };

  // Fonction pour formater l'immatriculation (HE-582-YD)
  const formatImmatriculation = (text: string): string => {
    // Retirer tous les caractères non alphanumériques
    const cleaned = text.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    
    // Format français standard : XX-XXX-XX
    if (cleaned.length <= 2) {
      return cleaned;
    } else if (cleaned.length <= 5) {
      return `${cleaned.slice(0, 2)}-${cleaned.slice(2)}`;
    } else {
      return `${cleaned.slice(0, 2)}-${cleaned.slice(2, 5)}-${cleaned.slice(5, 7)}`;
    }
  };

  const handleSaveCompany = async () => {
    // Validation
    if (!formCompany.name?.trim()) {
      toast.error("Nom de l'entreprise obligatoire");
      return;
    }
    
    if (!formCompany.siret?.trim()) {
      toast.error("SIRET obligatoire");
      return;
    }

    try {
      if (!organizationId) {
        toast.error("Organization ID manquant");
        return;
      }

      const companyData = {
        organization_id: organizationId,
        name: formCompany.name,
        siret: formCompany.siret,
        headquarters: formCompany.headquarters,
        contacts: formCompany.contacts.filter(c => c.nom || c.prenom || c.telephone),
        emails: formCompany.emails.filter(e => e && e.trim() !== ''),
        pro_cards: formCompany.proCards.filter(pc => pc.name && pc.number),
        created_by: (await supabase.auth.getUser()).data.user?.id,
      };

      let error;
      
      if (editingCompany) {
        // Modification d'une entreprise existante
        const result = await supabase
          .from('taxi_companies')
          .update(companyData)
          .eq('id', editingCompany.id);
        error = result.error;
      } else {
        // Création d'une nouvelle entreprise
        const result = await supabase
          .from('taxi_companies')
          .insert([companyData]);
        error = result.error;
      }

      if (error) throw error;

      // Recharger la liste des entreprises
      await fetchTaxiCompanies();

      toast.success(editingCompany ? "Entreprise modifiée avec succès" : "Entreprise créée avec succès");
      setShowCompanyDialog(false);
    } catch (error) {
      console.error("Erreur lors de la sauvegarde:", error);
      toast.error("Erreur lors de la sauvegarde de l'entreprise");
    }
  };

  const handleDeleteCompany = async (id: string) => {
    if (!confirm("Êtes-vous sûr de vouloir supprimer cette entreprise de taxi ? Tous les véhicules associés seront désassociés.")) {
      return;
    }

    try {
      const { error } = await supabase
        .from('taxi_companies')
        .delete()
        .eq('id', id);

      if (error) throw error;

      // Recharger la liste
      await fetchTaxiCompanies();
      
      toast.success("Entreprise supprimée avec succès");
    } catch (error) {
      console.error("Erreur lors de la suppression:", error);
      toast.error("Erreur lors de la suppression de l'entreprise");
    }
  };

  const handleAddVehicle = (company: TaxiCompany) => {
    setSelectedCompany(company);
    setEditingVehicle(null);
    setFormVehicle({
      marque: "",
      model: "",
      registration: "",
      titleType: "taxi",
      isTpmr: false,
      adsCommune: "",
      adsPostalCode: "",
      seats: 4,
      departureCity: "",
      departureCityPostalCode: "",
    });
    setShowVehicleDialog(true);
  };

  const handleEditVehicle = (company: TaxiCompany, vehicle: TaxiVehicle) => {
    setSelectedCompany(company);
    setEditingVehicle(vehicle);
    
    // Séparer marque et modèle depuis le champ "model" existant
    const parts = vehicle.model.split(' ');
    const marque = parts[0] || "";
    const modele = parts.slice(1).join(' ') || "";
    
    setFormVehicle({
      marque: marque,
      model: modele,
      registration: vehicle.registration,
      titleType: vehicle.titleType,
      isTpmr: vehicle.isTpmr,
      adsCommune: vehicle.adsCommune || "",
      adsPostalCode: vehicle.adsPostalCode || "",
      seats: vehicle.seats,
      departureCity: vehicle.departureCity,
      departureCityPostalCode: vehicle.departureCityPostalCode || "",
    });
    setShowVehicleDialog(true);
  };

  const handleSaveVehicle = async () => {
    if (!formVehicle.marque || !formVehicle.model || !formVehicle.registration) {
      toast.error("Veuillez remplir tous les champs obligatoires");
      return;
    }

    if (!selectedCompany) {
      toast.error("Aucune entreprise sélectionnée");
      return;
    }

    try {
      const vehicleData = {
        immatriculation: formVehicle.registration,
        marque: formVehicle.marque,
        modele: formVehicle.model,
        type: formVehicle.titleType,
        isTpmr: formVehicle.isTpmr,
        nombre_places: formVehicle.seats,
        isTaxi: formVehicle.titleType === 'taxi',
        statut: "En service" as const,
        km: "0",
        kmActuel: 0,
        annee_mise_circulation: new Date().getFullYear().toString(),
        derniere_revision_km: 0,
        derniere_distribution_km: 0,
        derniere_courroie_km: 0,
        intervalle_revision_km: 20000,
        intervalle_distribution_km: 100000,
        intervalle_courroie_km: 100000,
        intervalle_vidange_km: 20000,
        prochaine_vidange_km: 20000,
        controle_technique: new Date().toISOString(),
        // Champs spécifiques taxi
        taxi_company_id: selectedCompany.id,
        departure_city: formVehicle.departureCity,
        departure_city_postal_code: formVehicle.departureCityPostalCode,
        ads_commune: formVehicle.adsCommune,
        ads_postal_code: formVehicle.adsPostalCode,
      };

      if (editingVehicle) {
        await updateVehicle(editingVehicle.id, vehicleData);
        toast.success("Véhicule modifié avec succès");
      } else {
        await addVehicle(vehicleData);
        toast.success("Véhicule ajouté avec succès");
      }
      
      // Recharger les entreprises pour mettre à jour les véhicules
      await fetchTaxiCompanies();
      
      setShowVehicleDialog(false);
    } catch (error) {
      console.error("Erreur sauvegarde véhicule:", error);
      toast.error("Erreur lors de la sauvegarde");
    }
  };

  const handleDeleteVehicle = async (companyId: string, vehicleId: string) => {
    if (confirm("Êtes-vous sûr de vouloir supprimer ce véhicule ?")) {
      try {
        await deleteVehicle(vehicleId);
        toast.success("Véhicule supprimé avec succès");
        // Recharger les entreprises
        await fetchTaxiCompanies();
      } catch (error) {
        console.error("Erreur suppression véhicule:", error);
        toast.error("Erreur lors de la suppression");
      }
    }
  };


  const getTitleTypeColor = (type: string) => {
    switch (type) {
      case "taxi":
        return "bg-blue-500/10 text-blue-600 border-blue-500/20";
      case "relais":
        return "bg-purple-500/10 text-purple-600 border-purple-500/20";
      case "loti":
        return "bg-green-500/10 text-green-600 border-green-500/20";
      default:
        return "bg-gray-500/10 text-gray-600 border-gray-500/20";
    }
  };

  const getTitleTypeLabel = (type: string) => {
    switch (type) {
      case "taxi":
        return "Taxi";
      case "relais":
        return "Relais";
      case "loti":
        return "LOTI";
      default:
        return type;
    }
  };

  // Les statistiques globales sont calculées via useMemo au-dessus

  // Calculate company-specific statistics
  const getCompanyStats = (company: TaxiCompany) => {
    const vehicles = company.vehicles;
    
    return {
      seats5: vehicles.filter(v => v.seats === 5).length,
      seats7: vehicles.filter(v => v.seats === 7).length,
      seats9: vehicles.filter(v => v.seats === 9).length,
      tpmr: vehicles.filter(v => v.isTpmr).length,
      taxi: vehicles.filter(v => v.titleType === "taxi").length,
      relais: vehicles.filter(v => v.titleType === "relais").length,
      loti: vehicles.filter(v => v.titleType === "loti").length,
      total: vehicles.length,
    };
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-3xl tracking-tight">Gestion des Compagnies de Taxi</h2>
          <p className="text-muted-foreground">
            Gérez vos entreprises et leurs véhicules
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant={viewMode === "list" ? "default" : "outline"}
            onClick={() => setViewMode("list")}
            className="shadow-3d-strong"
          >
            <Building2 className="mr-2 h-4 w-4" />
            Liste
          </Button>
          <Button
            variant={viewMode === "map" ? "default" : "outline"}
            onClick={() => setViewMode("map")}
            className="shadow-3d-strong"
          >
            <Map className="mr-2 h-4 w-4" />
            Carte
          </Button>
          <Button onClick={handleAddCompany} className="shadow-3d-strong">
            <Plus className="mr-2 h-4 w-4" />
            Ajouter une entreprise
          </Button>
          
          {/* User Menu */}
          <UserMenu 
            notificationCount={3}
            userName={organizationName ? "Duncan Cordier" : undefined}
            userEmail={userEmail}
            userRole="admin"
            onMyAccount={() => setCurrentView("my-account")}
            onEditMode={() => setCurrentView("edit-mode")}
            onUserManagement={() => setCurrentView("user-management")}
            onSettings={() => setCurrentView("settings")}
            onHistory={() => setCurrentView("history")}
            onChangeCompany={onBackToOrgs}
            onLogout={onLogout}
          />
        </div>
      </div>

      {/* Conditional View Rendering */}
      <AnimatePresence mode="wait">
        {currentView === "my-account" && (
          <motion.div
            key="my-account"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <MyAccount 
              userEmail={userEmail || "duncan.cordier1@gmail.com"} 
              organizationName={organizationName || "Compagnie de Taxi"} 
            />
          </motion.div>
        )}

        {currentView === "edit-mode" && (
          <motion.div
            key="edit-mode"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <EditMode />
          </motion.div>
        )}

        {currentView === "user-management" && (
          <motion.div
            key="user-management"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <UserManagement />
          </motion.div>
        )}

        {currentView === "settings" && (
          <motion.div
            key="settings"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <SettingsManager />
          </motion.div>
        )}

        {currentView === "history" && (
          <motion.div
            key="history"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <HistoryManager />
          </motion.div>
        )}

        {currentView === "dashboard" && (
          <motion.div
            key="dashboard"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            {/* Fleet Statistics - Afficher seulement en mode Liste */}
            {viewMode === "list" && (
              <div className="space-y-4">
                {/* Titre des statistiques globales */}
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xl font-semibold">📊 Statistiques Globales</h3>
                    <p className="text-sm text-muted-foreground">
                      Total de {companies.length} entreprise{companies.length > 1 ? 's' : ''} • {fleetStats.total} véhicule{fleetStats.total > 1 ? 's' : ''}
                    </p>
                  </div>
                </div>

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3"
                >
              {/* Total */}
              <Card3D>
                <Card className="p-3 text-center shadow-3d-strong border-2 glass-morphism hover:border-primary/50 transition-colors">
                  <div className="p-2 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-3d-strong mx-auto w-fit mb-2">
                    <Car className="h-5 w-5 text-white" />
                  </div>
                  <div className="text-2xl mb-1">{fleetStats.total}</div>
                  <div className="text-xs text-muted-foreground">Total</div>
                </Card>
              </Card3D>

              {/* 5 Places */}
              <Card3D>
                <Card className="p-3 text-center shadow-3d-strong border-2 glass-morphism hover:border-green-500/50 transition-colors">
                  <div className="p-2 bg-gradient-to-br from-green-500 to-green-600 rounded-xl shadow-3d-strong mx-auto w-fit mb-2">
                    <Users className="h-5 w-5 text-white" />
                  </div>
                  <div className="text-2xl mb-1">{fleetStats.seats5}</div>
                  <div className="text-xs text-muted-foreground">5 Places</div>
                </Card>
              </Card3D>

              {/* 7 Places */}
              <Card3D>
                <Card className="p-3 text-center shadow-3d-strong border-2 glass-morphism hover:border-purple-500/50 transition-colors">
                  <div className="p-2 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl shadow-3d-strong mx-auto w-fit mb-2">
                    <Users className="h-5 w-5 text-white" />
                  </div>
                  <div className="text-2xl mb-1">{fleetStats.seats7}</div>
                  <div className="text-xs text-muted-foreground">7 Places</div>
                </Card>
              </Card3D>

              {/* 9 Places */}
              <Card3D>
                <Card className="p-3 text-center shadow-3d-strong border-2 glass-morphism hover:border-orange-500/50 transition-colors">
                  <div className="p-2 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl shadow-3d-strong mx-auto w-fit mb-2">
                    <Users className="h-5 w-5 text-white" />
                  </div>
                  <div className="text-2xl mb-1">{fleetStats.seats9}</div>
                  <div className="text-xs text-muted-foreground">9 Places</div>
                </Card>
              </Card3D>

              {/* TPMR */}
              <Card3D>
                <Card className="p-3 text-center shadow-3d-strong border-2 glass-morphism hover:border-indigo-500/50 transition-colors">
                  <div className="p-2 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-xl shadow-3d-strong mx-auto w-fit mb-2">
                    <Users className="h-5 w-5 text-white" />
                  </div>
                  <div className="text-2xl mb-1">{fleetStats.tpmr}</div>
                  <div className="text-xs text-muted-foreground">TPMR</div>
                </Card>
              </Card3D>

              {/* Taxi */}
              <Card3D>
                <Card className="p-3 text-center shadow-3d-strong border-2 glass-morphism hover:border-cyan-500/50 transition-colors">
                  <div className="p-2 bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-xl shadow-3d-strong mx-auto w-fit mb-2">
                    <Car className="h-5 w-5 text-white" />
                  </div>
                  <div className="text-2xl mb-1">{fleetStats.taxi}</div>
                  <div className="text-xs text-muted-foreground">Taxi</div>
                </Card>
              </Card3D>

              {/* Relais */}
              <Card3D>
                <Card className="p-4 text-center shadow-3d-strong border-2 glass-morphism hover:border-pink-500/50 transition-colors">
                  <div className="p-3 bg-gradient-to-br from-pink-500 to-pink-600 rounded-xl shadow-3d-strong mx-auto w-fit mb-2">
                    <Car className="h-5 w-5 text-white" />
                  </div>
                  <div className="text-2xl mb-1">{fleetStats.relais}</div>
                  <div className="text-xs text-muted-foreground">Relais</div>
                </Card>
              </Card3D>

              {/* LOTI */}
              <Card3D>
                <Card className="p-4 text-center shadow-3d-strong border-2 glass-morphism hover:border-teal-500/50 transition-colors">
                  <div className="p-3 bg-gradient-to-br from-teal-500 to-teal-600 rounded-xl shadow-3d-strong mx-auto w-fit mb-2">
                    <Car className="h-5 w-5 text-white" />
                  </div>
                  <div className="text-2xl mb-1">{fleetStats.loti}</div>
                  <div className="text-xs text-muted-foreground">LOTI</div>
                </Card>
              </Card3D>
              </motion.div>
              </div>
            )}

            {/* View Toggle */}
            <AnimatePresence mode="wait">
              {viewMode === "list" ? (
                <motion.div
                  key="list"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="space-y-6"
                >
                  {/* Companies List */}
                  {companies.map((company, index) => (
                    <motion.div
                      key={company.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                    >
                      <Card3D>
                        <Card className="p-6 shadow-3d-strong border-2 glass-morphism">
                          {/* Company Header */}
                          <div className="flex items-start justify-between mb-6">
                            <div className="flex items-start gap-4 flex-1">
                              <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-3d-strong">
                                <Building2 className="h-6 w-6 text-white" />
                              </div>
                              <div className="flex-1">
                                <h3 className="text-2xl mb-2">{company.name}</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                                  <div className="flex items-center gap-2 text-muted-foreground">
                                    <MapPin className="h-4 w-4" />
                                    <span>{company.headquarters}</span>
                                  </div>
                                  <div className="flex items-center gap-2 text-muted-foreground">
                                    <FileText className="h-4 w-4" />
                                    <span>SIRET: {company.siret}</span>
                                  </div>
                                </div>
                              </div>
                            </div>

                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleEditCompany(company)}
                                className="shadow-3d-strong"
                              >
                                <Edit2 className="h-4 w-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleDeleteCompany(company.id)}
                                className="shadow-3d-strong"
                              >
                                <Trash2 className="h-4 w-4 text-red-600" />
                              </Button>
                            </div>
                          </div>

                          {/* Company Details */}
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                            {/* Contacts */}
                            <div className="p-4 rounded-lg bg-accent/50">
                              <div className="flex items-center gap-2 mb-2">
                                <Phone className="h-4 w-4 text-blue-600" />
                                <span className="text-sm font-medium">Personnes concernées</span>
                              </div>
                              <div className="space-y-2">
                                {company.contacts.map((contact, idx) => (
                                  <div key={idx} className="text-sm">
                                    <span className="font-medium text-foreground">{contact.nom} {contact.prenom}</span>
                                    {contact.telephone && (
                                      <span className="text-muted-foreground ml-2">• {contact.telephone}</span>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>

                            {/* Phones */}
                            <div className="p-4 rounded-lg bg-accent/50">
                              <div className="flex items-center gap-2 mb-2">
                                <Phone className="h-4 w-4 text-green-600" />
                                <span className="text-sm font-medium">Téléphones</span>
                              </div>
                              <div className="space-y-1">
                                {company.phones.map((phone, idx) => (
                                  <p key={idx} className="text-sm text-muted-foreground">
                                    {formatPhone(phone)}
                                  </p>
                                ))}
                              </div>
                            </div>

                            {/* Emails */}
                            <div className="p-4 rounded-lg bg-accent/50">
                              <div className="flex items-center gap-2 mb-2">
                                <Mail className="h-4 w-4 text-purple-600" />
                                <span className="text-sm font-medium">Emails</span>
                              </div>
                              <div className="space-y-1">
                                {company.emails.map((email, idx) => (
                                  <p key={idx} className="text-sm text-muted-foreground truncate">
                                    {email}
                                  </p>
                                ))}
                              </div>
                            </div>
                          </div>

                          {/* Pro Cards */}
                          <div className="mb-6">
                            <div className="flex items-center gap-2 mb-3">
                              <CreditCard className="h-4 w-4 text-orange-600" />
                              <span className="text-sm font-medium">Cartes professionnelles</span>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {company.proCards.map((card, idx) => (
                                <Badge key={idx} className="bg-orange-500/10 text-orange-600 border-orange-500/20">
                                  {card.name}: {card.number}
                                </Badge>
                              ))}
                            </div>
                          </div>

                          {/* Company Fleet Statistics */}
                          {company.vehicles.length > 0 && (() => {
                            const stats = getCompanyStats(company);
                            return (
                              <div className="mb-6">
                                <div className="flex items-center gap-2 mb-3">
                                  <Car className="h-4 w-4 text-blue-600" />
                                  <span className="text-sm font-medium">Statistiques de la flotte</span>
                                </div>
                                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-2">
                                  {/* Total */}
                                  <div className="p-3 rounded-lg bg-gradient-to-br from-blue-500/10 to-blue-600/10 border border-blue-500/20 text-center">
                                    <div className="text-lg mb-1">{stats.total}</div>
                                    <div className="text-xs text-muted-foreground">Total</div>
                                  </div>

                                  {/* 5 Places */}
                                  {stats.seats5 > 0 && (
                                    <div className="p-3 rounded-lg bg-gradient-to-br from-green-500/10 to-green-600/10 border border-green-500/20 text-center">
                                      <div className="text-lg mb-1">{stats.seats5}</div>
                                      <div className="text-xs text-muted-foreground">5 places</div>
                                    </div>
                                  )}

                                  {/* 7 Places */}
                                  {stats.seats7 > 0 && (
                                    <div className="p-3 rounded-lg bg-gradient-to-br from-purple-500/10 to-purple-600/10 border border-purple-500/20 text-center">
                                      <div className="text-lg mb-1">{stats.seats7}</div>
                                      <div className="text-xs text-muted-foreground">7 places</div>
                                    </div>
                                  )}

                                  {/* 9 Places */}
                                  {stats.seats9 > 0 && (
                                    <div className="p-3 rounded-lg bg-gradient-to-br from-orange-500/10 to-orange-600/10 border border-orange-500/20 text-center">
                                      <div className="text-lg mb-1">{stats.seats9}</div>
                                      <div className="text-xs text-muted-foreground">9 places</div>
                                    </div>
                                  )}

                                  {/* TPMR */}
                                  {stats.tpmr > 0 && (
                                    <div className="p-3 rounded-lg bg-gradient-to-br from-indigo-500/10 to-indigo-600/10 border border-indigo-500/20 text-center">
                                      <div className="text-lg mb-1">{stats.tpmr}</div>
                                      <div className="text-xs text-muted-foreground">TPMR</div>
                                    </div>
                                  )}

                                  {/* Taxi */}
                                  {stats.taxi > 0 && (
                                    <div className="p-3 rounded-lg bg-gradient-to-br from-cyan-500/10 to-cyan-600/10 border border-cyan-500/20 text-center">
                                      <div className="text-lg mb-1">{stats.taxi}</div>
                                      <div className="text-xs text-muted-foreground">Taxi</div>
                                    </div>
                                  )}

                                  {/* Relais */}
                                  {stats.relais > 0 && (
                                    <div className="p-3 rounded-lg bg-gradient-to-br from-pink-500/10 to-pink-600/10 border border-pink-500/20 text-center">
                                      <div className="text-lg mb-1">{stats.relais}</div>
                                      <div className="text-xs text-muted-foreground">Relais</div>
                                    </div>
                                  )}

                                  {/* LOTI */}
                                  {stats.loti > 0 && (
                                    <div className="p-3 rounded-lg bg-gradient-to-br from-teal-500/10 to-teal-600/10 border border-teal-500/20 text-center">
                                      <div className="text-lg mb-1">{stats.loti}</div>
                                      <div className="text-xs text-muted-foreground">LOTI</div>
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })()}

                          {/* Vehicles */}
                          <div>
                            <div className="flex items-center justify-between mb-3">
                              <div className="flex items-center gap-2">
                                <Car className="h-4 w-4 text-blue-600" />
                                <span className="text-sm font-medium">
                                  Véhicules ({company.vehicles.length})
                                </span>
                              </div>
                              <Button
                                size="sm"
                                onClick={() => handleAddVehicle(company)}
                                className="shadow-3d-strong"
                              >
                                <Plus className="mr-2 h-3 w-3" />
                                Ajouter un véhicule
                              </Button>
                            </div>

                            {company.vehicles.length > 0 ? (
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {company.vehicles.map((vehicle) => (
                                  <motion.div
                                    key={vehicle.id}
                                    whileHover={{ scale: 1.02 }}
                                    className="p-4 rounded-lg border bg-card/50 backdrop-blur-sm"
                                  >
                                    <div className="flex items-start justify-between mb-2">
                                      <div className="flex-1">
                                        <p className="font-medium">{vehicle.model}</p>
                                        <p className="text-sm text-muted-foreground">
                                          {vehicle.registration}
                                        </p>
                                      </div>
                                      <div className="flex gap-1">
                                        <Button
                                          size="sm"
                                          variant="ghost"
                                          className="h-7 w-7 p-0"
                                          onClick={() => handleEditVehicle(company, vehicle)}
                                        >
                                          <Edit2 className="h-3 w-3" />
                                        </Button>
                                        <Button
                                          size="sm"
                                          variant="ghost"
                                          className="h-7 w-7 p-0"
                                          onClick={() =>
                                            handleDeleteVehicle(company.id, vehicle.id)
                                          }
                                        >
                                          <Trash2 className="h-3 w-3 text-red-600" />
                                        </Button>
                                      </div>
                                    </div>

                                    <div className="space-y-2">
                                      <div className="flex items-center justify-between">
                                        <Badge className={getTitleTypeColor(vehicle.titleType)}>
                                          {getTitleTypeLabel(vehicle.titleType)}
                                        </Badge>
                                        {vehicle.isTpmr && (
                                          <Badge className="bg-purple-500/10 text-purple-600 border-purple-500/20">
                                            TPMR
                                          </Badge>
                                        )}
                                      </div>

                                      <div className="text-xs space-y-1">
                                        <div className="flex items-center gap-1 text-muted-foreground">
                                          <MapPin className="h-3 w-3" />
                                          <span>{vehicle.departureCity}</span>
                                        </div>
                                        {vehicle.adsCommune && (
                                          <p className="text-muted-foreground">
                                            ADS: {vehicle.adsCommune} ({vehicle.adsPostalCode})
                                          </p>
                                        )}
                                        <p className="text-muted-foreground">
                                          {vehicle.seats} places
                                        </p>
                                      </div>
                                    </div>
                                  </motion.div>
                                ))}
                              </div>
                            ) : (
                              <p className="text-sm text-muted-foreground text-center py-4">
                                Aucun véhicule enregistré
                              </p>
                            )}
                          </div>
                        </Card>
                      </Card3D>
                    </motion.div>
                  ))}

                  {companies.length === 0 && (
                    <Card3D>
                      <Card className="p-12 text-center shadow-3d-strong">
                        <Building2 className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                        <p className="text-muted-foreground mb-4">
                          Aucune entreprise enregistrée
                        </p>
                        <Button onClick={handleAddCompany}>
                          <Plus className="mr-2 h-4 w-4" />
                          Ajouter votre première entreprise
                        </Button>
                      </Card>
                    </Card3D>
                  )}
                </motion.div>
              ) : (
                <motion.div
                  key="map"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="w-full"
                >
                  {companies.length > 0 ? (
                    <TaxiFleetMap companies={companies} />
                  ) : (
                    <Card3D>
                      <Card className="p-12 text-center shadow-3d-strong border-2 glass-morphism">
                        <MapPin className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
                        <h3 className="text-xl font-semibold mb-2">Aucune entreprise à afficher</h3>
                        <p className="text-muted-foreground mb-6">
                          Ajoutez des entreprises avec des véhicules pour visualiser la carte
                        </p>
                        <Button onClick={handleAddCompany} className="shadow-3d-strong">
                          <Plus className="mr-2 h-4 w-4" />
                          Ajouter une entreprise
                        </Button>
                      </Card>
                    </Card3D>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Company Dialog */}
      <Dialog open={showCompanyDialog} onOpenChange={setShowCompanyDialog}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto shadow-3d-strong">
          <DialogHeader>
            <DialogTitle>
              {editingCompany ? "Modifier l'entreprise" : "Ajouter une entreprise"}
            </DialogTitle>
            <DialogDescription>
              {editingCompany 
                ? "Modifiez les informations de l'entreprise de taxi" 
                : "Remplissez les informations pour créer une nouvelle entreprise de taxi"}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nom de l'entreprise *</Label>
              <Input
                id="name"
                value={formCompany.name}
                onChange={(e) =>
                  setFormCompany({ ...formCompany, name: e.target.value })
                }
                placeholder="Taxi Parisien Pro"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="headquarters">Siège social *</Label>
              <Input
                id="headquarters"
                value={formCompany.headquarters}
                onChange={(e) =>
                  setFormCompany({ ...formCompany, headquarters: e.target.value })
                }
                placeholder="15 Avenue des Champs-Élysées, 75008 Paris"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="siret">Numéro SIRET *</Label>
              <Input
                id="siret"
                value={formCompany.siret}
                onChange={(e) =>
                  setFormCompany({ ...formCompany, siret: e.target.value })
                }
                placeholder="123 456 789 00012"
              />
            </div>

            <div className="space-y-2">
              <Label>Personnes concernées</Label>
              {formCompany.contacts.map((contact, idx) => (
                <div key={idx} className="flex gap-2">
                  <Input
                    value={contact.nom}
                    onChange={(e) => {
                      const newContacts = [...formCompany.contacts];
                      newContacts[idx].nom = e.target.value.toUpperCase();
                      setFormCompany({ ...formCompany, contacts: newContacts });
                    }}
                    placeholder="NOM"
                    className="flex-1"
                  />
                  <Input
                    value={contact.prenom}
                    onChange={(e) => {
                      const newContacts = [...formCompany.contacts];
                      newContacts[idx].prenom = capitalizeFirst(e.target.value);
                      setFormCompany({ ...formCompany, contacts: newContacts });
                    }}
                    placeholder="Prénom"
                    className="flex-1"
                  />
                  <Input
                    value={contact.telephone}
                    onChange={(e) => {
                      const newContacts = [...formCompany.contacts];
                      newContacts[idx].telephone = formatPhone(e.target.value);
                      setFormCompany({ ...formCompany, contacts: newContacts });
                    }}
                    placeholder="05 68 54 58 00"
                    className="flex-1"
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const newContacts = formCompany.contacts.filter(
                        (_, i) => i !== idx
                      );
                      setFormCompany({ ...formCompany, contacts: newContacts });
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setFormCompany({
                    ...formCompany,
                    contacts: [...formCompany.contacts, { nom: "", prenom: "", telephone: "" }],
                  })
                }
              >
                <Plus className="mr-2 h-4 w-4" />
                Ajouter une personne
              </Button>
            </div>

            <div className="space-y-2">
              <Label>Téléphones</Label>
              {formCompany.phones.map((phone, idx) => (
                <div key={idx} className="flex gap-2">
                  <Input
                    value={phone}
                    onChange={(e) => {
                      const newPhones = [...formCompany.phones];
                      newPhones[idx] = formatPhone(e.target.value);
                      setFormCompany({ ...formCompany, phones: newPhones });
                    }}
                    placeholder="01 23 45 67 89"
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const newPhones = formCompany.phones.filter((_, i) => i !== idx);
                      setFormCompany({ ...formCompany, phones: newPhones });
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setFormCompany({
                    ...formCompany,
                    phones: [...formCompany.phones, ""],
                  })
                }
              >
                <Plus className="mr-2 h-4 w-4" />
                Ajouter un téléphone
              </Button>
            </div>

            <div className="space-y-2">
              <Label>Emails</Label>
              {formCompany.emails.map((email, idx) => (
                <div key={idx} className="flex gap-2">
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      const newEmails = [...formCompany.emails];
                      newEmails[idx] = e.target.value;
                      setFormCompany({ ...formCompany, emails: newEmails });
                    }}
                    placeholder="contact@entreprise.fr"
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const newEmails = formCompany.emails.filter((_, i) => i !== idx);
                      setFormCompany({ ...formCompany, emails: newEmails });
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setFormCompany({
                    ...formCompany,
                    emails: [...formCompany.emails, ""],
                  })
                }
              >
                <Plus className="mr-2 h-4 w-4" />
                Ajouter un email
              </Button>
            </div>

            <div className="space-y-2">
              <Label>Cartes professionnelles</Label>
              {formCompany.proCards.map((card, idx) => (
                <div key={idx} className="flex gap-2">
                  <Input
                    value={card.name}
                    onChange={(e) => {
                      const newCards = [...formCompany.proCards];
                      newCards[idx].name = capitalizeFirst(e.target.value);
                      setFormCompany({ ...formCompany, proCards: newCards });
                    }}
                    placeholder="Prénom"
                    className="flex-1"
                  />
                  <Input
                    value={card.number}
                    onChange={(e) => {
                      const newCards = [...formCompany.proCards];
                      newCards[idx].number = e.target.value;
                      setFormCompany({ ...formCompany, proCards: newCards });
                    }}
                    placeholder="Numéro carte"
                    className="flex-1"
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const newCards = formCompany.proCards.filter((_, i) => i !== idx);
                      setFormCompany({ ...formCompany, proCards: newCards });
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setFormCompany({
                    ...formCompany,
                    proCards: [...formCompany.proCards, { name: "", number: "" }],
                  })
                }
              >
                <Plus className="mr-2 h-4 w-4" />
                Ajouter une carte pro
              </Button>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCompanyDialog(false)}>
              Annuler
            </Button>
            <Button onClick={handleSaveCompany}>Enregistrer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Vehicle Dialog */}
      <Dialog open={showVehicleDialog} onOpenChange={setShowVehicleDialog}>
        <DialogContent className="max-w-2xl shadow-3d-strong">
          <DialogHeader>
            <DialogTitle>
              {editingVehicle ? "Modifier le véhicule" : "Ajouter un véhicule"}
            </DialogTitle>
            <DialogDescription>
              {editingVehicle 
                ? "Modifiez les informations du véhicule de taxi" 
                : "Remplissez les informations pour ajouter un nouveau véhicule"}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="marque">Marque *</Label>
                <Input
                  id="marque"
                  value={formVehicle.marque}
                  onChange={(e) =>
                    setFormVehicle({ ...formVehicle, marque: e.target.value.toUpperCase() })
                  }
                  placeholder="MERCEDES"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="model">Modèle *</Label>
                <Input
                  id="model"
                  value={formVehicle.model}
                  onChange={(e) =>
                    setFormVehicle({ ...formVehicle, model: capitalizeFirst(e.target.value) })
                  }
                  placeholder="Classe E"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="registration">Immatriculation *</Label>
              <Input
                id="registration"
                value={formVehicle.registration}
                onChange={(e) =>
                  setFormVehicle({ ...formVehicle, registration: formatImmatriculation(e.target.value) })
                }
                placeholder="HE-582-YD"
                maxLength={11}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="titleType">Type de titre *</Label>
                <select
                  id="titleType"
                  value={formVehicle.titleType}
                  onChange={(e) =>
                    setFormVehicle({
                      ...formVehicle,
                      titleType: e.target.value as "relais" | "taxi" | "loti",
                    })
                  }
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="taxi">Taxi</option>
                  <option value="relais">Relais</option>
                  <option value="loti">LOTI</option>
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="seats">Nombre de places *</Label>
                <Input
                  id="seats"
                  type="number"
                  value={formVehicle.seats}
                  onChange={(e) =>
                    setFormVehicle({
                      ...formVehicle,
                      seats: parseInt(e.target.value) || 4,
                    })
                  }
                  min="2"
                  max="9"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="isTpmr"
                checked={formVehicle.isTpmr}
                onChange={(e) =>
                  setFormVehicle({ ...formVehicle, isTpmr: e.target.checked })
                }
                className="h-4 w-4"
              />
              <Label htmlFor="isTpmr" className="cursor-pointer">
                Véhicule TPMR
              </Label>
            </div>

            {(formVehicle.titleType === "taxi" ||
              formVehicle.titleType === "relais") && (
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="adsCommune">Commune ADS</Label>
                  <Input
                    id="adsCommune"
                    value={formVehicle.adsCommune}
                    onChange={(e) =>
                      setFormVehicle({ ...formVehicle, adsCommune: capitalizeFirst(e.target.value) })
                    }
                    placeholder="Paris"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="adsPostalCode">Code postal ADS</Label>
                  <Input
                    id="adsPostalCode"
                    value={formVehicle.adsPostalCode}
                    onChange={(e) =>
                      setFormVehicle({
                        ...formVehicle,
                        adsPostalCode: e.target.value,
                      })
                    }
                    placeholder="75008"
                  />
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="departureCity">Ville de départ *</Label>
              <Input
                id="departureCity"
                value={formVehicle.departureCity}
                onChange={(e) =>
                  setFormVehicle({ ...formVehicle, departureCity: capitalizeFirst(e.target.value) })
                }
                placeholder="Paris"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="departureCityPostalCode">Code postal de départ</Label>
              <Input
                id="departureCityPostalCode"
                value={formVehicle.departureCityPostalCode}
                onChange={(e) =>
                  setFormVehicle({
                    ...formVehicle,
                    departureCityPostalCode: e.target.value,
                  })
                }
                placeholder="75008"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowVehicleDialog(false)}>
              Annuler
            </Button>
            <Button onClick={handleSaveVehicle}>Enregistrer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
