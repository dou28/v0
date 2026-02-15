"use client"

import { useState, useEffect, useRef, useId, useMemo, useCallback, type ReactNode } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  Car,
  Plus,
  Search,
  MoreVertical,
  Edit,
  Trash2,
  Eye,
  X,
  User,
  Calendar,
  Gauge,
  Wrench,
  Euro,
  History,
  TrendingUp,
  FileText,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileScan,
  Loader2,
  Activity,
  Fuel,
  Clock,
  Truck,
  ScanLine,
  ArrowUpRight,
  Shield,
  Filter,
  Upload,
  AlertTriangle,
  Phone,
  Mail,
  Hash,
  MapPin,
  Image as ImageIcon,
  Zap,
  Command,
  BarChart3,
  Wallet,
  PieChart,
} from "lucide-react"
import { Button } from "./ui/button"
import { Input } from "./ui/input"
import { Badge } from "./ui/badge"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog"
import { Label } from "./ui/label"
import { Textarea } from "./ui/textarea"
import {
  getRevisionAlertLevel,
  getKmRestantsRevision,
  getKmProchaineRevision,
  getVidangeAlertLevel,
  getKmProchaineVidange,
  getCTAlertLevel,
  type RevisionAlertLevel,
} from "@/lib/maintenance-alerts"
import { scanInvoice, type ScanInvoiceResult } from "@/lib/scan-invoice-service"

// ═══════════════════════════════════════════════════════════════════════════════
// TYPES -- mirrors database.types.ts Vehicle/Intervention/Driver rows
// ═══════════════════════════════════════════════════════════════════════════════

interface Vehicle {
  id: string
  immatriculation: string
  marque: string
  modele: string
  type: string
  statut: "actif" | "maintenance" | "inactif" | "en_panne"
  km: number
  kmActuel?: number
  annee_mise_circulation?: string
  controle_technique?: string
  vin?: string
  photo?: string | null
  image_url?: string | null
  finition?: string
  couleur?: string
  nombre_places?: number
  isTaxi?: boolean
  isTpmr?: boolean
  date_vp?: string
  date_releve_km?: string
  derniere_vidange_km?: number
  prochaine_vidange_km?: number
  derniere_revision_km?: number
  prochaine_revision_km?: number
  intervalle_revision_km?: number
  intervalle_vidange_km?: number
  derniere_distribution_km?: number
  prochaine_distribution_km?: number
  frontTireSize?: string
  rearTireSize?: string
  engineOilType?: string
  engineOilCapacity?: string
  coolantType?: string
  hasCredit?: boolean
  creditType?: "Credit Classique" | "Credit-bail"
  creditBank?: string
  creditAmount?: number
  creditAmountHT?: number
  creditTVA?: number
  creditMonthlyPayment?: number
  creditStartDate?: string
  creditEndDate?: string
  organization_id?: string
  created_at?: string
}

interface Intervention {
  id: string
  vehicule_id?: string
  vehiculeId?: string
  date: string
  type: string
  description?: string
  cout: number
  kilometrage?: number
  lieu?: string
  remarques?: string
  factures?: Array<{ nom: string; url: string; id?: string }>
  category?: string
  garage_name?: string
  amount_ht?: number
  tva_amount?: number
  facture_document_path?: string
  created_at?: string
}

interface Driver {
  id: string
  nom: string
  prenom: string
  tel?: string
  email?: string
  statut?: string
  vehicule_immatriculation?: string
}

// ── Budget types (from budget.types.ts) ──

interface BudgetSettings {
  monthly_budget: number
  quarterly_budget: number
  annual_budget: number
}

interface ExpenseCategory {
  name: string
  amount: number
  period: "monthly" | "quarterly" | "annual"
  type: "expense" | "income"
  color?: string
}

interface Transaction {
  id: string
  label: string
  amount: number
  date: string
  type: "expense" | "income"
}

// ── Search result type (from searchService.ts) ──

interface SearchResult {
  id: string
  type: "vehicle" | "driver" | "company" | "document"
  title: string
  subtitle: string
  details: string[]
}

// ═══════════════════════════════════════════════════════════════════════════════
// MOCK DATA -- Replace with useData() from your DataContext
// ═══════════════════════════════════════════════════════════════════════════════
// >> TO CONNECT TO REAL DATA:
// >> 1. import { useData } from "@/contexts/DataContext"
// >> 2. Replace MOCK_VEHICLES with:
// >>    const { vehicles, drivers, interventions, organizationId, refreshData } = useData()
// >> 3. Replace add/edit/delete handlers with:
// >>    import { createVehicle, updateVehicle, deleteVehicleById } from "@/services/dataService"
// >> 4. Replace MOCK_BUDGET with data from Supabase budget_settings table

const MOCK_VEHICLES: Vehicle[] = [
  {
    id: "v1",
    immatriculation: "AB-123-CD",
    marque: "RENAULT",
    modele: "Master",
    type: "Utilitaire",
    statut: "actif",
    km: 87450,
    kmActuel: 87450,
    annee_mise_circulation: "2021",
    controle_technique: "2026-08-15",
    vin: "VF1MA000067123456",
    derniere_vidange_km: 82000,
    prochaine_vidange_km: 97000,
    derniere_revision_km: 75000,
    intervalle_revision_km: 20000,
    frontTireSize: "225 65 R16C",
    rearTireSize: "225 65 R16C",
    engineOilType: "5W30",
    engineOilCapacity: "6.5L",
    image_url: "https://images.unsplash.com/photo-1609709295948-17d77cb2a69b?w=400&h=250&fit=crop&q=80",
  },
  {
    id: "v2",
    immatriculation: "EF-456-GH",
    marque: "PEUGEOT",
    modele: "Expert",
    type: "Utilitaire",
    statut: "maintenance",
    km: 132800,
    kmActuel: 132800,
    annee_mise_circulation: "2019",
    controle_technique: "2026-02-28",
    vin: "VF7VE4HWC12345678",
    derniere_vidange_km: 130000,
    prochaine_vidange_km: 133000,
    derniere_revision_km: 120000,
    intervalle_revision_km: 20000,
    hasCredit: true,
    creditType: "Credit-bail",
    creditBank: "BNP Paribas",
    creditAmount: 32000,
    creditMonthlyPayment: 485,
    creditStartDate: "2024-01-15",
    creditEndDate: "2027-01-15",
    image_url: "https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=400&h=250&fit=crop&q=80",
  },
  {
    id: "v3",
    immatriculation: "IJ-789-KL",
    marque: "MERCEDES",
    modele: "Sprinter",
    type: "Utilitaire",
    statut: "actif",
    km: 45200,
    kmActuel: 45200,
    annee_mise_circulation: "2023",
    controle_technique: "2027-06-01",
    derniere_vidange_km: 40000,
    prochaine_vidange_km: 55000,
    derniere_revision_km: 40000,
    intervalle_revision_km: 25000,
    engineOilType: "5W30",
    engineOilCapacity: "7L",
    image_url: "https://images.unsplash.com/photo-1559416523-140ddc3d238c?w=400&h=250&fit=crop&q=80",
  },
  {
    id: "v4",
    immatriculation: "MN-012-OP",
    marque: "CITROEN",
    modele: "Berlingo",
    type: "Utilitaire",
    statut: "en_panne",
    km: 198000,
    kmActuel: 198000,
    annee_mise_circulation: "2017",
    controle_technique: "2025-12-01",
    derniere_revision_km: 185000,
    intervalle_revision_km: 15000,
    prochaine_vidange_km: 195000,
    derniere_vidange_km: 190000,
  },
  {
    id: "v5",
    immatriculation: "QR-345-ST",
    marque: "FORD",
    modele: "Transit",
    type: "Utilitaire",
    statut: "actif",
    km: 67300,
    kmActuel: 67300,
    annee_mise_circulation: "2022",
    controle_technique: "2027-03-20",
    derniere_vidange_km: 65000,
    prochaine_vidange_km: 80000,
    isTpmr: true,
    nombre_places: 7,
    image_url: "https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?w=400&h=250&fit=crop&q=80",
  },
  {
    id: "v6",
    immatriculation: "UV-678-WX",
    marque: "VOLKSWAGEN",
    modele: "Crafter",
    type: "Utilitaire",
    statut: "inactif",
    km: 245000,
    kmActuel: 245000,
    annee_mise_circulation: "2016",
    controle_technique: "2025-06-10",
    isTaxi: true,
    date_vp: "2025-09-30",
  },
  {
    id: "v7",
    immatriculation: "YZ-901-AB",
    marque: "FIAT",
    modele: "Ducato",
    type: "Utilitaire",
    statut: "actif",
    km: 34500,
    kmActuel: 34500,
    annee_mise_circulation: "2024",
    derniere_vidange_km: 30000,
    prochaine_vidange_km: 45000,
  },
  {
    id: "v8",
    immatriculation: "CD-234-EF",
    marque: "IVECO",
    modele: "Daily",
    type: "Poids Lourd",
    statut: "actif",
    km: 156000,
    kmActuel: 156000,
    annee_mise_circulation: "2020",
    controle_technique: "2026-11-30",
    derniere_revision_km: 150000,
    intervalle_revision_km: 20000,
  },
]

const MOCK_INTERVENTIONS: Intervention[] = [
  { id: "i1", vehicule_id: "v1", date: "2026-01-15", type: "VIDANGE", description: "Vidange + filtre huile", cout: 185, kilometrage: 85000, lieu: "GARAGE CENTRAL", category: "entretien", garage_name: "GARAGE CENTRAL", amount_ht: 154.17, tva_amount: 30.83 },
  { id: "i2", vehicule_id: "v1", date: "2025-09-20", type: "PNEUS", description: "Remplacement 4 pneus AV", cout: 620, kilometrage: 78000, lieu: "EUROMASTER", category: "pneus", garage_name: "EUROMASTER", amount_ht: 516.67, tva_amount: 103.33 },
  { id: "i3", vehicule_id: "v2", date: "2026-01-28", type: "REPARATION", description: "Remplacement embrayage", cout: 1450, kilometrage: 132000, lieu: "PEUGEOT PRO", category: "mecanique", garage_name: "PEUGEOT PRO", amount_ht: 1208.33, tva_amount: 241.67 },
  { id: "i4", vehicule_id: "v2", date: "2025-11-10", type: "FREINAGE", description: "Plaquettes + disques AV", cout: 380, kilometrage: 128000, lieu: "MIDAS", category: "freinage", garage_name: "MIDAS", amount_ht: 316.67, tva_amount: 63.33 },
  { id: "i5", vehicule_id: "v3", date: "2026-02-01", type: "REVISION", description: "Revision 40000km complete", cout: 520, kilometrage: 40000, lieu: "MERCEDES PRO", category: "entretien", garage_name: "MERCEDES PRO", amount_ht: 433.33, tva_amount: 86.67 },
  { id: "i6", vehicule_id: "v4", date: "2025-10-05", type: "MECANIQUE", description: "Turbo HS remplace", cout: 2100, kilometrage: 195000, lieu: "GARAGE CENTRAL", category: "mecanique", garage_name: "GARAGE CENTRAL", amount_ht: 1750, tva_amount: 350 },
  { id: "i7", vehicule_id: "v4", date: "2025-08-12", type: "VIDANGE", description: "Vidange standard", cout: 95, kilometrage: 190000, lieu: "SPEEDY", category: "entretien", garage_name: "SPEEDY", amount_ht: 79.17, tva_amount: 15.83 },
  { id: "i8", vehicule_id: "v5", date: "2026-01-20", type: "ENTRETIEN", description: "Revision intermediaire", cout: 280, kilometrage: 65000, lieu: "FORD PRO", category: "entretien", garage_name: "FORD PRO", amount_ht: 233.33, tva_amount: 46.67 },
  { id: "i9", vehicule_id: "v8", date: "2025-12-01", type: "REVISION", description: "Revision 150000km", cout: 890, kilometrage: 150000, lieu: "IVECO CENTER", category: "entretien", garage_name: "IVECO CENTER", amount_ht: 741.67, tva_amount: 148.33 },
]

const MOCK_DRIVERS: Driver[] = [
  { id: "d1", nom: "DUPONT", prenom: "Jean", tel: "06 12 34 56 78", email: "j.dupont@fleet.com", statut: "Disponible", vehicule_immatriculation: "AB-123-CD" },
  { id: "d2", nom: "MARTIN", prenom: "Pierre", tel: "06 98 76 54 32", email: "p.martin@fleet.com", statut: "En route", vehicule_immatriculation: "EF-456-GH" },
  { id: "d3", nom: "LEROY", prenom: "Sophie", tel: "06 55 44 33 22", email: "s.leroy@fleet.com", statut: "Disponible", vehicule_immatriculation: "IJ-789-KL" },
]

// >> Budget mock -- replace with Supabase query to budget_settings + expense_categories
const MOCK_BUDGET: BudgetSettings = {
  monthly_budget: 5000,
  quarterly_budget: 15000,
  annual_budget: 60000,
}

const MOCK_EXPENSE_CATEGORIES: ExpenseCategory[] = [
  { name: "Carburant", amount: 1200, period: "monthly", type: "expense", color: "#ef4444" },
  { name: "Entretien", amount: 800, period: "monthly", type: "expense", color: "#f59e0b" },
  { name: "Assurance", amount: 3000, period: "quarterly", type: "expense", color: "#8b5cf6" },
  { name: "Courses taxi", amount: 6500, period: "monthly", type: "income", color: "#00ffd1" },
]

// ═══════════════════════════════════════════════════════════════════════════════
// FORMATTING HELPERS
// ═══════════════════════════════════════════════════════════════════════════════

const formatImmatriculation = (value: string): string => {
  const cleaned = value.toUpperCase().replace(/[^A-Z0-9]/g, "")
  if (cleaned.length <= 2) return cleaned
  if (cleaned.length <= 5) return `${cleaned.slice(0, 2)}-${cleaned.slice(2)}`
  return `${cleaned.slice(0, 2)}-${cleaned.slice(2, 5)}-${cleaned.slice(5, 7)}`
}

const formatUpperCase = (value: string): string => value.toUpperCase()
const formatCapitalize = (value: string): string =>
  value
    .split(" ")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ")

const formatKilometrage = (km: string | number | undefined): string => {
  const n = typeof km === "string" ? parseInt(km.replace(/\s/g, ""), 10) : Number(km ?? 0)
  return isNaN(n) ? "0" : n.toLocaleString("fr-FR")
}

const formatMontant = (val: number): string =>
  val.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const formatDateFr = (dateStr: string): string => {
  const d = new Date(dateStr)
  return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" })
}

// ═══════════════════════════════════════════════════════════════════════════════
// SEARCH SERVICE -- local implementation mirroring searchService.ts patterns
// ═══════════════════════════════════════════════════════════════════════════════

function localSearchVehicles(vehicles: Vehicle[], query: string): SearchResult[] {
  if (!query || query.length < 2) return []
  const q = query.toLowerCase()
  return vehicles
    .filter(
      (v) =>
        v.immatriculation.toLowerCase().includes(q) ||
        v.marque.toLowerCase().includes(q) ||
        v.modele.toLowerCase().includes(q) ||
        (v.vin && v.vin.toLowerCase().includes(q)) ||
        (v.type && v.type.toLowerCase().includes(q)) ||
        (v.couleur && v.couleur.toLowerCase().includes(q))
    )
    .slice(0, 8)
    .map((v) => ({
      id: v.id,
      type: "vehicle" as const,
      title: v.immatriculation,
      subtitle: `${v.marque} ${formatCapitalize(v.modele)}`,
      details: [`${v.annee_mise_circulation || "N/A"}`, `${formatKilometrage(v.kmActuel || v.km)} km`],
    }))
}

function localSearchDrivers(drivers: Driver[], query: string): SearchResult[] {
  if (!query || query.length < 2) return []
  const q = query.toLowerCase()
  return drivers
    .filter(
      (d) =>
        d.nom.toLowerCase().includes(q) ||
        d.prenom.toLowerCase().includes(q) ||
        (d.email && d.email.toLowerCase().includes(q))
    )
    .slice(0, 5)
    .map((d) => ({
      id: d.id,
      type: "driver" as const,
      title: `${formatCapitalize(d.prenom)} ${d.nom}`,
      subtitle: d.email || "Pas d'email",
      details: [`Tel: ${d.tel || "N/A"}`],
    }))
}

// ═══════════════════════════════════════════════════════════════════════════════
// CYBER-COCKPIT SUB-COMPONENTS
// ═══════════════════════════════════════════════════════════════════════════════

function CyberGauge({
  value,
  size = 100,
  label,
  subLabel,
}: {
  value: number
  size?: number
  label?: string
  subLabel?: string
}) {
  const id = useId().replace(/:/g, "-")
  const r = size / 2 - 8
  const circumference = 2 * Math.PI * r
  const clamped = Math.min(100, Math.max(0, value))
  const strokeDashoffset = circumference - (clamped / 100) * circumference
  const color =
    clamped >= 70 ? "hsl(172, 100%, 50%)" : clamped >= 40 ? "hsl(45, 90%, 60%)" : "hsl(0, 70%, 50%)"

  return (
    <div className="relative flex items-center justify-center">
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth={5}
          className="text-muted-foreground/15"
        />
        <motion.circle
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 1.4, delay: 0.4, ease: "easeOut" }}
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`url(#${id})`}
          strokeWidth={5}
          strokeLinecap="round"
          strokeDasharray={circumference}
          style={{ filter: `drop-shadow(0 0 8px ${color})` }}
        />
        <defs>
          <linearGradient id={id} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={color} />
            <stop offset="100%" stopColor="hsl(270, 80%, 65%)" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute flex flex-col items-center">
        {label && <span className="font-mono text-xs font-bold text-foreground">{label}</span>}
        <span className="font-mono text-[10px] text-muted-foreground">{subLabel || `${Math.round(clamped)}%`}</span>
      </div>
    </div>
  )
}

function CyberCard({
  children,
  className = "",
  delay = 0,
  glowColor = "cyan",
  interactive = false,
  onClick,
}: {
  children: ReactNode
  className?: string
  delay?: number
  glowColor?: "cyan" | "purple" | "amber" | "red"
  interactive?: boolean
  onClick?: () => void
}) {
  const colors: Record<string, { border: string; corner: string; shadow: string }> = {
    cyan: { border: "border-primary/40", corner: "bg-primary", shadow: "cyber-glow" },
    purple: { border: "border-[hsl(270,80%,65%)]/40", corner: "bg-[hsl(270,80%,65%)]", shadow: "cyber-purple-glow" },
    amber: { border: "border-[hsl(45,90%,60%)]/40", corner: "bg-[hsl(45,90%,60%)]", shadow: "" },
    red: { border: "border-destructive/40", corner: "bg-destructive", shadow: "" },
  }
  const c = colors[glowColor]

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay, ease: "easeOut" }}
      className={`relative ${className}`}
      onClick={onClick}
    >
      <div
        className={`relative overflow-hidden rounded-sm border ${c.border} bg-card/80 backdrop-blur-sm ${c.shadow} ${
          interactive ? "cursor-pointer transition-all duration-300 hover:border-primary/70 hover:cyber-glow-strong" : ""
        }`}
      >
        <div className={`absolute left-0 top-0 h-5 w-[2px] ${c.corner}`} />
        <div className={`absolute left-0 top-0 h-[2px] w-5 ${c.corner}`} />
        <div className={`absolute right-0 top-0 h-5 w-[2px] ${c.corner}`} />
        <div className={`absolute right-0 top-0 h-[2px] w-5 ${c.corner}`} />
        <div className={`absolute bottom-0 left-0 h-5 w-[2px] ${c.corner}`} />
        <div className={`absolute bottom-0 left-0 h-[2px] w-5 ${c.corner}`} />
        <div className={`absolute bottom-0 right-0 h-5 w-[2px] ${c.corner}`} />
        <div className={`absolute bottom-0 right-0 h-[2px] w-5 ${c.corner}`} />
        <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-[0.04]">
          <div className="absolute h-[2px] w-full animate-scan-line bg-primary" />
        </div>
        <div className="pointer-events-none absolute inset-0 opacity-[0.04]">
          <div className="absolute left-[20%] top-[30%] h-1 w-1 animate-pulse-glow rounded-full bg-primary" />
          <div className="absolute left-[65%] top-[55%] h-1 w-1 animate-pulse-glow rounded-full bg-primary" style={{ animationDelay: "0.7s" }} />
          <div className="absolute left-[80%] top-[20%] h-1 w-1 animate-pulse-glow rounded-full bg-[hsl(270,80%,65%)]" style={{ animationDelay: "1.2s" }} />
        </div>
        {children}
      </div>
    </motion.div>
  )
}

function CyberInput({
  label,
  id,
  ...props
}: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="font-mono text-xs uppercase tracking-wider text-primary/80">
        {label}
      </Label>
      <Input
        id={id}
        className="border-primary/20 bg-secondary/50 font-mono text-foreground placeholder:text-muted-foreground/40 focus:border-primary/60 focus:ring-primary/30"
        {...props}
      />
    </div>
  )
}

function CyberSelect({
  label,
  id,
  children,
  ...props
}: { label: string; children: ReactNode } & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="font-mono text-xs uppercase tracking-wider text-primary/80">
        {label}
      </Label>
      <select
        id={id}
        className="flex h-10 w-full rounded-sm border border-primary/20 bg-secondary/50 px-3 py-2 font-mono text-sm text-foreground ring-offset-background focus:border-primary/60 focus:ring-1 focus:ring-primary/30 focus:outline-none"
        {...props}
      >
        {children}
      </select>
    </div>
  )
}

function AlertBadge({
  level,
  label,
  pulse = false,
}: {
  level: "danger" | "warning" | "success" | "info"
  label: string
  pulse?: boolean
}) {
  const cls: Record<string, string> = {
    danger: "border-destructive/60 bg-destructive/10 text-destructive",
    warning: "border-[hsl(45,90%,60%)]/60 bg-[hsl(45,90%,60%)]/10 text-[hsl(45,90%,60%)]",
    success: "border-primary/60 bg-primary/10 text-primary",
    info: "border-[hsl(200,80%,55%)]/60 bg-[hsl(200,80%,55%)]/10 text-[hsl(200,80%,55%)]",
  }
  return (
    <Badge variant="outline" className={`font-mono text-[10px] uppercase tracking-wider ${cls[level]} ${pulse ? "animate-pulse" : ""}`}>
      {label}
    </Badge>
  )
}

function SectionHeading({ number, title }: { number: number; title: string }) {
  return (
    <motion.h2
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4, delay: 0.1 * number }}
      className="mb-4 font-mono text-sm font-bold uppercase tracking-wider text-primary cyber-text-glow"
    >
      {number}. {title}
    </motion.h2>
  )
}

/** Wireframe car SVG fallback when no photo is available */
function WireframeCarSvg({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 200 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden
    >
      {/* Body */}
      <path
        d="M20 65 L40 65 L50 45 L80 35 L140 35 L165 45 L180 65 L185 70 L185 75 L15 75 L15 70 Z"
        stroke="hsl(172, 100%, 50%)"
        strokeWidth="1.2"
        strokeOpacity="0.35"
        fill="hsl(172, 100%, 50%)"
        fillOpacity="0.04"
      />
      {/* Windshield */}
      <path
        d="M55 45 L80 35 L140 35 L155 45"
        stroke="hsl(172, 100%, 50%)"
        strokeWidth="0.8"
        strokeOpacity="0.25"
        fill="hsl(200, 80%, 55%)"
        fillOpacity="0.06"
      />
      {/* Windows */}
      <line x1="110" y1="35" x2="110" y2="45" stroke="hsl(172, 100%, 50%)" strokeWidth="0.6" strokeOpacity="0.2" />
      {/* Front wheel */}
      <circle cx="55" cy="75" r="12" stroke="hsl(172, 100%, 50%)" strokeWidth="1" strokeOpacity="0.3" fill="none" />
      <circle cx="55" cy="75" r="7" stroke="hsl(172, 100%, 50%)" strokeWidth="0.6" strokeOpacity="0.2" fill="none" />
      <circle cx="55" cy="75" r="2" fill="hsl(172, 100%, 50%)" fillOpacity="0.3" />
      {/* Rear wheel */}
      <circle cx="155" cy="75" r="12" stroke="hsl(172, 100%, 50%)" strokeWidth="1" strokeOpacity="0.3" fill="none" />
      <circle cx="155" cy="75" r="7" stroke="hsl(172, 100%, 50%)" strokeWidth="0.6" strokeOpacity="0.2" fill="none" />
      <circle cx="155" cy="75" r="2" fill="hsl(172, 100%, 50%)" fillOpacity="0.3" />
      {/* Headlight */}
      <rect x="14" y="62" width="8" height="6" rx="1" fill="hsl(172, 100%, 50%)" fillOpacity="0.15" stroke="hsl(172, 100%, 50%)" strokeWidth="0.6" strokeOpacity="0.3" />
      {/* Taillight */}
      <rect x="182" y="62" width="5" height="6" rx="1" fill="hsl(0, 70%, 50%)" fillOpacity="0.2" stroke="hsl(0, 70%, 50%)" strokeWidth="0.6" strokeOpacity="0.3" />
      {/* Ground line */}
      <line x1="10" y1="88" x2="190" y2="88" stroke="hsl(172, 100%, 50%)" strokeWidth="0.4" strokeOpacity="0.15" />
      {/* Grid lines - HUD vibe */}
      <line x1="0" y1="95" x2="200" y2="95" stroke="hsl(172, 100%, 50%)" strokeWidth="0.3" strokeOpacity="0.08" />
      <line x1="0" y1="5" x2="200" y2="5" stroke="hsl(172, 100%, 50%)" strokeWidth="0.3" strokeOpacity="0.08" />
    </svg>
  )
}

/** Vehicle photo display with neon border and blue tint overlay */
function VehiclePhoto({
  vehicle,
  size = "card",
  showScanLine = false,
}: {
  vehicle: Vehicle
  size?: "card" | "detail"
  showScanLine?: boolean
}) {
  const imageUrl = vehicle.image_url || vehicle.photo || null
  const isCard = size === "card"

  return (
    <div
      className={`relative overflow-hidden ${
        isCard ? "h-32 w-full" : "h-48 w-full md:h-56"
      }`}
    >
      {/* Neon border frame */}
      <div className="absolute inset-0 z-10 pointer-events-none rounded-sm border border-primary/20">
        <div className="absolute left-0 top-0 h-3 w-[1.5px] bg-primary" />
        <div className="absolute left-0 top-0 h-[1.5px] w-3 bg-primary" />
        <div className="absolute right-0 top-0 h-3 w-[1.5px] bg-primary" />
        <div className="absolute right-0 top-0 h-[1.5px] w-3 bg-primary" />
        <div className="absolute bottom-0 left-0 h-3 w-[1.5px] bg-primary" />
        <div className="absolute bottom-0 left-0 h-[1.5px] w-3 bg-primary" />
        <div className="absolute bottom-0 right-0 h-3 w-[1.5px] bg-primary" />
        <div className="absolute bottom-0 right-0 h-[1.5px] w-3 bg-primary" />
      </div>

      {imageUrl ? (
        <>
          {/* Actual image */}
          <img
            src={imageUrl}
            alt={`${vehicle.marque} ${vehicle.modele}`}
            className="h-full w-full object-cover"
            crossOrigin="anonymous"
          />
          {/* Blue / cyan tinted overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-card via-[hsl(200,80%,15%)]/50 to-[hsl(200,80%,20%)]/30 mix-blend-multiply" />
          <div className="absolute inset-0 bg-[hsl(200,80%,55%)]/10" />
          {/* Neon edge glow */}
          <div className="absolute inset-0 shadow-[inset_0_0_20px_hsl(172,100%,50%,0.15)]" />
        </>
      ) : (
        /* Wireframe 3D fallback */
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-card via-secondary/50 to-card">
          <WireframeCarSvg className={isCard ? "w-3/4 opacity-60" : "w-2/3 opacity-60"} />
        </div>
      )}

      {/* Scan line animation */}
      {showScanLine && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden z-20">
          <div className="scan-line-beam" />
        </div>
      )}

      {/* HUD corner data overlay */}
      <div className="absolute bottom-1.5 left-2 z-20">
        <p className="font-mono text-[9px] uppercase tracking-wider text-primary/70 drop-shadow-lg">
          {vehicle.immatriculation}
        </p>
      </div>
      {imageUrl && (
        <div className="absolute top-1.5 right-2 z-20">
          <div className="flex items-center gap-1 rounded-sm bg-card/70 px-1.5 py-0.5 backdrop-blur-sm">
            <div className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse-glow" />
            <span className="font-mono text-[8px] uppercase text-primary/80">Live</span>
          </div>
        </div>
      )}
    </div>
  )
}

/** Upload photo button with tech styling */
function PhotoUploadButton({
  onUpload,
  previewUrl,
}: {
  onUpload: (file: File) => void
  previewUrl?: string | null
}) {
  const fileRef = useRef<HTMLInputElement>(null)

  return (
    <div className="space-y-1.5">
      <Label className="font-mono text-xs uppercase tracking-wider text-primary/80">
        Photo du vehicule
      </Label>
      <div
        className="group relative cursor-pointer overflow-hidden rounded-sm border border-dashed border-primary/30 transition-all hover:border-primary/60 hover:cyber-glow"
        onClick={() => fileRef.current?.click()}
      >
        {previewUrl ? (
          <div className="relative h-36 w-full">
            <img
              src={previewUrl}
              alt="Preview"
              className="h-full w-full object-cover"
              crossOrigin="anonymous"
            />
            <div className="absolute inset-0 bg-[hsl(200,80%,15%)]/30" />
            <div className="absolute inset-0 flex items-center justify-center bg-card/60 opacity-0 transition-opacity group-hover:opacity-100">
              <div className="flex items-center gap-2 rounded-sm border border-primary/40 bg-card/90 px-3 py-2">
                <Upload className="h-4 w-4 text-primary" />
                <span className="font-mono text-xs text-primary">Modifier</span>
              </div>
            </div>
            {/* Neon corners on preview */}
            <div className="absolute left-0 top-0 h-4 w-[2px] bg-primary" />
            <div className="absolute left-0 top-0 h-[2px] w-4 bg-primary" />
            <div className="absolute right-0 bottom-0 h-4 w-[2px] bg-primary" />
            <div className="absolute right-0 bottom-0 h-[2px] w-4 bg-primary" />
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center gap-3 py-8">
            <div className="relative">
              <div className="flex h-12 w-12 items-center justify-center rounded-sm border border-primary/20 bg-primary/5">
                <Upload className="h-5 w-5 text-primary/50 transition-colors group-hover:text-primary" />
              </div>
              {/* Corner brackets */}
              <div className="absolute -left-1 -top-1 h-2 w-[1.5px] bg-primary/40" />
              <div className="absolute -left-1 -top-1 h-[1.5px] w-2 bg-primary/40" />
              <div className="absolute -bottom-1 -right-1 h-2 w-[1.5px] bg-primary/40" />
              <div className="absolute -bottom-1 -right-1 h-[1.5px] w-2 bg-primary/40" />
            </div>
            <div className="text-center">
              <p className="font-mono text-xs text-muted-foreground group-hover:text-foreground transition-colors">
                Upload Photo
              </p>
              <p className="font-mono text-[9px] text-muted-foreground/60">
                JPG, PNG, WEBP -- max 5 Mo
              </p>
            </div>
          </div>
        )}
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) onUpload(f)
          }}
        />
      </div>
    </div>
  )
}

/** Mini horizontal progress bar for budget gauges */
function BudgetBar({
  label,
  spent,
  budget,
  color = "cyan",
}: {
  label: string
  spent: number
  budget: number
  color?: string
}) {
  const pct = budget > 0 ? Math.min(100, (spent / budget) * 100) : 0
  const barColor = pct > 90 ? "bg-destructive" : pct > 70 ? "bg-[hsl(45,90%,60%)]" : "bg-primary"
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">{label}</span>
        <span className="font-mono text-[10px] text-foreground">
          {formatMontant(spent)} / {formatMontant(budget)} EUR
        </span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-muted/50">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 1, delay: 0.3, ease: "easeOut" }}
          className={`h-full rounded-full ${barColor}`}
          style={{ boxShadow: pct > 90 ? "0 0 8px hsl(0,70%,50%)" : pct > 70 ? "0 0 8px hsl(45,90%,60%)" : "0 0 8px hsl(172,100%,50%)" }}
        />
      </div>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════════════
// HEALTH SCORE CALCULATION -- from VehicleHealthScanner
// ═══════════════════════════════════════════════════════════════════════════════

interface HealthScore {
  score: number
  level: "excellent" | "good" | "average" | "poor" | "critical"
  maintenanceScore: number
  kmAgeRatioScore: number
  documentsScore: number
}

function calculateHealthScore(v: Vehicle): HealthScore {
  let mScore = 100
  const km = v.kmActuel ?? v.km ?? 0
  if (v.prochaine_vidange_km) {
    const delta = v.prochaine_vidange_km - km
    if (delta < 0) mScore -= 30
    else if (delta < 1000) mScore -= 15
  }
  if (v.prochaine_revision_km) {
    const delta = v.prochaine_revision_km - km
    if (delta < 0) mScore -= 30
    else if (delta < 2000) mScore -= 15
  } else if (v.intervalle_revision_km && v.derniere_revision_km) {
    const next = v.derniere_revision_km + v.intervalle_revision_km
    const delta = next - km
    if (delta < 0) mScore -= 30
    else if (delta < 2000) mScore -= 15
  }
  mScore = Math.max(0, mScore)

  const annee = parseInt(v.annee_mise_circulation || "2020")
  const age = Math.max(1, new Date().getFullYear() - annee)
  const kmPerYear = km / age
  let kScore = 100
  if (kmPerYear > 40000) kScore = 40
  else if (kmPerYear > 30000) kScore = 60
  else if (kmPerYear > 25000) kScore = 80
  else if (kmPerYear < 5000) kScore = 70

  let dScore = 100
  if (v.controle_technique) {
    const ctDate = new Date(v.controle_technique)
    const diffDays = Math.floor((ctDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    if (diffDays < 0) dScore -= 50
    else if (diffDays < 30) dScore -= 25
  } else {
    dScore -= 30
  }
  dScore = Math.max(0, dScore)

  const score = Math.round(mScore * 0.5 + kScore * 0.3 + dScore * 0.2)
  let level: HealthScore["level"]
  if (score >= 90) level = "excellent"
  else if (score >= 70) level = "good"
  else if (score >= 50) level = "average"
  else if (score >= 30) level = "poor"
  else level = "critical"

  return { score, level, maintenanceScore: mScore, kmAgeRatioScore: kScore, documentsScore: dScore }
}

// ═══════════════════════════════════════════════════════════════════════════════
// COMMAND PALETTE -- inspired by CommandPalette.tsx (Cmd+K overlay)
// ═══════════════════════════════════════════════════════════════════════════════

function CyberCommandPalette({
  vehicles,
  drivers,
  open,
  onClose,
  onSelectVehicle,
  onScanInvoice,
  onAddVehicle,
  onHealthScan,
}: {
  vehicles: Vehicle[]
  drivers: Driver[]
  open: boolean
  onClose: () => void
  onSelectVehicle: (v: Vehicle) => void
  onScanInvoice: () => void
  onAddVehicle: () => void
  onHealthScan: (v: Vehicle) => void
}) {
  const [query, setQuery] = useState("")
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      setQuery("")
      setTimeout(() => inputRef.current?.focus(), 100)
    }
  }, [open])

  const vehicleResults = useMemo(() => localSearchVehicles(vehicles, query), [vehicles, query])
  const driverResults = useMemo(() => localSearchDrivers(drivers, query), [drivers, query])

  const quickActions = [
    { label: "Ajouter un vehicule", icon: Plus, action: () => { onAddVehicle(); onClose() } },
    { label: "Scanner une facture", icon: FileScan, action: () => { onScanInvoice(); onClose() } },
  ]

  if (!open) return null

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-start justify-center bg-background/80 backdrop-blur-sm pt-[15vh]"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, y: -20, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.98 }}
          transition={{ duration: 0.2 }}
          className="w-full max-w-xl"
          onClick={(e) => e.stopPropagation()}
        >
          <CyberCard glowColor="cyan" delay={0}>
            <div className="p-0">
              {/* Search input */}
              <div className="flex items-center border-b border-primary/20 px-4">
                <Search className="mr-3 h-4 w-4 text-primary/60" />
                <input
                  ref={inputRef}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Rechercher vehicule, chauffeur, action..."
                  className="flex-1 bg-transparent py-3.5 font-mono text-sm text-foreground placeholder:text-muted-foreground/50 outline-none"
                  onKeyDown={(e) => { if (e.key === "Escape") onClose() }}
                />
                <kbd className="hidden sm:flex items-center gap-0.5 rounded border border-primary/20 bg-secondary/50 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                  ESC
                </kbd>
              </div>

              {/* Results */}
              <div className="max-h-[350px] overflow-y-auto p-2 space-y-1">
                {/* Quick actions */}
                {(!query || query.length < 2) && (
                  <>
                    <p className="px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Actions rapides</p>
                    {quickActions.map((a) => (
                      <button
                        key={a.label}
                        onClick={a.action}
                        className="flex w-full items-center gap-3 rounded-sm px-3 py-2 text-left font-mono text-sm text-foreground transition-colors hover:bg-primary/10"
                      >
                        <a.icon className="h-4 w-4 text-primary" />
                        {a.label}
                      </button>
                    ))}
                    {/* Vehicles with alerts -- show them as quick-access */}
                    {vehicles.filter((v) => {
                      const rev = getRevisionAlertLevel(v)
                      const vid = getVidangeAlertLevel(v)
                      const ct = getCTAlertLevel(v.controle_technique)
                      return rev === "danger" || vid === "danger" || ct === "danger"
                    }).length > 0 && (
                      <>
                        <p className="mt-2 px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-destructive">Alertes maintenance</p>
                        {vehicles.filter((v) => {
                          const rev = getRevisionAlertLevel(v)
                          const vid = getVidangeAlertLevel(v)
                          const ct = getCTAlertLevel(v.controle_technique)
                          return rev === "danger" || vid === "danger" || ct === "danger"
                        }).slice(0, 4).map((v) => (
                          <button
                            key={v.id}
                            onClick={() => { onSelectVehicle(v); onClose() }}
                            className="flex w-full items-center gap-3 rounded-sm px-3 py-2 text-left transition-colors hover:bg-destructive/10"
                          >
                            <AlertTriangle className="h-4 w-4 text-destructive" />
                            <div>
                              <span className="font-mono text-sm text-foreground">{v.immatriculation}</span>
                              <span className="ml-2 font-mono text-xs text-muted-foreground">{v.marque} {formatCapitalize(v.modele)}</span>
                            </div>
                          </button>
                        ))}
                      </>
                    )}
                  </>
                )}

                {/* Vehicle search results */}
                {vehicleResults.length > 0 && (
                  <>
                    <p className="px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Vehicules</p>
                    {vehicleResults.map((r) => {
                      const v = vehicles.find((vv) => vv.id === r.id)!
                      return (
                        <div key={r.id} className="group flex items-center gap-2 rounded-sm px-3 py-2 transition-colors hover:bg-primary/10">
                          <button
                            className="flex flex-1 items-center gap-3 text-left"
                            onClick={() => { onSelectVehicle(v); onClose() }}
                          >
                            <Car className="h-4 w-4 text-primary" />
                            <div className="flex-1 min-w-0">
                              <span className="font-mono text-sm font-medium text-foreground">{r.title}</span>
                              <span className="ml-2 font-mono text-xs text-muted-foreground">{r.subtitle}</span>
                            </div>
                          </button>
                          {/* Quick action buttons on hover */}
                          <div className="hidden gap-1 group-hover:flex">
                            <button
                              onClick={() => { onHealthScan(v); onClose() }}
                              className="rounded-sm p-1 text-primary/60 transition-colors hover:bg-primary/10 hover:text-primary"
                              title="Scan sante"
                            >
                              <Activity className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      )
                    })}
                  </>
                )}

                {/* Driver results */}
                {driverResults.length > 0 && (
                  <>
                    <p className="mt-1 px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Chauffeurs</p>
                    {driverResults.map((r) => (
                      <div key={r.id} className="flex items-center gap-3 rounded-sm px-3 py-2 transition-colors hover:bg-primary/10">
                        <User className="h-4 w-4 text-[hsl(270,80%,65%)]" />
                        <div>
                          <span className="font-mono text-sm text-foreground">{r.title}</span>
                          <span className="ml-2 font-mono text-xs text-muted-foreground">{r.subtitle}</span>
                        </div>
                      </div>
                    ))}
                  </>
                )}

                {query.length >= 2 && vehicleResults.length === 0 && driverResults.length === 0 && (
                  <p className="py-6 text-center font-mono text-sm text-muted-foreground">Aucun resultat pour "{query}"</p>
                )}
              </div>

              {/* Footer */}
              <div className="flex items-center justify-between border-t border-primary/20 px-4 py-2">
                <span className="font-mono text-[10px] text-muted-foreground">Navigation: &uarr;&darr;</span>
                <span className="font-mono text-[10px] text-muted-foreground">Selection: &crarr;</span>
              </div>
            </div>
          </CyberCard>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════

export function VehiclesManager() {
  // ── Data State (replace with useData() from DataContext) ──
  const [vehicles, setVehicles] = useState<Vehicle[]>(MOCK_VEHICLES)
  const [interventions, setInterventions] = useState<Intervention[]>(MOCK_INTERVENTIONS)
  const [drivers] = useState<Driver[]>(MOCK_DRIVERS)
  const [budget] = useState<BudgetSettings>(MOCK_BUDGET)
  const [expenseCategories] = useState<ExpenseCategory[]>(MOCK_EXPENSE_CATEGORIES)

  // ── UI State ──
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [currentPage, setCurrentPage] = useState(1)
  const vehiclesPerPage = 6

  // Dialogs
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null)
  const [showAddVehicle, setShowAddVehicle] = useState(false)
  const [showEditVehicle, setShowEditVehicle] = useState(false)
  const [showAddIntervention, setShowAddIntervention] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Vehicle | null>(null)
  const [showScanDialog, setShowScanDialog] = useState(false)
  const [isScanning, setIsScanning] = useState(false)
  const [scanResult, setScanResult] = useState<ScanInvoiceResult | null>(null)
  const [showHealthScan, setShowHealthScan] = useState(false)
  const [healthScanTarget, setHealthScanTarget] = useState<Vehicle | null>(null)
  const [isHealthScanning, setIsHealthScanning] = useState(false)
  const [healthResult, setHealthResult] = useState<HealthScore | null>(null)
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false)

  // Form state
  const [newVehicle, setNewVehicle] = useState<Partial<Vehicle>>({})
  const [editedVehicle, setEditedVehicle] = useState<Partial<Vehicle>>({})
  const [newIntervention, setNewIntervention] = useState<Partial<Intervention>>({})
  const scanFileRef = useRef<HTMLInputElement>(null)
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null)
  const [photoFile, setPhotoFile] = useState<File | null>(null)

  // ── Cmd+K shortcut ──
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setCommandPaletteOpen((prev) => !prev)
      }
    }
    document.addEventListener("keydown", down)
    return () => document.removeEventListener("keydown", down)
  }, [])

  // ── Computed data ──
  const filteredVehicles = useMemo(() => {
    return vehicles.filter((v) => {
      const s = searchQuery.toLowerCase()
      const matchSearch =
        !s ||
        v.immatriculation.toLowerCase().includes(s) ||
        v.marque.toLowerCase().includes(s) ||
        v.modele.toLowerCase().includes(s) ||
        v.type.toLowerCase().includes(s) ||
        (v.vin && v.vin.toLowerCase().includes(s)) ||
        (v.couleur && v.couleur.toLowerCase().includes(s))
      const matchStatus = statusFilter === "all" || v.statut === statusFilter
      return matchSearch && matchStatus
    })
  }, [vehicles, searchQuery, statusFilter])

  const totalPages = Math.ceil(filteredVehicles.length / vehiclesPerPage)
  const paginatedVehicles = filteredVehicles.slice((currentPage - 1) * vehiclesPerPage, currentPage * vehiclesPerPage)

  const stats = useMemo(() => {
    const total = vehicles.length
    const actif = vehicles.filter((v) => v.statut === "actif").length
    const maintenance = vehicles.filter((v) => v.statut === "maintenance").length
    const inactif = vehicles.filter((v) => v.statut === "inactif").length
    const en_panne = vehicles.filter((v) => v.statut === "en_panne").length
    const alertCount = vehicles.filter((v) => {
      const rev = getRevisionAlertLevel(v)
      const vid = getVidangeAlertLevel(v)
      const ct = getCTAlertLevel(v.controle_technique)
      return rev === "danger" || vid === "danger" || ct === "danger"
    }).length
    return { total, actif, maintenance, inactif, en_panne, alertCount }
  }, [vehicles])

  // ── Budget computed (from budget.types.ts) ──
  const budgetStats = useMemo(() => {
    const now = new Date()
    const thisMonth = now.getMonth()
    const thisYear = now.getFullYear()

    const monthlyExpenses = interventions
      .filter((i) => {
        const d = new Date(i.date)
        return d.getMonth() === thisMonth && d.getFullYear() === thisYear
      })
      .reduce((s, i) => s + (Number(i.cout) || 0), 0)

    const quarterStart = Math.floor(thisMonth / 3) * 3
    const quarterlyExpenses = interventions
      .filter((i) => {
        const d = new Date(i.date)
        return d.getMonth() >= quarterStart && d.getMonth() < quarterStart + 3 && d.getFullYear() === thisYear
      })
      .reduce((s, i) => s + (Number(i.cout) || 0), 0)

    const annualExpenses = interventions
      .filter((i) => new Date(i.date).getFullYear() === thisYear)
      .reduce((s, i) => s + (Number(i.cout) || 0), 0)

    const totalHT = interventions.reduce((s, i) => s + (Number(i.amount_ht) || 0), 0)
    const totalTVA = interventions.reduce((s, i) => s + (Number(i.tva_amount) || 0), 0)

    return { monthlyExpenses, quarterlyExpenses, annualExpenses, totalHT, totalTVA }
  }, [interventions])

  // ── Vehicle CRUD handlers ──
  const getVehicleInterventions = useCallback(
    (vehicle: Vehicle): Intervention[] => {
      return interventions.filter(
        (i) => i.vehicule_id === vehicle.id || i.vehiculeId === vehicle.id
      )
    },
    [interventions]
  )

  const getTotalDepenses = useCallback(
    (vehicle: Vehicle): number => {
      return getVehicleInterventions(vehicle).reduce((sum, i) => sum + (Number(i.cout) || 0), 0)
    },
    [getVehicleInterventions]
  )

  const getDepensesThisMonth = useCallback(
    (vehicle: Vehicle): number => {
      const now = new Date()
      return getVehicleInterventions(vehicle)
        .filter((i) => {
          const d = new Date(i.date)
          return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
        })
        .reduce((sum, i) => sum + (Number(i.cout) || 0), 0)
    },
    [getVehicleInterventions]
  )

  const getAssignedDriver = useCallback(
    (immat?: string): Driver | undefined => {
      if (!immat) return undefined
      return drivers.find((d) => d.vehicule_immatriculation === immat)
    },
    [drivers]
  )

  // >> Replace with: await createVehicle(newVehicle, organizationId)
  const handleAddVehicle = () => {
    if (!newVehicle.immatriculation || !newVehicle.marque || !newVehicle.modele) return
    const v: Vehicle = {
      id: `v${Date.now()}`,
      immatriculation: newVehicle.immatriculation,
      marque: newVehicle.marque,
      modele: newVehicle.modele,
      type: newVehicle.type || "Utilitaire",
      statut: "actif",
      km: Number(newVehicle.km) || 0,
      kmActuel: Number(newVehicle.km) || 0,
      annee_mise_circulation: newVehicle.annee_mise_circulation,
      controle_technique: newVehicle.controle_technique,
      vin: newVehicle.vin,
      finition: newVehicle.finition,
      couleur: newVehicle.couleur,
      nombre_places: newVehicle.nombre_places,
      frontTireSize: newVehicle.frontTireSize,
      rearTireSize: newVehicle.rearTireSize,
      engineOilType: newVehicle.engineOilType,
      engineOilCapacity: newVehicle.engineOilCapacity,
      image_url: photoPreviewUrl || newVehicle.image_url,
      // >> In production, upload photoFile to Supabase Storage first:
      // >> const path = await uploadVehiclePhoto(photoFile, organizationId)
      // >> then set image_url to the resulting public URL
    }
    setVehicles((prev) => [v, ...prev])
    setNewVehicle({})
    setPhotoPreviewUrl(null)
    setPhotoFile(null)
    setShowAddVehicle(false)
  }

  // >> Replace with: await updateVehicle(selectedVehicle.id, editedVehicle)
  const handleEditVehicle = () => {
    if (!selectedVehicle) return
    setVehicles((prev) =>
      prev.map((v) =>
        v.id === selectedVehicle.id
          ? { ...v, ...editedVehicle, km: Number(editedVehicle.km) || v.km, kmActuel: Number(editedVehicle.km) || v.kmActuel }
          : v
      )
    )
    setShowEditVehicle(false)
    setSelectedVehicle((prev) => (prev ? { ...prev, ...editedVehicle } : null))
  }

  // >> Replace with: await deleteVehicleById(deleteTarget.id)
  const handleDeleteVehicle = () => {
    if (!deleteTarget) return
    setVehicles((prev) => prev.filter((v) => v.id !== deleteTarget.id))
    if (selectedVehicle?.id === deleteTarget.id) setSelectedVehicle(null)
    setDeleteTarget(null)
    setShowDeleteConfirm(false)
  }

  // >> Replace with: await createIntervention(newIntervention, organizationId)
  const handleAddIntervention = () => {
    if (!selectedVehicle || !newIntervention.date || !newIntervention.type || !newIntervention.cout) return
    const intervention: Intervention = {
      id: `i${Date.now()}`,
      vehicule_id: selectedVehicle.id,
      date: newIntervention.date,
      type: newIntervention.type.toUpperCase(),
      description: newIntervention.description,
      cout: Number(newIntervention.cout),
      kilometrage: Number(newIntervention.kilometrage) || undefined,
      lieu: newIntervention.lieu?.toUpperCase(),
      remarques: newIntervention.remarques,
      garage_name: newIntervention.lieu?.toUpperCase(),
      amount_ht: Number(newIntervention.cout) / 1.2,
      tva_amount: Number(newIntervention.cout) - Number(newIntervention.cout) / 1.2,
    }
    setInterventions((prev) => [intervention, ...prev])
    if (intervention.kilometrage && intervention.kilometrage > (selectedVehicle.kmActuel ?? selectedVehicle.km ?? 0)) {
      setVehicles((prev) =>
        prev.map((v) =>
          v.id === selectedVehicle.id ? { ...v, km: intervention.kilometrage!, kmActuel: intervention.kilometrage! } : v
        )
      )
    }
    setNewIntervention({})
    setShowAddIntervention(false)
  }

  // ── Scan invoice handler (connected to scanInvoiceService) ──
  const handleScanInvoice = async (file: File) => {
    setIsScanning(true)
    setScanResult(null)
    try {
      const reader = new FileReader()
      reader.onload = async () => {
        const base64 = (reader.result as string).split(",")[1] || ""
        const result = await scanInvoice(base64, file.type)
        setScanResult(result)
        setIsScanning(false)
      }
      reader.readAsDataURL(file)
    } catch {
      setIsScanning(false)
    }
  }

  // ── Health scan handler (from VehicleHealthScanner) ──
  const handleHealthScan = async (vehicle: Vehicle) => {
    setHealthScanTarget(vehicle)
    setShowHealthScan(true)
    setIsHealthScanning(true)
    setHealthResult(null)
    await new Promise((r) => setTimeout(r, 2000))
    const result = calculateHealthScore(vehicle)
    setHealthResult(result)
    setIsHealthScanning(false)
  }

  useEffect(() => {
    setCurrentPage(1)
  }, [searchQuery, statusFilter])

  const getStatusConfig = (statut: string) => {
    switch (statut) {
      case "actif":
        return { color: "text-primary", bg: "bg-primary/10", border: "border-primary/40", label: "Actif", glow: "cyan" as const }
      case "maintenance":
        return { color: "text-[hsl(45,90%,60%)]", bg: "bg-[hsl(45,90%,60%)]/10", border: "border-[hsl(45,90%,60%)]/40", label: "Maintenance", glow: "amber" as const }
      case "inactif":
        return { color: "text-muted-foreground", bg: "bg-muted/50", border: "border-muted-foreground/40", label: "Inactif", glow: "cyan" as const }
      case "en_panne":
        return { color: "text-destructive", bg: "bg-destructive/10", border: "border-destructive/40", label: "En panne", glow: "red" as const }
      default:
        return { color: "text-muted-foreground", bg: "bg-muted/50", border: "border-muted-foreground/40", label: statut, glow: "cyan" as const }
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════════
  // RENDER
  // ═══════════════════════════════════════════════════════════════════════════════

  return (
    <div className="min-h-full overflow-y-auto bg-grid-cyber p-4 md:p-6 lg:p-8 space-y-8">
      {/* Command Palette */}
      <CyberCommandPalette
        vehicles={vehicles}
        drivers={drivers}
        open={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        onSelectVehicle={(v) => setSelectedVehicle(v)}
        onScanInvoice={() => { setShowScanDialog(true); setScanResult(null) }}
        onAddVehicle={() => { setNewVehicle({}); setPhotoPreviewUrl(null); setPhotoFile(null); setShowAddVehicle(true) }}
        onHealthScan={handleHealthScan}
      />

      {/* SECTION 1: FLEET OVERVIEW */}
      <section>
        <SectionHeading number={1} title="Fleet Overview" />
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: "Total", value: stats.total, icon: Truck, color: "cyan" as const },
            { label: "Actifs", value: stats.actif, icon: CheckCircle2, color: "cyan" as const },
            { label: "Maintenance", value: stats.maintenance, icon: Wrench, color: "amber" as const },
            { label: "Inactifs", value: stats.inactif, icon: Clock, color: "cyan" as const },
            { label: "En panne", value: stats.en_panne, icon: AlertTriangle, color: "red" as const },
            { label: "Alertes", value: stats.alertCount, icon: Shield, color: stats.alertCount > 0 ? ("red" as const) : ("cyan" as const) },
          ].map((stat, i) => (
            <CyberCard key={stat.label} delay={i * 0.05} glowColor={stat.color}>
              <div className="flex items-center gap-3 p-3">
                <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-sm ${
                  stat.color === "cyan" ? "bg-primary/10" : stat.color === "red" ? "bg-destructive/10" : "bg-[hsl(45,90%,60%)]/10"
                }`}>
                  <stat.icon className={`h-4 w-4 ${
                    stat.color === "cyan" ? "text-primary" : stat.color === "red" ? "text-destructive" : "text-[hsl(45,90%,60%)]"
                  }`} />
                </div>
                <div>
                  <p className="font-mono text-2xl font-bold text-foreground">{stat.value}</p>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">{stat.label}</p>
                </div>
              </div>
            </CyberCard>
          ))}
        </div>
      </section>

      {/* SECTION 2: COMMAND CENTER (Search + Filters + Budget) */}
      <section>
        <SectionHeading number={2} title="Command Center" />
        <div className="grid gap-4 lg:grid-cols-3">
          {/* Search + Filters */}
          <CyberCard delay={0.1} className="lg:col-span-2">
            <div className="space-y-4 p-4">
              {/* HUD Search Bar */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-primary/60" />
                <Input
                  placeholder="Rechercher immat, marque, modele, VIN..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="border-primary/20 bg-secondary/50 pl-10 pr-24 font-mono text-sm placeholder:text-muted-foreground/40 focus:border-primary/60"
                />
                <button
                  onClick={() => setCommandPaletteOpen(true)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1.5 rounded-sm border border-primary/20 bg-card px-2 py-1 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                >
                  <Command className="h-3 w-3" />K
                </button>
              </div>

              {/* Status Filters */}
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { key: "all", label: "Tous" },
                  { key: "actif", label: "Actifs" },
                  { key: "maintenance", label: "Maintenance" },
                  { key: "en_panne", label: "En panne" },
                  { key: "inactif", label: "Inactifs" },
                ].map((f) => (
                  <button
                    key={f.key}
                    onClick={() => setStatusFilter(f.key)}
                    className={`rounded-sm border px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider transition-all ${
                      statusFilter === f.key
                        ? "border-primary bg-primary/10 text-primary cyber-glow"
                        : "border-border bg-card/50 text-muted-foreground hover:border-primary/40 hover:text-foreground"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {/* Action buttons */}
              <div className="flex flex-wrap gap-2">
                <Button
                  onClick={() => { setNewVehicle({}); setPhotoPreviewUrl(null); setPhotoFile(null); setShowAddVehicle(true) }}
                  className="gap-2 bg-primary/10 border border-primary/40 text-primary hover:bg-primary/20 font-mono text-xs uppercase"
                  variant="outline"
                >
                  <Plus className="h-4 w-4" /> Ajouter
                </Button>
                <Button
                  onClick={() => { setShowScanDialog(true); setScanResult(null) }}
                  className="gap-2 bg-[hsl(270,80%,65%)]/10 border border-[hsl(270,80%,65%)]/40 text-[hsl(270,80%,65%)] hover:bg-[hsl(270,80%,65%)]/20 font-mono text-xs uppercase"
                  variant="outline"
                >
                  <FileScan className="h-4 w-4" /> Scanner Facture
                </Button>
                <Button
                  onClick={() => setCommandPaletteOpen(true)}
                  className="gap-2 bg-secondary/50 border border-border text-muted-foreground hover:text-foreground hover:border-primary/40 font-mono text-xs uppercase"
                  variant="outline"
                >
                  <Zap className="h-4 w-4" /> Actions rapides
                </Button>
              </div>
            </div>
          </CyberCard>

          {/* Budget Gauges */}
          <CyberCard delay={0.15} glowColor="purple">
            <div className="p-4 space-y-4">
              <div className="flex items-center gap-2">
                <Wallet className="h-4 w-4 text-[hsl(270,80%,65%)]" />
                <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[hsl(270,80%,65%)]">Budget Flotte</h3>
              </div>
              <BudgetBar label="Mensuel" spent={budgetStats.monthlyExpenses} budget={budget.monthly_budget} />
              <BudgetBar label="Trimestriel" spent={budgetStats.quarterlyExpenses} budget={budget.quarterly_budget} />
              <BudgetBar label="Annuel" spent={budgetStats.annualExpenses} budget={budget.annual_budget} />
              <div className="flex items-center justify-between border-t border-primary/10 pt-3">
                <div>
                  <p className="font-mono text-[10px] text-muted-foreground">Total HT</p>
                  <p className="font-mono text-xs font-bold text-foreground">{formatMontant(budgetStats.totalHT)} EUR</p>
                </div>
                <div>
                  <p className="font-mono text-[10px] text-muted-foreground">TVA</p>
                  <p className="font-mono text-xs font-bold text-foreground">{formatMontant(budgetStats.totalTVA)} EUR</p>
                </div>
              </div>
              {/* Category breakdown */}
              <div className="space-y-1.5">
                {expenseCategories.map((cat) => (
                  <div key={cat.name} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-2 rounded-full" style={{ backgroundColor: cat.color || "#666" }} />
                      <span className="font-mono text-[10px] text-muted-foreground">{cat.name}</span>
                    </div>
                    <span className="font-mono text-[10px] text-foreground">{formatMontant(cat.amount)} EUR/{cat.period === "monthly" ? "mois" : cat.period === "quarterly" ? "trim" : "an"}</span>
                  </div>
                ))}
              </div>
            </div>
          </CyberCard>
        </div>
      </section>

      {/* SECTION 3: VEHICLE GRID */}
      <section>
        <SectionHeading number={3} title={`Vehicules (${filteredVehicles.length})`} />
        <AnimatePresence mode="wait">
          {paginatedVehicles.length === 0 ? (
            <CyberCard>
              <div className="flex flex-col items-center justify-center gap-4 p-12">
                <Car className="h-16 w-16 text-muted-foreground/30" />
                <p className="font-mono text-sm text-muted-foreground">Aucun vehicule trouve</p>
              </div>
            </CyberCard>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {paginatedVehicles.map((vehicle, i) => {
                const statusCfg = getStatusConfig(vehicle.statut)
                const revAlert = getRevisionAlertLevel(vehicle)
                const vidAlert = getVidangeAlertLevel(vehicle)
                const ctAlert = getCTAlertLevel(vehicle.controle_technique)
                const health = calculateHealthScore(vehicle)
                const hasAlert = revAlert === "danger" || vidAlert === "danger" || ctAlert === "danger"

                return (
                  <CyberCard
                    key={vehicle.id}
                    delay={i * 0.08}
                    glowColor={hasAlert ? "red" : statusCfg.glow}
                    interactive
                    onClick={() => setSelectedVehicle(vehicle)}
                  >
                    {/* Vehicle Photo */}
                    <VehiclePhoto vehicle={vehicle} size="card" />

                    <div className="p-4 space-y-4">
                      {/* Header */}
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge variant="outline" className={`font-mono text-[10px] ${statusCfg.color} ${statusCfg.border} ${statusCfg.bg}`}>
                              {statusCfg.label}
                            </Badge>
                            {vehicle.isTaxi && <AlertBadge level="warning" label="Taxi" />}
                            {vehicle.isTpmr && <AlertBadge level="info" label="TPMR" />}
                          </div>
                          <h3 className="font-mono text-sm font-bold text-foreground truncate">
                            {vehicle.marque} {formatCapitalize(vehicle.modele)}
                          </h3>
                          <p className="font-mono text-xs text-primary/80">{vehicle.immatriculation}</p>
                        </div>

                        <div className="flex items-center gap-2">
                          <CyberGauge value={health.score} size={56} label={`${health.score}`} subLabel="sante" />
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-foreground" onClick={(e) => e.stopPropagation()}>
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="bg-card border-primary/20">
                              <DropdownMenuItem onClick={(e) => { e.stopPropagation(); setSelectedVehicle(vehicle) }}>
                                <Eye className="mr-2 h-4 w-4" /> Voir details
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={(e) => {
                                e.stopPropagation()
                                setSelectedVehicle(vehicle)
                                setEditedVehicle({
                                  immatriculation: vehicle.immatriculation,
                                  marque: vehicle.marque,
                                  modele: vehicle.modele,
                                  annee_mise_circulation: vehicle.annee_mise_circulation,
                                  km: vehicle.km,
                                  controle_technique: vehicle.controle_technique,
                                  vin: vehicle.vin,
                                  finition: vehicle.finition,
                                  couleur: vehicle.couleur,
                                })
                                setShowEditVehicle(true)
                              }}>
                                <Edit className="mr-2 h-4 w-4" /> Modifier
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handleHealthScan(vehicle) }}>
                                <Activity className="mr-2 h-4 w-4" /> Scan sante IA
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={(e) => {
                                e.stopPropagation()
                                setSelectedVehicle(vehicle)
                                setShowScanDialog(true)
                                setScanResult(null)
                              }}>
                                <FileScan className="mr-2 h-4 w-4" /> Scanner facture
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="text-destructive"
                                onClick={(e) => { e.stopPropagation(); setDeleteTarget(vehicle); setShowDeleteConfirm(true) }}
                              >
                                <Trash2 className="mr-2 h-4 w-4" /> Supprimer
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </div>

                      {/* Alerts */}
                      {(revAlert || vidAlert || ctAlert) && (
                        <div className="flex flex-wrap gap-1.5">
                          {revAlert === "danger" && <AlertBadge level="danger" label="Revision depassee" pulse />}
                          {revAlert === "warning" && <AlertBadge level="warning" label="Revision proche" />}
                          {vidAlert === "danger" && <AlertBadge level="danger" label="Vidange depassee" pulse />}
                          {vidAlert === "warning" && <AlertBadge level="warning" label="Vidange proche" />}
                          {ctAlert === "danger" && <AlertBadge level="danger" label="CT expire" pulse />}
                          {ctAlert === "warning" && <AlertBadge level="warning" label="CT bientot" />}
                        </div>
                      )}

                      {/* Stats row */}
                      <div className="grid grid-cols-2 gap-3">
                        <div className="flex items-center gap-2">
                          <Gauge className="h-3.5 w-3.5 text-primary/60" />
                          <span className="font-mono text-xs text-muted-foreground">{formatKilometrage(vehicle.kmActuel || vehicle.km)} km</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Euro className="h-3.5 w-3.5 text-primary/60" />
                          <span className="font-mono text-xs text-muted-foreground">{formatMontant(getTotalDepenses(vehicle))} EUR</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Calendar className="h-3.5 w-3.5 text-primary/60" />
                          <span className="font-mono text-xs text-muted-foreground">{vehicle.annee_mise_circulation || "N/A"}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <History className="h-3.5 w-3.5 text-primary/60" />
                          <span className="font-mono text-xs text-muted-foreground">{getVehicleInterventions(vehicle).length} interv.</span>
                        </div>
                      </div>

                      {/* Driver */}
                      {(() => {
                        const driver = getAssignedDriver(vehicle.immatriculation)
                        if (!driver) return null
                        return (
                          <div className="flex items-center gap-2 border-t border-border/30 pt-3">
                            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10">
                              <User className="h-3 w-3 text-primary" />
                            </div>
                            <span className="font-mono text-xs text-muted-foreground">
                              {formatCapitalize(driver.prenom)} {driver.nom}
                            </span>
                          </div>
                        )
                      })()}

                      {/* Bottom bar */}
                      <div className="flex items-center justify-between border-t border-border/30 pt-2">
                        <div className="flex items-center gap-1">
                          <div className={`h-2 w-2 rounded-full ${health.score >= 70 ? "bg-primary" : health.score >= 40 ? "bg-[hsl(45,90%,60%)]" : "bg-destructive"}`} />
                          <div className={`h-2 w-2 rounded-full ${!revAlert ? "bg-primary/30" : revAlert === "warning" ? "bg-[hsl(45,90%,60%)]" : "bg-destructive"}`} />
                          <div className={`h-2 w-2 rounded-full ${!ctAlert ? "bg-primary/30" : ctAlert === "warning" ? "bg-[hsl(45,90%,60%)]" : "bg-destructive"}`} />
                        </div>
                        <button
                          className="flex items-center gap-1 font-mono text-[10px] uppercase text-primary hover:underline"
                          onClick={(e) => { e.stopPropagation(); setSelectedVehicle(vehicle) }}
                        >
                          Details <ArrowUpRight className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </CyberCard>
                )
              })}
            </div>
          )}
        </AnimatePresence>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-6 flex items-center justify-center gap-4">
            <Button
              variant="outline"
              size="icon"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="border-primary/20 text-primary hover:bg-primary/10"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="font-mono text-xs text-muted-foreground">
              Page {currentPage} / {totalPages}
            </span>
            <Button
              variant="outline"
              size="icon"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="border-primary/20 text-primary hover:bg-primary/10"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </section>

      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {/* DIALOGS                                                                */}
      {/* ═══════════════════════════════════════════════════════════════════════ */}

      {/* Vehicle Detail Panel */}
      <AnimatePresence>
        {selectedVehicle && !showEditVehicle && (
          <Dialog open={!!selectedVehicle && !showEditVehicle} onOpenChange={(o) => { if (!o) setSelectedVehicle(null) }}>
            <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto border-primary/30 bg-card p-0">
              {/* Large Vehicle Photo with Scan Line */}
              <VehiclePhoto vehicle={selectedVehicle} size="detail" showScanLine />

              {/* Header */}
              <div className="relative border-b border-primary/20 px-6 pb-6 pt-4">
                <div className="flex items-start justify-between">
                  <div>
                    <Badge variant="outline" className={`mb-2 font-mono text-[10px] ${getStatusConfig(selectedVehicle.statut).color} ${getStatusConfig(selectedVehicle.statut).border} ${getStatusConfig(selectedVehicle.statut).bg}`}>
                      {getStatusConfig(selectedVehicle.statut).label}
                    </Badge>
                    <h2 className="font-mono text-xl font-bold text-foreground">
                      {selectedVehicle.marque} {formatCapitalize(selectedVehicle.modele)}
                    </h2>
                    <p className="font-mono text-sm text-primary">{selectedVehicle.immatriculation}</p>
                    {selectedVehicle.vin && (
                      <p className="font-mono text-[10px] text-muted-foreground mt-1">VIN: {selectedVehicle.vin}</p>
                    )}
                  </div>
                  <CyberGauge
                    value={calculateHealthScore(selectedVehicle).score}
                    size={80}
                    label={`${calculateHealthScore(selectedVehicle).score}`}
                    subLabel={calculateHealthScore(selectedVehicle).level}
                  />
                </div>
              </div>

              <div className="p-6 space-y-6">
                {/* Alert banners */}
                {(() => {
                  const alerts: Array<{ level: "danger" | "warning"; msg: string }> = []
                  const revA = getRevisionAlertLevel(selectedVehicle)
                  const vidA = getVidangeAlertLevel(selectedVehicle)
                  const ctA = getCTAlertLevel(selectedVehicle.controle_technique)
                  if (revA === "danger") alerts.push({ level: "danger", msg: "ALERTE REVISION - Kilometrage depasse!" })
                  if (revA === "warning") {
                    const rest = getKmRestantsRevision(selectedVehicle)
                    alerts.push({ level: "warning", msg: `Revision proche: ${rest != null ? rest.toLocaleString("fr-FR") : "?"} km restants` })
                  }
                  if (vidA === "danger") alerts.push({ level: "danger", msg: "ALERTE VIDANGE - Kilometrage depasse!" })
                  if (vidA === "warning") alerts.push({ level: "warning", msg: "Vidange prochaine dans moins de 500 km" })
                  if (ctA === "danger") alerts.push({ level: "danger", msg: "CONTROLE TECHNIQUE EXPIRE!" })
                  if (ctA === "warning") alerts.push({ level: "warning", msg: "Controle technique dans moins de 30 jours" })
                  if (alerts.length === 0) return null
                  return (
                    <div className="space-y-2">
                      {alerts.map((a, idx) => (
                        <motion.div
                          key={idx}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          className={`flex items-center gap-2 rounded-sm border p-3 font-mono text-xs ${
                            a.level === "danger"
                              ? "border-destructive/40 bg-destructive/10 text-destructive animate-pulse"
                              : "border-[hsl(45,90%,60%)]/40 bg-[hsl(45,90%,60%)]/10 text-[hsl(45,90%,60%)]"
                          }`}
                        >
                          <AlertTriangle className="h-4 w-4 shrink-0" />
                          {a.msg}
                        </motion.div>
                      ))}
                    </div>
                  )
                })()}

                {/* Financial stats */}
                <div className="grid grid-cols-3 gap-3">
                  <CyberCard delay={0.05}>
                    <div className="p-3 text-center">
                      <TrendingUp className="mx-auto mb-1 h-4 w-4 text-primary" />
                      <p className="font-mono text-lg font-bold text-foreground">{formatMontant(getTotalDepenses(selectedVehicle))}</p>
                      <p className="font-mono text-[9px] uppercase text-muted-foreground">Depenses totales</p>
                    </div>
                  </CyberCard>
                  <CyberCard delay={0.1} glowColor="purple">
                    <div className="p-3 text-center">
                      <Euro className="mx-auto mb-1 h-4 w-4 text-[hsl(270,80%,65%)]" />
                      <p className="font-mono text-lg font-bold text-foreground">{formatMontant(getDepensesThisMonth(selectedVehicle))}</p>
                      <p className="font-mono text-[9px] uppercase text-muted-foreground">Ce mois</p>
                    </div>
                  </CyberCard>
                  <CyberCard delay={0.15}>
                    <div className="p-3 text-center">
                      <History className="mx-auto mb-1 h-4 w-4 text-primary" />
                      <p className="font-mono text-lg font-bold text-foreground">{getVehicleInterventions(selectedVehicle).length}</p>
                      <p className="font-mono text-[9px] uppercase text-muted-foreground">Interventions</p>
                    </div>
                  </CyberCard>
                </div>

                {/* Info grid */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-sm border border-border/30 bg-secondary/30 p-3 space-y-1">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <User className="h-3.5 w-3.5" />
                      <span className="font-mono text-[10px] uppercase">Chauffeur</span>
                    </div>
                    {(() => {
                      const d = getAssignedDriver(selectedVehicle.immatriculation)
                      if (d) return (
                        <div className="space-y-0.5">
                          <p className="font-mono text-sm font-medium text-foreground">{formatCapitalize(d.prenom)} {d.nom}</p>
                          {d.tel && <p className="font-mono text-[10px] text-muted-foreground flex items-center gap-1"><Phone className="h-3 w-3" />{d.tel}</p>}
                          {d.email && <p className="font-mono text-[10px] text-muted-foreground flex items-center gap-1"><Mail className="h-3 w-3" />{d.email}</p>}
                        </div>
                      )
                      return <p className="font-mono text-xs text-muted-foreground">Non assigne</p>
                    })()}
                  </div>
                  <div className="rounded-sm border border-border/30 bg-secondary/30 p-3 space-y-1">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Gauge className="h-3.5 w-3.5" />
                      <span className="font-mono text-[10px] uppercase">Kilometrage</span>
                    </div>
                    <p className="font-mono text-sm font-medium text-foreground">{formatKilometrage(selectedVehicle.kmActuel || selectedVehicle.km)} km</p>
                    {selectedVehicle.date_releve_km && (
                      <p className="font-mono text-[10px] text-muted-foreground">Releve: {formatDateFr(selectedVehicle.date_releve_km)}</p>
                    )}
                  </div>
                  <div className="rounded-sm border border-border/30 bg-secondary/30 p-3 space-y-1">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Calendar className="h-3.5 w-3.5" />
                      <span className="font-mono text-[10px] uppercase">Mise en circulation</span>
                    </div>
                    <p className="font-mono text-sm font-medium text-foreground">{selectedVehicle.annee_mise_circulation || "N/A"}</p>
                  </div>
                  <div className="rounded-sm border border-border/30 bg-secondary/30 p-3 space-y-1">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Shield className="h-3.5 w-3.5" />
                      <span className="font-mono text-[10px] uppercase">Controle Technique</span>
                    </div>
                    <p className="font-mono text-sm font-medium text-foreground">
                      {selectedVehicle.controle_technique ? formatDateFr(selectedVehicle.controle_technique) : "Non renseigne"}
                    </p>
                  </div>
                </div>

                {/* Technical specs */}
                {(selectedVehicle.engineOilType || selectedVehicle.frontTireSize) && (
                  <CyberCard delay={0.2}>
                    <div className="p-4 space-y-3">
                      <h4 className="font-mono text-xs font-bold uppercase tracking-wider text-primary">Infos techniques</h4>
                      <div className="grid grid-cols-2 gap-3">
                        {selectedVehicle.engineOilType && (
                          <div>
                            <p className="font-mono text-[10px] text-muted-foreground">Huile moteur</p>
                            <p className="font-mono text-xs text-foreground">{selectedVehicle.engineOilType} {selectedVehicle.engineOilCapacity && `(${selectedVehicle.engineOilCapacity})`}</p>
                          </div>
                        )}
                        {selectedVehicle.frontTireSize && (
                          <div>
                            <p className="font-mono text-[10px] text-muted-foreground">Pneus AV</p>
                            <p className="font-mono text-xs text-foreground">{selectedVehicle.frontTireSize}</p>
                          </div>
                        )}
                        {selectedVehicle.rearTireSize && (
                          <div>
                            <p className="font-mono text-[10px] text-muted-foreground">Pneus AR</p>
                            <p className="font-mono text-xs text-foreground">{selectedVehicle.rearTireSize}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </CyberCard>
                )}

                {/* Credit section */}
                {selectedVehicle.hasCredit && (
                  <CyberCard delay={0.25} glowColor="purple">
                    <div className="p-4 space-y-3">
                      <h4 className="font-mono text-xs font-bold uppercase tracking-wider text-[hsl(270,80%,65%)]">Credit en cours</h4>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="font-mono text-[10px] text-muted-foreground">Type</p>
                          <p className="font-mono text-xs text-foreground">{selectedVehicle.creditType}</p>
                        </div>
                        {selectedVehicle.creditBank && (
                          <div>
                            <p className="font-mono text-[10px] text-muted-foreground">Banque</p>
                            <p className="font-mono text-xs text-foreground">{selectedVehicle.creditBank}</p>
                          </div>
                        )}
                        {selectedVehicle.creditAmount && (
                          <div>
                            <p className="font-mono text-[10px] text-muted-foreground">Montant</p>
                            <p className="font-mono text-sm font-bold text-foreground">{selectedVehicle.creditAmount.toLocaleString("fr-FR")} EUR</p>
                          </div>
                        )}
                        {selectedVehicle.creditMonthlyPayment && (
                          <div>
                            <p className="font-mono text-[10px] text-muted-foreground">Mensualite</p>
                            <p className="font-mono text-sm font-bold text-foreground">{selectedVehicle.creditMonthlyPayment} EUR/mois</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </CyberCard>
                )}

                {/* Action buttons */}
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    className="gap-2 border-primary/30 text-primary hover:bg-primary/10 font-mono text-xs"
                    onClick={() => {
                      setEditedVehicle({
                        immatriculation: selectedVehicle.immatriculation,
                        marque: selectedVehicle.marque,
                        modele: selectedVehicle.modele,
                        annee_mise_circulation: selectedVehicle.annee_mise_circulation,
                        km: selectedVehicle.km,
                        controle_technique: selectedVehicle.controle_technique,
                        vin: selectedVehicle.vin,
                      })
                      setShowEditVehicle(true)
                    }}
                  >
                    <Edit className="h-3.5 w-3.5" /> Modifier
                  </Button>
                  <Button
                    variant="outline"
                    className="gap-2 border-[hsl(270,80%,65%)]/30 text-[hsl(270,80%,65%)] hover:bg-[hsl(270,80%,65%)]/10 font-mono text-xs"
                    onClick={() => {
                      setNewIntervention({ vehicule_id: selectedVehicle.id })
                      setShowAddIntervention(true)
                    }}
                  >
                    <Plus className="h-3.5 w-3.5" /> Intervention
                  </Button>
                  <Button
                    variant="outline"
                    className="gap-2 border-[hsl(200,80%,55%)]/30 text-[hsl(200,80%,55%)] hover:bg-[hsl(200,80%,55%)]/10 font-mono text-xs"
                    onClick={() => handleHealthScan(selectedVehicle)}
                  >
                    <Activity className="h-3.5 w-3.5" /> Scan Sante IA
                  </Button>
                  <Button
                    variant="outline"
                    className="gap-2 border-[hsl(270,80%,65%)]/30 text-[hsl(270,80%,65%)] hover:bg-[hsl(270,80%,65%)]/10 font-mono text-xs"
                    onClick={() => { setShowScanDialog(true); setScanResult(null) }}
                  >
                    <FileScan className="h-3.5 w-3.5" /> Scanner facture
                  </Button>
                </div>

                {/* Interventions History */}
                {getVehicleInterventions(selectedVehicle).length > 0 && (
                  <div className="space-y-3">
                    <h4 className="font-mono text-xs font-bold uppercase tracking-wider text-primary">
                      Historique interventions ({getVehicleInterventions(selectedVehicle).length})
                    </h4>
                    <div className="space-y-2">
                      {getVehicleInterventions(selectedVehicle)
                        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                        .map((interv) => (
                          <CyberCard key={interv.id} delay={0}>
                            <div className="flex items-center justify-between p-3">
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-0.5">
                                  <Badge variant="outline" className="font-mono text-[9px] uppercase border-primary/30 text-primary bg-primary/5">
                                    {interv.type}
                                  </Badge>
                                  {interv.category && (
                                    <Badge variant="outline" className="font-mono text-[9px] uppercase border-[hsl(270,80%,65%)]/30 text-[hsl(270,80%,65%)] bg-[hsl(270,80%,65%)]/5">
                                      {interv.category}
                                    </Badge>
                                  )}
                                  <span className="font-mono text-[10px] text-muted-foreground">{formatDateFr(interv.date)}</span>
                                </div>
                                {interv.description && <p className="font-mono text-xs text-muted-foreground truncate">{interv.description}</p>}
                                <div className="flex items-center gap-3 mt-1">
                                  {(interv.garage_name || interv.lieu) && (
                                    <span className="flex items-center gap-1 font-mono text-[10px] text-muted-foreground">
                                      <MapPin className="h-3 w-3" />{interv.garage_name || interv.lieu}
                                    </span>
                                  )}
                                  {interv.kilometrage && (
                                    <span className="flex items-center gap-1 font-mono text-[10px] text-muted-foreground">
                                      <Gauge className="h-3 w-3" />{formatKilometrage(interv.kilometrage)} km
                                    </span>
                                  )}
                                </div>
                              </div>
                              <div className="shrink-0 ml-3 text-right">
                                <p className="font-mono text-sm font-bold text-foreground">{formatMontant(interv.cout)} EUR</p>
                                {interv.amount_ht && (
                                  <p className="font-mono text-[10px] text-muted-foreground">{formatMontant(interv.amount_ht)} HT</p>
                                )}
                              </div>
                            </div>
                          </CyberCard>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            </DialogContent>
          </Dialog>
        )}
      </AnimatePresence>

      {/* Add Vehicle Dialog */}
      <Dialog open={showAddVehicle} onOpenChange={setShowAddVehicle}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto border-primary/30 bg-card">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-primary/10"><Plus className="h-4 w-4 text-primary" /></div>
              <div>
                <DialogTitle className="font-mono text-sm uppercase text-foreground">Ajouter un vehicule</DialogTitle>
                <DialogDescription className="font-mono text-[10px] text-muted-foreground">Saisir les informations du nouveau vehicule</DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <CyberInput label="Immatriculation *" id="immat" placeholder="AB-123-CD" value={newVehicle.immatriculation || ""} onChange={(e) => setNewVehicle({ ...newVehicle, immatriculation: formatImmatriculation(e.target.value) })} maxLength={9} />
              <CyberInput label="Marque *" id="marque" placeholder="RENAULT" value={newVehicle.marque || ""} onChange={(e) => setNewVehicle({ ...newVehicle, marque: formatUpperCase(e.target.value) })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <CyberInput label="Modele *" id="modele" placeholder="Master" value={newVehicle.modele || ""} onChange={(e) => setNewVehicle({ ...newVehicle, modele: formatCapitalize(e.target.value) })} />
              <CyberInput label="Annee" id="annee" type="number" placeholder="2024" min={1900} max={new Date().getFullYear() + 1} value={newVehicle.annee_mise_circulation || ""} onChange={(e) => setNewVehicle({ ...newVehicle, annee_mise_circulation: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <CyberSelect label="Type" id="type" value={newVehicle.type || "Utilitaire"} onChange={(e) => setNewVehicle({ ...newVehicle, type: e.target.value })}>
                <option value="Utilitaire">Utilitaire</option>
                <option value="Berline">Berline</option>
                <option value="SUV">SUV</option>
                <option value="Poids Lourd">Poids Lourd</option>
              </CyberSelect>
              <CyberInput label="Kilometrage" id="km" type="number" placeholder="0" value={newVehicle.km?.toString() || ""} onChange={(e) => setNewVehicle({ ...newVehicle, km: parseInt(e.target.value) || 0 })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <CyberInput label="VIN (17 car.)" id="vin" placeholder="WVWZZZ3CZWE123456" maxLength={17} value={newVehicle.vin || ""} onChange={(e) => setNewVehicle({ ...newVehicle, vin: e.target.value.toUpperCase().replace(/[^A-HJ-NPR-Z0-9]/g, "").slice(0, 17) })} />
              <CyberInput label="Controle Technique" id="ct" type="date" value={newVehicle.controle_technique || ""} onChange={(e) => setNewVehicle({ ...newVehicle, controle_technique: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <CyberInput label="Couleur" id="couleur" placeholder="Blanc" value={newVehicle.couleur || ""} onChange={(e) => setNewVehicle({ ...newVehicle, couleur: formatCapitalize(e.target.value) })} />
              <CyberInput label="Finition" id="finition" placeholder="Confort" value={newVehicle.finition || ""} onChange={(e) => setNewVehicle({ ...newVehicle, finition: formatCapitalize(e.target.value) })} />
            </div>
            <div className="border-t border-primary/10 pt-4">
              <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground mb-3">Specifications techniques</p>
              <div className="grid grid-cols-2 gap-4">
                <CyberInput label="Huile moteur" id="oil" placeholder="5W30" value={newVehicle.engineOilType || ""} onChange={(e) => setNewVehicle({ ...newVehicle, engineOilType: e.target.value.toUpperCase() })} />
                <CyberInput label="Capacite huile" id="oilcap" placeholder="6L" value={newVehicle.engineOilCapacity || ""} onChange={(e) => setNewVehicle({ ...newVehicle, engineOilCapacity: e.target.value })} />
                <CyberInput label="Pneus avant" id="tirefront" placeholder="225 65 R16C" value={newVehicle.frontTireSize || ""} onChange={(e) => setNewVehicle({ ...newVehicle, frontTireSize: e.target.value.toUpperCase() })} />
                <CyberInput label="Pneus arriere" id="tirerear" placeholder="225 65 R16C" value={newVehicle.rearTireSize || ""} onChange={(e) => setNewVehicle({ ...newVehicle, rearTireSize: e.target.value.toUpperCase() })} />
              </div>
            </div>
            {/* Photo upload */}
            <div className="border-t border-primary/10 pt-4">
              <PhotoUploadButton
                previewUrl={photoPreviewUrl}
                onUpload={(file) => {
                  setPhotoFile(file)
                  const url = URL.createObjectURL(file)
                  setPhotoPreviewUrl(url)
                }}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddVehicle(false)} className="border-border text-muted-foreground font-mono text-xs">Annuler</Button>
            <Button onClick={handleAddVehicle} disabled={!newVehicle.immatriculation || !newVehicle.marque || !newVehicle.modele} className="bg-primary text-primary-foreground font-mono text-xs hover:bg-primary/90">
              <Plus className="mr-2 h-4 w-4" /> Ajouter
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Vehicle Dialog */}
      <Dialog open={showEditVehicle} onOpenChange={setShowEditVehicle}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto border-primary/30 bg-card">
          <DialogHeader>
            <DialogTitle className="font-mono text-sm uppercase text-foreground">Modifier le vehicule</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <CyberInput label="Immatriculation" id="edit-immat" value={editedVehicle.immatriculation || ""} onChange={(e) => setEditedVehicle({ ...editedVehicle, immatriculation: formatImmatriculation(e.target.value) })} maxLength={9} />
              <CyberInput label="Marque" id="edit-marque" value={editedVehicle.marque || ""} onChange={(e) => setEditedVehicle({ ...editedVehicle, marque: formatUpperCase(e.target.value) })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <CyberInput label="Modele" id="edit-modele" value={editedVehicle.modele || ""} onChange={(e) => setEditedVehicle({ ...editedVehicle, modele: formatCapitalize(e.target.value) })} />
              <CyberInput label="Annee" id="edit-annee" type="number" value={editedVehicle.annee_mise_circulation || ""} onChange={(e) => setEditedVehicle({ ...editedVehicle, annee_mise_circulation: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <CyberInput label="Kilometrage" id="edit-km" type="number" value={editedVehicle.km?.toString() || ""} onChange={(e) => setEditedVehicle({ ...editedVehicle, km: parseInt(e.target.value) || 0 })} />
              <CyberInput label="Controle Technique" id="edit-ct" type="date" value={editedVehicle.controle_technique || ""} onChange={(e) => setEditedVehicle({ ...editedVehicle, controle_technique: e.target.value })} />
            </div>
            <CyberInput label="VIN" id="edit-vin" maxLength={17} value={editedVehicle.vin || ""} onChange={(e) => setEditedVehicle({ ...editedVehicle, vin: e.target.value.toUpperCase().replace(/[^A-HJ-NPR-Z0-9]/g, "").slice(0, 17) })} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditVehicle(false)} className="border-border text-muted-foreground font-mono text-xs">Annuler</Button>
            <Button onClick={handleEditVehicle} className="bg-primary text-primary-foreground font-mono text-xs hover:bg-primary/90">
              <CheckCircle2 className="mr-2 h-4 w-4" /> Enregistrer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Intervention Dialog */}
      <Dialog open={showAddIntervention} onOpenChange={setShowAddIntervention}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto border-primary/30 bg-card">
          <DialogHeader>
            <DialogTitle className="font-mono text-sm uppercase text-foreground">Ajouter une intervention</DialogTitle>
            <DialogDescription className="font-mono text-[10px] text-muted-foreground">
              {selectedVehicle && `${selectedVehicle.marque} ${selectedVehicle.modele} - ${selectedVehicle.immatriculation}`}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <CyberInput label="Date *" id="int-date" type="date" value={newIntervention.date || ""} onChange={(e) => setNewIntervention({ ...newIntervention, date: e.target.value })} />
              <CyberInput label="Cout TTC (EUR) *" id="int-cout" type="number" placeholder="0.00" value={newIntervention.cout?.toString() || ""} onChange={(e) => setNewIntervention({ ...newIntervention, cout: parseFloat(e.target.value) || 0 })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <CyberSelect label="Type *" id="int-type" value={newIntervention.type || ""} onChange={(e) => setNewIntervention({ ...newIntervention, type: e.target.value })}>
                <option value="">Selectionner...</option>
                <option value="vidange">Vidange</option>
                <option value="revision">Revision</option>
                <option value="reparation">Reparation</option>
                <option value="freinage">Freinage</option>
                <option value="pneus">Pneus</option>
                <option value="mecanique">Mecanique</option>
                <option value="carrosserie">Carrosserie</option>
                <option value="controle_technique">Controle Technique</option>
                <option value="entretien">Entretien</option>
                <option value="autre">Autre</option>
              </CyberSelect>
              <CyberInput label="Kilometrage" id="int-km" type="number" placeholder="85000" value={newIntervention.kilometrage?.toString() || ""} onChange={(e) => setNewIntervention({ ...newIntervention, kilometrage: parseInt(e.target.value) || 0 })} />
            </div>
            <CyberInput label="Garage" id="int-garage" placeholder="NOM DU GARAGE" value={newIntervention.lieu || ""} onChange={(e) => setNewIntervention({ ...newIntervention, lieu: e.target.value.toUpperCase() })} />
            <div className="space-y-1.5">
              <Label htmlFor="int-desc" className="font-mono text-xs uppercase tracking-wider text-primary/80">Description</Label>
              <Textarea id="int-desc" placeholder="Details de l'intervention..." value={newIntervention.description || ""} onChange={(e) => setNewIntervention({ ...newIntervention, description: e.target.value })} className="border-primary/20 bg-secondary/50 font-mono text-sm min-h-[80px]" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="int-rem" className="font-mono text-xs uppercase tracking-wider text-primary/80">Remarques</Label>
              <Textarea id="int-rem" placeholder="Observations, problemes detectes..." value={newIntervention.remarques || ""} onChange={(e) => setNewIntervention({ ...newIntervention, remarques: e.target.value })} className="border-primary/20 bg-secondary/50 font-mono text-sm min-h-[60px]" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddIntervention(false)} className="border-border text-muted-foreground font-mono text-xs">Annuler</Button>
            <Button onClick={handleAddIntervention} disabled={!newIntervention.date || !newIntervention.type || !newIntervention.cout} className="bg-primary text-primary-foreground font-mono text-xs hover:bg-primary/90">
              <Plus className="mr-2 h-4 w-4" /> Ajouter
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <DialogContent className="max-w-md border-destructive/30 bg-card">
          <DialogHeader>
            <DialogTitle className="font-mono text-sm uppercase text-destructive">Confirmer la suppression</DialogTitle>
            <DialogDescription className="font-mono text-xs text-muted-foreground">
              {deleteTarget && `Supprimer ${deleteTarget.marque} ${deleteTarget.modele} (${deleteTarget.immatriculation}) ?`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeleteConfirm(false)} className="font-mono text-xs">Annuler</Button>
            <Button variant="destructive" onClick={handleDeleteVehicle} className="font-mono text-xs">
              <Trash2 className="mr-2 h-4 w-4" /> Supprimer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Scan Invoice Dialog */}
      <Dialog open={showScanDialog} onOpenChange={setShowScanDialog}>
        <DialogContent className="max-w-lg border-[hsl(270,80%,65%)]/30 bg-card">
          <DialogHeader>
            <DialogTitle className="font-mono text-sm uppercase text-[hsl(270,80%,65%)] flex items-center gap-2">
              <FileScan className="h-5 w-5" /> Scanner une facture
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {!isScanning && !scanResult && (
              <div
                className="flex flex-col items-center justify-center gap-4 rounded-sm border-2 border-dashed border-[hsl(270,80%,65%)]/30 p-8 cursor-pointer hover:border-[hsl(270,80%,65%)]/60 transition-colors"
                onClick={() => scanFileRef.current?.click()}
              >
                <Upload className="h-12 w-12 text-[hsl(270,80%,65%)]/50" />
                <p className="font-mono text-xs text-muted-foreground text-center">
                  Cliquez ou deposez une photo de facture
                </p>
                <input
                  ref={scanFileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) handleScanInvoice(f)
                  }}
                />
              </div>
            )}

            {isScanning && (
              <div className="flex flex-col items-center justify-center gap-4 p-8">
                <Loader2 className="h-10 w-10 text-[hsl(270,80%,65%)] animate-spin" />
                <div className="text-center space-y-1">
                  <p className="font-mono text-sm text-foreground">Analyse IA en cours...</p>
                  <p className="font-mono text-[10px] text-muted-foreground">Extraction des donnees de la facture</p>
                </div>
                <div className="w-full max-w-xs h-1 rounded-full bg-muted overflow-hidden">
                  <motion.div
                    className="h-full bg-[hsl(270,80%,65%)]"
                    initial={{ width: "0%" }}
                    animate={{ width: "90%" }}
                    transition={{ duration: 2.5, ease: "easeOut" }}
                  />
                </div>
              </div>
            )}

            {scanResult && (
              <CyberCard glowColor="purple" delay={0}>
                <div className="p-4 space-y-3">
                  <h4 className="font-mono text-xs font-bold uppercase text-[hsl(270,80%,65%)]">Resultats du scan</h4>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    {scanResult.date && <div><p className="font-mono text-[10px] text-muted-foreground">Date</p><p className="font-mono text-foreground">{formatDateFr(scanResult.date)}</p></div>}
                    {scanResult.garageName && <div><p className="font-mono text-[10px] text-muted-foreground">Garage</p><p className="font-mono text-foreground">{scanResult.garageName}</p></div>}
                    {scanResult.kilometrage && <div><p className="font-mono text-[10px] text-muted-foreground">Kilometrage</p><p className="font-mono text-foreground">{formatKilometrage(scanResult.kilometrage)} km</p></div>}
                    {scanResult.totalTTC != null && <div><p className="font-mono text-[10px] text-muted-foreground">Total TTC</p><p className="font-mono text-foreground font-bold">{formatMontant(scanResult.totalTTC)} EUR</p></div>}
                    {scanResult.amountHT != null && <div><p className="font-mono text-[10px] text-muted-foreground">Montant HT</p><p className="font-mono text-foreground">{formatMontant(scanResult.amountHT)} EUR</p></div>}
                    {scanResult.tvaAmount != null && <div><p className="font-mono text-[10px] text-muted-foreground">TVA</p><p className="font-mono text-foreground">{formatMontant(scanResult.tvaAmount)} EUR</p></div>}
                  </div>
                  {scanResult.prestations.length > 0 && (
                    <div>
                      <p className="font-mono text-[10px] text-muted-foreground mb-1">Prestations</p>
                      <div className="flex flex-wrap gap-1">
                        {scanResult.prestations.map((p, i) => (
                          <Badge key={i} variant="outline" className="font-mono text-[9px] border-[hsl(270,80%,65%)]/30 text-[hsl(270,80%,65%)]">
                            {p.label}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  {scanResult.description && (
                    <p className="font-mono text-[10px] text-muted-foreground mt-2">{scanResult.description}</p>
                  )}
                  <Button
                    className="w-full mt-2 bg-[hsl(270,80%,65%)]/10 border border-[hsl(270,80%,65%)]/40 text-[hsl(270,80%,65%)] font-mono text-xs hover:bg-[hsl(270,80%,65%)]/20"
                    variant="outline"
                    onClick={() => {
                      if (selectedVehicle && scanResult) {
                        setNewIntervention({
                          vehicule_id: selectedVehicle.id,
                          date: scanResult.date || "",
                          type: scanResult.prestations[0]?.category || "autre",
                          description: scanResult.description,
                          cout: scanResult.totalTTC || 0,
                          kilometrage: scanResult.kilometrage || undefined,
                          lieu: scanResult.garageName || "",
                        })
                        setShowScanDialog(false)
                        setShowAddIntervention(true)
                      }
                    }}
                  >
                    <Plus className="mr-2 h-4 w-4" /> Creer intervention depuis scan
                  </Button>
                </div>
              </CyberCard>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Health Scan Dialog */}
      <Dialog open={showHealthScan} onOpenChange={(o) => { if (!o) { setShowHealthScan(false); setHealthResult(null) }}}>
        <DialogContent className="max-w-md border-primary/30 bg-card">
          <DialogHeader>
            <DialogTitle className="font-mono text-sm uppercase text-primary flex items-center gap-2">
              <Activity className="h-5 w-5" /> Scan Sante IA
            </DialogTitle>
            {healthScanTarget && (
              <DialogDescription className="font-mono text-xs text-muted-foreground">
                {healthScanTarget.marque} {healthScanTarget.modele} - {healthScanTarget.immatriculation}
              </DialogDescription>
            )}
          </DialogHeader>
          <div className="py-4">
            {isHealthScanning && (
              <div className="flex flex-col items-center gap-4 p-8">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                >
                  <ScanLine className="h-12 w-12 text-primary" />
                </motion.div>
                <p className="font-mono text-sm text-foreground">Analyse en cours...</p>
                <div className="w-full max-w-xs h-1 rounded-full bg-muted overflow-hidden">
                  <motion.div
                    className="h-full bg-primary"
                    initial={{ width: "0%" }}
                    animate={{ width: "85%" }}
                    transition={{ duration: 2, ease: "easeOut" }}
                  />
                </div>
              </div>
            )}
            {healthResult && healthScanTarget && (
              <div className="space-y-4">
                <div className="flex justify-center">
                  <CyberGauge value={healthResult.score} size={120} label={`${healthResult.score}`} subLabel={healthResult.level} />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <CyberCard delay={0.05}>
                    <div className="p-3 text-center">
                      <p className="font-mono text-lg font-bold text-foreground">{healthResult.maintenanceScore}%</p>
                      <p className="font-mono text-[9px] uppercase text-muted-foreground">Maintenance</p>
                    </div>
                  </CyberCard>
                  <CyberCard delay={0.1}>
                    <div className="p-3 text-center">
                      <p className="font-mono text-lg font-bold text-foreground">{healthResult.kmAgeRatioScore}%</p>
                      <p className="font-mono text-[9px] uppercase text-muted-foreground">KM/Age</p>
                    </div>
                  </CyberCard>
                  <CyberCard delay={0.15}>
                    <div className="p-3 text-center">
                      <p className="font-mono text-lg font-bold text-foreground">{healthResult.documentsScore}%</p>
                      <p className="font-mono text-[9px] uppercase text-muted-foreground">Documents</p>
                    </div>
                  </CyberCard>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
