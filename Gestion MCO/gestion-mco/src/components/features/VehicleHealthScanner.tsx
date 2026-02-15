import { useState } from 'react';
import { Activity, AlertCircle, CheckCircle, TrendingUp, Zap, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { supabase } from '@/lib/supabase';
import Groq from 'groq-sdk';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

interface VehicleHealthScannerProps {
  vehicleId: string;
  vehicleData: {
    marque: string;
    modele: string;
    immatriculation: string;
    km_actuel: number;
    annee?: string;
    annee_mise_circulation?: string;
    prochaine_vidange_km?: number;
    prochaine_revision_km?: number;
    prochaine_distribution_km?: number;
    derniere_vidange_km?: number;
    derniere_revision_km?: number;
    controle_technique?: string;
  };
  organizationId: string;
}

interface HealthScore {
  score: number;
  level: 'excellent' | 'good' | 'average' | 'poor' | 'critical';
  maintenanceScore: number;
  breakdownHistoryScore: number;
  kmAgeRatioScore: number;
  documentsScore: number;
  aiRecommendations: string[];
  priorityActions: Array<{
    action: string;
    urgency: 'high' | 'medium' | 'low';
    reason: string;
  }>;
  predictedNextBreakdownKm?: number;
  predictedNextBreakdownType?: string;
  breakdownProbability?: number;
}

// ============================================================================
// COMPOSANT PRINCIPAL
// ============================================================================

export function VehicleHealthScanner({ vehicleId, vehicleData, organizationId }: VehicleHealthScannerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [healthScore, setHealthScore] = useState<HealthScore | null>(null);

  // ============================================================================
  // CALCUL SCORE DE SANTÉ
  // ============================================================================

  const calculateHealthScore = async (): Promise<HealthScore> => {
    // 1. Score Maintenance (40%)
    const maintenanceScore = calculateMaintenanceScore();

    // 2. Score Historique Pannes (30%)
    const breakdownHistoryScore = await calculateBreakdownHistoryScore();

    // 3. Score Ratio KM/Âge (20%)
    const kmAgeRatioScore = calculateKmAgeRatioScore();

    // 4. Score Documents (10%)
    const documentsScore = calculateDocumentsScore();

    // Score global
    const score = Math.round(
      maintenanceScore * 0.4 +
      breakdownHistoryScore * 0.3 +
      kmAgeRatioScore * 0.2 +
      documentsScore * 0.1
    );

    // Niveau de santé
    let level: HealthScore['level'];
    if (score >= 90) level = 'excellent';
    else if (score >= 70) level = 'good';
    else if (score >= 50) level = 'average';
    else if (score >= 30) level = 'poor';
    else level = 'critical';

    // Générer recommandations IA
    const aiAnalysis = await generateAIRecommendations(score, {
      maintenanceScore,
      breakdownHistoryScore,
      kmAgeRatioScore,
      documentsScore,
    });

    return {
      score,
      level,
      maintenanceScore,
      breakdownHistoryScore,
      kmAgeRatioScore,
      documentsScore,
      ...aiAnalysis,
    };
  };

  // ============================================================================
  // CALCULS SCORES DÉTAILLÉS
  // ============================================================================

  const calculateMaintenanceScore = (): number => {
    let score = 100;
    const kmActuel = vehicleData.km_actuel || 0;

    // Vidange
    if (vehicleData.prochaine_vidange_km) {
      const kmAvantVidange = vehicleData.prochaine_vidange_km - kmActuel;
      if (kmAvantVidange < 0) score -= 30; // En retard
      else if (kmAvantVidange < 1000) score -= 15; // Proche
    }

    // Révision
    if (vehicleData.prochaine_revision_km) {
      const kmAvantRevision = vehicleData.prochaine_revision_km - kmActuel;
      if (kmAvantRevision < 0) score -= 30;
      else if (kmAvantRevision < 2000) score -= 15;
    }

    // Distribution
    if (vehicleData.prochaine_distribution_km) {
      const kmAvantDistribution = vehicleData.prochaine_distribution_km - kmActuel;
      if (kmAvantDistribution < 0) score -= 40; // Très critique
      else if (kmAvantDistribution < 5000) score -= 20;
    }

    return Math.max(0, score);
  };

  const calculateBreakdownHistoryScore = async (): Promise<number> => {
    try {
      // Récupérer interventions des 12 derniers mois
      const oneYearAgo = new Date();
      oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);

      const { data: interventions } = await supabase
        .from('interventions')
        .select('type, date, cout')
        .eq('vehicule_id', vehicleId)
        .gte('date', oneYearAgo.toISOString())
        .order('date', { ascending: false });

      if (!interventions || interventions.length === 0) return 100;

      // Pénalités selon type et fréquence
      let score = 100;
      const reparations = interventions.filter(i => i.type === 'reparation' || i.type === 'mecanique');
      
      // Trop de réparations = problème récurrent
      if (reparations.length > 5) score -= 40;
      else if (reparations.length > 3) score -= 25;
      else if (reparations.length > 1) score -= 10;

      // Coûts élevés = pannes graves
      const coutTotal = interventions.reduce((sum, i) => sum + (Number(i.cout) || 0), 0);
      if (coutTotal > 5000) score -= 20;
      else if (coutTotal > 2000) score -= 10;

      return Math.max(0, score);
    } catch (error) {
      console.error('Erreur calcul breakdown history:', error);
      return 70; // Score neutre en cas d'erreur
    }
  };

  const calculateKmAgeRatioScore = (): number => {
    const kmActuel = vehicleData.km_actuel || 0;
    const anneeStr = vehicleData.annee || vehicleData.annee_mise_circulation || '2020';
    const annee = parseInt(String(anneeStr));
    const age = new Date().getFullYear() - annee;

    if (age === 0) return 100; // Véhicule neuf

    const kmMoyenParAn = kmActuel / age;

    // Ratio normal : 15000-20000 km/an
    let score = 100;
    if (kmMoyenParAn > 40000) score = 40; // Usure excessive
    else if (kmMoyenParAn > 30000) score = 60;
    else if (kmMoyenParAn > 25000) score = 80;
    else if (kmMoyenParAn < 5000) score = 70; // Sous-utilisation (problèmes potentiels)

    return score;
  };

  const calculateDocumentsScore = (): number => {
    let score = 100;

    // Contrôle technique
    if (vehicleData.controle_technique) {
      const ctDate = new Date(vehicleData.controle_technique);
      const today = new Date();
      const diffDays = Math.floor((ctDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

      if (diffDays < 0) score -= 50; // CT expiré
      else if (diffDays < 30) score -= 25; // CT proche expiration
    } else {
      score -= 30; // CT non renseigné
    }

    return Math.max(0, score);
  };

  // ============================================================================
  // GÉNÉRATION RECOMMANDATIONS IA (GROQ)
  // ============================================================================

  const generateAIRecommendations = async (
    score: number,
    detailedScores: {
      maintenanceScore: number;
      breakdownHistoryScore: number;
      kmAgeRatioScore: number;
      documentsScore: number;
    }
  ) => {
    try {
      const groqApiKey = import.meta.env.VITE_GROQ_API_KEY;
      if (!groqApiKey) {
        throw new Error('Clé API Groq manquante');
      }

      const groq = new Groq({
        apiKey: groqApiKey,
        dangerouslyAllowBrowser: true,
      });

      const kmActuel = vehicleData.km_actuel || 0;
      const annee = parseInt(vehicleData.annee || vehicleData.annee_mise_circulation || '2020');
      const age = new Date().getFullYear() - annee;

      const prompt = `Tu es un expert en diagnostic automobile. Analyse la santé de ce véhicule et fournis des recommandations.

**VÉHICULE**
- Marque/Modèle: ${vehicleData.marque} ${vehicleData.modele}
- Immatriculation: ${vehicleData.immatriculation}
- Kilométrage actuel: ${kmActuel.toLocaleString()} km
- Âge: ${age} ans

**SCORES DÉTAILLÉS**
- Score Maintenance: ${detailedScores.maintenanceScore}/100
- Score Historique Pannes: ${detailedScores.breakdownHistoryScore}/100
- Score Ratio KM/Âge: ${detailedScores.kmAgeRatioScore}/100
- Score Documents: ${detailedScores.documentsScore}/100
- **SCORE GLOBAL: ${score}/100**

**ÉCHÉANCES**
- Prochaine vidange: ${vehicleData.prochaine_vidange_km ? `${vehicleData.prochaine_vidange_km.toLocaleString()} km` : 'Non renseignée'}
- Prochaine révision: ${vehicleData.prochaine_revision_km ? `${vehicleData.prochaine_revision_km.toLocaleString()} km` : 'Non renseignée'}
- Contrôle technique: ${vehicleData.controle_technique || 'Non renseigné'}

Retourne un JSON avec :
{
  "aiRecommendations": ["recommandation 1", "recommandation 2", "recommandation 3"],
  "priorityActions": [
    {"action": "Action prioritaire", "urgency": "high|medium|low", "reason": "Raison"},
    ...
  ],
  "predictedNextBreakdownKm": kilométrage_estimé_prochaine_panne,
  "predictedNextBreakdownType": "type_panne_probable",
  "breakdownProbability": probabilité_0_à_100
}

Sois concis, précis, et actionnable.`;

      const chatCompletion = await groq.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: 'Tu es un expert en diagnostic automobile. Réponds uniquement en JSON valide.',
          },
          { role: 'user', content: prompt },
        ],
        model: 'llama-3.3-70b-versatile',
        temperature: 0.5,
        max_tokens: 1000,
        response_format: { type: 'json_object' },
      });

      const aiResponse = JSON.parse(chatCompletion.choices[0]?.message?.content || '{}');
      return aiResponse;
    } catch (error) {
      console.error('Erreur génération recommandations IA:', error);
      // Recommandations par défaut en cas d'erreur
      return {
        aiRecommendations: [
          'Vérifier les échéances de maintenance',
          'Surveiller le kilométrage',
          'Planifier les entretiens préventifs',
        ],
        priorityActions: [
          {
            action: 'Vérifier état général du véhicule',
            urgency: 'medium' as const,
            reason: 'Maintenance préventive recommandée',
          },
        ],
      };
    }
  };

  // ============================================================================
  // SAUVEGARDE SCORE DANS DB
  // ============================================================================

  const saveHealthScore = async (healthScore: HealthScore) => {
    try {
      const { error } = await supabase.from('vehicle_health_scores').insert({
        vehicle_id: vehicleId,
        organization_id: organizationId,
        health_score: healthScore.score,
        health_level: healthScore.level,
        maintenance_score: healthScore.maintenanceScore,
        breakdown_history_score: healthScore.breakdownHistoryScore,
        km_age_ratio_score: healthScore.kmAgeRatioScore,
        documents_score: healthScore.documentsScore,
        ai_recommendations: healthScore.aiRecommendations,
        priority_actions: healthScore.priorityActions,
        predicted_next_breakdown_km: healthScore.predictedNextBreakdownKm,
        predicted_next_breakdown_type: healthScore.predictedNextBreakdownType,
        breakdown_probability: healthScore.breakdownProbability,
        calculated_by: 'groq_ai',
      });

      if (error) throw error;
      console.log('✅ Score de santé sauvegardé');
    } catch (error) {
      console.error('Erreur sauvegarde score:', error);
      toast.error('Erreur lors de la sauvegarde du score');
    }
  };

  // ============================================================================
  // LANCEMENT SCAN
  // ============================================================================

  const handleScan = async () => {
    setIsOpen(true);
    setIsScanning(true);
    setHealthScore(null);

    try {
      // Simulation animation scan (2 secondes)
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Calcul score
      const score = await calculateHealthScore();
      setHealthScore(score);

      // Sauvegarde en DB
      await saveHealthScore(score);

      toast.success('Scan terminé avec succès !');
    } catch (error) {
      console.error('Erreur scan:', error);
      toast.error('Erreur lors du scan');
      setIsOpen(false);
    } finally {
      setIsScanning(false);
    }
  };

  // ============================================================================
  // HELPERS COULEURS
  // ============================================================================

  const getScoreColor = (score: number): string => {
    if (score >= 80) return 'text-green-500';
    if (score >= 50) return 'text-orange-500';
    return 'text-red-500';
  };

  const getScoreGradient = (score: number): string => {
    if (score >= 80) return 'from-green-500 to-emerald-600';
    if (score >= 50) return 'from-orange-500 to-amber-600';
    return 'from-red-500 to-rose-600';
  };

  const getLevelIcon = (level: HealthScore['level']) => {
    switch (level) {
      case 'excellent':
      case 'good':
        return <CheckCircle className="h-8 w-8 text-green-500" />;
      case 'average':
        return <AlertCircle className="h-8 w-8 text-orange-500" />;
      case 'poor':
      case 'critical':
        return <AlertCircle className="h-8 w-8 text-red-500" />;
    }
  };

  const getLevelText = (level: HealthScore['level']): string => {
    switch (level) {
      case 'excellent':
        return 'Excellent';
      case 'good':
        return 'Bon';
      case 'average':
        return 'Moyen';
      case 'poor':
        return 'Mauvais';
      case 'critical':
        return 'Critique';
    }
  };

  // ============================================================================
  // RENDER
  // ============================================================================

  return (
    <>
      {/* Bouton Scanner */}
      <Button
        onClick={handleScan}
        variant="outline"
        className="gap-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white hover:from-blue-700 hover:to-purple-700 border-0"
      >
        <Activity className="h-4 w-4" />
        Scanner Santé IA
      </Button>

      {/* Dialog Résultats */}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-blue-600" />
              Scanner de Santé IA - {vehicleData.marque} {vehicleData.modele}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-6 py-4">
            <AnimatePresence mode="wait">
              {/* Animation Scan en cours */}
              {isScanning && (
                <motion.div
                  key="scanning"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="flex flex-col items-center justify-center py-12"
                >
                  <div className="relative">
                    <Loader2 className="h-24 w-24 text-blue-600 animate-spin" />
                    <Activity className="h-12 w-12 text-blue-400 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                  </div>
                  <p className="mt-6 text-lg font-medium text-muted-foreground">
                    Analyse en cours...
                  </p>
                  <p className="text-sm text-muted-foreground">
                    L'IA Groq analyse la santé du véhicule
                  </p>
                </motion.div>
              )}

              {/* Résultats Scan */}
              {!isScanning && healthScore && (
                <motion.div
                  key="results"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-6"
                >
                  {/* Jauge Circulaire */}
                  <div className="flex flex-col items-center">
                    <div className="relative w-48 h-48">
                      {/* Cercle de fond */}
                      <svg className="w-full h-full -rotate-90">
                        <circle
                          cx="96"
                          cy="96"
                          r="88"
                          stroke="currentColor"
                          strokeWidth="12"
                          fill="none"
                          className="text-gray-200 dark:text-gray-800"
                        />
                        {/* Cercle de progression */}
                        <motion.circle
                          cx="96"
                          cy="96"
                          r="88"
                          stroke="url(#scoreGradient)"
                          strokeWidth="12"
                          fill="none"
                          strokeLinecap="round"
                          strokeDasharray={`${2 * Math.PI * 88}`}
                          initial={{ strokeDashoffset: 2 * Math.PI * 88 }}
                          animate={{
                            strokeDashoffset: 2 * Math.PI * 88 * (1 - healthScore.score / 100),
                          }}
                          transition={{ duration: 1.5, ease: 'easeOut' }}
                        />
                        <defs>
                          <linearGradient id="scoreGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop
                              offset="0%"
                              stopColor={
                                healthScore.score >= 80
                                  ? '#22c55e'
                                  : healthScore.score >= 50
                                  ? '#f97316'
                                  : '#ef4444'
                              }
                            />
                            <stop
                              offset="100%"
                              stopColor={
                                healthScore.score >= 80
                                  ? '#10b981'
                                  : healthScore.score >= 50
                                  ? '#f59e0b'
                                  : '#dc2626'
                              }
                            />
                          </linearGradient>
                        </defs>
                      </svg>

                      {/* Score au centre */}
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <motion.span
                          className={`text-5xl font-bold ${getScoreColor(healthScore.score)}`}
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{ delay: 0.5, type: 'spring' }}
                        >
                          {healthScore.score}
                        </motion.span>
                        <span className="text-sm text-muted-foreground">/ 100</span>
                      </div>
                    </div>

                    {/* Niveau */}
                    <div className="mt-4 flex items-center gap-2">
                      {getLevelIcon(healthScore.level)}
                      <span className="text-xl font-semibold">{getLevelText(healthScore.level)}</span>
                    </div>
                  </div>

                  {/* Scores Détaillés */}
                  <Card className="p-4">
                    <h3 className="font-semibold mb-3 flex items-center gap-2">
                      <TrendingUp className="h-4 w-4" />
                      Scores Détaillés
                    </h3>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <p className="text-sm text-muted-foreground">Maintenance</p>
                        <p className={`text-2xl font-bold ${getScoreColor(healthScore.maintenanceScore)}`}>
                          {healthScore.maintenanceScore}%
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Historique Pannes</p>
                        <p className={`text-2xl font-bold ${getScoreColor(healthScore.breakdownHistoryScore)}`}>
                          {healthScore.breakdownHistoryScore}%
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Ratio KM/Âge</p>
                        <p className={`text-2xl font-bold ${getScoreColor(healthScore.kmAgeRatioScore)}`}>
                          {healthScore.kmAgeRatioScore}%
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Documents</p>
                        <p className={`text-2xl font-bold ${getScoreColor(healthScore.documentsScore)}`}>
                          {healthScore.documentsScore}%
                        </p>
                      </div>
                    </div>
                  </Card>

                  {/* Recommandations IA */}
                  <Card className="p-4">
                    <h3 className="font-semibold mb-3">🤖 Recommandations IA</h3>
                    <ul className="space-y-2">
                      {healthScore.aiRecommendations.map((rec, index) => (
                        <li key={index} className="flex items-start gap-2 text-sm">
                          <span className="text-blue-600 mt-0.5">•</span>
                          <span>{rec}</span>
                        </li>
                      ))}
                    </ul>
                  </Card>

                  {/* Actions Prioritaires */}
                  {healthScore.priorityActions && healthScore.priorityActions.length > 0 && (
                    <Card className="p-4">
                      <h3 className="font-semibold mb-3">⚡ Actions Prioritaires</h3>
                      <div className="space-y-3">
                        {healthScore.priorityActions.map((action, index) => (
                          <div
                            key={index}
                            className={`p-3 rounded-lg border-l-4 ${
                              action.urgency === 'high'
                                ? 'border-red-500 bg-red-50 dark:bg-red-950/20'
                                : action.urgency === 'medium'
                                ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/20'
                                : 'border-blue-500 bg-blue-50 dark:bg-blue-950/20'
                            }`}
                          >
                            <p className="font-medium text-sm">{action.action}</p>
                            <p className="text-xs text-muted-foreground mt-1">{action.reason}</p>
                          </div>
                        ))}
                      </div>
                    </Card>
                  )}

                  {/* Prédictions */}
                  {healthScore.predictedNextBreakdownKm && (
                    <Card className="p-4 bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-950/20 dark:to-blue-950/20">
                      <h3 className="font-semibold mb-2">🔮 Prédiction IA</h3>
                      <p className="text-sm">
                        Prochaine panne probable : <strong>{healthScore.predictedNextBreakdownType}</strong>
                      </p>
                      <p className="text-sm">
                        Kilométrage estimé :{' '}
                        <strong>{healthScore.predictedNextBreakdownKm.toLocaleString()} km</strong>
                      </p>
                      {healthScore.breakdownProbability && (
                        <p className="text-sm">
                          Probabilité : <strong>{healthScore.breakdownProbability}%</strong>
                        </p>
                      )}
                    </Card>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
