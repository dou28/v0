"use client";

import { useRef } from "react";
import { motion } from "motion/react";
import {
  Car,
  Plus,
  Search,
  MoreVertical,
  Edit,
  Trash2,
  Eye,
  Euro,
  Gauge,
  User,
  FileScan,
  Activity,
  Fuel,
  Thermometer,
  Clock,
  Truck,
  Image as ImageIcon,
} from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Badge } from "./ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { getRevisionAlertLevel, type RevisionAlertLevel } from "@/utils/maintenanceAlerts";
import type { Vehicle, Intervention } from "@/contexts/DataContext";

export interface FleetDashboardProps {
  vehicles: Vehicle[];
  filteredCount: number;
  totalPages: number;
  currentPage: number;
  startIndex: number;
  endIndex: number;
  vehiclesPerPage: number;
  searchQuery: string;
  onSearchChange: (v: string) => void;
  getDepensesThisMonth: (v: { id: string; immatriculation?: string; vin?: string }) => number;
  getTotalDepenses: (v: { id: string; immatriculation?: string; vin?: string }) => number;
  getStatusColor: (statut: Vehicle["statut"]) => string;
  onAddVehicle: () => void;
  onEditVehicle: (v: Vehicle) => void;
  onDeleteVehicle: (id: string) => void;
  onScan: (v: Vehicle | null) => void;
  onViewVehicle: (v: Vehicle) => void;
  onPageChange: (page: number) => void;
  onPhotoUpload: (vehicle: Vehicle, file: File) => void;
  formatTitleCase: (s: string) => string;
  formatKilometrage: (n: number) => string;
  formatMontant: (n: number) => string;
  formatNomFamille: (s: string) => string;
  interventions: Intervention[];
}

function CyberCard({
  children,
  className = "",
  delay = 0,
  glowColor = "cyan",
  alertLevel,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  glowColor?: "cyan" | "purple";
  alertLevel?: RevisionAlertLevel;
}) {
  const borderColor =
    alertLevel === "danger"
      ? "border-red-500/60 shadow-red-500/30"
      : alertLevel === "warning"
        ? "border-orange-500/60 shadow-orange-500/30"
        : glowColor === "cyan"
          ? "border-primary/40 cyber-glow"
          : "cyber-purple-glow border-accent/40";
  const cornerColor =
    alertLevel === "danger"
      ? "bg-red-500"
      : alertLevel === "warning"
        ? "bg-orange-500"
        : glowColor === "cyan"
          ? "bg-primary"
          : "bg-accent";

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay, ease: "easeOut" }}
      className={`relative ${className}`}
    >
      <div
        className={`relative overflow-hidden rounded-sm border bg-card/80 backdrop-blur-sm ${borderColor}`}
      >
        <div className={`absolute left-0 top-0 h-4 w-[2px] ${cornerColor}`} />
        <div className={`absolute left-0 top-0 h-[2px] w-4 ${cornerColor}`} />
        <div className={`absolute right-0 top-0 h-4 w-[2px] ${cornerColor}`} />
        <div className={`absolute right-0 top-0 h-[2px] w-4 ${cornerColor}`} />
        <div className={`absolute bottom-0 left-0 h-4 w-[2px] ${cornerColor}`} />
        <div className={`absolute bottom-0 left-0 h-[2px] w-4 ${cornerColor}`} />
        <div className={`absolute bottom-0 right-0 h-4 w-[2px] ${cornerColor}`} />
        <div className={`absolute bottom-0 right-0 h-[2px] w-4 ${cornerColor}`} />
        <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-[0.03]">
          <div className="absolute h-[2px] w-full animate-scan-line bg-primary" />
        </div>
        <div className="relative z-10">{children}</div>
      </div>
    </motion.div>
  );
}

function FleetGauge({
  value,
  label,
  size = 72,
  alertLevel,
}: {
  value: number;
  label: string;
  size?: number;
  alertLevel?: RevisionAlertLevel;
}) {
  const r = size / 2 - 6;
  const circumference = 2 * Math.PI * r;
  const strokeDashoffset = circumference - (Math.min(100, Math.max(0, value)) / 100) * circumference;
  const strokeColor =
    alertLevel === "danger"
      ? "rgb(239 68 68)"
      : alertLevel === "warning"
        ? "rgb(249 115 22)"
        : "rgb(34 211 238)";

  return (
    <div className="relative flex items-center justify-center">
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth={6}
          className="text-muted-foreground/30"
        />
        <motion.circle
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 1, ease: "easeOut" }}
          stroke={strokeColor}
          fill="none"
          strokeWidth={6}
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          r={r}
          cx={size / 2}
          cy={size / 2}
          style={{ filter: `drop-shadow(0 0 6px ${strokeColor}80)` }}
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className="font-mono text-sm font-bold text-foreground">{label}</span>
        <span className="font-mono text-xs text-muted-foreground">{Math.round(value)}%</span>
      </div>
    </div>
  );
}

export function FleetDashboard({
  vehicles,
  filteredCount,
  totalPages,
  currentPage,
  startIndex,
  endIndex,
  vehiclesPerPage,
  searchQuery,
  onSearchChange,
  getDepensesThisMonth,
  getTotalDepenses,
  getStatusColor,
  onAddVehicle,
  onEditVehicle,
  onDeleteVehicle,
  onScan,
  onViewVehicle,
  onPageChange,
  onPhotoUpload,
  formatTitleCase,
  formatKilometrage,
  formatMontant,
  formatNomFamille,
  interventions,
}: FleetDashboardProps) {
  const photoInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const getCreditGaugeValue = (v: Vehicle) => {
    const total = getTotalDepenses(v);
    const cap = v.creditAmount ?? 0;
    if (cap <= 0) return 0;
    return Math.min(100, (total / cap) * 100);
  };

  const sortedInterventions = [...interventions].sort((a, b) => {
    const da = (a as { date?: string; created_at?: string }).date ?? (a as { created_at?: string }).created_at ?? "";
    const db = (b as { date?: string; created_at?: string }).date ?? (b as { created_at?: string }).created_at ?? "";
    return new Date(db).getTime() - new Date(da).getTime();
  });
  const recentActivities = sortedInterventions.slice(0, 8);

  const totalDepensesAll = vehicles.reduce((s, v) => s + getTotalDepenses(v), 0);
  const depensesThisMonthAll = vehicles.reduce((s, v) => s + getDepensesThisMonth(v), 0);

  return (
    <div className="min-h-screen overflow-y-auto w-full">
      <div className="mx-auto max-w-5xl space-y-8 px-4 py-6 pb-24">
        {/* Header + Search */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-mono text-lg font-bold tracking-tight text-foreground cyber-text-glow">
              Cyber-Cockpit
            </h1>
            <p className="text-sm text-muted-foreground">Gestion de flotte en temps réel</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-64">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Rechercher immat, marque..."
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                className="pl-9"
              />
            </div>
            <Button onClick={onAddVehicle} className="shrink-0">
              <Plus className="mr-2 h-4 w-4" />
              Ajouter véhicule
            </Button>
          </div>
        </div>

        {/* 1. Fleet UI — Cartes véhicules réelles */}
        <section>
          <motion.h2
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            className="mb-4 font-mono text-sm font-bold uppercase tracking-wider text-primary cyber-text-glow"
          >
            1. Fleet UI
          </motion.h2>
          <div className="grid gap-4 md:grid-cols-2">
            {vehicles.map((vehicle, i) => {
              const depensesThisMonth = getDepensesThisMonth(vehicle);
              const totalDepenses = getTotalDepenses(vehicle);
              const gaugeValue = getCreditGaugeValue(vehicle);
              const alertLevel = getRevisionAlertLevel(vehicle);
              return (
                <CyberCard key={vehicle.id} delay={i * 0.05} glowColor={i % 2 === 0 ? "cyan" : "purple"} alertLevel={alertLevel}>
                  <div className="p-5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          ref={(el) => {
                            photoInputRefs.current[vehicle.id] = el;
                          }}
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) onPhotoUpload(vehicle, f);
                            e.target.value = "";
                          }}
                        />
                        <div
                          className="h-14 w-20 shrink-0 overflow-hidden rounded border border-border bg-muted flex items-center justify-center cursor-pointer"
                          onClick={() => photoInputRefs.current[vehicle.id]?.click()}
                        >
                          {vehicle.photo ? (
                            <img src={vehicle.photo} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <ImageIcon className="h-6 w-6 text-muted-foreground" />
                          )}
                        </div>
                        <div>
                          <h3 className="font-mono text-base font-bold text-foreground">
                            {vehicle.immatriculation ?? "—"}
                          </h3>
                          <p className="text-xs text-muted-foreground">
                            {formatTitleCase(vehicle.marque)} {formatTitleCase(vehicle.modele)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <Badge variant="outline" className={`text-xs ${getStatusColor(vehicle.statut)}`}>
                          {vehicle.statut}
                        </Badge>
                        {vehicle.isTaxi && <Badge className="text-xs bg-yellow-500/90 text-white">Taxi</Badge>}
                      </div>
                    </div>

                    <div className="mt-4 flex items-center gap-4">
                      <FleetGauge
                        value={gaugeValue}
                        label={vehicle.creditAmount ? "Crédit" : "MCO"}
                        size={72}
                        alertLevel={alertLevel}
                      />
                      <div className="flex-1 space-y-1 text-xs text-muted-foreground">
                        <p className="flex items-center gap-1">
                          <Gauge className="h-3 w-3" />
                          {formatKilometrage(vehicle.kmActuel ?? Number(vehicle.km) ?? 0)} km
                        </p>
                        {vehicle.chauffeur && (
                          <p className="flex items-center gap-1">
                            <User className="h-3 w-3" />
                            {formatNomFamille(vehicle.chauffeur)}
                          </p>
                        )}
                        <p className="flex items-center gap-1">
                          <Euro className="h-3 w-3" />
                          {formatMontant(totalDepenses)} total · {depensesThisMonth.toLocaleString()} € ce mois
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <Button variant="outline" size="sm" onClick={() => onViewVehicle(vehicle)}>
                        <Eye className="mr-2 h-4 w-4" />
                        Voir
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => onScan(vehicle)}>
                        <FileScan className="mr-2 h-4 w-4" />
                        Scanner
                      </Button>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="outline" size="sm">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" style={{ zIndex: 9999 }}>
                          <DropdownMenuItem onClick={() => onEditVehicle(vehicle)}>
                            <Edit className="mr-2 h-4 w-4" />
                            Modifier
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => onDeleteVehicle(vehicle.id)} className="text-destructive">
                            <Trash2 className="mr-2 h-4 w-4" />
                            Supprimer
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                </CyberCard>
              );
            })}
          </div>

          {filteredCount === 0 && (
            <CyberCard delay={0}>
              <div className="p-12 text-center">
                <Car className="mx-auto mb-4 h-16 w-16 text-muted-foreground opacity-50" />
                <p className="text-muted-foreground">
                  {searchQuery ? "Aucun véhicule trouvé" : "Aucun véhicule pour le moment"}
                </p>
                {!searchQuery && (
                  <Button className="mt-4" onClick={onAddVehicle}>
                    <Plus className="mr-2 h-4 w-4" />
                    Ajouter un véhicule
                  </Button>
                )}
              </div>
            </CyberCard>
          )}

          {filteredCount > vehiclesPerPage && (
            <div className="mt-6 flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                {startIndex + 1} à {Math.min(endIndex, filteredCount)} sur {filteredCount}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onPageChange(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                >
                  Précédent
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
                  disabled={currentPage === totalPages}
                >
                  Suivant
                </Button>
              </div>
            </div>
          )}
        </section>

        {/* 2. Scanner */}
        <section>
          <motion.h2
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="mb-4 font-mono text-sm font-bold uppercase tracking-wider text-primary cyber-text-glow"
          >
            2. Scanner
          </motion.h2>
          <div className="grid gap-4 md:grid-cols-2">
            <CyberCard delay={0.25}>
              <div className="p-5">
                <h3 className="font-mono text-base font-bold text-foreground">Scanner facture</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  Importez une image de facture. L&apos;IA extrait date, km, garage, montants et crée l&apos;intervention.
                </p>
                <Button className="mt-4" variant="outline" onClick={() => onScan(vehicles[0] ?? null)}>
                  <FileScan className="mr-2 h-4 w-4" />
                  Ouvrir le scanner
                </Button>
              </div>
            </CyberCard>
            <CyberCard delay={0.3} glowColor="purple">
              <div className="flex h-full flex-col items-center justify-center p-6">
                <FleetGauge
                  value={vehicles.length ? (vehicles.reduce((s, v) => s + getCreditGaugeValue(v), 0) / vehicles.length) : 0}
                  label="Moy. Crédit"
                  size={80}
                />
                <p className="mt-2 font-mono text-xs text-muted-foreground">Flotte</p>
              </div>
            </CyberCard>
          </div>
        </section>

        {/* 3. Status Modules — Données réelles */}
        <section>
          <motion.h2
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.35 }}
            className="mb-4 font-mono text-sm font-bold uppercase tracking-wider text-primary cyber-text-glow"
          >
            3. Status Modules
          </motion.h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <CyberCard delay={0.4}>
              <div className="flex items-center gap-4 p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm bg-primary/10">
                  <Car className="h-5 w-5 text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-xs text-muted-foreground">Véhicules</p>
                  <p className="font-mono text-sm font-bold text-foreground">{filteredCount} actifs</p>
                </div>
              </div>
            </CyberCard>
            <CyberCard delay={0.45}>
              <div className="flex items-center gap-4 p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm bg-primary/10">
                  <Euro className="h-5 w-5 text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-xs text-muted-foreground">Dépenses totales</p>
                  <p className="font-mono text-sm font-bold text-foreground">{formatMontant(totalDepensesAll)}</p>
                </div>
              </div>
            </CyberCard>
            <CyberCard delay={0.5}>
              <div className="flex items-center gap-4 p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm bg-primary/10">
                  <Activity className="h-5 w-5 text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-xs text-muted-foreground">Ce mois</p>
                  <p className="font-mono text-sm font-bold text-foreground">{formatMontant(depensesThisMonthAll)}</p>
                </div>
              </div>
            </CyberCard>
            <CyberCard delay={0.55}>
              <div className="flex items-center gap-4 p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm bg-primary/10">
                  <Truck className="h-5 w-5 text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-xs text-muted-foreground">Interventions</p>
                  <p className="font-mono text-sm font-bold text-foreground">{interventions.length}</p>
                </div>
              </div>
            </CyberCard>
          </div>
        </section>

        {/* 4. Live Activity Feed — Interventions réelles */}
        <section>
          <motion.h2
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.6 }}
            className="mb-4 font-mono text-sm font-bold uppercase tracking-wider text-primary cyber-text-glow"
          >
            4. Live Activity Feed
          </motion.h2>
          <CyberCard delay={0.65}>
            <div className="divide-y divide-border">
              {recentActivities.length === 0 ? (
                <div className="px-5 py-6 text-center text-sm text-muted-foreground">
                  Aucune intervention récente
                </div>
              ) : (
                recentActivities.map((int, i) => (
                  <motion.div
                    key={int.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.7 + i * 0.05 }}
                    className="flex items-center justify-between px-5 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-2 w-2 rounded-full bg-primary" />
                      <div>
                        <p className="text-sm text-foreground">{int.type} — {int.description || "—"}</p>
                        <p className="font-mono text-xs text-muted-foreground">
                          {int.vehicle_immatriculation ?? int.vehiculeId ?? "—"}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-xs text-muted-foreground">
                      {typeof int.cout === "number" ? `${int.cout} €` : ""}
                    </span>
                  </motion.div>
                ))
              )}
            </div>
          </CyberCard>
        </section>
      </div>
    </div>
  );
}
