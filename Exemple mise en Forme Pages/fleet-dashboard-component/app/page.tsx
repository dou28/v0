"use client"

import { SidebarNav } from "@/components/sidebar-nav"
import { TopBar } from "@/components/top-bar"
import { VehiclesManager } from "@/components/vehicles-manager"

export default function Page() {
  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <SidebarNav />
      <div className="flex flex-1 flex-col overflow-hidden">
        <TopBar />
        <main id="main-scroll-container" className="flex-1 overflow-y-auto">
          <VehiclesManager />
        </main>
      </div>
    </div>
  )
}
