import { motion } from "motion/react";
import { Button } from "./ui/button";
import { LucideIcon } from "lucide-react";
import { ReactNode } from "react";

interface EnhancedButtonProps {
  children: ReactNode;
  icon?: LucideIcon;
  variant?: "default" | "outline" | "ghost" | "destructive" | "secondary";
  size?: "default" | "sm" | "lg" | "icon";
  onClick?: () => void;
  className?: string;
  disabled?: boolean;
  glowEffect?: boolean;
  pulseEffect?: boolean;
}

export function EnhancedButton({
  children,
  icon: Icon,
  variant = "default",
  size = "default",
  onClick,
  className = "",
  disabled = false,
  glowEffect = false,
  pulseEffect = false,
}: EnhancedButtonProps) {
  return (
    <motion.div
      whileHover={{ scale: disabled ? 1 : 1.05 }}
      whileTap={{ scale: disabled ? 1 : 0.95 }}
      transition={{ type: "spring", stiffness: 400, damping: 17 }}
    >
      <Button
        variant={variant}
        size={size}
        onClick={onClick}
        disabled={disabled}
        className={`
          relative overflow-hidden
          ${glowEffect ? 'glow-effect-primary' : ''}
          ${pulseEffect ? 'pulse-glow' : ''}
          ${className}
        `}
      >
        {/* Effet de brillance au survol */}
        <motion.div
          className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
          initial={{ x: "-100%" }}
          whileHover={{
            x: "100%",
            transition: { duration: 0.6, ease: "easeInOut" }
          }}
        />
        
        <span className="relative z-10 flex items-center gap-2">
          {Icon && (
            <motion.div
              whileHover={{ rotate: 360 }}
              transition={{ duration: 0.6 }}
            >
              <Icon className="h-4 w-4" />
            </motion.div>
          )}
          {children}
        </span>
      </Button>
    </motion.div>
  );
}
