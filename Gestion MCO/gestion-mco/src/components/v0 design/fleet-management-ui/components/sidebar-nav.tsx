"use client"

import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  Car,
  Wrench,
  MapPin,
  Bell,
  Pencil,
  BarChart3,
  Shield,
  Wallet,
  Route,
  FileText,
  Search,
  ScanLine,
  ChevronLeft,
  ChevronRight,
} from "lucide-react"

const navItems = [
  { icon: Car, label: "Vehicles", active: true },
  { icon: Wrench, label: "Services" },
  { icon: MapPin, label: "Traffic UI" },
  { icon: Bell, label: "Alerts" },
  { icon: Pencil, label: "Dispatch" },
  { icon: BarChart3, label: "Analytics" },
]

const contentItems = [
  { icon: Shield, label: "Fleet Security" },
  { icon: Route, label: "Route Plans" },
  { icon: Wallet, label: "Cost Tracking" },
  { icon: FileText, label: "Compliance" },
  { icon: Route, label: "Fuel Reports" },
  { icon: FileText, label: "Stored Data" },
]

export function SidebarNav() {
  const [collapsed, setCollapsed] = useState(false)
  const [activeItem, setActiveItem] = useState("Vehicles")

  return (
    <motion.aside
      initial={{ x: -20, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.4 }}
      className={`relative flex h-full flex-col border-r border-border bg-sidebar transition-all duration-300 ${
        collapsed ? "w-16" : "w-56"
      }`}
    >
      {/* Logo */}
      <div className="flex items-center gap-2 border-b border-border px-4 py-4">
        <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-primary">
          <Car className="h-4 w-4 text-primary-foreground" />
        </div>
        <AnimatePresence>
          {!collapsed && (
            <motion.span
              initial={{ opacity: 0, width: 0 }}
              animate={{ opacity: 1, width: "auto" }}
              exit={{ opacity: 0, width: 0 }}
              className="overflow-hidden whitespace-nowrap font-mono text-sm font-bold text-foreground"
            >
              VehiclesManager
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      {/* Main nav */}
      <nav className="flex-1 overflow-y-auto px-2 py-3">
        <div className="space-y-1">
          {navItems.map((item) => (
            <button
              key={item.label}
              onClick={() => setActiveItem(item.label)}
              className={`group flex w-full items-center gap-3 rounded-sm px-3 py-2 text-sm transition-all ${
                activeItem === item.label
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              <item.icon
                className={`h-4 w-4 flex-shrink-0 ${
                  activeItem === item.label ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
                }`}
              />
              <AnimatePresence>
                {!collapsed && (
                  <motion.span
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="truncate"
                  >
                    {item.label}
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
          ))}
        </div>

        {/* Content section */}
        <AnimatePresence>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <div className="mt-6 flex items-center justify-between px-3">
                <span className="font-mono text-xs font-semibold uppercase tracking-wider text-primary">
                  Content
                </span>
                <Search className="h-3.5 w-3.5 text-muted-foreground" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mt-2 space-y-1">
          {contentItems.map((item) => (
            <button
              key={item.label}
              onClick={() => setActiveItem(item.label)}
              className={`group flex w-full items-center gap-3 rounded-sm px-3 py-2 text-sm transition-all ${
                activeItem === item.label
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              <item.icon
                className={`h-4 w-4 flex-shrink-0 ${
                  activeItem === item.label ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
                }`}
              />
              <AnimatePresence>
                {!collapsed && (
                  <motion.span
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="truncate"
                  >
                    {item.label}
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
          ))}
        </div>
      </nav>

      {/* Scanner button */}
      <div className="border-t border-border p-3">
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="flex w-full items-center justify-center gap-2 rounded-sm bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-shadow hover:cyber-glow-strong"
        >
          <ScanLine className="h-4 w-4" />
          <AnimatePresence>
            {!collapsed && (
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                Scanner Feature
              </motion.span>
            )}
          </AnimatePresence>
        </motion.button>
      </div>

      {/* Collapse toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-16 flex h-6 w-6 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
      >
        {collapsed ? <ChevronRight className="h-3 w-3" /> : <ChevronLeft className="h-3 w-3" />}
      </button>
    </motion.aside>
  )
}
