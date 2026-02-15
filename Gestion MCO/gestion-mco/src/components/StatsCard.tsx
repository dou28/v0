import { motion } from "motion/react";
import { LucideIcon } from "lucide-react";
import { Card } from "./ui/card";
import { Card3D } from "./Card3D";

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  trend?: number;
  color: string;
  delay?: number;
}

export function StatsCard({ title, value, icon: Icon, trend, color, delay = 0 }: StatsCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay, duration: 0.5, type: "spring", stiffness: 200 }}
    >
      <Card3D intensity="medium" glowEffect>
        <Card className="p-6 shadow-3d-floating border-2 hover:glow-effect-primary transition-all duration-300 bg-card/50 backdrop-blur-sm group relative overflow-hidden">
          {/* Effet de gradient animé en arrière-plan */}
          <motion.div 
            className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
            style={{
              background: `radial-gradient(circle at center, ${color.replace('bg-', 'rgba(')} / 0.1), transparent)`
            }}
          />
          
          {/* Ligne de brillance animée */}
          <div className="absolute top-0 left-0 right-0 h-1 overflow-hidden">
            <motion.div
              className={`h-full ${color}`}
              initial={{ x: "-100%" }}
              animate={{ x: "100%" }}
              transition={{ 
                duration: 2, 
                repeat: Infinity, 
                repeatDelay: 3,
                ease: "easeInOut"
              }}
            />
          </div>

          <div className="flex items-start justify-between relative z-10">
            <div className="space-y-2 flex-1">
              <p className="text-sm text-muted-foreground font-medium">{title}</p>
              <motion.p 
                className="text-3xl tracking-tight font-bold"
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                transition={{ delay: delay + 0.2, type: "spring", stiffness: 300 }}
              >
                {value}
              </motion.p>
              {trend !== undefined && (
                <motion.div
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: delay + 0.3 }}
                  className="flex items-center gap-1"
                >
                  <motion.span
                    animate={{ 
                      y: trend >= 0 ? [-2, 0, -2] : [2, 0, 2]
                    }}
                    transition={{ 
                      duration: 1.5, 
                      repeat: Infinity,
                      ease: "easeInOut"
                    }}
                    className={`text-sm font-semibold ${trend >= 0 ? 'text-green-500' : 'text-red-500'}`}
                  >
                    {trend >= 0 ? '↑' : '↓'}
                  </motion.span>
                  <span className={`text-sm font-semibold ${trend >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                    {Math.abs(trend)}% ce mois
                  </span>
                </motion.div>
              )}
            </div>
            <motion.div 
              className={`p-3 rounded-xl ${color} shadow-3d-strong relative`}
              style={{ transform: 'translateZ(20px)' }}
              whileHover={{ 
                scale: 1.1, 
                rotate: 5,
                transition: { type: "spring", stiffness: 400 }
              }}
              whileTap={{ scale: 0.95 }}
            >
              {/* Effet de pulsation sur l'icône */}
              <motion.div
                className="absolute inset-0 rounded-xl"
                animate={{
                  boxShadow: [
                    "0 0 0 0 rgba(255, 255, 255, 0.4)",
                    "0 0 0 10px rgba(255, 255, 255, 0)",
                  ]
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: "easeOut"
                }}
              />
              <Icon className="h-6 w-6 text-white relative z-10" />
            </motion.div>
          </div>
        </Card>
      </Card3D>
    </motion.div>
  );
}