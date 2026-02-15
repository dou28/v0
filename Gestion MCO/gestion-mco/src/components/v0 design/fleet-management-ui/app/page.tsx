"use client"

import { SidebarNav } from "@/components/sidebar-nav"
import { TopBar } from "@/components/top-bar"
import { FleetCards } from "@/components/fleet-cards"
import { ScannerFeature } from "@/components/scanner-feature"
import { StatusModules } from "@/components/status-modules"
import { ActivityFeed } from "@/components/activity-feed"

export default function Page() {
  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <SidebarNav />
      <div className="flex flex-1 flex-col overflow-hidden">
        <TopBar />
        <main className="flex-1 overflow-y-auto px-6 py-6">
          <div className="mx-auto max-w-5xl space-y-8">
            <FleetCards />
            <ScannerFeature />
            <StatusModules />
            <ActivityFeed />
          </div>
        </main>
      </div>
    </div>
  )
}
