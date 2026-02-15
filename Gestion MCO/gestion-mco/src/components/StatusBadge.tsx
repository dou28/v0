import { motion } from "motion/react";
import { AlertTriangle, CheckCircle, AlertCircle } from "lucide-react";

export type StatusLevel = "success" | "warning" | "danger";

interface StatusBadgeProps {
  level: StatusLevel;
  label: string;
  icon?: boolean;
  pulse?: boolean;
  size?: "sm" | "md" | "lg";
}

export function StatusBadge({ level, label, icon = true, pulse = false, size = "md" }: StatusBadgeProps) {
  const getStyles = () => {
    switch (level) {
      case "success":
        return {
          bg: "bg-gradient-to-r from-green-500/20 to-emerald-500/20",
          border: "border-green-400/40",
          text: "text-green-400",
          shadow: "shadow-lg shadow-green-500/30",
          icon: <CheckCircle className={iconSize} />,
        };
      case "warning":
        return {
          bg: "bg-gradient-to-r from-orange-500/20 to-amber-500/20",
          border: "border-orange-400/40",
          text: "text-orange-400",
          shadow: "shadow-lg shadow-orange-500/30",
          icon: <AlertCircle className={iconSize} />,
        };
      case "danger":
        return {
          bg: "bg-gradient-to-r from-red-500/20 to-rose-500/20",
          border: "border-red-400/40",
          text: "text-red-400",
          shadow: "shadow-lg shadow-red-500/30",
          icon: <AlertTriangle className={iconSize} />,
        };
    }
  };

  const iconSize = size === "sm" ? "h-3 w-3" : size === "lg" ? "h-5 w-5" : "h-4 w-4";
  const textSize = size === "sm" ? "text-xs" : size === "lg" ? "text-base" : "text-sm";
  const padding = size === "sm" ? "px-2 py-1" : size === "lg" ? "px-4 py-2" : "px-3 py-1.5";

  const styles = getStyles();

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className={`inline-flex items-center gap-1.5 ${padding} rounded-lg backdrop-blur-md ${styles.bg} border ${styles.border} ${styles.text} ${styles.shadow} font-semibold ${textSize}`}
      style={{
        animation: pulse ? "pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite" : undefined,
      }}
    >
      {icon && styles.icon}
      <span>{label}</span>
    </motion.div>
  );
}

// Fonction utilitaire pour déterminer le niveau de statut basé sur une date d'expiration
export function getExpiryStatus(expiryDate: string | Date | null, warningDays: number = 30): StatusLevel {
  if (!expiryDate) return "danger";
  
  const expiry = new Date(expiryDate);
  const now = new Date();
  const diffDays = Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) return "danger"; // Expiré
  if (diffDays <= warningDays) return "warning"; // Expire bientôt
  return "success"; // OK
}

// Fonction utilitaire pour déterminer le niveau de statut basé sur le kilométrage
export function getKilometrageStatus(
  currentKm: number,
  lastMaintenanceKm: number,
  intervalKm: number,
  warningThreshold: number = 0.8
): StatusLevel {
  const kmSinceLastMaintenance = currentKm - lastMaintenanceKm;
  const ratio = kmSinceLastMaintenance / intervalKm;

  if (ratio >= 1) return "danger"; // Dépassé
  if (ratio >= warningThreshold) return "warning"; // Proche
  return "success"; // OK
}
