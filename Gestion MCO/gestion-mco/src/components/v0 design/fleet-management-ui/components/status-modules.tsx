"use client"

import { motion } from "framer-motion"
import { CyberCard } from "./cyber-card"
import { Activity, Fuel, Thermometer, Gauge, Clock, Truck } from "lucide-react"

interface StatusItem {
  icon: React.ElementType
  label: string
  value: string
  status: "online" | "warning" | "idle"
  delay: number
}

const statusData: StatusItem[] = [
  { icon: Activity, label: "Fleet Status", value: "94% Active", status: "online", delay: 0.7 },
  { icon: Fuel, label: "Fuel Efficiency", value: "28.4 km/L", status: "online", delay: 0.8 },
  { icon: Thermometer, label: "Engine Temp", value: "86.2 C", status: "warning", delay: 0.9 },
  { icon: Gauge, label: "Avg Speed", value: "72 km/h", status: "online", delay: 1.0 },
  { icon: Clock, label: "Uptime", value: "99.7%", status: "online", delay: 1.1 },
  { icon: Truck, label: "In Transit", value: "42 Units", status: "idle", delay: 1.2 },
]

function StatusDot({ status }: { status: "online" | "warning" | "idle" }) {
  const colors = {
    online: "bg-primary",
    warning: "bg-chart-4",
    idle: "bg-muted-foreground",
  }
  return (
    <span className="relative flex h-2 w-2">
      <span className={`absolute inline-flex h-full w-full animate-ping rounded-full ${colors[status]} opacity-50`} />
      <span className={`relative inline-flex h-2 w-2 rounded-full ${colors[status]}`} />
    </span>
  )
}

export function StatusModules() {
  return (
    <section>
      <motion.h2
        initial={{ opacity: 0, x: -10 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4, delay: 0.65 }}
        className="mb-4 font-mono text-sm font-bold uppercase tracking-wider text-primary cyber-text-glow"
      >
        4. Status Modules
      </motion.h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {statusData.map((item) => (
          <CyberCard key={item.label} delay={item.delay}>
            <div className="flex items-center gap-4 p-4">
              <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-sm bg-primary/10">
                <item.icon className="h-5 w-5 text-primary" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate font-mono text-xs text-muted-foreground">{item.label}</p>
                  <StatusDot status={item.status} />
                </div>
                <p className="mt-0.5 font-mono text-sm font-bold text-foreground">{item.value}</p>
              </div>
            </div>
          </CyberCard>
        ))}
      </div>
    </section>
  )
}
