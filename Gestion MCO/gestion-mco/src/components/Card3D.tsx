import { motion } from "motion/react";
import { ReactNode, useState } from "react";

interface Card3DProps {
  children: ReactNode;
  className?: string;
  intensity?: "low" | "medium" | "high";
  glowEffect?: boolean;
  shimmerEffect?: boolean;
  floatingEffect?: boolean;
}

export function Card3D({ 
  children, 
  className = "", 
  intensity = "medium",
  glowEffect = false,
  shimmerEffect = false,
  floatingEffect = false
}: Card3DProps) {
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  const intensityMap = {
    low: 5,
    medium: 10,
    high: 15,
  };

  const maxRotation = intensityMap[intensity];

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const rotateXValue = ((y - centerY) / centerY) * -maxRotation;
    const rotateYValue = ((x - centerX) / centerX) * maxRotation;

    setRotateX(rotateXValue);
    setRotateY(rotateYValue);
  };

  const handleMouseEnter = () => {
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    setRotateX(0);
    setRotateY(0);
    setIsHovered(false);
  };

  return (
    <motion.div
      className={`perspective-container-deep ${className} ${floatingEffect ? 'floating-animation' : ''}`}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      animate={{
        rotateX,
        rotateY,
        scale: isHovered ? 1.02 : 1,
      }}
      transition={{
        type: "spring",
        stiffness: 300,
        damping: 25,
      }}
      style={{
        transformStyle: "preserve-3d",
      }}
    >
      <div 
        className={`
          ${shimmerEffect ? 'shimmer-effect' : ''} 
          ${glowEffect && isHovered ? 'glow-effect-soft' : ''}
        `}
        style={{ 
          transform: "translateZ(20px)",
          transition: "box-shadow 0.3s ease"
        }}
      >
        {children}
      </div>
    </motion.div>
  );
}