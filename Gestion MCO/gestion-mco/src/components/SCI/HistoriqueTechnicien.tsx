import React, { useState, useEffect } from 'react';
import { useSCI } from '../../contexts/SCIContext';
import { Wrench, PaintBucket, ArrowLeft, Calendar, DollarSign, Car, Users, Clock } from 'lucide-react';
import { toast } from 'sonner';
import { formatDateFr } from '@/utils/formatters';

interface HistoriqueTechnicienProps {
  technicienId: string;
  isDarkMode?: boolean;
  onBack?: () => void;
}

const HistoriqueTechnicien: React.FC<HistoriqueTechnicienProps> = ({ technicienId, isDarkMode = true, onBack }) => {
  const { interventions, clients, vehicles, techniciens } = useSCI();
  
  const technicien = techniciens.find(t => t.id === technicienId);
  const technicienInterventions = interventions.filter(i => i.technicien === technicienId);

  const cardClass = isDarkMode
    ? 'bg-white/5 backdrop-blur-xl border border-purple-500/30'
    : 'bg-white/80 backdrop-blur-xl border border-purple-300/50';

  const textClass = isDarkMode ? 'text-white' : 'text-slate-900';
  const textMutedClass = isDarkMode ? 'text-slate-300' : 'text-slate-600';

  const getClient = (id: string) => clients.find(c => c.id === id);
  const getVehicle = (id: string) => vehicles.find(v => v.id === id);

  const getClientDisplay = (client: any) => {
    if (!client) return 'Client inconnu';
    if (client.entreprise) return formatNomFamille(client.entreprise);
    return `${formatTitleCase(client.prenom || '')} ${formatNomFamille(client.nom)}`.trim();
  };

  const totalCA = technicienInterventions.reduce((sum, inter) => sum + inter.total, 0);
  const enCours = technicienInterventions.filter(i => i.statut === 'en_cours').length;
  const finies = technicienInterventions.filter(i => i.statut === 'fini').length;

  const typeConfig = technicien?.type === 'mecanique' 
    ? { icon: Wrench, color: 'purple', gradient: 'from-purple-500 to-purple-600', label: 'Mécanique' }
    : { icon: PaintBucket, color: 'pink', gradient: 'from-pink-500 to-rose-600', label: 'Carrosserie' };

  const Icon = typeConfig.icon;

  if (!technicien) {
    return (
      <div className={`${cardClass} rounded-2xl p-6 shadow-2xl`}>
        <p className={textClass}>Technicien introuvable</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          {onBack && (
            <button
              onClick={onBack}
              className={`p-2 rounded-lg ${cardClass} hover:bg-white/10 transition-colors ${textClass}`}
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${typeConfig.gradient} flex items-center justify-center shadow-lg`}>
            <Icon className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className={`text-3xl font-bold ${textClass}`}>
              {formatTitleCase(technicien.prenom || '')} {formatNomFamille(technicien.nom)}
            </h2>
            <p className={textMutedClass}>
              Historique des interventions - {typeConfig.label}
            </p>
          </div>
        </div>
      </div>

      {/* Statistiques */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className={`${cardClass} rounded-xl p-4 shadow-lg`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm ${textMutedClass}`}>Total interventions</p>
              <p className={`text-2xl font-bold ${textClass}`}>{technicienInterventions.length}</p>
            </div>
            <Icon className={`w-8 h-8 text-${typeConfig.color}-400 opacity-50`} />
          </div>
        </div>

        <div className={`${cardClass} rounded-xl p-4 shadow-lg`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm ${textMutedClass}`}>En cours</p>
              <p className={`text-2xl font-bold ${textClass}`}>{enCours}</p>
            </div>
            <Clock className={`w-8 h-8 text-yellow-400 opacity-50`} />
          </div>
        </div>

        <div className={`${cardClass} rounded-xl p-4 shadow-lg`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm ${textMutedClass}`}>CA Total</p>
              <p className={`text-2xl font-bold ${textClass}`}>{totalCA.toFixed(2)} €</p>
            </div>
            <DollarSign className={`w-8 h-8 text-green-400 opacity-50`} />
          </div>
        </div>
      </div>

      {/* Liste des interventions */}
      <div className="space-y-4">
        <h3 className={`text-xl font-bold ${textClass}`}>Interventions ({technicienInterventions.length})</h3>
        
        {technicienInterventions.length === 0 ? (
          <div className={`${cardClass} rounded-xl p-8 text-center shadow-lg`}>
            <Icon className={`w-12 h-12 mx-auto mb-4 text-${typeConfig.color}-400 opacity-50`} />
            <p className={textMutedClass}>Aucune intervention enregistrée pour ce technicien</p>
          </div>
        ) : (
          <div className="space-y-3">
            {technicienInterventions
              .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
              .map((intervention) => {
                const client = getClient(intervention.client_id);
                const vehicle = getVehicle(intervention.vehicule_id);
                
                return (
                  <div
                    key={intervention.id}
                    className={`${cardClass} rounded-xl p-4 shadow-lg hover:bg-white/10 transition-all`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <div className={`px-3 py-1 rounded-lg text-xs font-medium ${
                            intervention.type === 'mecanique'
                              ? 'bg-purple-500/20 text-purple-300'
                              : 'bg-pink-500/20 text-pink-300'
                          }`}>
                            {intervention.type === 'mecanique' ? 'Mécanique' : 'Carrosserie'}
                          </div>
                          <div className={`px-3 py-1 rounded-lg text-xs font-medium ${
                            intervention.statut === 'fini'
                              ? 'bg-green-500/20 text-green-300'
                              : 'bg-yellow-500/20 text-yellow-300'
                          }`}>
                            {intervention.statut === 'fini' ? 'Terminée' : 'En cours'}
                          </div>
                        </div>
                        
                        <h4 className={`text-lg font-semibold mb-2 ${textClass}`}>
                          {formatTitleCase(intervention.descriptif)}
                        </h4>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
                          <div className="flex items-center gap-2">
                            <Users className={`w-4 h-4 ${textMutedClass}`} />
                            <span className={textMutedClass}>{getClientDisplay(client)}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Car className={`w-4 h-4 ${textMutedClass}`} />
                            <span className={textMutedClass}>
                              {vehicle ? `${vehicle.immatriculation} - ${formatTitleCase(vehicle.marque)} ${formatTitleCase(vehicle.modele)}` : 'Véhicule inconnu'}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Clock className={`w-4 h-4 ${textMutedClass}`} />
                            <span className={textMutedClass}>
                              {intervention.temps_heures}h × {intervention.taux_horaire}€/h
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <DollarSign className={`w-4 h-4 ${textMutedClass}`} />
                            <span className={`font-semibold ${textClass}`}>
                              {intervention.total.toFixed(2)} €
                            </span>
                          </div>
                        </div>
                        
                        {intervention.pieces && (
                          <div className="mt-3 pt-3 border-t border-purple-500/20">
                            <p className={`text-sm ${textMutedClass} mb-1`}>Pièces :</p>
                            <p className={`text-sm ${textClass} whitespace-pre-line`}>
                              {intervention.pieces}
                            </p>
                          </div>
                        )}
                      </div>
                      
                      <div className="ml-4 text-right">
                        <div className={`text-xs ${textMutedClass}`}>
                          {formatDateFr(intervention.created_at)}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        )}
      </div>
    </div>
  );
};

export default HistoriqueTechnicien;
