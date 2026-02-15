"use client"

import {
  ChevronDown,
  Search,
  Bell,
  User,
  Building2,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
} from "lucide-react"
import { useState } from "react"

export function TopBar() {
  const [orgOpen, setOrgOpen] = useState(false)

  return (
    <header className="flex h-14 items-center justify-between border-b border-[hsl(187_40%_15%/0.3)] bg-[hsl(0_0%_2%)] px-6">
      {/* Left section */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <Building2 className="h-4 w-4 text-cyan" />
          <span className="text-sm font-medium text-foreground">
            Gestion integrations
          </span>
        </div>
        <div className="flex items-center gap-1 text-[hsl(0_0%_40%)]">
          <button className="rounded p-1 transition-colors hover:bg-[hsl(0_0%_8%)] hover:text-foreground">
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button className="rounded p-1 transition-colors hover:bg-[hsl(0_0%_8%)] hover:text-foreground">
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
          <button className="rounded p-1 transition-colors hover:bg-[hsl(0_0%_8%)] hover:text-foreground">
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Center - Search */}
      <div className="flex max-w-md flex-1 items-center justify-center px-8">
        <div className="flex w-full items-center gap-2 rounded-lg border border-[hsl(187_40%_15%/0.3)] bg-[hsl(0_0%_5%)] px-3 py-1.5">
          <Search className="h-3.5 w-3.5 text-[hsl(0_0%_40%)]" />
          <input
            type="text"
            placeholder="Rechercher..."
            className="flex-1 bg-transparent text-sm text-foreground placeholder:text-[hsl(0_0%_35%)] focus:outline-none"
          />
        </div>
      </div>

      {/* Right section */}
      <div className="flex items-center gap-2">
        {/* Org selector */}
        <button
          onClick={() => setOrgOpen(!orgOpen)}
          className="flex items-center gap-2 rounded-lg border border-[hsl(187_40%_15%/0.3)] bg-[hsl(0_0%_5%)] px-3 py-1.5 transition-colors hover:border-cyan/30"
        >
          <div className="flex h-5 w-5 items-center justify-center rounded bg-cyan/20">
            <span className="text-[10px] font-bold text-cyan">NB</span>
          </div>
          <span className="text-sm font-medium text-foreground">Nano Banana</span>
          <ChevronDown className="h-3.5 w-3.5 text-[hsl(0_0%_50%)]" />
        </button>

        {/* Notification */}
        <button className="relative rounded-lg p-2 text-[hsl(0_0%_50%)] transition-colors hover:bg-[hsl(0_0%_8%)] hover:text-foreground">
          <Bell className="h-4 w-4" />
          <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-neon-orange" />
        </button>

        {/* User */}
        <button className="flex h-8 w-8 items-center justify-center rounded-lg bg-[hsl(0_0%_8%)] transition-colors hover:bg-[hsl(0_0%_12%)]">
          <User className="h-4 w-4 text-[hsl(0_0%_60%)]" />
        </button>
      </div>
    </header>
  )
}
