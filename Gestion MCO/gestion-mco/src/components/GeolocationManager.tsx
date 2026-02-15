import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { supabase } from "../utils/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Badge } from "./ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "./ui/dialog";
import {
  MapPin,
  Plus,
  Edit,
  Trash2,
  Search,
  Car,
  Mail,
  Hash,
  Key,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

interface GeolocalizationDevice {
  id: string;
  organization_id: string;
  vehicle_id: string | null;
  serial_number: string;
  email: string | null;
  sn: string | null;
  ck: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

interface Vehicle {
  id: string;
  immatriculation: string;
  marque: string;
  modele: string;
}

interface GeolocationManagerProps {
  organizationId: string;
}

export function GeolocationManager({ organizationId }: GeolocationManagerProps) {
  const [devices, setDevices] = useState<GeolocalizationDevice[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingDevice, setEditingDevice] = useState<GeolocalizationDevice | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const devicesPerPage = 12;

  // État du formulaire
  const [formData, setFormData] = useState({
    vehicle_id: "",
    serial_number: "",
    email: "",
    sn: "",
    ck: "",
    notes: "",
  });

  // Charger les données
  useEffect(() => {
    loadData();
  }, [organizationId]);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);

      console.log("🔍 GeolocationManager - organizationId:", organizationId);

      // Charger les boîtiers
      const { data: devicesData, error: devicesError } = await supabase
        .from("geolocalization_devices")
        .select("*")
        .eq("organization_id", organizationId)
        .order("created_at", { ascending: false });

      if (devicesError) {
        console.error("❌ Erreur chargement boîtiers:", devicesError);
        throw devicesError;
      }

      console.log("✅ Boîtiers chargés:", devicesData?.length);

      // Charger les véhicules
      const { data: vehiclesData, error: vehiclesError } = await supabase
        .from("vehicles")
        .select("id, immatriculation, marque, modele")
        .eq("organization_id", organizationId)
        .order("immatriculation");

      if (vehiclesError) {
        console.error("❌ Erreur chargement véhicules:", vehiclesError);
        throw vehiclesError;
      }

      console.log("✅ Véhicules chargés:", vehiclesData?.length);
      console.log("📋 Véhicules:", vehiclesData);

      setDevices(devicesData || []);
      setVehicles(vehiclesData || []);
    } catch (err: any) {
      console.error("❌ Erreur lors du chargement:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Filtrer les boîtiers
  const filteredDevices = useMemo(() => {
    if (!searchTerm) return devices;
    
    const term = searchTerm.toLowerCase();
    return devices.filter((device) => {
      const vehicle = vehicles.find((v) => v.id === device.vehicle_id);
      return (
        device.serial_number?.toLowerCase().includes(term) ||
        device.email?.toLowerCase().includes(term) ||
        device.sn?.toLowerCase().includes(term) ||
        device.ck?.toLowerCase().includes(term) ||
        vehicle?.immatriculation?.toLowerCase().includes(term) ||
        vehicle?.marque?.toLowerCase().includes(term) ||
        vehicle?.modele?.toLowerCase().includes(term)
      );
    });
  }, [devices, vehicles, searchTerm]);

  // Pagination logic
  const totalPages = Math.ceil(filteredDevices.length / devicesPerPage);
  const startIndex = (currentPage - 1) * devicesPerPage;
  const endIndex = startIndex + devicesPerPage;
  const paginatedDevices = filteredDevices.slice(startIndex, endIndex);

  // Reset to page 1 when search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  // Ouvrir le dialogue
  const handleOpenDialog = (device?: GeolocalizationDevice) => {
    if (device) {
      setEditingDevice(device);
      setFormData({
        vehicle_id: device.vehicle_id || "",
        serial_number: device.serial_number,
        email: device.email || "",
        sn: device.sn || "",
        ck: device.ck || "",
        notes: device.notes || "",
      });
    } else {
      setEditingDevice(null);
      setFormData({
        vehicle_id: "",
        serial_number: "",
        email: "",
        sn: "",
        ck: "",
        notes: "",
      });
    }
    setIsDialogOpen(true);
  };

  // Sauvegarder
  const handleSave = async () => {
    try {
      setError(null);

      if (!formData.serial_number.trim()) {
        setError("Le numéro de série est obligatoire");
        return;
      }

      const deviceData = {
        organization_id: organizationId,
        vehicle_id: formData.vehicle_id || null,
        serial_number: formData.serial_number.trim(),
        email: formData.email.trim() || null,
        sn: formData.sn.trim() || null,
        ck: formData.ck.trim() || null,
        notes: formData.notes.trim() || null,
      };

      if (editingDevice) {
        // Mise à jour
        const { error } = await supabase
          .from("geolocalization_devices")
          .update(deviceData)
          .eq("id", editingDevice.id);

        if (error) throw error;
      } else {
        // Création
        const { error } = await supabase
          .from("geolocalization_devices")
          .insert([deviceData]);

        if (error) throw error;
      }

      setIsDialogOpen(false);
      loadData();
    } catch (err: any) {
      console.error("Erreur lors de la sauvegarde:", err);
      setError(err.message);
    }
  };

  // Supprimer
  const handleDelete = async (id: string) => {
    if (!confirm("Êtes-vous sûr de vouloir supprimer ce boîtier ?")) return;

    try {
      const { error } = await supabase
        .from("geolocalization_devices")
        .delete()
        .eq("id", id);

      if (error) throw error;
      loadData();
    } catch (err: any) {
      console.error("Erreur lors de la suppression:", err);
      setError(err.message);
    }
  };

  // Obtenir les infos du véhicule
  const getVehicleInfo = (vehicleId: string | null) => {
    if (!vehicleId) return null;
    return vehicles.find((v) => v.id === vehicleId);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="bg-gradient-to-r from-purple-500 to-blue-600 text-white border-0">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-2xl">
            <MapPin className="h-8 w-8" />
            Géolocalisation - Boîtiers GPS
          </CardTitle>
        </CardHeader>
      </Card>

      {/* Barre de recherche et actions */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
              <Input
                type="text"
                placeholder="Rechercher un boîtier, véhicule, email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Button
              onClick={() => handleOpenDialog()}
              className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
            >
              <Plus className="mr-2 h-5 w-5" />
              Ajouter un boîtier
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Message d'erreur */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <Card className="bg-red-50 border-red-200">
              <CardContent className="pt-6">
                <div className="flex items-center gap-2 text-red-800">
                  <AlertCircle className="h-5 w-5" />
                  <p>{error}</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Liste des boîtiers */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <AnimatePresence>
          {paginatedDevices.map((device) => {
            const vehicle = getVehicleInfo(device.vehicle_id);
            return (
              <motion.div
                key={device.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.2 }}
              >
                <Card className="hover:shadow-lg transition-shadow">
                  <CardHeader className="bg-gradient-to-r from-purple-600 to-blue-600">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-lg flex items-center gap-2">
                          <MapPin className="h-5 w-5 text-purple-600" />
                          {device.serial_number}
                        </CardTitle>
                        {vehicle && (
                          <div className="flex items-center gap-2 mt-2">
                            <Car className="h-4 w-4 text-blue-600" />
                            <Badge variant="secondary">
                              {vehicle.immatriculation} - {vehicle.marque} {vehicle.modele}
                            </Badge>
                          </div>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleOpenDialog(device)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(device.id)}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-4 space-y-3">
                    {device.email && (
                      <div className="flex items-center gap-2 text-sm">
                        <Mail className="h-4 w-4 text-gray-400" />
                        <span className="text-gray-700">{device.email}</span>
                      </div>
                    )}
                    {device.sn && (
                      <div className="flex items-center gap-2 text-sm">
                        <Hash className="h-4 w-4 text-gray-400" />
                        <span className="text-gray-600">SN: {device.sn}</span>
                      </div>
                    )}
                    {device.ck && (
                      <div className="flex items-center gap-2 text-sm">
                        <Key className="h-4 w-4 text-gray-400" />
                        <span className="text-gray-600">CK: {device.ck}</span>
                      </div>
                    )}
                    {device.notes && (
                      <p className="text-sm text-gray-600 italic mt-2">{device.notes}</p>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Pagination Controls */}
      {filteredDevices.length > devicesPerPage && (
        <div className="flex items-center justify-between mt-6">
          <div className="text-sm text-muted-foreground">
            Affichage de {startIndex + 1} à {Math.min(endIndex, filteredDevices.length)} sur {filteredDevices.length} boîtier{filteredDevices.length > 1 ? 's' : ''}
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

      {/* Message si aucun boîtier */}
      {filteredDevices.length === 0 && !loading && (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center text-gray-500 py-8">
              <MapPin className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>Aucun boîtier de géolocalisation trouvé</p>
              <Button
                onClick={() => handleOpenDialog()}
                variant="link"
                className="mt-2"
              >
                Ajouter le premier boîtier
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Dialogue d'ajout/édition */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MapPin className="h-6 w-6 text-purple-600" />
              {editingDevice ? "Modifier le boîtier" : "Ajouter un boîtier"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {/* Véhicule */}
            <div>
              <Label htmlFor="vehicle_id" className="flex items-center gap-2">
                <Car className="h-4 w-4" />
                Véhicule associé
              </Label>
              <select
                id="vehicle_id"
                value={formData.vehicle_id}
                onChange={(e) => setFormData({ ...formData, vehicle_id: e.target.value })}
                style={{
                  width: '100%',
                  marginTop: '0.25rem',
                  padding: '0.625rem 1rem',
                  backgroundColor: '#1e293b',
                  color: '#ffffff',
                  border: '2px solid rgba(168, 85, 247, 0.5)',
                  borderRadius: '0.5rem',
                  fontSize: '1rem',
                  lineHeight: '1.5rem',
                  cursor: 'pointer'
                }}
              >
                <option value="">-- Aucun véhicule --</option>
                {vehicles.map((vehicle) => (
                  <option key={vehicle.id} value={vehicle.id}>
                    {vehicle.immatriculation} - {vehicle.marque} {vehicle.modele}
                  </option>
                ))}
              </select>
            </div>

            {/* Numéro de série */}
            <div>
              <Label htmlFor="serial_number" className="flex items-center gap-2">
                <Hash className="h-4 w-4" />
                Numéro de série du boîtier *
              </Label>
              <Input
                id="serial_number"
                value={formData.serial_number}
                onChange={(e) => setFormData({ ...formData, serial_number: e.target.value })}
                placeholder="Ex: GPS-12345"
                required
              />
            </div>

            {/* Email */}
            <div>
              <Label htmlFor="email" className="flex items-center gap-2">
                <Mail className="h-4 w-4" />
                Email associé
              </Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="contact@example.com"
              />
            </div>

            {/* SN */}
            <div>
              <Label htmlFor="sn" className="flex items-center gap-2">
                <Hash className="h-4 w-4" />
                SN du boîtier
              </Label>
              <Input
                id="sn"
                value={formData.sn}
                onChange={(e) => setFormData({ ...formData, sn: e.target.value })}
                placeholder="Ex: SN123456789"
              />
            </div>

            {/* CK */}
            <div>
              <Label htmlFor="ck" className="flex items-center gap-2">
                <Key className="h-4 w-4" />
                CK du boîtier
              </Label>
              <Input
                id="ck"
                value={formData.ck}
                onChange={(e) => setFormData({ ...formData, ck: e.target.value })}
                placeholder="Ex: CK987654321"
              />
            </div>

            {/* Notes */}
            <div>
              <Label htmlFor="notes">Notes / Remarques</Label>
              <textarea
                id="notes"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Informations complémentaires..."
                className="w-full mt-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent min-h-[100px]"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              Annuler
            </Button>
            <Button
              onClick={handleSave}
              className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
            >
              {editingDevice ? "Mettre à jour" : "Ajouter"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
