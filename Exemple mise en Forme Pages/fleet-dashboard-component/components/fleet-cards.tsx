"use client"

import { motion } from "framer-motion"
import { CyberCard } from "./cyber-card"
import { ArrowUpRight, Layers, GitBranch, MonitorSmartphone } from "lucide-react"

interface FleetCardData {
  title: string
  description: string
  tags: string[]
  delay: number
  glowColor?: "cyan" | "purple"
}

const cockpitCards: FleetCardData[] = [
  {
    title: "Card Cockpit",
    description: "Centralized command center for all vehicle telemetry; real-time monitoring dashboard.",
    tags: ["Div Section", "Base-Grid"],
    delay: 0.1,
    glowColor: "cyan",
  },
  {
    title: "VehiclesManager",
    description: "Comprehensive vehicle lifecycle and assignment management module.",
    tags: ["Div Section", "Base-Grid"],
    delay: 0.2,
    glowColor: "cyan",
  },
]

const dependencyCards: FleetCardData[] = [
  {
    title: "Tracking Beam",
    description: "Live GPS tracking component with geofencing capabilities; real-time location stream.",
    tags: ["Div Section", "Base-Grid"],
    delay: 0.3,
    glowColor: "cyan",
  },
  {
    title: "Tracking Beam",
    description: "Live GPS tracking with component-level geofencing integration; location services API.",
    tags: ["Div Section", "Base-Grid"],
    delay: 0.4,
    glowColor: "purple",
  },
]

function CyberTag({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center rounded-sm border border-border bg-secondary/50 px-2.5 py-1 font-mono text-[11px] text-muted-foreground">
      {label}
    </span>
  )
}

function CyberButton({ label, variant = "cyan" }: { label: string; variant?: "cyan" | "purple" }) {
  const colors =
    variant === "cyan"
      ? "border-primary/50 text-primary hover:bg-primary/10"
      : "border-accent/50 text-accent hover:bg-accent/10"

  return (
    <motion.button
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.97 }}
      className={`inline-flex items-center gap-1.5 rounded-sm border px-4 py-1.5 font-mono text-xs font-medium transition-colors ${colors}`}
    >
      <ArrowUpRight className="h-3 w-3" />
      {label}
    </motion.button>
  )
}

function FleetCardInner({ card }: { card: FleetCardData }) {
  return (
    <CyberCard delay={card.delay} glowColor={card.glowColor}>
      <div className="p-5">
        <h3 className="font-mono text-base font-bold text-foreground">{card.title}</h3>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{card.description}</p>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {card.tags.map((tag) => (
            <CyberTag key={tag} label={tag} />
          ))}
        </div>

        <div className="mt-3 flex items-center gap-2">
          <CyberTag label={card.title === "Card Cockpit" ? "Vendor-Manager" : "Monitor-Manager"} />
        </div>

        <div className="mt-4 flex items-center justify-between">
          <div className="flex gap-1">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className={`h-1.5 w-1.5 rounded-full ${
                  i === 0 ? "bg-primary" : "bg-muted-foreground/30"
                }`}
              />
            ))}
          </div>
          <CyberButton label="Button" variant={card.glowColor} />
        </div>
      </div>
    </CyberCard>
  )
}

function TrackingCardInner({ card }: { card: FleetCardData }) {
  return (
    <CyberCard delay={card.delay} glowColor={card.glowColor}>
      <div className="p-5">
        <h3 className="font-mono text-base font-bold text-foreground">{card.title}</h3>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{card.description}</p>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {card.tags.map((tag) => (
            <CyberTag key={tag} label={tag} />
          ))}
        </div>

        <div className="mt-3">
          <CyberTag label="Monitor-Module" />
        </div>

        <div className="mt-4 flex items-center justify-between">
          <div className="flex gap-1">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className={`h-1.5 w-1.5 rounded-full ${
                  i === 0 ? "bg-primary" : "bg-muted-foreground/30"
                }`}
              />
            ))}
          </div>
          <CyberButton label="Button" variant={card.glowColor} />
        </div>
      </div>
    </CyberCard>
  )
}

export function FleetCards() {
  return (
    <div className="space-y-8">
      {/* Section 1: Fleet UI */}
      <section>
        <motion.h2
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, delay: 0.05 }}
          className="mb-4 font-mono text-sm font-bold uppercase tracking-wider text-primary cyber-text-glow"
        >
          1. Fleet UI
        </motion.h2>
        <div className="grid gap-4 md:grid-cols-2">
          {cockpitCards.map((card, i) => (
            <FleetCardInner key={i} card={card} />
          ))}
        </div>
      </section>

      {/* Section 2: Dependencies */}
      <section>
        <motion.h2
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, delay: 0.25 }}
          className="mb-4 font-mono text-sm font-bold uppercase tracking-wider text-primary cyber-text-glow"
        >
          2. Dependencies
        </motion.h2>
        <div className="grid gap-4 md:grid-cols-2">
          {dependencyCards.map((card, i) => (
            <TrackingCardInner key={i} card={card} />
          ))}
        </div>
      </section>
    </div>
  )
}
