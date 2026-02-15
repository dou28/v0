import { useState } from "react";
import { motion } from "motion/react";
import { Card } from "./ui/card";
import { Card3D } from "./Card3D";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import {
  Car,
  Wrench,
  Wallet,
  Building2,
  Check,
  ArrowRight,
  TrendingUp,
  Calendar,
  BarChart3,
  Car as Taxi,
  Shield,
  Settings,
  Search,
} from "lucide-react";

export type OrganizationType = "fleet" | "multi-management" | "mechanic" | "Mécanique et Carrosserie" | "budget" | "taxi-fleet" | "entreprise" | "planning" | "recherche-vehicules-occasion";

interface OrganizationTypeData {
  id: OrganizationType;
  name: string;
  description: string;
  icon: typeof Car;
  color: string;
  features: string[];
  badge?: string;
}

interface OrganizationTypeSelectorProps {
  onSelect: (type: OrganizationType) => void;
}

export function OrganizationTypeSelector({ onSelect }: OrganizationTypeSelectorProps) {
  const [selectedType, setSelectedType] = useState<OrganizationType | null>(null);

  const organizationTypes: OrganizationTypeData[] = [
    {
      id: "fleet",
      name: "Gestion de Flotte",
      description: "Pour les entreprises gérant des véhicules et chauffeurs",
      icon: Car,
      color: "from-blue-500 to-blue-600",
      badge: "Populaire",
      features: [
        "Gestion des véhicules",
        "Gestion des chauffeurs",
        "Suivi des maintenances",
        "Planning et réservations",
        "Notifications intelligentes",
        "Documents et rapports",
      ],
    },
    {
      id: "mechanic",
      name: "Mécanique et Carrosserie",
      description: "Pour les entreprises de réparation de véhicules",
      icon: Wrench,
      color: "from-orange-500 to-orange-600",
      features: [
        "Gestion des mécaniciens",
        "Gestion des carrossiers",
        "Suivi des réparations",
        "Gestion des véhicules en réparation",
        "Planning des interventions",
        "Documents et rapports",
      ],
    },
    {
      id: "budget",
      name: "Budget Perso/Pro",
      description: "Gérez vos budgets personnels et professionnels avec statistiques détaillées",
      icon: Wallet,
      color: "from-green-500 to-green-600",
      badge: "Nouveau",
      features: [
        "Budget personnel & professionnel",
        "Statistiques en temps réel",
        "Graphiques et tableaux de bord",
        "Suivi des dépenses par catégorie",
        "Rapports financiers détaillés",
        "Prévisions et objectifs budgétaires",
      ],
    },
    {
      id: "taxi-fleet",
      name: "Flotte de Taxi",
      description: "Pour les entreprises de taxi et de transport",
      icon: Taxi,
      color: "from-red-500 to-red-600",
      badge: "Nouveau",
      features: [
        "Gestion des véhicules",
        "Gestion des chauffeurs",
        "Suivi des maintenances",
        "Planning et réservations",
        "Notifications intelligentes",
        "Documents et rapports",
      ],
    },
    {
      id: "planning",
      name: "Planning & Dispatch",
      description: "Pour les entreprises de transport avec gestion de planning et dispatch",
      icon: Calendar,
      color: "from-purple-500 to-indigo-600",
      badge: "Nouveau",
      features: [
        "Planning multi-chauffeurs",
        "Gestion des récurrences",
        "Drag & Drop de courses",
        "Suivi des courses (Venu/Non-venu)",
        "Mise à jour kilométrage",
        "Détails clients complets",
      ],
    },
    {
      id: "recherche-vehicules-occasion",
      name: "Recherche véhicules d'occasion",
      description: "Recherche de véhicules Diesel fiables avec score de fiabilité et alertes",
      icon: Search,
      color: "from-indigo-500 to-cyan-600",
      badge: "Nouveau",
      features: [
        "Score de fiabilité (moteurs Diesel éprouvés)",
        "Filtres experts (Crit'Air, km annuel)",
        "Favoris et alertes de recherche",
        "Historique des prix et baisses",
        "Lien HistoVec et calculateur carte grise",
      ],
    },
  ];

  const handleContinue = () => {
    if (selectedType) {
      // Transformer "mechanic" en "Mécanique et Carrosserie" pour la compatibilité
      const typeToSave = selectedType === 'mechanic' ? 'Mécanique et Carrosserie' : selectedType;
      onSelect(typeToSave as OrganizationType);
    }
  };

  // Détecter Android pour ajuster le layout
  const isAndroid = typeof window !== 'undefined' && (
    (window as any).Capacitor?.getPlatform() === 'android' ||
    /android/i.test(navigator.userAgent)
  );

  return (
    <div 
      className={`min-h-screen bg-gradient-to-br from-background via-background to-primary/5 flex items-center ${isAndroid ? 'justify-start pt-8' : 'justify-center'} p-4`}
      style={{
        WebkitOverflowScrolling: 'touch',
        touchAction: 'pan-y',
        overflowY: isAndroid ? 'visible' : 'auto'
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-6xl"
      >
        {/* Header */}
        <div className="text-center mb-8">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", duration: 0.6 }}
            className="inline-flex items-center justify-center p-4 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl shadow-3d-strong mb-6"
          >
            <Building2 className="h-12 w-12 text-white" />
          </motion.div>
          
          <h1 className="text-4xl tracking-tight mb-2">Choisissez votre type d'entreprise</h1>
          <p className="text-muted-foreground text-lg">
            Sélectionnez le type qui correspond le mieux à votre activité
          </p>
        </div>

        {/* Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {organizationTypes.map((type, index) => (
            <motion.div
              key={type.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              whileHover={{ y: -8 }}
            >
              <Card3D>
                <Card
                  className={`p-6 cursor-pointer transition-all duration-300 shadow-3d-strong relative overflow-hidden ${
                    selectedType === type.id
                      ? "border-2 border-primary glow-effect-strong"
                      : "border-2 border-transparent hover:border-primary/30"
                  }`}
                  onClick={() => setSelectedType(type.id)}
                >
                  {/* Background gradient */}
                  <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${type.color} opacity-10 rounded-bl-full`} />
                  
                  {/* Badge */}
                  {type.badge && (
                    <div className="absolute top-4 right-4">
                      <Badge className={`bg-gradient-to-r ${type.color} border-0 text-white`}>
                        {type.badge}
                      </Badge>
                    </div>
                  )}

                  {/* Selection indicator */}
                  {selectedType === type.id && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="absolute top-4 left-4"
                    >
                      <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center shadow-3d-strong">
                        <Check className="h-5 w-5 text-white" />
                      </div>
                    </motion.div>
                  )}

                  {/* Icon */}
                  <div className={`inline-flex p-4 rounded-xl bg-gradient-to-br ${type.color} shadow-3d-strong mb-4 ${type.badge ? 'mt-8' : ''}`}>
                    <type.icon className="h-8 w-8 text-white" />
                  </div>

                  {/* Title & Description */}
                  <h3 className="text-xl mb-2">{type.name}</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    {type.description}
                  </p>

                  {/* Features */}
                  <div className="space-y-2">
                    {type.features.map((feature, featureIndex) => (
                      <motion.div
                        key={featureIndex}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.2 + featureIndex * 0.05 }}
                        className="flex items-center gap-2"
                      >
                        <div className={`w-1.5 h-1.5 rounded-full bg-gradient-to-r ${type.color}`} />
                        <span className="text-sm">{feature}</span>
                      </motion.div>
                    ))}
                  </div>
                </Card>
              </Card3D>
            </motion.div>
          ))}
        </div>

        {/* Continue Button */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="flex justify-center"
        >
          <Button
            size="lg"
            disabled={!selectedType}
            onClick={handleContinue}
            className="shadow-3d-strong hover:glow-effect-strong px-8"
          >
            Continuer
            <ArrowRight className="ml-2 h-5 w-5" />
          </Button>
        </motion.div>

        {/* Info Section */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-8 text-center"
        >
          <Card3D>
            <Card className="p-6 glass-morphism border-2">
              <div className="flex items-center justify-center gap-8 flex-wrap">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-blue-500" />
                  <span className="text-sm">Tableaux de bord personnalisés</span>
                </div>
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-green-500" />
                  <span className="text-sm">Rapports en temps réel</span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-orange-500" />
                  <span className="text-sm">Planning intégré</span>
                </div>
              </div>
            </Card>
          </Card3D>
        </motion.div>
      </motion.div>
    </div>
  );
}