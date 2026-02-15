import React, { useState, useEffect } from 'react';
import { useSCI } from '../../contexts/SCIContext';
import { supabase } from '../../lib/supabase';
import { FileText, Edit, Save, X, Calculator, AlertCircle, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

interface GrilleTarifaireCarrosserieProps {
  isDarkMode?: boolean;
}

interface Params {
  id?: string;
  cout_mo_heure: number;
  marge_percentage: number;
  tarif_horaire_vente_ht: number;
  equiv_ut_heures: number;
  prix_ut_ht: number;
  tva_percentage: number;
}

interface Operation {
  id?: string;
  operation: string;
  heures: number;
  materiaux_euro: number;
  base_ht_calc?: number;
  prix_affiche_ht: number;
  prix_ttc?: number;
  ordre: number;
}

interface Major {
  id?: string;
  libelle: string;
  ordre: number;
}

const GrilleTarifaireCarrosserie: React.FC<GrilleTarifaireCarrosserieProps> = ({ isDarkMode = true }) => {
  const { organizationId } = useSCI();
  const [loading, setLoading] = useState(false);
  const [editingParams, setEditingParams] = useState(false);
  const [editingOperationId, setEditingOperationId] = useState<string | null>(null);
  const [editingOperation, setEditingOperation] = useState<Operation | null>(null);
  
  // Paramètres par défaut
  const [params, setParams] = useState<Params>({
    cout_mo_heure: 40,
    marge_percentage: 20,
    tarif_horaire_vente_ht: 48,
    equiv_ut_heures: 1,
    prix_ut_ht: 48,
    tva_percentage: 20
  });

  // Données par défaut des opérations (de l'Excel)
  const defaultOperations: Operation[] = [
    { operation: 'Peinture pare-chocs (complet)', heures: 2.2, materiaux_euro: 60, prix_affiche_ht: 169, ordre: 1 },
    { operation: 'Aile / Porte - peinture seule', heures: 2.5, materiaux_euro: 65, prix_affiche_ht: 189, ordre: 2 },
    { operation: 'Capot - peinture seule', heures: 3.2, materiaux_euro: 70, prix_affiche_ht: 229, ordre: 3 },
    { operation: 'Hayon - peinture seule', heures: 3, materiaux_euro: 65, prix_affiche_ht: 209, ordre: 4 },
    { operation: 'Toit - peinture seule', heures: 4, materiaux_euro: 85, prix_affiche_ht: 279, ordre: 5 },
    { operation: 'Bas de caisse (1 côté) - peinture', heures: 2, materiaux_euro: 45, prix_affiche_ht: 149, ordre: 6 },
    { operation: 'Pare-chocs - réparation légère + peinture', heures: 3, materiaux_euro: 60, prix_affiche_ht: 209, ordre: 7 },
    { operation: 'Aile/Porte - bosse légère + peinture', heures: 3.2, materiaux_euro: 65, prix_affiche_ht: 219, ordre: 8 },
    { operation: 'Aile AR - enfoncement moyen + peinture', heures: 3.8, materiaux_euro: 70, prix_affiche_ht: 259, ordre: 9 },
    { operation: 'Débosselage sans peinture - 1 impact', heures: 0.8, materiaux_euro: 0, prix_affiche_ht: 39, ordre: 10 },
    { operation: 'Débosselage sans peinture - panneau', heures: 2.5, materiaux_euro: 0, prix_affiche_ht: 119, ordre: 11 },
    { operation: 'Rénovation optiques (paire)', heures: 1.2, materiaux_euro: 10, prix_affiche_ht: 69, ordre: 12 },
    { operation: 'Réfection jante alu (léger)', heures: 1.5, materiaux_euro: 10, prix_affiche_ht: 89, ordre: 13 },
    { operation: 'Polissage local + protection', heures: 0.8, materiaux_euro: 5, prix_affiche_ht: 49, ordre: 14 }
  ];

  const [operations, setOperations] = useState<Operation[]>([]);
  const [majors, setMajors] = useState<Major[]>([
    { libelle: 'Nacré/tri-couche +15%', ordre: 1 },
    { libelle: 'Vernis mat/satiné +10%', ordre: 2 },
    { libelle: 'Raccord élément adjacent +35-50 €', ordre: 3 },
    { libelle: 'Soudure/collage plastique +60-120 €', ordre: 4 }
  ]);

  const cardClass = isDarkMode
    ? 'bg-white/5 backdrop-blur-xl border border-purple-500/30'
    : 'bg-white/80 backdrop-blur-xl border border-purple-300/50';

  const textClass = isDarkMode ? 'text-white' : 'text-slate-900';
  const textMutedClass = isDarkMode ? 'text-slate-300' : 'text-slate-600';

  // Calculer Base HT et Prix TTC pour chaque opération
  const calculateOperation = (op: Operation, currentParams: Params): Operation => {
    const baseHT = (op.heures * currentParams.tarif_horaire_vente_ht) + op.materiaux_euro;
    const prixTTC = op.prix_affiche_ht * (1 + currentParams.tva_percentage / 100);
    return {
      ...op,
      base_ht_calc: baseHT,
      prix_ttc: prixTTC
    };
  };

  // Charger les données depuis Supabase
  useEffect(() => {
    if (!organizationId) return;
    loadData();
  }, [organizationId]);

  const loadData = async () => {
    if (!organizationId) return;
    setLoading(true);

    try {
      // Charger les paramètres
      const { data: paramsData, error: paramsError } = await supabase
        .from('grille_tarifaire_carrosserie_params')
        .select('*')
        .eq('organization_id', organizationId)
        .single();

      if (!paramsError && paramsData) {
        setParams(paramsData);
      } else {
        // Créer les paramètres par défaut
        await supabase
          .from('grille_tarifaire_carrosserie_params')
          .insert([{ ...params, organization_id: organizationId }]);
      }

      // Charger les opérations
      const { data: operationsData, error: operationsError } = await supabase
        .from('grille_tarifaire_carrosserie_operations')
        .select('*')
        .eq('organization_id', organizationId)
        .order('ordre');

      if (!operationsError && operationsData && operationsData.length > 0) {
        setOperations(operationsData.map(op => calculateOperation(op, paramsData || params)));
      } else {
        // Créer les opérations par défaut
        const operationsToInsert = defaultOperations.map(op => ({
          ...op,
          organization_id: organizationId,
          base_ht_calc: calculateOperation(op, paramsData || params).base_ht_calc,
          prix_ttc: calculateOperation(op, paramsData || params).prix_ttc
        }));
        const { error: insertError } = await supabase
          .from('grille_tarifaire_carrosserie_operations')
          .insert(operationsToInsert);
        
        if (!insertError) {
          const { data: insertedOps } = await supabase
            .from('grille_tarifaire_carrosserie_operations')
            .select('*')
            .eq('organization_id', organizationId)
            .order('ordre');
          if (insertedOps) {
            setOperations(insertedOps.map(op => calculateOperation(op, paramsData || params)));
          }
        }
      }

      // Charger les majors
      const { data: majorsData, error: majorsError } = await supabase
        .from('grille_tarifaire_carrosserie_majors')
        .select('*')
        .eq('organization_id', organizationId)
        .order('ordre');

      if (!majorsError && majorsData && majorsData.length > 0) {
        setMajors(majorsData);
      } else {
        // Créer les majors par défaut
        const majorsToInsert = majors.map(m => ({
          ...m,
          organization_id: organizationId
        }));
        await supabase
          .from('grille_tarifaire_carrosserie_majors')
          .insert(majorsToInsert);
      }
    } catch (error) {
      console.error('Erreur chargement:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveParams = async () => {
    if (!organizationId) return;

    try {
      // Calculer tarif_horaire_vente_ht et prix_ut_ht
      const tarifHoraire = params.cout_mo_heure * (1 + params.marge_percentage / 100);
      const prixUT = tarifHoraire * params.equiv_ut_heures;
      const updatedParams = {
        ...params,
        tarif_horaire_vente_ht: tarifHoraire,
        prix_ut_ht: prixUT,
        organization_id: organizationId
      };

      const { error } = await supabase
        .from('grille_tarifaire_carrosserie_params')
        .upsert(updatedParams, { onConflict: 'organization_id' });

      if (error) throw error;

      setParams(updatedParams);
      
      // Recalculer toutes les opérations
      const updatedOperations = operations.map(op => calculateOperation(op, updatedParams));
      setOperations(updatedOperations);
      
      setEditingParams(false);
      toast.success('Paramètres sauvegardés');
    } catch (error) {
      console.error('Erreur:', error);
      toast.error('Erreur lors de la sauvegarde');
    }
  };

  const handleEditOperation = (op: Operation) => {
    setEditingOperationId(op.id || null);
    setEditingOperation({ ...op });
  };

  const handleCancelEditOperation = () => {
    setEditingOperationId(null);
    setEditingOperation(null);
  };

  const handleSaveOperation = async () => {
    if (!organizationId || !editingOperation || !editingOperationId) return;

    try {
      const calculatedOp = calculateOperation(editingOperation, params);
      const opData = {
        ...calculatedOp,
        organization_id: organizationId
      };

      const { error } = await supabase
        .from('grille_tarifaire_carrosserie_operations')
        .update({
          operation: opData.operation,
          heures: opData.heures,
          materiaux_euro: opData.materiaux_euro,
          prix_affiche_ht: opData.prix_affiche_ht,
          base_ht_calc: opData.base_ht_calc,
          prix_ttc: opData.prix_ttc
        })
        .eq('id', editingOperationId);

      if (error) throw error;

      // Recharger les données
      await loadData();
      setEditingOperationId(null);
      setEditingOperation(null);
      toast.success('Opération sauvegardée');
    } catch (error) {
      console.error('Erreur:', error);
      toast.error('Erreur lors de la sauvegarde');
    }
  };

  const handleDeleteOperation = async (id: string) => {
    if (!confirm('Supprimer cette opération ?')) return;

    try {
      const { error } = await supabase
        .from('grille_tarifaire_carrosserie_operations')
        .delete()
        .eq('id', id);

      if (error) throw error;

      await loadData();
      toast.success('Opération supprimée');
    } catch (error) {
      console.error('Erreur:', error);
      toast.error('Erreur lors de la suppression');
    }
  };

  if (loading) {
    return (
      <div className={`${cardClass} rounded-2xl p-6 text-center`}>
        <p className={textClass}>Chargement...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-pink-500 to-rose-600 flex items-center justify-center shadow-lg">
            <FileText className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className={`text-3xl font-bold ${textClass}`}>
              GRILLE TARIFAIRE CARROSSERIE
            </h2>
            <p className={textMutedClass}>
              Gestion des tarifs et des opérations
            </p>
          </div>
        </div>
      </div>

      {/* Paramètres */}
      <div className={`${cardClass} rounded-2xl p-6 shadow-2xl`}>
        <div className="flex items-center justify-between mb-4">
          <h3 className={`text-xl font-bold ${textClass}`}>Paramètres</h3>
          {!editingParams ? (
            <button
              onClick={() => setEditingParams(true)}
              className={`px-4 py-2 rounded-lg ${cardClass} hover:bg-white/10 transition-all flex items-center gap-2 ${textClass}`}
            >
              <Edit className="w-4 h-4" />
              <span>Modifier</span>
            </button>
          ) : (
            <div className="flex gap-2">
              <button
                onClick={handleSaveParams}
                className="px-4 py-2 rounded-lg bg-green-500 hover:bg-green-600 text-white transition-all flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                <span>Sauvegarder</span>
              </button>
              <button
                onClick={() => setEditingParams(false)}
                className={`px-4 py-2 rounded-lg ${cardClass} hover:bg-white/10 transition-all flex items-center gap-2 ${textClass}`}
              >
                <X className="w-4 h-4" />
                <span>Annuler</span>
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={`block text-sm font-medium mb-2 ${textClass}`}>
              Coût MO €/h *
            </label>
            <input
              type="number"
              step="0.01"
              value={params.cout_mo_heure}
              onChange={(e) => setParams({ ...params, cout_mo_heure: parseFloat(e.target.value) || 0 })}
              disabled={!editingParams}
              className={`w-full px-4 py-2 rounded-lg ${cardClass} ${textClass} border border-purple-500/30 focus:border-purple-500 focus:outline-none disabled:opacity-50`}
            />
          </div>

          <div>
            <label className={`block text-sm font-medium mb-2 ${textClass}`}>
              Marge (%)
            </label>
            <input
              type="number"
              step="0.01"
              value={params.marge_percentage}
              onChange={(e) => setParams({ ...params, marge_percentage: parseFloat(e.target.value) || 0 })}
              disabled={!editingParams}
              className={`w-full px-4 py-2 rounded-lg ${cardClass} ${textClass} border border-purple-500/30 focus:border-purple-500 focus:outline-none disabled:opacity-50`}
            />
          </div>

          <div>
            <label className={`block text-sm font-medium mb-2 ${textMutedClass}`}>
              Tarif horaire vente HT (calculé)
            </label>
            <div className={`w-full px-4 py-2 rounded-lg ${cardClass} ${textClass} border border-purple-500/30`}>
              {params.tarif_horaire_vente_ht.toFixed(2)} €
            </div>
          </div>

          <div>
            <label className={`block text-sm font-medium mb-2 ${textClass}`}>
              Équiv_UT (h)
            </label>
            <input
              type="number"
              step="0.01"
              value={params.equiv_ut_heures}
              onChange={(e) => setParams({ ...params, equiv_ut_heures: parseFloat(e.target.value) || 0 })}
              disabled={!editingParams}
              className={`w-full px-4 py-2 rounded-lg ${cardClass} ${textClass} border border-purple-500/30 focus:border-purple-500 focus:outline-none disabled:opacity-50`}
            />
          </div>

          <div>
            <label className={`block text-sm font-medium mb-2 ${textMutedClass}`}>
              Prix UT HT (calculé)
            </label>
            <div className={`w-full px-4 py-2 rounded-lg ${cardClass} ${textClass} border border-purple-500/30`}>
              {params.prix_ut_ht.toFixed(2)} €
            </div>
          </div>

          <div>
            <label className={`block text-sm font-medium mb-2 ${textClass}`}>
              TVA (%)
            </label>
            <input
              type="number"
              step="0.01"
              value={params.tva_percentage}
              onChange={(e) => setParams({ ...params, tva_percentage: parseFloat(e.target.value) || 0 })}
              disabled={!editingParams}
              className={`w-full px-4 py-2 rounded-lg ${cardClass} ${textClass} border border-purple-500/30 focus:border-purple-500 focus:outline-none disabled:opacity-50`}
            />
          </div>
        </div>

        {editingParams && (
          <div className="mt-4 p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-blue-400 mt-0.5 flex-shrink-0" />
              <p className={`text-sm ${textMutedClass}`}>
                Modifie le coût (€/h) et la marge (%) → tout le tableau se met à jour automatiquement.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Tableau des opérations */}
      <div className={`${cardClass} rounded-2xl p-6 shadow-2xl`}>
        <h3 className={`text-xl font-bold mb-4 ${textClass}`}>Opérations</h3>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-purple-500/20">
                <th className={`text-left py-3 px-4 ${textClass} font-semibold`}>Opération</th>
                <th className={`text-center py-3 px-4 ${textClass} font-semibold`}>Heures</th>
                <th className={`text-center py-3 px-4 ${textClass} font-semibold`}>Matériaux (€)</th>
                <th className={`text-center py-3 px-4 ${textClass} font-semibold`}>Base HT (calc)</th>
                <th className={`text-center py-3 px-4 ${textClass} font-semibold`}>Prix affiché HT</th>
                <th className={`text-center py-3 px-4 ${textClass} font-semibold`}>Prix TTC</th>
                <th className={`text-center py-3 px-4 ${textClass} font-semibold`}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {operations.map((op, index) => {
                const isEditing = editingOperationId === op.id;
                const currentOp = isEditing && editingOperation ? editingOperation : op;

                return (
                  <tr key={op.id || index} className={`border-b border-purple-500/10 hover:bg-white/5 transition-colors ${isEditing ? 'bg-purple-500/10' : ''}`}>
                    <td className={`py-3 px-4 ${textClass}`}>
                      {isEditing ? (
                        <input
                          type="text"
                          value={currentOp.operation}
                          onChange={(e) => editingOperation && setEditingOperation({ ...editingOperation, operation: e.target.value })}
                          className={`w-full px-2 py-1 rounded ${cardClass} ${textClass} border border-purple-500/30 focus:border-purple-500 focus:outline-none`}
                        />
                      ) : (
                        currentOp.operation
                      )}
                    </td>
                    <td className={`py-3 px-4 text-center ${textClass}`}>
                      {isEditing ? (
                        <input
                          type="number"
                          step="0.1"
                          value={currentOp.heures}
                          onChange={(e) => editingOperation && setEditingOperation({ ...editingOperation, heures: parseFloat(e.target.value) || 0 })}
                          className={`w-20 px-2 py-1 rounded ${cardClass} ${textClass} border border-purple-500/30 focus:border-purple-500 focus:outline-none text-center`}
                        />
                      ) : (
                        currentOp.heures.toFixed(1)
                      )}
                    </td>
                    <td className={`py-3 px-4 text-center ${textClass}`}>
                      {isEditing ? (
                        <input
                          type="number"
                          step="0.01"
                          value={currentOp.materiaux_euro}
                          onChange={(e) => editingOperation && setEditingOperation({ ...editingOperation, materiaux_euro: parseFloat(e.target.value) || 0 })}
                          className={`w-20 px-2 py-1 rounded ${cardClass} ${textClass} border border-purple-500/30 focus:border-purple-500 focus:outline-none text-center`}
                        />
                      ) : (
                        currentOp.materiaux_euro.toFixed(2)
                      )}
                    </td>
                    <td className={`py-3 px-4 text-center ${textMutedClass}`}>
                      {isEditing ? (
                        calculateOperation(currentOp, params).base_ht_calc?.toFixed(2) || '0.00'
                      ) : (
                        currentOp.base_ht_calc?.toFixed(2) || '0.00'
                      )}
                    </td>
                    <td className={`py-3 px-4 text-center font-semibold ${textClass}`}>
                      {isEditing ? (
                        <input
                          type="number"
                          step="0.01"
                          value={currentOp.prix_affiche_ht}
                          onChange={(e) => editingOperation && setEditingOperation({ ...editingOperation, prix_affiche_ht: parseFloat(e.target.value) || 0 })}
                          className={`w-24 px-2 py-1 rounded ${cardClass} ${textClass} border border-purple-500/30 focus:border-purple-500 focus:outline-none text-center`}
                        />
                      ) : (
                        `${currentOp.prix_affiche_ht.toFixed(2)} €`
                      )}
                    </td>
                    <td className={`py-3 px-4 text-center font-semibold ${textClass}`}>
                      {isEditing ? (
                        `${(currentOp.prix_affiche_ht * (1 + params.tva_percentage / 100)).toFixed(2)} €`
                      ) : (
                        `${currentOp.prix_ttc?.toFixed(2) || '0.00'} €`
                      )}
                    </td>
                    <td className={`py-3 px-4 text-center ${textClass}`}>
                      {isEditing ? (
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={handleSaveOperation}
                            className="p-1.5 rounded-lg bg-green-500 hover:bg-green-600 text-white transition-all"
                            title="Sauvegarder"
                          >
                            <Save className="w-4 h-4" />
                          </button>
                          <button
                            onClick={handleCancelEditOperation}
                            className="p-1.5 rounded-lg bg-red-500 hover:bg-red-600 text-white transition-all"
                            title="Annuler"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => handleEditOperation(op)}
                            className={`p-1.5 rounded-lg ${cardClass} hover:bg-white/10 transition-all ${textClass}`}
                            title="Modifier"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          {op.id && (
                            <button
                              onClick={() => op.id && handleDeleteOperation(op.id)}
                              className={`p-1.5 rounded-lg ${cardClass} hover:bg-red-500/20 transition-all ${textClass}`}
                              title="Supprimer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Majors usuelles */}
      <div className={`${cardClass} rounded-2xl p-6 shadow-2xl`}>
        <h3 className={`text-xl font-bold mb-4 ${textClass}`}>
          Majors usuelles (à ajouter si nécessaire)
        </h3>
        <ul className="space-y-2">
          {majors.map((major, index) => (
            <li key={major.id || index} className={`flex items-center gap-2 ${textClass}`}>
              <span className="text-purple-400">•</span>
              <span>{major.libelle}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default GrilleTarifaireCarrosserie;
