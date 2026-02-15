import React, { useState } from 'react';
import { useSCI } from '../../contexts/SCIContext';
import { supabase } from '../../lib/supabase';
import { DollarSign, Plus, Edit, Trash2, Receipt } from 'lucide-react';
import { toast } from 'sonner';
import { formatDateFr } from '@/utils/formatters';

interface DepensesManagerProps {
  isDarkMode?: boolean;
}

const DepensesManager: React.FC<DepensesManagerProps> = ({ isDarkMode = true }) => {
  const { depenses, organizationId, refreshDepenses } = useSCI();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    produit: '',
    entreprise: '',
    prix_unite: '',
    quantite: '1',
    tva_taux: '20',
    type: 'mecanique' as 'mecanique' | 'carrosserie',
    date: new Date().toISOString().split('T')[0]
  });

  const cardClass = isDarkMode
    ? 'bg-white/5 backdrop-blur-xl border border-purple-500/30'
    : 'bg-white/80 backdrop-blur-xl border border-purple-300/50';

  const textClass = isDarkMode ? 'text-white' : 'text-slate-900';
  const textMutedClass = isDarkMode ? 'text-slate-300' : 'text-slate-600';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.produit || !formData.prix_unite || !organizationId) {
      toast.error('Veuillez remplir tous les champs obligatoires');
      return;
    }

    try {
      const depenseData = {
        organization_id: organizationId,
        produit: formData.produit,
        entreprise: formData.entreprise || null,
        prix_unite: parseFloat(formData.prix_unite),
        quantite: parseInt(formData.quantite) || 1,
        tva_taux: parseFloat(formData.tva_taux) || 20,
        type: formData.type,
        date: formData.date
      };

      if (editingId) {
        const { error } = await supabase
          .from('depenses_sci')
          .update(depenseData)
          .eq('id', editingId);

        if (error) throw error;
        toast.success('Dépense modifiée');
      } else {
        const { error } = await supabase
          .from('depenses_sci')
          .insert([depenseData]);

        if (error) throw error;
        toast.success('Dépense ajoutée');
      }

      resetForm();
      refreshDepenses();
    } catch (error) {
      console.error('Erreur:', error);
      toast.error('Erreur lors de la sauvegarde');
    }
  };

  const resetForm = () => {
    setFormData({
      produit: '',
      entreprise: '',
      prix_unite: '',
      quantite: '1',
      tva_taux: '20',
      type: 'mecanique',
      date: new Date().toISOString().split('T')[0]
    });
    setEditingId(null);
    setShowForm(false);
  };

  const handleEdit = (depense: any) => {
    setFormData({
      produit: depense.produit,
      entreprise: depense.entreprise || '',
      prix_unite: depense.prix_unite.toString(),
      quantite: depense.quantite.toString(),
      tva_taux: depense.tva_taux.toString(),
      type: depense.type,
      date: depense.date
    });
    setEditingId(depense.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Supprimer cette dépense ?')) return;

    try {
      const { error } = await supabase
        .from('depenses_sci')
        .delete()
        .eq('id', id);

      if (error) throw error;
      toast.success('Dépense supprimée');
      refreshDepenses();
    } catch (error) {
      console.error('Erreur:', error);
      toast.error('Erreur lors de la suppression');
    }
  };

  const calculateTotalHT = (depense: any) => {
    return depense.prix_unite * depense.quantite;
  };

  const calculateTotalTTC = (depense: any) => {
    const ht = calculateTotalHT(depense);
    return ht * (1 + depense.tva_taux / 100);
  };

  const depensesMecanique = depenses.filter(d => d.type === 'mecanique');
  const depensesCarrosserie = depenses.filter(d => d.type === 'carrosserie');

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
            GESTION DES DÉPENSES
          </h2>
          <p className={`text-sm ${textMutedClass} mt-1`}>
            Enregistrez vos dépenses (pièces, produits, etc.)
          </p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className={`${cardClass} px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-white/10 transition-all`}
        >
          <Plus className="w-4 h-4" />
          <span>Nouvelle dépense</span>
        </button>
      </div>

      {/* Formulaire */}
      {showForm && (
        <div className={`${cardClass} rounded-2xl p-6`}>
          <h3 className={`text-xl font-bold mb-4 ${textClass}`}>
            {editingId ? 'Modifier la dépense' : 'Nouvelle dépense'}
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={`block text-sm font-medium mb-2 ${textClass}`}>
                  Produit *
                </label>
                <input
                  type="text"
                  value={formData.produit}
                  onChange={(e) => setFormData({ ...formData, produit: e.target.value })}
                  className={`w-full px-4 py-2 rounded-lg ${cardClass} ${textClass} border border-purple-500/30 focus:border-purple-500 focus:outline-none`}
                  required
                />
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${textClass}`}>
                  Entreprise / Fournisseur
                </label>
                <input
                  type="text"
                  value={formData.entreprise}
                  onChange={(e) => setFormData({ ...formData, entreprise: e.target.value })}
                  className={`w-full px-4 py-2 rounded-lg ${cardClass} ${textClass} border border-purple-500/30 focus:border-purple-500 focus:outline-none`}
                  placeholder="Nom de l'entreprise"
                />
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${textClass}`}>
                  Type *
                </label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value as 'mecanique' | 'carrosserie' })}
                  className={`w-full px-4 py-2 rounded-lg ${cardClass} ${textClass} border border-purple-500/30 focus:border-purple-500 focus:outline-none`}
                  required
                >
                  <option value="mecanique">Mécanique</option>
                  <option value="carrosserie">Carrosserie</option>
                </select>
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${textClass}`}>
                  Prix à l'unité (€) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.prix_unite}
                  onChange={(e) => setFormData({ ...formData, prix_unite: e.target.value })}
                  className={`w-full px-4 py-2 rounded-lg ${cardClass} ${textClass} border border-purple-500/30 focus:border-purple-500 focus:outline-none`}
                  required
                />
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${textClass}`}>
                  Nombre de pièces *
                </label>
                <input
                  type="number"
                  min="1"
                  value={formData.quantite}
                  onChange={(e) => setFormData({ ...formData, quantite: e.target.value })}
                  className={`w-full px-4 py-2 rounded-lg ${cardClass} ${textClass} border border-purple-500/30 focus:border-purple-500 focus:outline-none`}
                  required
                />
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${textClass}`}>
                  TVA (%)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.tva_taux}
                  onChange={(e) => setFormData({ ...formData, tva_taux: e.target.value })}
                  className={`w-full px-4 py-2 rounded-lg ${cardClass} ${textClass} border border-purple-500/30 focus:border-purple-500 focus:outline-none`}
                />
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${textClass}`}>
                  Date
                </label>
                <input
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className={`w-full px-4 py-2 rounded-lg ${cardClass} ${textClass} border border-purple-500/30 focus:border-purple-500 focus:outline-none`}
                />
              </div>
            </div>

            {/* Calcul automatique */}
            {formData.prix_unite && formData.quantite && (
              <div className={`${cardClass} rounded-lg p-4`}>
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <div className={textMutedClass}>Total HT</div>
                    <div className={`text-lg font-bold ${textClass}`}>
                      {(parseFloat(formData.prix_unite) * parseInt(formData.quantite || '1')).toFixed(2)} €
                    </div>
                  </div>
                  <div>
                    <div className={textMutedClass}>TVA</div>
                    <div className={`text-lg font-bold ${textClass}`}>
                      {(parseFloat(formData.prix_unite) * parseInt(formData.quantite || '1') * parseFloat(formData.tva_taux || '20') / 100).toFixed(2)} €
                    </div>
                  </div>
                  <div>
                    <div className={textMutedClass}>Total TTC</div>
                    <div className={`text-lg font-bold text-green-400`}>
                      {(parseFloat(formData.prix_unite) * parseInt(formData.quantite || '1') * (1 + parseFloat(formData.tva_taux || '20') / 100)).toFixed(2)} €
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="flex gap-3">
              <button
                type="submit"
                className="px-6 py-2 bg-gradient-to-r from-purple-500 to-blue-500 text-white rounded-lg hover:from-purple-600 hover:to-blue-600 transition-all"
              >
                {editingId ? 'Modifier' : 'Ajouter'}
              </button>
              <button
                type="button"
                onClick={resetForm}
                className={`px-6 py-2 ${cardClass} ${textClass} rounded-lg hover:bg-white/10 transition-all`}
              >
                Annuler
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Liste des dépenses */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Mécanique */}
        <div className={`${cardClass} rounded-2xl p-6`}>
          <h3 className={`text-xl font-bold mb-4 ${textClass} flex items-center gap-2`}>
            <Receipt className="w-5 h-5 text-purple-400" />
            Dépenses Mécanique
          </h3>
          <div className="space-y-3">
            {depensesMecanique.length === 0 ? (
              <p className={textMutedClass}>Aucune dépense</p>
            ) : (
              depensesMecanique.map((dep) => (
                <div key={dep.id} className={`${cardClass} rounded-lg p-4`}>
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className={`font-medium ${textClass}`}>{dep.produit}</div>
                      {dep.entreprise && (
                        <div className={`text-xs ${textMutedClass} mt-1`}>
                          📦 {dep.entreprise}
                        </div>
                      )}
                      <div className={`text-sm ${textMutedClass}`}>
                        {dep.quantite} × {dep.prix_unite.toFixed(2)} € HT
                        {dep.tva_taux > 0 && ` (TVA ${dep.tva_taux}%)`}
                      </div>
                      <div className={`text-sm font-bold text-green-400 mt-1`}>
                        Total TTC: {calculateTotalTTC(dep).toFixed(2)} €
                      </div>
                      <div className={`text-xs ${textMutedClass} mt-1`}>
                        {formatDateFr(dep.date)}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleEdit(dep)}
                        className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(dep.id)}
                        className="p-2 hover:bg-red-500/20 text-red-400 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Carrosserie */}
        <div className={`${cardClass} rounded-2xl p-6`}>
          <h3 className={`text-xl font-bold mb-4 ${textClass} flex items-center gap-2`}>
            <Receipt className="w-5 h-5 text-pink-400" />
            Dépenses Carrosserie
          </h3>
          <div className="space-y-3">
            {depensesCarrosserie.length === 0 ? (
              <p className={textMutedClass}>Aucune dépense</p>
            ) : (
              depensesCarrosserie.map((dep) => (
                <div key={dep.id} className={`${cardClass} rounded-lg p-4`}>
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className={`font-medium ${textClass}`}>{dep.produit}</div>
                      {dep.entreprise && (
                        <div className={`text-xs ${textMutedClass} mt-1`}>
                          📦 {dep.entreprise}
                        </div>
                      )}
                      <div className={`text-sm ${textMutedClass}`}>
                        {dep.quantite} × {dep.prix_unite.toFixed(2)} € HT
                        {dep.tva_taux > 0 && ` (TVA ${dep.tva_taux}%)`}
                      </div>
                      <div className={`text-sm font-bold text-green-400 mt-1`}>
                        Total TTC: {calculateTotalTTC(dep).toFixed(2)} €
                      </div>
                      <div className={`text-xs ${textMutedClass} mt-1`}>
                        {formatDateFr(dep.date)}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleEdit(dep)}
                        className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(dep.id)}
                        className="p-2 hover:bg-red-500/20 text-red-400 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DepensesManager;
