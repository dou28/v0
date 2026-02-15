import React, { useState, useEffect } from 'react';
import { useSCI } from '../../contexts/SCIContext';
import { supabase } from '../../lib/supabase';
import { Wrench, PaintBucket, Plus, DollarSign, Clock, Calculator, Eye, CheckCircle, Trash2, X, Edit } from 'lucide-react';
import { toast } from 'sonner';
import { formatKilometrage, formatNomFamille, formatTitleCase } from "@/utils/formatters";

interface Piece {
  id: string;
  nom: string;
  prix_unite: number;
  quantite: number;
}

interface InterventionsManagerProps {
  isDarkMode?: boolean;
  type?: 'mecanique' | 'carrosserie';
}

const InterventionsManager: React.FC<InterventionsManagerProps> = ({ isDarkMode = true, type }) => {
  const { interventions, clients, vehicles, techniciens, organizationId, refreshInterventions } = useSCI();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    type: type || 'mecanique',
    client_id: '',
    vehicule_id: '',
    descriptif: '',
    pieces: '',
    prix_pieces: '',
    temps_heures: '',
    taux_horaire: '50',
    technicien: ''
  });
  const [pieces, setPieces] = useState<Piece[]>([]);
  const [filteredVehicles, setFilteredVehicles] = useState<any[]>([]);
  const [calculatedTotal, setCalculatedTotal] = useState(0);
  const [selectedIntervention, setSelectedIntervention] = useState<any>(null);

  // Filtrer les véhicules quand le client change
  useEffect(() => {
    if (formData.client_id) {
      const filtered = vehicles.filter(v => v.proprietaire_id === formData.client_id);
      setFilteredVehicles(filtered);
      if (formData.vehicule_id && !filtered.find(v => v.id === formData.vehicule_id)) {
        setFormData(prev => ({ ...prev, vehicule_id: '' }));
      }
    } else {
      setFilteredVehicles([]);
      setFormData(prev => ({ ...prev, vehicule_id: '' }));
    }
  }, [formData.client_id, vehicles]);

  // Calcul automatique du total des pièces
  useEffect(() => {
    const totalPieces = pieces.reduce((sum, piece) => {
      return sum + (piece.prix_unite * piece.quantite);
    }, 0);
    setFormData(prev => ({ ...prev, prix_pieces: totalPieces.toFixed(2) }));
  }, [pieces]);

  // Calcul automatique du total
  useEffect(() => {
    const prixPieces = parseFloat(formData.prix_pieces) || 0;
    const tempsHeures = parseFloat(formData.temps_heures) || 0;
    const tauxHoraire = parseFloat(formData.taux_horaire) || 0;
    const total = (tempsHeures * tauxHoraire) + prixPieces;
    setCalculatedTotal(total);
  }, [formData.prix_pieces, formData.temps_heures, formData.taux_horaire]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.client_id || !formData.vehicule_id || !formData.descriptif || !organizationId) {
      toast.error('Veuillez remplir tous les champs obligatoires');
      return;
    }

    try {
      // Formater les pièces en texte pour sauvegarde
      const piecesText = pieces.length > 0 
        ? pieces.map(p => `${p.nom} (${p.quantite}x ${p.prix_unite.toFixed(2)}€ = ${(p.prix_unite * p.quantite).toFixed(2)}€)`).join('\n')
        : null;

      const interventionData: any = {
        type: formData.type,
        client_id: formData.client_id,
        vehicule_id: formData.vehicule_id,
        descriptif: formData.descriptif,
        pieces: piecesText,
        prix_pieces: parseFloat(formData.prix_pieces) || 0,
        temps_heures: parseFloat(formData.temps_heures) || 0,
        taux_horaire: parseFloat(formData.taux_horaire) || 50,
        technicien: formData.technicien || null,
        organization_id: organizationId
      };

      if (editingId) {
        // Mode édition : UPDATE
        const { error } = await supabase
          .from('interventions_sci')
          .update(interventionData)
          .eq('id', editingId);

        if (error) throw error;
        toast.success('Intervention modifiée');
      } else {
        // Mode création : INSERT
        interventionData.statut = 'en_cours';
        const { error } = await supabase
          .from('interventions_sci')
          .insert([interventionData]);

        if (error) throw error;
        toast.success('Intervention créée');
      }

      resetForm();
      refreshInterventions();
    } catch (error) {
      console.error('Erreur création intervention:', error);
      toast.error('Erreur lors de la création');
    }
  };

  const handleChangeStatus = async (id: string, newStatus: string) => {
    try {
      const updateData: any = { statut: newStatus };
      if (newStatus === 'fini') {
        updateData.date_fin = new Date().toISOString();
      }

      const { error } = await supabase
        .from('interventions_sci')
        .update(updateData)
        .eq('id', id);

      if (error) throw error;

      toast.success(`Intervention ${newStatus === 'fini' ? 'terminée' : 'rouverte'}`);
      refreshInterventions();
    } catch (error) {
      console.error('Erreur changement statut:', error);
      toast.error('Erreur lors du changement');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette intervention ?')) return;

    try {
      const { error } = await supabase
        .from('interventions_sci')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast.success('Intervention supprimée');
      refreshInterventions();
    } catch (error) {
      console.error('Erreur suppression intervention:', error);
      toast.error('Erreur lors de la suppression');
    }
  };

  const handleEdit = (intervention: any) => {
    setFormData({
      type: intervention.type,
      client_id: intervention.client_id,
      vehicule_id: intervention.vehicule_id,
      descriptif: intervention.descriptif,
      pieces: intervention.pieces || '',
      prix_pieces: intervention.prix_pieces?.toString() || '',
      temps_heures: intervention.temps_heures?.toString() || '',
      taux_horaire: intervention.taux_horaire?.toString() || '50',
      technicien: intervention.technicien || ''
    });
    // Réinitialiser les pièces (l'utilisateur devra les rééditer)
    setPieces([]);
    setEditingId(intervention.id);
    setShowForm(true);
  };

  const resetForm = () => {
    setFormData({
      type: type || 'mecanique',
      client_id: '',
      vehicule_id: '',
      descriptif: '',
      pieces: '',
      prix_pieces: '',
      temps_heures: '',
      taux_horaire: '50',
      technicien: ''
    });
    setPieces([]);
    setEditingId(null);
    setShowForm(false);
  };

  const getClientDisplay = (client: any) => {
    if (client.entreprise) return formatNomFamille(client.entreprise);
    return `${formatTitleCase(client.prenom || '')} ${formatNomFamille(client.nom)}`.trim();
  };

  const getClient = (id: string) => clients.find(c => c.id === id);
  const getVehicle = (id: string) => vehicles.find(v => v.id === id);

  const filteredInterventions = interventions.filter(i => !type || i.type === type);

  const cardClass = isDarkMode
    ? 'bg-white/5 backdrop-blur-xl border border-purple-500/30'
    : 'bg-white/80 backdrop-blur-xl border border-purple-300/50';

  const textClass = isDarkMode ? 'text-white' : 'text-slate-900';
  const textMutedClass = isDarkMode ? 'text-slate-300' : 'text-slate-600';
  const inputClass = isDarkMode 
    ? 'bg-white/10 text-white border-purple-500/30 placeholder-slate-400' 
    : 'bg-white text-slate-900 border-purple-300 placeholder-slate-500';

  const typeConfig = formData.type === 'mecanique' 
    ? { icon: Wrench, color: 'purple', gradient: 'from-purple-500 to-purple-600' }
    : { icon: PaintBucket, color: 'pink', gradient: 'from-pink-500 to-rose-600' };

  const Icon = typeConfig.icon;

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${typeConfig.gradient} flex items-center justify-center shadow-lg`}>
            <Icon className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-3xl font-bold uppercase">
              {type || 'Interventions'}
            </h2>
            <p className={textMutedClass}>{filteredInterventions.length} intervention(s)</p>
          </div>
        </div>

        <button
          onClick={() => setShowForm(!showForm)}
          className={`px-6 py-3 rounded-xl bg-gradient-to-r ${typeConfig.gradient} text-white hover:shadow-lg hover:shadow-${typeConfig.color}-500/50 transition-all duration-300 flex items-center gap-2 font-medium`}
        >
          <Plus className="w-5 h-5" />
          <span>Nouvelle intervention</span>
        </button>
      </div>

      {/* Formulaire intelligent */}
      {showForm && (
        <div className={`${cardClass} rounded-2xl p-6 shadow-2xl`}>
          <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
            <Icon className={`w-5 h-5 text-${typeConfig.color}-400`} />
            {editingId ? `Modifier l'intervention ${type}` : `Nouvelle intervention ${type}`}
          </h3>

          <form onSubmit={handleSubmit} className="space-y-6">
            {!type && (
              <div>
                <label className={`block text-sm font-medium mb-2 ${textClass}`}>
                  Type *
                </label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                  className={`w-full px-4 py-3 rounded-lg ${inputClass} border focus:outline-none focus:ring-2 focus:ring-purple-500`}
                >
                  <option value="mecanique">Mécanique</option>
                  <option value="carrosserie">Carrosserie</option>
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={`block text-sm font-medium mb-2 ${textClass}`}>
                  Client *
                </label>
                <select
                  value={formData.client_id}
                  onChange={(e) => setFormData({ ...formData, client_id: e.target.value })}
                  className={`w-full px-4 py-3 rounded-lg ${inputClass} border focus:outline-none focus:ring-2 focus:ring-purple-500`}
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
                  Véhicule *
                  {formData.client_id && filteredVehicles.length === 0 && (
                    <span className="ml-2 text-xs text-orange-400">
                      (Aucun véhicule pour ce client)
                    </span>
                  )}
                </label>
                <select
                  value={formData.vehicule_id}
                  onChange={(e) => setFormData({ ...formData, vehicule_id: e.target.value })}
                  className={`w-full px-4 py-3 rounded-lg ${inputClass} border focus:outline-none focus:ring-2 focus:ring-purple-500`}
                  required
                  disabled={!formData.client_id}
                >
                  <option value="">
                    {formData.client_id ? 'Sélectionner un véhicule' : 'Sélectionnez d\'abord un client'}
                  </option>
                  {filteredVehicles.map((vehicle) => (
                    <option key={vehicle.id} value={vehicle.id}>
                      {vehicle.immatriculation} - {formatTitleCase(vehicle.marque)} {formatTitleCase(vehicle.modele)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className={`block text-sm font-medium mb-2 ${textClass}`}>
                Descriptif de l'intervention *
              </label>
              <textarea
                value={formData.descriptif}
                onChange={(e) => setFormData({ ...formData, descriptif: e.target.value })}
                placeholder="Décrivez l'intervention..."
                className={`w-full px-4 py-3 rounded-lg ${inputClass} border focus:outline-none focus:ring-2 focus:ring-purple-500`}
                rows={3}
                required
              />
            </div>

            {/* Section Pièces */}
            <div className="md:col-span-2">
              <div className="flex items-center justify-between mb-3">
                <label className={`block text-sm font-medium ${textClass}`}>
                  Pièces utilisées
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setPieces([...pieces, { id: Date.now().toString(), nom: '', prix_unite: 0, quantite: 1 }]);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-purple-500 to-purple-600 text-white hover:shadow-lg hover:shadow-purple-500/50 transition-all duration-300 flex items-center gap-2 text-sm"
                >
                  <Plus className="w-4 h-4" />
                  <span>Ajouter une pièce</span>
                </button>
              </div>

              {pieces.length === 0 ? (
                <div className={`${cardClass} rounded-lg p-6 text-center`}>
                  <p className={`text-sm ${textMutedClass}`}>Aucune pièce ajoutée. Cliquez sur "Ajouter une pièce" pour commencer.</p>
                </div>
              ) : (
                <div className={`${cardClass} rounded-lg p-4`}>
                  <div className="space-y-3">
                    {pieces.map((piece, index) => (
                      <div key={piece.id} className="grid grid-cols-12 gap-2 items-end">
                        <div className="col-span-5">
                          <label className={`block text-xs font-medium mb-1 ${textMutedClass}`}>
                            Nom de la pièce
                          </label>
                          <input
                            type="text"
                            value={piece.nom}
                            onChange={(e) => {
                              const updated = [...pieces];
                              updated[index].nom = e.target.value;
                              setPieces(updated);
                            }}
                            placeholder="Ex: Filtre à huile"
                            className={`w-full px-3 py-2 rounded-lg ${inputClass} border focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm`}
                          />
                        </div>
                        <div className="col-span-3">
                          <label className={`block text-xs font-medium mb-1 ${textMutedClass}`}>
                            Prix unitaire (€)
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            value={piece.prix_unite || ''}
                            onChange={(e) => {
                              const updated = [...pieces];
                              updated[index].prix_unite = parseFloat(e.target.value) || 0;
                              setPieces(updated);
                            }}
                            placeholder="0.00"
                            className={`w-full px-3 py-2 rounded-lg ${inputClass} border focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm`}
                          />
                        </div>
                        <div className="col-span-2">
                          <label className={`block text-xs font-medium mb-1 ${textMutedClass}`}>
                            Quantité
                          </label>
                          <input
                            type="number"
                            min="1"
                            value={piece.quantite || 1}
                            onChange={(e) => {
                              const updated = [...pieces];
                              updated[index].quantite = parseInt(e.target.value) || 1;
                              setPieces(updated);
                            }}
                            placeholder="1"
                            className={`w-full px-3 py-2 rounded-lg ${inputClass} border focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm`}
                          />
                        </div>
                        <div className="col-span-1">
                          <label className={`block text-xs font-medium mb-1 ${textMutedClass}`}>
                            Total
                          </label>
                          <div className={`px-3 py-2 rounded-lg bg-white/5 ${textClass} text-sm font-medium`}>
                            {(piece.prix_unite * piece.quantite).toFixed(2)}€
                          </div>
                        </div>
                        <div className="col-span-1">
                          <button
                            type="button"
                            onClick={() => {
                              setPieces(pieces.filter((_, i) => i !== index));
                            }}
                            className="w-full p-2 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors flex items-center justify-center"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className={`mt-4 pt-4 border-t border-purple-500/20 flex justify-end`}>
                    <div className="text-right">
                      <span className={`text-sm ${textMutedClass}`}>Total des pièces : </span>
                      <span className={`text-lg font-bold ${textClass}`}>
                        {pieces.reduce((sum, piece) => sum + (piece.prix_unite * piece.quantite), 0).toFixed(2)} €
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className={`block text-sm font-medium mb-2 ${textClass}`}>
                  Temps estimé (heures)
                </label>
                <div className="relative">
                  <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    type="number"
                    step="0.5"
                    value={formData.temps_heures}
                    onChange={(e) => setFormData({ ...formData, temps_heures: e.target.value })}
                    placeholder="0"
                    className={`w-full pl-10 pr-4 py-3 rounded-lg ${inputClass} border focus:outline-none focus:ring-2 focus:ring-purple-500`}
                  />
                </div>
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${textClass}`}>
                  Taux horaire (€/h)
                </label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    type="number"
                    step="0.01"
                    value={formData.taux_horaire}
                    onChange={(e) => setFormData({ ...formData, taux_horaire: e.target.value })}
                    placeholder="50.00"
                    className={`w-full pl-10 pr-4 py-3 rounded-lg ${inputClass} border focus:outline-none focus:ring-2 focus:ring-purple-500`}
                  />
                </div>
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${textClass}`}>
                  Technicien
                </label>
                <select
                  value={formData.technicien}
                  onChange={(e) => setFormData({ ...formData, technicien: e.target.value })}
                  className={`w-full px-4 py-3 rounded-lg ${inputClass} border focus:outline-none focus:ring-2 focus:ring-purple-500`}
                >
                  <option value="">Sélectionner un technicien</option>
                  {techniciens
                    .filter(t => !type || t.type === type)
                    .map((technicien) => (
                      <option key={technicien.id} value={technicien.id}>
                        {formatTitleCase(technicien.prenom || '')} {formatNomFamille(technicien.nom)}
                      </option>
                    ))}
                </select>
              </div>
            </div>

            <div className={`${cardClass} rounded-xl p-4 flex items-center justify-between`}>
              <div className="flex items-center gap-3">
                <Calculator className="w-6 h-6 text-green-400" />
                <span className={`text-lg font-medium ${textClass}`}>Total calculé automatiquement</span>
              </div>
              <div className="text-3xl font-bold text-green-400">
                {calculatedTotal.toFixed(2)} €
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
                {editingId ? 'Modifier l\'intervention' : 'Créer l\'intervention'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Liste des interventions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filteredInterventions.length === 0 ? (
          <div className={`col-span-full ${cardClass} rounded-2xl p-12 text-center`}>
            <Icon className={`w-16 h-16 mx-auto mb-4 ${textMutedClass}`} />
            <p className={`text-lg ${textMutedClass}`}>Aucune intervention</p>
          </div>
        ) : (
          filteredInterventions.map((inter) => {
            const client = getClient(inter.client_id);
            const vehicle = getVehicle(inter.vehicule_id);
            
            return (
              <div
                key={inter.id}
                className={`${cardClass} rounded-xl p-4 shadow-lg hover:shadow-2xl transition-all duration-300 hover:scale-[1.02]`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className={`px-3 py-1 rounded-lg bg-gradient-to-r ${inter.type === 'mecanique' ? 'from-purple-500 to-purple-600' : 'from-pink-500 to-rose-600'} text-white text-xs font-medium uppercase`}>
                    {inter.type}
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${inter.statut === 'fini' ? 'bg-green-500/20 text-green-400 border border-green-500/30' : 'bg-orange-500/20 text-orange-400 border border-orange-500/30'}`}>
                    {inter.statut === 'fini' ? 'Terminé' : 'En cours'}
                  </span>
                </div>

                {client && (
                  <div className={`text-sm font-medium ${textClass} mb-1`}>
                    {getClientDisplay(client)}
                  </div>
                )}
                {vehicle && (
                  <div className={`text-sm ${textMutedClass} mb-3`}>
                    {vehicle.immatriculation} - {formatTitleCase(vehicle.marque)} {formatTitleCase(vehicle.modele)}
                  </div>
                )}

                <div className={`text-sm ${textMutedClass} mb-3 line-clamp-2`}>
                  {formatTitleCase(inter.descriptif)}
                </div>

                <div className="flex items-center justify-between mb-3 pt-3 border-t border-purple-500/20">
                  <span className={`text-sm ${textMutedClass}`}>Total</span>
                  <span className="text-2xl font-bold text-green-400">
                    {inter.total.toFixed(2)} €
                  </span>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => setSelectedIntervention(inter)}
                    className="flex-1 px-3 py-2 rounded-lg bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 transition-all duration-300 flex items-center justify-center gap-2 text-sm"
                  >
                    <Eye className="w-4 h-4" />
                    Détails
                  </button>
                  <button
                    onClick={() => handleEdit(inter)}
                    className="px-3 py-2 rounded-lg bg-purple-500/20 text-purple-400 hover:bg-purple-500/30 transition-all duration-300"
                    title="Modifier"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  {inter.statut === 'en_cours' ? (
                    <button
                      onClick={() => handleChangeStatus(inter.id, 'fini')}
                      className="flex-1 px-3 py-2 rounded-lg bg-green-500/20 text-green-400 hover:bg-green-500/30 transition-all duration-300 flex items-center justify-center gap-2 text-sm"
                    >
                      <CheckCircle className="w-4 h-4" />
                      Terminer
                    </button>
                  ) : (
                    <button
                      onClick={() => handleChangeStatus(inter.id, 'en_cours')}
                      className="flex-1 px-3 py-2 rounded-lg bg-orange-500/20 text-orange-400 hover:bg-orange-500/30 transition-all duration-300 flex items-center justify-center gap-2 text-sm"
                    >
                      <Clock className="w-4 h-4" />
                      Rouvrir
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(inter.id)}
                    className="px-3 py-2 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-all duration-300"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Modal Détails */}
      {selectedIntervention && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setSelectedIntervention(null)}>
          <div className={`${cardClass} rounded-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl`} onClick={(e) => e.stopPropagation()}>
            <h3 className="text-2xl font-bold mb-6">Détails de l'intervention</h3>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className={`text-sm ${textMutedClass}`}>Type</span>
                  <div className={`text-lg ${textClass} font-medium capitalize`}>{formatTitleCase(selectedIntervention.type)}</div>
                </div>
                <div>
                  <span className={`text-sm ${textMutedClass}`}>Statut</span>
                  <div className="mt-1">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${selectedIntervention.statut === 'fini' ? 'bg-green-500/20 text-green-400 border border-green-500/30' : 'bg-orange-500/20 text-orange-400 border border-orange-500/30'}`}>
                      {selectedIntervention.statut === 'fini' ? 'Terminé' : 'En cours'}
                    </span>
                  </div>
                </div>
              </div>

              <div className={`border-t border-purple-500/20 pt-4`}>
                <span className={`text-sm ${textMutedClass}`}>Client</span>
                <div className={`text-lg ${textClass}`}>
                  {getClient(selectedIntervention.client_id) && getClientDisplay(getClient(selectedIntervention.client_id)!)}
                </div>
              </div>

              <div>
                <span className={`text-sm ${textMutedClass}`}>Véhicule</span>
                <div className={`text-lg ${textClass}`}>
                  {getVehicle(selectedIntervention.vehicule_id) && 
                    `${getVehicle(selectedIntervention.vehicule_id)!.immatriculation} - ${formatTitleCase(getVehicle(selectedIntervention.vehicule_id)!.marque)} ${formatTitleCase(getVehicle(selectedIntervention.vehicule_id)!.modele)}`
                  }
                </div>
              </div>

              <div>
                <span className={`text-sm ${textMutedClass}`}>Descriptif</span>
                <div className={`text-base ${textClass} mt-1`}>{formatTitleCase(selectedIntervention.descriptif)}</div>
              </div>

              {selectedIntervention.pieces && (
                <div>
                  <span className={`text-sm ${textMutedClass}`}>Pièces utilisées</span>
                  <div className={`text-base ${textClass} mt-1 whitespace-pre-wrap`}>{selectedIntervention.pieces}</div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className={`text-sm ${textMutedClass}`}>Prix des pièces</span>
                  <div className={`text-lg ${textClass}`}>{selectedIntervention.prix_pieces.toFixed(2)} €</div>
                </div>
                <div>
                  <span className={`text-sm ${textMutedClass}`}>Temps estimé</span>
                  <div className={`text-lg ${textClass}`}>{selectedIntervention.temps_heures}h</div>
                </div>
                <div>
                  <span className={`text-sm ${textMutedClass}`}>Taux horaire</span>
                  <div className={`text-lg ${textClass}`}>{selectedIntervention.taux_horaire.toFixed(2)} €/h</div>
                </div>
                {selectedIntervention.technicien && (() => {
                  const technicien = techniciens.find(t => t.id === selectedIntervention.technicien);
                  return technicien ? (
                    <div>
                      <span className={`text-sm ${textMutedClass}`}>Technicien</span>
                      <div className={`text-lg ${textClass}`}>{formatTitleCase(technicien.prenom || '')} {formatNomFamille(technicien.nom)}</div>
                    </div>
                  ) : null;
                })()}
              </div>

              <div className={`${cardClass} rounded-lg p-4 border-t border-purple-500/20`}>
                <div className="flex items-center justify-between">
                  <span className={`text-lg ${textClass} font-medium`}>TOTAL</span>
                  <span className="text-3xl font-bold text-green-400">
                    {selectedIntervention.total.toFixed(2)} €
                  </span>
                </div>
              </div>

              <button
                onClick={() => setSelectedIntervention(null)}
                className="w-full px-6 py-3 rounded-lg bg-gradient-to-r from-purple-500 to-blue-500 text-white hover:shadow-lg hover:shadow-purple-500/50 transition-all duration-300 font-medium"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default InterventionsManager;
