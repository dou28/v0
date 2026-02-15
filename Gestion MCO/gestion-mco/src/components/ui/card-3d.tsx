import { ReactNode } from "react";
import { motion } from "motion/react";

interface Card3DProps {
  children: ReactNode;
  glowEffect?: boolean;
  className?: string;
}

export function Card3D({ children, glowEffect = false, className = "" }: Card3DProps) {
  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ duration: 0.2 }}
      className={`relative ${glowEffect ? "card-3d-glow" : ""} ${className}`}
    >
      {children}
    </motion.div>
  );
}
