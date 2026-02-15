import { useState } from "react";
import { motion } from "motion/react";
import { Card } from "./ui/card";
import { Card3D } from "./Card3D";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { OnlineUsers } from "./OnlineUsers";
import { CompanyAccessPanel } from "./CompanyAccessPanel";
import {
  Wrench,
  Car,
  Users,
  TrendingUp,
  Clock,
  CheckCircle2,
  AlertCircle,
  Package,
} from "lucide-react";

import { UserMenu } from "./UserMenu";

interface GarageDashboardProps {
  organizationName?: string;
  userEmail?: string;
  onLogout?: () => void;
  onBackToOrgs?: () => void;
}

export function GarageDashboard({ organizationName, userEmail, onLogout, onBackToOrgs }: GarageDashboardProps) {
  const stats = [
    { label: "Interventions en cours", value: "12", change: "+5", color: "from-blue-500 to-blue-600", icon: Wrench },
    { label: "Véhicules en attente", value: "8", change: "+2", color: "from-orange-500 to-orange-600", icon: Car },
    { label: "Techniciens actifs", value: "6", change: "0", color: "from-green-500 to-green-600", icon: Users },
    { label: "CA du mois", value: "28,5K €", change: "+12%", color: "from-purple-500 to-purple-600", icon: TrendingUp },
  ];

  const recentInterventions = [
    { vehicle: "Renault Clio - AB-123-CD", type: "Révision complète", status: "en_cours", technician: "Jean Dupont", progress: 65 },
    { vehicle: "Peugeot 308 - EF-456-GH", type: "Changement pneus", status: "terminee", technician: "Marie Martin", progress: 100 },
    { vehicle: "Citroën C3 - IJ-789-KL", type: "Vidange moteur", status: "en_attente", technician: "Non assigné", progress: 0 },
    { vehicle: "BMW Série 3 - MN-012-OP", type: "Diagnostic électronique", status: "en_cours", technician: "Pierre Durand", progress: 40 },
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case "en_cours":
        return "bg-blue-500/10 text-blue-600 border-blue-500/20";
      case "terminee":
        return "bg-green-500/10 text-green-600 border-green-500/20";
      case "en_attente":
        return "bg-orange-500/10 text-orange-600 border-orange-500/20";
      default:
        return "bg-gray-500/10 text-gray-600 border-gray-500/20";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "en_cours":
        return <Clock className="h-3 w-3" />;
      case "terminee":
        return <CheckCircle2 className="h-3 w-3" />;
      case "en_attente":
        return <AlertCircle className="h-3 w-3" />;
      default:
        return null;
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "en_cours":
        return "En cours";
      case "terminee":
        return "Terminée";
      case "en_attente":
        return "En attente";
      default:
        return status;
    }
  };

  return (
    <div className="space-y-6">
      {/* Company Access Panel - Admin Only */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0 }}
      >
        <CompanyAccessPanel userRole="admin" />
      </motion.div>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl tracking-tight">Tableau de bord Garage</h2>
          <p className="text-muted-foreground">Vue d'ensemble de votre atelier</p>
        </div>
        <UserMenu 
          userName={organizationName ? "Duncan Cordier" : undefined}
          userEmail={userEmail}
          onLogout={onLogout}
          onChangeCompany={onBackToOrgs}
          userRole="admin"
        />
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20, rotateX: -20 }}
            animate={{ opacity: 1, y: 0, rotateX: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <Card3D>
              <Card className="p-6 shadow-3d-strong border-2 hover:glow-effect-strong transition-all duration-300 glass-morphism">
                <div className="flex items-start justify-between mb-4">
                  <div className={`p-3 rounded-xl bg-gradient-to-br ${stat.color} shadow-3d-strong`}>
                    <stat.icon className="h-5 w-5 text-white" />
                  </div>
                  <Badge className="bg-green-500 text-white border-0">
                    {stat.change}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground mb-1">{stat.label}</p>
                <p className="text-3xl tracking-tight">{stat.value}</p>
              </Card>
            </Card3D>
          </motion.div>
        ))}
      </div>

      {/* Interventions récentes */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <Card3D>
          <Card className="p-6 shadow-3d-strong border-2 glass-morphism">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-3d-strong">
                <Wrench className="h-5 w-5 text-white" />
              </div>
              <div>
                <h3 className="text-xl">Interventions récentes</h3>
                <p className="text-sm text-muted-foreground">Suivi en temps réel</p>
              </div>
            </div>

            <div className="space-y-4">
              {recentInterventions.length === 0 ? (
                <p className="text-muted-foreground text-center py-4">Aucune intervention récente</p>
              ) : (
                recentInterventions.map((intervention, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.5 + index * 0.1 }}
                    className="p-4 rounded-lg border bg-card/50 backdrop-blur-sm hover:shadow-3d transition-all"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <p className="font-medium mb-1">{intervention.vehicle}</p>
                        <p className="text-sm text-muted-foreground">{intervention.type}</p>
                      </div>
                      <Badge className={getStatusColor(intervention.status)}>
                        {getStatusIcon(intervention.status)}
                        <span className="ml-1">{getStatusLabel(intervention.status)}</span>
                      </Badge>
                    </div>

                    <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                      <Users className="h-4 w-4" />
                      <span>{intervention.technician}</span>
                    </div>

                    {/* Progress bar */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>Progression</span>
                        <span>{intervention.progress}%</span>
                      </div>
                      <div className="h-2 bg-accent rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${intervention.progress}%` }}
                          transition={{ delay: 0.6 + index * 0.1, duration: 0.5 }}
                          className={`h-full bg-gradient-to-r ${
                            intervention.status === "terminee"
                              ? "from-green-500 to-green-600"
                              : intervention.status === "en_cours"
                              ? "from-blue-500 to-blue-600"
                              : "from-orange-500 to-orange-600"
                          }`}
                        />
                      </div>
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          </Card>
        </Card3D>
      </motion.div>

      {/* Stock de pièces */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
        >
          <Card3D>
            <Card className="p-6 shadow-3d-strong border-2 glass-morphism">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-3 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl shadow-3d-strong">
                  <Package className="h-5 w-5 text-white" />
                </div>
                <h3 className="text-xl">Stock de pièces</h3>
              </div>

              <div className="space-y-3">
                {[
                  { name: "Filtres à huile", stock: 15, min: 10, status: "ok" },
                  { name: "Plaquettes de frein", stock: 8, min: 15, status: "low" },
                  { name: "Pneus été 205/55R16", stock: 24, min: 20, status: "ok" },
                  { name: "Batteries 12V", stock: 5, min: 8, status: "low" },
                ].map((item, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.9 + index * 0.05 }}
                    className="flex items-center justify-between p-3 rounded-lg hover:bg-accent transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-2 h-2 rounded-full ${
                          item.status === "ok" ? "bg-green-500" : "bg-orange-500"
                        }`}
                      />
                      <span className="text-sm">{item.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">{item.stock}</span>
                      {item.status === "low" && (
                        <Badge className="bg-orange-500/10 text-orange-600 border-orange-500/20 text-xs">
                          Stock bas
                        </Badge>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
            </Card>
          </Card3D>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9 }}
        >
          <Card3D>
            <Card className="p-6 shadow-3d-strong border-2 glass-morphism">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-3 bg-gradient-to-br from-green-500 to-green-600 rounded-xl shadow-3d-strong">
                  <TrendingUp className="h-5 w-5 text-white" />
                </div>
                <h3 className="text-xl">Performance du mois</h3>
              </div>

              <div className="space-y-4">
                <div className="p-4 rounded-lg bg-blue-500/10 border border-blue-500/20">
                  <p className="text-sm text-blue-600 dark:text-blue-400 mb-1">
                    Interventions réalisées
                  </p>
                  <p className="text-2xl font-medium">156</p>
                </div>

                <div className="p-4 rounded-lg bg-green-500/10 border border-green-500/20">
                  <p className="text-sm text-green-600 dark:text-green-400 mb-1">
                    Taux de satisfaction
                  </p>
                  <p className="text-2xl font-medium">98%</p>
                </div>

                <div className="p-4 rounded-lg bg-purple-500/10 border border-purple-500/20">
                  <p className="text-sm text-purple-600 dark:text-purple-400 mb-1">
                    Temps moyen d'intervention
                  </p>
                  <p className="text-2xl font-medium">2.5h</p>
                </div>
              </div>
            </Card>
          </Card3D>
        </motion.div>

        {/* Encadré des utilisateurs connectés (Admin uniquement) */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.0 }}
        >
          <OnlineUsers userRole="admin" compact={true} />
        </motion.div>
      </div>
    </div>
  );
}