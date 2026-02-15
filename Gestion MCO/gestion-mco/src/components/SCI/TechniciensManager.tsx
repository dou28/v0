import React, { useState } from 'react';
import { useSCI } from '../../contexts/SCIContext';
import { supabase } from '../../lib/supabase';
import { HardHat, Plus, Edit, Trash2, Search, Calendar, Wrench, PaintBucket } from 'lucide-react';
import { toast } from 'sonner';
import { formatKilometrage, formatNomFamille, formatTitleCase } from "@/utils/formatters";

interface TechniciensManagerProps {
  isDarkMode?: boolean;
}

const TechniciensManager: React.FC<TechniciensManagerProps> = ({ isDarkMode = true }) => {
  const { techniciens, organizationId, refreshTechniciens } = useSCI();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState({
    nom: '',
    prenom: '',
    date_debut: '',
    type: 'mecanique' as 'mecanique' | 'carrosserie'
  });

  // Fonction pour formater la date (12102025 → 12/10/2025)
  const formatDate = (value: string): string => {
    // Supprimer tous les caractères non numériques
    const numbers = value.replace(/\D/g, '');
    // Limiter à 8 chiffres (JJMMAAAA)
    const limited = numbers.slice(0, 8);
    
    if (limited.length <= 2) {
      return limited;
    } else if (limited.length <= 4) {
      return `${limited.slice(0, 2)}/${limited.slice(2)}`;
    } else {
      return `${limited.slice(0, 2)}/${limited.slice(2, 4)}/${limited.slice(4)}`;
    }
  };

  // Fonction pour convertir la date formatée en format ISO (YYYY-MM-DD)
  const formatDateToISO = (dateStr: string): string => {
    const cleaned = dateStr.replace(/\D/g, '');
    if (cleaned.length === 8) {
      const day = cleaned.slice(0, 2);
      const month = cleaned.slice(2, 4);
      const year = cleaned.slice(4, 8);
      return `${year}-${month}-${day}`;
    }
    return '';
  };

  // Fonction pour convertir la date ISO en format affiché (DD/MM/YYYY)
  const formatDateFromISO = (isoDate: string): string => {
    if (!isoDate) return '';
    const [year, month, day] = isoDate.split('T')[0].split('-');
    return `${day}/${month}/${year}`;
  };

  // Fonction pour capitaliser (première lettre en majuscule)
  const capitalize = (value: string): string => {
    if (!value) return '';
    return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
  };

  // Fonction pour mettre en majuscule
  const toUpperCase = (value: string): string => {
    return value.toUpperCase();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.nom || !formData.date_debut || !organizationId) {
      toast.error('Le nom et la date de début sont obligatoires');
      return;
    }

    // Convertir la date formatée en format ISO
    const dateISO = formatDateToISO(formData.date_debut);
    if (!dateISO) {
      toast.error('Date invalide');
      return;
    }

    try {
      const technicienData = {
        nom: formData.nom,
        prenom: formData.prenom || null,
        date_debut: dateISO,
        type: formData.type,
        organization_id: organizationId
      };

      if (editingId) {
        const { error } = await supabase
          .from('techniciens_sci')
          .update(technicienData)
          .eq('id', editingId);

        if (error) throw error;
        toast.success('Technicien modifié');
      } else {
        const { error } = await supabase
          .from('techniciens_sci')
          .insert([technicienData]);

        if (error) throw error;
        toast.success('Technicien ajouté');
      }

      resetForm();
      refreshTechniciens();
    } catch (error) {
      console.error('Erreur sauvegarde technicien:', error);
      toast.error('Erreur lors de la sauvegarde');
    }
  };

  const handleEdit = (technicien: any) => {
    setFormData({
      nom: technicien.nom,
      prenom: technicien.prenom || '',
      date_debut: formatDateFromISO(technicien.date_debut),
      type: technicien.type
    });
    setEditingId(technicien.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce technicien ?')) return;

    try {
      const { error } = await supabase
        .from('techniciens_sci')
        .delete()
        .eq('id', id);

      if (error) throw error;
      toast.success('Technicien supprimé');
      refreshTechniciens();
    } catch (error: any) {
      console.error('Erreur suppression technicien:', error);
      if (error.code === '23503') {
        toast.error('Impossible de supprimer : ce technicien a des interventions associées');
      } else {
        toast.error('Erreur lors de la suppression');
      }
    }
  };

  const resetForm = () => {
    setFormData({
      nom: '',
      prenom: '',
      date_debut: '',
      type: 'mecanique'
    });
    setEditingId(null);
    setShowForm(false);
  };

  const filteredTechniciens = techniciens.filter(t => {
    const searchLower = searchTerm.toLowerCase();
    return (
      t.nom.toLowerCase().includes(searchLower) ||
      (t.prenom && t.prenom.toLowerCase().includes(searchLower)) ||
      t.type.toLowerCase().includes(searchLower)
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
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center shadow-lg">
            <HardHat className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-3xl font-bold">TECHNICIENS</h2>
            <p className={textMutedClass}>{techniciens.length} technicien(s)</p>
          </div>
        </div>

        <button
          onClick={() => setShowForm(!showForm)}
          className="px-6 py-3 rounded-xl bg-gradient-to-r from-purple-500 to-purple-600 text-white hover:shadow-lg hover:shadow-purple-500/50 transition-all duration-300 flex items-center gap-2 font-medium"
        >
          <Plus className="w-5 h-5" />
          <span>Nouveau technicien</span>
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
            placeholder="Rechercher un technicien..."
            className={`w-full pl-10 pr-4 py-3 rounded-lg ${inputClass} border focus:outline-none focus:ring-2 focus:ring-purple-500`}
          />
        </div>
      </div>

      {/* Formulaire */}
      {showForm && (
        <div className={`${cardClass} rounded-2xl p-6 shadow-2xl`}>
          <h3 className="text-xl font-bold mb-6">
            {editingId ? 'Modifier le technicien' : 'Nouveau technicien'}
          </h3>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={`block text-sm font-medium mb-2 ${textClass}`}>
                  Nom *
                </label>
                <input
                  type="text"
                  value={formData.nom}
                  onChange={(e) => setFormData({ ...formData, nom: toUpperCase(e.target.value) })}
                  placeholder="DUPONT"
                  className={`w-full px-4 py-3 rounded-lg ${inputClass} border focus:outline-none focus:ring-2 focus:ring-purple-500`}
                  required
                />
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${textClass}`}>
                  Prénom
                </label>
                <input
                  type="text"
                  value={formData.prenom}
                  onChange={(e) => setFormData({ ...formData, prenom: e.target.value })}
                  onBlur={(e) => setFormData({ ...formData, prenom: capitalize(e.target.value) })}
                  placeholder="Jean"
                  className={`w-full px-4 py-3 rounded-lg ${inputClass} border focus:outline-none focus:ring-2 focus:ring-purple-500`}
                />
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${textClass}`}>
                  Date de début *
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    type="text"
                    value={formData.date_debut}
                    onChange={(e) => setFormData({ ...formData, date_debut: formatDate(e.target.value) })}
                    placeholder="12/10/2025"
                    className={`w-full pl-10 pr-4 py-3 rounded-lg ${inputClass} border focus:outline-none focus:ring-2 focus:ring-purple-500`}
                    required
                  />
                </div>
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${textClass}`}>
                  Type *
                </label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value as 'mecanique' | 'carrosserie' })}
                  className={`w-full px-4 py-3 rounded-lg ${inputClass} border focus:outline-none focus:ring-2 focus:ring-purple-500`}
                  required
                >
                  <option value="mecanique">Mécanique</option>
                  <option value="carrosserie">Carrosserie</option>
                </select>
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

      {/* Liste des techniciens */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredTechniciens.length === 0 ? (
          <div className={`col-span-full ${cardClass} rounded-2xl p-12 text-center`}>
            <HardHat className={`w-16 h-16 mx-auto mb-4 ${textMutedClass}`} />
            <p className={`text-lg ${textMutedClass}`}>
              {searchTerm ? 'Aucun technicien trouvé' : 'Aucun technicien enregistré'}
            </p>
          </div>
        ) : (
          filteredTechniciens.map((technicien) => (
            <div
              key={technicien.id}
              className={`${cardClass} rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105`}
            >
              <div className="flex items-start justify-between mb-4">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${technicien.type === 'mecanique' ? 'bg-gradient-to-br from-blue-500 to-cyan-500' : 'bg-gradient-to-br from-purple-500 to-pink-500'} shadow-lg`}>
                  {technicien.type === 'mecanique' ? <Wrench className="w-6 h-6 text-white" /> : <PaintBucket className="w-6 h-6 text-white" />}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleEdit(technicien)}
                    className="p-2 rounded-lg bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 transition-colors"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(technicien.id)}
                    className="p-2 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                <div className={`text-xl font-bold ${textClass}`}>
                  {formatTitleCase(technicien.prenom || '')} {formatNomFamille(technicien.nom)}
                </div>

                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-green-400 flex-shrink-0" />
                  <span className={`text-sm ${textMutedClass}`}>
                    {formatDateFromISO(technicien.date_debut)}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {technicien.type === 'mecanique' ? (
                    <Wrench className="w-4 h-4 text-blue-400 flex-shrink-0" />
                  ) : (
                    <PaintBucket className="w-4 h-4 text-purple-400 flex-shrink-0" />
                  )}
                  <span className={`text-sm font-medium ${textMutedClass}`}>
                    {formatTitleCase(technicien.type)}
                  </span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default TechniciensManager;
