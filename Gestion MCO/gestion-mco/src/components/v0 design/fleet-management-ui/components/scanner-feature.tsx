"use client"

import { motion } from "framer-motion"
import { CyberCard } from "./cyber-card"
import { Lock, ArrowUpRight } from "lucide-react"

function CyberTag({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center rounded-sm border border-border bg-secondary/50 px-2.5 py-1 font-mono text-[11px] text-muted-foreground">
      {label}
    </span>
  )
}

export function ScannerFeature() {
  return (
    <section>
      <motion.h2
        initial={{ opacity: 0, x: -10 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4, delay: 0.45 }}
        className="mb-4 font-mono text-sm font-bold uppercase tracking-wider text-primary cyber-text-glow"
      >
        3. Scanner Feature
      </motion.h2>
      <div className="grid gap-4 md:grid-cols-2">
        {/* Component detail card */}
        <CyberCard delay={0.5}>
          <div className="p-5">
            <h3 className="font-mono text-base font-bold text-foreground">VehiclesManager</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              {'Install <component>; configure real-time telemetry, route optimization, and fleet alerts.'}
            </p>

            <div className="mt-4 space-y-2">
              <p className="font-mono text-xs text-muted-foreground">
                {'Commands:'}
              </p>
              <p className="text-sm text-muted-foreground">
                {'Install the component module for vehicle tracking.'}
              </p>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <CyberTag label="GPS Module" />
              <CyberTag label="Base-Grid" />
            </div>
            <div className="mt-3 space-y-2">
              <CyberTag label="Metric Feed" />
              <div>
                <CyberTag label="Method: Realtime" />
              </div>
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
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                className="inline-flex items-center gap-1.5 rounded-sm border border-primary/50 px-4 py-1.5 font-mono text-xs font-medium text-primary transition-colors hover:bg-primary/10"
              >
                <Lock className="h-3 w-3" />
                Button
              </motion.button>
            </div>
          </div>
        </CyberCard>

        {/* Gauge card */}
        <CyberCard delay={0.6} glowColor="purple">
          <div className="flex h-full flex-col items-center justify-center p-6">
            <FleetGauge value={74} label="DenX" />
            <p className="mt-4 font-mono text-xs text-muted-foreground">10 BPAT</p>
          </div>
        </CyberCard>
      </div>
    </section>
  )
}

function FleetGauge({ value, label }: { value: number; label: string }) {
  const radius = 80
  const strokeWidth = 10
  const normalizedRadius = radius - strokeWidth / 2
  const circumference = normalizedRadius * 2 * Math.PI
  const strokeDashoffset = circumference - (value / 100) * circumference

  return (
    <div className="relative flex items-center justify-center">
      <svg height={radius * 2} width={radius * 2} className="-rotate-90">
        {/* Background circle */}
        <circle
          stroke="hsl(var(--secondary))"
          fill="transparent"
          strokeWidth={strokeWidth}
          r={normalizedRadius}
          cx={radius}
          cy={radius}
        />
        {/* Animated progress */}
        <motion.circle
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 1.5, delay: 0.8, ease: "easeOut" }}
          stroke="url(#gaugeGradient)"
          fill="transparent"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          r={normalizedRadius}
          cx={radius}
          cy={radius}
          style={{ filter: "drop-shadow(0 0 6px hsl(172 100% 50% / 0.5))" }}
        />
        <defs>
          <linearGradient id="gaugeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="hsl(172, 100%, 50%)" />
            <stop offset="100%" stopColor="hsl(270, 80%, 65%)" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute flex flex-col items-center">
        <motion.span
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="font-mono text-2xl font-bold text-foreground"
        >
          {label}
        </motion.span>
      </div>
    </div>
  )
}
