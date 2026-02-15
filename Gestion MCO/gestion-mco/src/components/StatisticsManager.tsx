import { motion } from "motion/react";
import { Card } from "./ui/card";
import { Card3D } from "./Card3D";
import { TrendingUp, TrendingDown, DollarSign, Activity, BarChart3, Users, Wrench } from "lucide-react";
import { Badge } from "./ui/badge";
import { useData } from "../contexts/DataContext";
import { formatDateFr, formatKilometrage, formatNomFamille, formatTitleCase } from "@/utils/formatters";

export function StatisticsManager() {
  const { vehicles, drivers, interventions } = useData();

  // Calculate real stats
  const activeVehicles = vehicles.filter(v => v.statut === "En service").length;
  const activeDrivers = drivers.filter(d => d.statut === "Disponible" || d.statut === "En route").length;
  const totalMaintenanceCost = interventions.reduce((sum, i) => sum + (i.cout || 0), 0);
  const totalKm = vehicles.reduce((sum, v) => sum + (v.kmActuel || 0), 0);
  const totalInterventions = interventions.length;
  
  // Calculate average cost per intervention
  const avgCostPerIntervention = totalInterventions > 0 
    ? (totalMaintenanceCost / totalInterventions).toFixed(2) 
    : "0.00";

  // Top vehicles by mileage (as a proxy for usage)
  const topVehicles = [...vehicles]
    .sort((a, b) => (b.kmActuel || 0) - (a.kmActuel || 0))
    .slice(0, 3)
    .map(v => ({
      immat: v.immatriculation,
      details: `${v.kmActuel?.toLocaleString()} km`,
      subtext: v.marque + " " + v.modele
    }));

  // Recent interventions instead of Top Drivers (as we don't have driver revenue)
  const recentInterventions = [...interventions]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 3)
    .map(i => {
      const vehicle = vehicles.find(v => v.id === i.vehiculeId);
      return {
        name: i.type,
        details: formatDateFr(i.date),
        subtext: i.cout ? `${i.cout} €` : "0 €",
        vehicleName: vehicle ? `${formatTitleCase(vehicle.marque)} ${formatTitleCase(vehicle.modele)}` : "Véhicule inconnu"
      };
    });

  const stats = [
    {
      title: "Coût Maintenance",
      value: `${totalMaintenanceCost.toLocaleString()} €`,
      change: `${totalInterventions} interventions`,
      trend: "neutral",
      color: "from-orange-500 to-red-600",
      icon: Wrench,
    },
    {
      title: "Véhicules Actifs",
      value: activeVehicles.toString(),
      change: `sur ${vehicles.length} total`,
      trend: "up",
      color: "from-blue-500 to-cyan-600",
      icon: Activity,
    },
    {
      title: "Kilométrage Flotte",
      value: `${totalKm.toLocaleString()} km`,
      change: "Total cumulé",
      trend: "up",
      color: "from-purple-500 to-pink-600",
      icon: BarChart3,
    },
    {
      title: "Chauffeurs Dispo",
      value: activeDrivers.toString(),
      change: `sur ${drivers.length} total`,
      trend: "up",
      color: "from-green-500 to-emerald-600",
      icon: Users,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl tracking-tight">Statistiques</h2>
          <p className="text-muted-foreground">Analyse de la flotte en temps réel</p>
        </div>
      </div>

      {/* Stats principales */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => (
          <motion.div
            key={stat.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <Card3D>
              <Card className="p-6 shadow-3d-strong border-2 hover:glow-effect-strong transition-all glass-morphism">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">{stat.title}</p>
                    <p className="text-3xl tracking-tight">{stat.value}</p>
                    <Badge
                      className={`${
                        stat.trend === "up"
                          ? "bg-green-500/10 text-green-600 border-green-500/20"
                          : stat.trend === "down" 
                            ? "bg-red-500/10 text-red-600 border-red-500/20"
                            : "bg-blue-500/10 text-blue-600 border-blue-500/20"
                      }`}
                    >
                      {stat.change}
                    </Badge>
                  </div>
                  <div className={`p-3 rounded-xl bg-gradient-to-br ${stat.color}`}>
                    <stat.icon className="h-6 w-6 text-white" />
                  </div>
                </div>
              </Card>
            </Card3D>
          </motion.div>
        ))}
      </div>

      {/* Top performers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Card3D>
            <Card className="p-6 shadow-3d-strong border-2 glass-morphism">
              <h3 className="text-xl mb-4">Véhicules les plus utilisés</h3>
              <div className="space-y-3">
                {topVehicles.length > 0 ? topVehicles.map((vehicle, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground">
                        {index + 1}
                      </div>
                      <div>
                        <p className="font-medium">{vehicle.immat}</p>
                        <p className="text-sm text-muted-foreground">{vehicle.subtext}</p>
                      </div>
                    </div>
                    <p className="font-medium text-blue-600">{vehicle.details}</p>
                  </div>
                )) : (
                  <p className="text-muted-foreground text-center py-4">Aucun véhicule</p>
                )}
              </div>
            </Card>
          </Card3D>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.5 }}
        >
          <Card3D>
            <Card className="p-6 shadow-3d-strong border-2 glass-morphism">
              <h3 className="text-xl mb-4">Dernières Interventions</h3>
              <div className="space-y-3">
                {recentInterventions.length > 0 ? recentInterventions.map((intervention, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex items-center justify-center w-8 h-8 rounded-full bg-orange-500 text-white">
                        <Wrench className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="font-medium">{intervention.name}</p>
                        <p className="text-sm text-muted-foreground">{intervention.vehicleName} - {intervention.details}</p>
                      </div>
                    </div>
                    <p className="font-medium text-red-600">{intervention.subtext}</p>
                  </div>
                )) : (
                  <p className="text-muted-foreground text-center py-4">Aucune intervention récente</p>
                )}
              </div>
            </Card>
          </Card3D>
        </motion.div>
      </div>
    </div>
  );
}
