"use client"

import { motion } from "framer-motion"
import { CyberCard } from "./cyber-card"

interface ActivityEntry {
  id: number
  event: string
  vehicle: string
  time: string
  type: "info" | "alert" | "success"
}

const activities: ActivityEntry[] = [
  { id: 1, event: "Route optimized", vehicle: "TRK-0847", time: "2m ago", type: "success" },
  { id: 2, event: "Geofence breach", vehicle: "VAN-1122", time: "5m ago", type: "alert" },
  { id: 3, event: "Maintenance due", vehicle: "TRK-0312", time: "12m ago", type: "info" },
  { id: 4, event: "Fuel refill logged", vehicle: "BUS-0091", time: "18m ago", type: "success" },
  { id: 5, event: "Speed warning", vehicle: "TRK-0556", time: "24m ago", type: "alert" },
  { id: 6, event: "Check-in complete", vehicle: "VAN-0783", time: "31m ago", type: "success" },
]

export function ActivityFeed() {
  return (
    <section>
      <motion.h2
        initial={{ opacity: 0, x: -10 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4, delay: 1.0 }}
        className="mb-4 font-mono text-sm font-bold uppercase tracking-wider text-primary cyber-text-glow"
      >
        5. Live Activity Feed
      </motion.h2>
      <CyberCard delay={1.05}>
        <div className="divide-y divide-border">
          {activities.map((entry, i) => (
            <motion.div
              key={entry.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: 1.1 + i * 0.07 }}
              className="flex items-center justify-between px-5 py-3"
            >
              <div className="flex items-center gap-3">
                <div
                  className={`h-2 w-2 rounded-full ${
                    entry.type === "success"
                      ? "bg-primary"
                      : entry.type === "alert"
                        ? "bg-destructive"
                        : "bg-chart-3"
                  }`}
                />
                <div>
                  <p className="text-sm text-foreground">{entry.event}</p>
                  <p className="font-mono text-xs text-muted-foreground">{entry.vehicle}</p>
                </div>
              </div>
              <span className="font-mono text-xs text-muted-foreground">{entry.time}</span>
            </motion.div>
          ))}
        </div>
      </CyberCard>
    </section>
  )
}
