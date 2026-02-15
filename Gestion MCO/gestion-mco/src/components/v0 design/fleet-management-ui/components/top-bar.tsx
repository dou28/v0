"use client"

import { motion } from "framer-motion"
import { Search, Zap } from "lucide-react"

export function TopBar() {
  return (
    <motion.header
      initial={{ y: -10, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="flex items-center justify-between border-b border-border bg-card/50 px-6 py-3 backdrop-blur-sm"
    >
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-sm bg-primary/20">
            <Zap className="h-4 w-4 text-primary" />
          </div>
          <h1 className="font-mono text-lg font-bold tracking-tight text-foreground">
            Cyber-Cockpit
          </h1>
        </div>
      </div>
      <div className="flex items-center gap-4">
        <span className="font-mono text-xs text-muted-foreground">ui.fleet</span>
        <button className="flex h-8 w-8 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground">
          <Search className="h-4 w-4" />
          <span className="sr-only">Search</span>
        </button>
      </div>
    </motion.header>
  )
}
