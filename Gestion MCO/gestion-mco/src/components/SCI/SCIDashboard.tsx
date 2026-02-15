import React, { useState, useEffect } from 'react';
import { useSCI } from '../../contexts/SCIContext';
import { 
  TrendingUp, 
  Wrench, 
  PaintBucket, 
  Car, 
  Users, 
  BarChart3,
  RefreshCw 
} from 'lucide-react';

interface SCIDashboardProps {
  isDarkMode?: boolean;
}

const SCIDashboard: React.FC<SCIDashboardProps> = ({ isDarkMode = true }) => {
  const { interventions, vehicles, clients, depenses, refreshAll, loading } = useSCI();
  
  const [stats, setStats] = useState({
    totalCA: 0,
    caMecanique: 0,
    caCarrosserie: 0,
    nombreMecanique: 0,
    nombreCarrosserie: 0,
    enCours: 0,
    depensesMecanique: 0,
    depensesCarrosserie: 0,
    rentreesMecanique: 0,
    rentreesCarrosserie: 0,
    beneficeMecanique: 0,
    beneficeCarrosserie: 0
  });

  useEffect(() => {
    calculateStats();
  }, [interventions, depenses]);

  const calculateStats = () => {
    let totalCA = 0;
    let caMecanique = 0;
    let caCarrosserie = 0;
    let nombreMecanique = 0;
    let nombreCarrosserie = 0;
    let enCours = 0;
    let depensesMecanique = 0;
    let depensesCarrosserie = 0;
    let rentreesMecanique = 0;
    let rentreesCarrosserie = 0;

    // Calculer les rentrées d'argent (interventions finies)
    interventions.forEach(inter => {
      if (inter.statut === 'en_cours') enCours++;
      
      if (inter.type === 'mecanique') {
        caMecanique += inter.total;
        nombreMecanique++;
        if (inter.statut === 'fini') {
          rentreesMecanique += inter.total;
        }
      } else {
        caCarrosserie += inter.total;
        nombreCarrosserie++;
        if (inter.statut === 'fini') {
          rentreesCarrosserie += inter.total;
        }
      }
    });

    // Calculer le CA total comme somme de CA Mécanique + CA Carrosserie
    totalCA = caMecanique + caCarrosserie;

    // Calculer les dépenses (TTC)
    depenses.forEach(dep => {
      const totalHT = dep.prix_unite * dep.quantite;
      const totalTTC = totalHT * (1 + dep.tva_taux / 100);
      
      if (dep.type === 'mecanique') {
        depensesMecanique += totalTTC;
      } else {
        depensesCarrosserie += totalTTC;
      }
    });

    // Calculer le bénéfice
    const beneficeMecanique = rentreesMecanique - depensesMecanique;
    const beneficeCarrosserie = rentreesCarrosserie - depensesCarrosserie;

    setStats({
      totalCA,
      caMecanique,
      caCarrosserie,
      nombreMecanique,
      nombreCarrosserie,
      enCours,
      depensesMecanique,
      depensesCarrosserie,
      rentreesMecanique,
      rentreesCarrosserie,
      beneficeMecanique,
      beneficeCarrosserie
    });
  };

  const cardClass = isDarkMode
    ? 'bg-white/5 backdrop-blur-xl border border-purple-500/30'
    : 'bg-white/80 backdrop-blur-xl border border-purple-300/50';

  const textClass = isDarkMode ? 'text-white' : 'text-slate-900';
  const textMutedClass = isDarkMode ? 'text-slate-300' : 'text-slate-600';

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
            TABLEAU DE BORD
          </h2>
          <p className={`text-sm ${textMutedClass} mt-1`}>
            Vue d'ensemble de l'activité
          </p>
        </div>

        <button
          onClick={refreshAll}
          disabled={loading}
          className={`
            ${cardClass} px-4 py-2 rounded-lg flex items-center gap-2
            hover:bg-white/10 transition-all duration-300
            ${loading ? 'opacity-50 cursor-not-allowed' : ''}
          `}
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Actualiser</span>
        </button>
      </div>

      {/* Cartes statistiques principales */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* CA Total */}
        <div className={`${cardClass} rounded-2xl p-6 shadow-xl hover:scale-105 transition-transform`}>
          <div className="flex items-center justify-between">
            <TrendingUp className="w-8 h-8 text-green-400" />
          </div>
          <div className="mt-4">
            <div className="text-3xl font-bold text-green-400">
              {stats.totalCA.toFixed(2)} €
            </div>
            <div className={`text-sm ${textMutedClass} mt-1`}>CA Total</div>
          </div>
          <div className="h-2 bg-white/10 rounded-full overflow-hidden mt-4">
            <div className="h-full bg-gradient-to-r from-green-500 to-emerald-500 rounded-full w-full"></div>
          </div>
        </div>

        {/* Interventions en cours */}
        <div className={`${cardClass} rounded-2xl p-6 shadow-xl hover:scale-105 transition-transform`}>
          <div className="flex items-center justify-between">
            <BarChart3 className="w-8 h-8 text-orange-400" />
          </div>
          <div className="mt-4">
            <div className="text-3xl font-bold text-orange-400">
              {stats.enCours}
            </div>
            <div className={`text-sm ${textMutedClass} mt-1`}>En cours</div>
          </div>
          <div className="h-2 bg-white/10 rounded-full overflow-hidden mt-4">
            <div 
              className="h-full bg-gradient-to-r from-orange-500 to-amber-500 rounded-full transition-all duration-500"
              style={{ width: `${Math.min((stats.enCours / 20) * 100, 100)}%` }}
            ></div>
          </div>
        </div>

        {/* Véhicules */}
        <div className={`${cardClass} rounded-2xl p-6 shadow-xl hover:scale-105 transition-transform`}>
          <div className="flex items-center justify-between">
            <Car className="w-8 h-8 text-blue-400" />
          </div>
          <div className="mt-4">
            <div className="text-3xl font-bold text-blue-400">
              {vehicles.length}
            </div>
            <div className={`text-sm ${textMutedClass} mt-1`}>Véhicules</div>
          </div>
          <div className="h-2 bg-white/10 rounded-full overflow-hidden mt-4">
            <div 
              className="h-full bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full transition-all duration-500"
              style={{ width: `${Math.min((vehicles.length / 50) * 100, 100)}%` }}
            ></div>
          </div>
        </div>

        {/* Clients */}
        <div className={`${cardClass} rounded-2xl p-6 shadow-xl hover:scale-105 transition-transform`}>
          <div className="flex items-center justify-between">
            <Users className="w-8 h-8 text-purple-400" />
          </div>
          <div className="mt-4">
            <div className="text-3xl font-bold text-purple-400">
              {clients.length}
            </div>
            <div className={`text-sm ${textMutedClass} mt-1`}>Clients</div>
          </div>
          <div className="h-2 bg-white/10 rounded-full overflow-hidden mt-4">
            <div 
              className="h-full bg-gradient-to-r from-purple-500 to-pink-500 rounded-full transition-all duration-500"
              style={{ width: `${Math.min((clients.length / 100) * 100, 100)}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Cartes CA par catégorie (compactes) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* CA Mécanique */}
        <div className={`${cardClass} rounded-xl p-4 shadow-lg`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wrench className="w-5 h-5 text-purple-400" />
              <span className={`text-sm font-medium ${textMutedClass}`}>CA Mécanique</span>
            </div>
            <div className="text-xl font-bold text-purple-400">
              {stats.caMecanique.toFixed(2)} €
            </div>
          </div>
        </div>

        {/* CA Carrosserie */}
        <div className={`${cardClass} rounded-xl p-4 shadow-lg`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <PaintBucket className="w-5 h-5 text-pink-400" />
              <span className={`text-sm font-medium ${textMutedClass}`}>CA Carrosserie</span>
            </div>
            <div className="text-xl font-bold text-pink-400">
              {stats.caCarrosserie.toFixed(2)} €
            </div>
          </div>
        </div>
      </div>

      {/* Métriques financières par catégorie (compactes) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Mécanique - Finances */}
        <div className={`${cardClass} rounded-xl p-4 shadow-lg`}>
          <div className="flex items-center gap-2 mb-4">
            <Wrench className="w-5 h-5 text-purple-400" />
            <h3 className={`text-lg font-bold ${textClass}`}>Mécanique</h3>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="text-center">
              <div className="text-lg font-bold text-red-400">
                {stats.depensesMecanique.toFixed(2)} €
              </div>
              <div className={`text-xs ${textMutedClass} mt-1`}>Dépenses</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-green-400">
                {stats.rentreesMecanique.toFixed(2)} €
              </div>
              <div className={`text-xs ${textMutedClass} mt-1`}>Rentrées</div>
            </div>
            <div className="text-center">
              <div className={`text-lg font-bold ${stats.beneficeMecanique >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                {stats.beneficeMecanique.toFixed(2)} €
              </div>
              <div className={`text-xs ${textMutedClass} mt-1`}>Bénéfice</div>
            </div>
          </div>
        </div>

        {/* Carrosserie - Finances */}
        <div className={`${cardClass} rounded-xl p-4 shadow-lg`}>
          <div className="flex items-center gap-2 mb-4">
            <PaintBucket className="w-5 h-5 text-pink-400" />
            <h3 className={`text-lg font-bold ${textClass}`}>Carrosserie</h3>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="text-center">
              <div className="text-lg font-bold text-red-400">
                {stats.depensesCarrosserie.toFixed(2)} €
              </div>
              <div className={`text-xs ${textMutedClass} mt-1`}>Dépenses</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-green-400">
                {stats.rentreesCarrosserie.toFixed(2)} €
              </div>
              <div className={`text-xs ${textMutedClass} mt-1`}>Rentrées</div>
            </div>
            <div className="text-center">
              <div className={`text-lg font-bold ${stats.beneficeCarrosserie >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                {stats.beneficeCarrosserie.toFixed(2)} €
              </div>
              <div className={`text-xs ${textMutedClass} mt-1`}>Bénéfice</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SCIDashboard;
