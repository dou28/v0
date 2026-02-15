"use client"

import { motion } from "framer-motion"
import type { ReactNode } from "react"

interface CyberCardProps {
  children: ReactNode
  className?: string
  delay?: number
  glowColor?: "cyan" | "purple"
}

export function CyberCard({ children, className = "", delay = 0, glowColor = "cyan" }: CyberCardProps) {
  const borderColor = glowColor === "cyan" ? "border-primary/40" : "border-accent/40"
  const cornerColor = glowColor === "cyan" ? "bg-primary" : "bg-accent"
  const shadowClass = glowColor === "cyan" ? "cyber-glow" : "cyber-purple-glow"

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay, ease: "easeOut" }}
      className={`relative ${className}`}
    >
      <div
        className={`relative overflow-hidden rounded-sm border ${borderColor} bg-card/80 backdrop-blur-sm ${shadowClass}`}
      >
        {/* Corner accents */}
        <div className={`absolute left-0 top-0 h-4 w-[2px] ${cornerColor}`} />
        <div className={`absolute left-0 top-0 h-[2px] w-4 ${cornerColor}`} />
        <div className={`absolute right-0 top-0 h-4 w-[2px] ${cornerColor}`} />
        <div className={`absolute right-0 top-0 h-[2px] w-4 ${cornerColor}`} />
        <div className={`absolute bottom-0 left-0 h-4 w-[2px] ${cornerColor}`} />
        <div className={`absolute bottom-0 left-0 h-[2px] w-4 ${cornerColor}`} />
        <div className={`absolute bottom-0 right-0 h-4 w-[2px] ${cornerColor}`} />
        <div className={`absolute bottom-0 right-0 h-[2px] w-4 ${cornerColor}`} />

        {/* Scan line overlay */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-[0.03]">
          <div className="absolute h-[2px] w-full animate-scan-line bg-primary" />
        </div>

        {/* Subtle particle background */}
        <div className="pointer-events-none absolute inset-0 opacity-[0.04]">
          <div className="absolute left-[20%] top-[30%] h-1 w-1 animate-pulse-glow rounded-full bg-primary" />
          <div
            className="absolute left-[60%] top-[50%] h-1 w-1 animate-pulse-glow rounded-full bg-primary"
            style={{ animationDelay: "0.5s" }}
          />
          <div
            className="absolute left-[80%] top-[20%] h-1 w-1 animate-pulse-glow rounded-full bg-accent"
            style={{ animationDelay: "1s" }}
          />
        </div>

        <div className="relative z-10">{children}</div>
      </div>
    </motion.div>
  )
}
