"use client"

import {
  LayoutDashboard,
  Car,
  Users,
  Wrench,
  ClipboardCheck,
  AlertTriangle,
  Settings,
  FileText,
  MapPin,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { useState } from "react"

const navItems = [
  { icon: LayoutDashboard, label: "Tableau de bord", shortcut: "F" },
  { icon: Car, label: "Vehicules", shortcut: "E" },
  { icon: Users, label: "Chauffeurs", shortcut: "N" },
  { icon: ClipboardCheck, label: "Inspections", shortcut: "L" },
  { icon: Wrench, label: "Maintenance", shortcut: "K" },
  { icon: AlertTriangle, label: "Alertes", shortcut: "O" },
  { icon: MapPin, label: "Localisation", shortcut: "S" },
  { icon: FileText, label: "Rapports", shortcut: "S" },
  { icon: Settings, label: "Parametres", shortcut: "S" },
]

export function Sidebar() {
  const [active, setActive] = useState(0)

  return (
    <aside className="flex h-screen w-16 flex-col items-center border-r border-[hsl(187_40%_15%)] bg-[hsl(0_0%_2%)] py-6">
      {/* Logo */}
      <div className="mb-8 flex h-9 w-9 items-center justify-center rounded-lg bg-cyan/10">
        <Car className="h-5 w-5 text-cyan" />
      </div>

      {/* Nav items */}
      <nav className="flex flex-1 flex-col items-center gap-1">
        {navItems.map((item, i) => {
          const Icon = item.icon
          const isActive = active === i
          return (
            <button
              key={item.label}
              onClick={() => setActive(i)}
              className={cn(
                "group relative flex h-10 w-10 items-center justify-center rounded-lg transition-all duration-200",
                isActive
                  ? "bg-cyan/10 text-cyan"
                  : "text-[hsl(0_0%_40%)] hover:bg-[hsl(0_0%_8%)] hover:text-[hsl(0_0%_70%)]"
              )}
              title={item.label}
            >
              <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} />
              {isActive && (
                <span className="absolute left-0 top-1/2 h-5 w-[2px] -translate-y-1/2 rounded-r bg-cyan" />
              )}
              {/* Tooltip */}
              <span className="pointer-events-none absolute left-full ml-3 whitespace-nowrap rounded-md bg-[hsl(0_0%_10%)] px-2.5 py-1 text-xs font-medium text-foreground opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                {item.label}
              </span>
            </button>
          )
        })}
      </nav>

      {/* Shortcuts at bottom */}
      <div className="mt-auto flex flex-col items-center gap-2 pt-4">
        {navItems.slice(0, 7).map((item) => (
          <span
            key={item.shortcut + item.label}
            className="flex h-5 w-5 items-center justify-center text-[10px] font-bold tracking-wider text-cyan/40"
          >
            {item.shortcut}
          </span>
        ))}
      </div>
    </aside>
  )
}
