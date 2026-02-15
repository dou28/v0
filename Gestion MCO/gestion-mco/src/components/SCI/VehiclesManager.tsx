import React, { useState } from 'react';
import { useSCI } from '../../contexts/SCIContext';
import { supabase } from '../../lib/supabase';
import { Car, Plus, Edit, Trash2, Search, User } from 'lucide-react';
import { toast } from 'sonner';
import { formatKilometrage, formatNomFamille, formatTitleCase } from "@/utils/formatters";

interface VehiclesManagerProps {
  isDarkMode?: boolean;
}

const VehiclesManager: React.FC<VehiclesManagerProps> = ({ isDarkMode = true }) => {
  const { vehicles, clients, organizationId, refreshVehicles } = useSCI();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState({
    immatriculation: '',
    marque: '',
    modele: '',
    annee: '',
    vin: '',
    proprietaire_id: ''
  });

  // Fonction pour formater l'immatriculation française (XX-XXX-XX)
  const formatImmatriculation = (value: string): string => {
    // Supprimer tous les caractères non alphanumériques
    const clean = value.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    // Limiter à 7 caractères (format français)
    const limited = clean.slice(0, 7);
    // Formater: XX-XXX-XX
    if (limited.length <= 2) {
      return limited;
    } else if (limited.length <= 5) {
      return `${limited.slice(0, 2)}-${limited.slice(2)}`;
    } else {
      return `${limited.slice(0, 2)}-${limited.slice(2, 5)}-${limited.slice(5)}`;
    }
  };

  // Fonction pour mettre en majuscule
  const toUpperCase = (value: string): string => {
    return value.toUpperCase();
  };

  // Fonction pour capitaliser (première lettre en majuscule)
  const capitalize = (value: string): string => {
    if (!value) return '';
    return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.immatriculation || !formData.marque || !formData.modele || !formData.proprietaire_id || !organizationId) {
      toast.error('Veuillez remplir tous les champs obligatoires');
      return;
    }

    try {
      const vehicleData = {
        immatriculation: formData.immatriculation.toUpperCase().replace(/[^A-Z0-9-]/g, ''),
        marque: formData.marque.toUpperCase(),
        modele: capitalize(formData.modele),
        annee: formData.annee ? parseInt(formData.annee) : null,
        vin: formData.vin ? formData.vin.toUpperCase() : null,
        proprietaire_id: formData.proprietaire_id,
        organization_id: organizationId
      };

      if (editingId) {
        const { error } = await supabase
          .from('vehicles_sci')
          .update(vehicleData)
          .eq('id', editingId);

        if (error) throw error;
        toast.success('Véhicule modifié');
      } else {
        const { error } = await supabase
          .from('vehicles_sci')
          .insert([vehicleData]);

        if (error) throw error;
        toast.success('Véhicule ajouté');
      }

      resetForm();
      refreshVehicles();
    } catch (error: any) {
      console.error('Erreur sauvegarde véhicule:', error);
      if (error.code === '23505') {
        toast.error('Cette immatriculation existe déjà');
      } else {
        toast.error('Erreur lors de la sauvegarde');
      }
    }
  };

  const handleEdit = (vehicle: any) => {
    setFormData({
      immatriculation: vehicle.immatriculation,
      marque: vehicle.marque,
      modele: vehicle.modele,
      annee: vehicle.annee?.toString() || '',
      vin: vehicle.vin || '',
      proprietaire_id: vehicle.proprietaire_id
    });
    setEditingId(vehicle.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce véhicule ?')) return;

    try {
      const { error } = await supabase
        .from('vehicles_sci')
        .delete()
        .eq('id', id);

      if (error) throw error;
      toast.success('Véhicule supprimé');
      refreshVehicles();
    } catch (error) {
      console.error('Erreur suppression véhicule:', error);
      toast.error('Erreur lors de la suppression');
    }
  };

  const resetForm = () => {
    setFormData({
      immatriculation: '',
      marque: '',
      modele: '',
      annee: '',
      vin: '',
      proprietaire_id: ''
    });
    setEditingId(null);
    setShowForm(false);
  };

  const getClientDisplay = (client: any) => {
    if (client.entreprise) return client.entreprise;
    return `${client.nom} ${client.prenom || ''}`.trim();
  };

  const getVehicleOwner = (vehicleId: string) => {
    const vehicle = vehicles.find(v => v.id === vehicleId);
    if (!vehicle) return null;
    return clients.find(c => c.id === vehicle.proprietaire_id);
  };

  const filteredVehicles = vehicles.filter(v => {
    const searchLower = searchTerm.toLowerCase();
    const owner = getVehicleOwner(v.id);
    const ownerName = owner ? getClientDisplay(owner) : '';
    return (
      v.immatriculation.toLowerCase().includes(searchLower) ||
      v.marque.toLowerCase().includes(searchLower) ||
      v.modele.toLowerCase().includes(searchLower) ||
      ownerName.toLowerCase().includes(searchLower)
    );
  });

  const cardClass = isDarkMode
    ? 'bg-white/5 backdrop-blur-xl border border-purple-500/30'
    : 'bg-white/80 backdrop-blur-xl border border-purple-300/50';

  const textClass = isDarkMode ? 'text-white' : 'text-slate-900';
  const textMutedClass = isDarkMode ? 'text-slate-300' : 'text-slate-600';
  const inputClass = isDarkMode 
    ? 'bg-white/10 text-white border-purple-500/30 placeholder-slate-400' 
    : 'bg-white text-slate-900 border-purple-300 placeholder-slate-500';

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-lg">
            <Car className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-3xl font-bold">VÉHICULES</h2>
            <p className={textMutedClass}>{vehicles.length} véhicule(s)</p>
          </div>
        </div>

        <button
          onClick={() => setShowForm(!showForm)}
          className="px-6 py-3 rounded-xl bg-gradient-to-r from-blue-500 to-cyan-500 text-white hover:shadow-lg hover:shadow-blue-500/50 transition-all duration-300 flex items-center gap-2 font-medium"
        >
          <Plus className="w-5 h-5" />
          <span>Nouveau véhicule</span>
        </button>
      </div>

      {/* Barre de recherche */}
      <div className={`${cardClass} rounded-xl p-4`}>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Rechercher par immatriculation, marque, modèle ou propriétaire..."
            className={`w-full pl-10 pr-4 py-3 rounded-lg ${inputClass} border focus:outline-none focus:ring-2 focus:ring-blue-500`}
          />
        </div>
      </div>

      {/* Formulaire */}
      {showForm && (
        <div className={`${cardClass} rounded-2xl p-6 shadow-2xl`}>
          <h3 className="text-xl font-bold mb-6">
            {editingId ? 'Modifier le véhicule' : 'Nouveau véhicule'}
          </h3>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={`block text-sm font-medium mb-2 ${textClass}`}>
                  Immatriculation *
                </label>
                <input
                  type="text"
                  value={formData.immatriculation}
                  onChange={(e) => setFormData({ ...formData, immatriculation: formatImmatriculation(e.target.value) })}
                  placeholder="HE-090-YD"
                  className={`w-full px-4 py-3 rounded-lg ${inputClass} border focus:outline-none focus:ring-2 focus:ring-blue-500`}
                  required
                />
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${textClass}`}>
                  Propriétaire *
                </label>
                <select
                  value={formData.proprietaire_id}
                  onChange={(e) => setFormData({ ...formData, proprietaire_id: e.target.value })}
                  className={`w-full px-4 py-3 rounded-lg ${inputClass} border focus:outline-none focus:ring-2 focus:ring-blue-500`}
                  required
                >
                  <option value="">Sélectionner un client</option>
                  {clients.map((client) => (
                    <option key={client.id} value={client.id}>
                      {getClientDisplay(client)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${textClass}`}>
                  Marque *
                </label>
                <input
                  type="text"
                  value={formData.marque}
                  onChange={(e) => setFormData({ ...formData, marque: toUpperCase(e.target.value) })}
                  placeholder="RENAULT, PEUGEOT..."
                  className={`w-full px-4 py-3 rounded-lg ${inputClass} border focus:outline-none focus:ring-2 focus:ring-blue-500`}
                  required
                />
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${textClass}`}>
                  Modèle *
                </label>
                <input
                  type="text"
                  value={formData.modele}
                  onChange={(e) => setFormData({ ...formData, modele: e.target.value })}
                  onBlur={(e) => setFormData({ ...formData, modele: capitalize(e.target.value) })}
                  placeholder="Clio, 308..."
                  className={`w-full px-4 py-3 rounded-lg ${inputClass} border focus:outline-none focus:ring-2 focus:ring-blue-500`}
                  required
                />
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${textClass}`}>
                  Année
                </label>
                <input
                  type="number"
                  value={formData.annee}
                  onChange={(e) => setFormData({ ...formData, annee: e.target.value })}
                  placeholder="2020"
                  min="1900"
                  max="2100"
                  className={`w-full px-4 py-3 rounded-lg ${inputClass} border focus:outline-none focus:ring-2 focus:ring-blue-500`}
                />
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${textClass}`}>
                  N° de châssis (VIN)
                </label>
                <input
                  type="text"
                  value={formData.vin}
                  onChange={(e) => setFormData({ ...formData, vin: toUpperCase(e.target.value) })}
                  placeholder="VF1RFD00123456789"
                  className={`w-full px-4 py-3 rounded-lg ${inputClass} border focus:outline-none focus:ring-2 focus:ring-blue-500`}
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <button
                type="button"
                onClick={resetForm}
                className={`px-6 py-3 rounded-lg ${cardClass} hover:bg-white/10 transition-all duration-300`}
              >
                Annuler
              </button>
              <button
                type="submit"
                className="px-6 py-3 rounded-lg bg-gradient-to-r from-green-500 to-emerald-500 text-white hover:shadow-lg hover:shadow-green-500/50 transition-all duration-300 font-medium"
              >
                {editingId ? 'Modifier' : 'Ajouter'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Liste des véhicules */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredVehicles.length === 0 ? (
          <div className={`col-span-full ${cardClass} rounded-2xl p-12 text-center`}>
            <Car className={`w-16 h-16 mx-auto mb-4 ${textMutedClass}`} />
            <p className={`text-lg ${textMutedClass}`}>
              {searchTerm ? 'Aucun véhicule trouvé' : 'Aucun véhicule enregistré'}
            </p>
          </div>
        ) : (
          filteredVehicles.map((vehicle) => {
            const owner = getVehicleOwner(vehicle.id);
            return (
              <div
                key={vehicle.id}
                className={`${cardClass} rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105`}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-lg">
                    <Car className="w-6 h-6 text-white" />
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleEdit(vehicle)}
                      className="p-2 rounded-lg bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 transition-colors"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(vehicle.id)}
                      className="p-2 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="text-2xl font-bold text-blue-400">
                    {vehicle.immatriculation}
                  </div>
                  <div className={`text-lg ${textClass}`}>
                    {formatTitleCase(vehicle.marque)} {formatTitleCase(vehicle.modele)}
                  </div>
                  {vehicle.annee && (
                    <div className={`text-sm ${textMutedClass}`}>
                      Année: {vehicle.annee}
                    </div>
                  )}
                  {owner && (
                    <div className="flex items-center gap-2 mt-3 pt-3 border-t border-purple-500/20">
                      <User className="w-4 h-4 text-purple-400 flex-shrink-0" />
                      <span className={`text-sm ${textClass} truncate`}>
                        {getClientDisplay(owner)}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default VehiclesManager;
