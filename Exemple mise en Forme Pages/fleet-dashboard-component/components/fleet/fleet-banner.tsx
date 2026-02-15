"use client"

import { AlertTriangle, MapPin, ChevronRight } from "lucide-react"
import Image from "next/image"

export function FleetBanner() {
  return (
    <div className="relative overflow-hidden rounded-xl border border-cyan/20 bg-[hsl(0_0%_4%/0.9)] backdrop-blur-sm">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-[hsl(187_40%_15%/0.2)] px-5 py-3">
        <h2 className="text-sm font-bold uppercase tracking-widest text-foreground">
          NANO BANANA{" "}
          <span className="text-cyan">FLEET OPS</span>
        </h2>
      </div>

      <div className="flex gap-4 p-5">
        {/* Alert card */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2 rounded-lg border border-neon-orange/30 bg-neon-orange/5 px-3 py-2">
            <AlertTriangle className="h-4 w-4 text-neon-orange" />
            <span className="text-xs font-semibold text-neon-orange">
              Alert Ceneue
            </span>
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-cyan/20 bg-cyan/5 px-3 py-2">
            <MapPin className="h-4 w-4 text-cyan" />
            <span className="text-xs text-[hsl(0_0%_60%)]">
              Villagage bro/cho de{" "}
              <span className="text-cyan">...</span>
            </span>
          </div>
        </div>

        {/* Vehicle images carousel */}
        <div className="flex flex-1 items-center gap-3 overflow-hidden">
          {[
            "/vehicles/van-white-1.jpg",
            "/vehicles/van-white-2.jpg",
            "/vehicles/van-white-3.jpg",
          ].map((src, i) => (
            <div
              key={src}
              className="relative h-28 w-40 flex-shrink-0 overflow-hidden rounded-lg border border-[hsl(187_40%_15%/0.2)]"
            >
              <Image
                src={src || "/placeholder.svg"}
                alt={`Vehicule flotte ${i + 1}`}
                fill
                className="object-cover"
              />
            </div>
          ))}
        </div>

        {/* Right info */}
        <div className="flex flex-col justify-between">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-wider text-[hsl(0_0%_45%)]">
              Depart bro/vironement
            </p>
            <p className="mt-1 text-xs text-[hsl(0_0%_60%)]">
              Garancierviceendrement
            </p>
            <p className="text-xs text-[hsl(0_0%_60%)]">
              Villagage in the bee ....
            </p>
          </div>
          <button className="mt-2 flex items-center gap-1 self-end rounded-md bg-neon-orange/10 px-3 py-1.5 text-xs font-medium text-neon-orange transition-colors hover:bg-neon-orange/20">
            VOIR DETAILS
            <ChevronRight className="h-3 w-3" />
          </button>
        </div>
      </div>
    </div>
  )
}
