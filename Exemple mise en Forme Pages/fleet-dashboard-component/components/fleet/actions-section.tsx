"use client"

import { PlusCircle } from "lucide-react"

export function ActionsSection() {
  return (
    <section>
      <h3 className="mb-4 text-xs font-bold uppercase tracking-widest text-[hsl(0_0%_50%)]">
        ACTIONS RAPIDES
      </h3>
      <div className="flex flex-wrap gap-3">
        <button className="rounded-lg border border-cyan/30 bg-cyan/5 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-cyan shadow-[0_0_15px_hsl(187_100%_50%/0.06)] transition-all duration-200 hover:bg-cyan/10 hover:shadow-[0_0_25px_hsl(187_100%_50%/0.12)]">
          Nouvelle Inspection
        </button>
        <button className="rounded-lg border border-violet/30 bg-violet/5 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-violet shadow-[0_0_15px_hsl(270_80%_60%/0.06)] transition-all duration-200 hover:bg-violet/10 hover:shadow-[0_0_25px_hsl(270_80%_60%/0.12)]">
          Ajouter Vehicule
        </button>
        <button className="rounded-lg border border-neon-orange/30 bg-neon-orange/5 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-neon-orange shadow-[0_0_15px_hsl(15_100%_55%/0.06)] transition-all duration-200 hover:bg-neon-orange/10 hover:shadow-[0_0_25px_hsl(15_100%_55%/0.12)]">
          Rapport Maintenance
        </button>
      </div>
    </section>
  )
}

export function ActivityFeed() {
  return (
    <section className="mt-6">
      <h3 className="text-xs font-bold uppercase tracking-widest text-[hsl(0_0%_50%)]">
        {"FIL D'ACTIVITE RECISENTE"}
      </h3>
      <p className="mt-1 text-[11px] text-[hsl(0_0%_35%)]">
        Derniere synchronisation
      </p>

      <div className="mt-6 flex flex-col items-center gap-2">
        <button className="flex items-center gap-2 rounded-full border border-[hsl(187_40%_15%/0.3)] bg-[hsl(0_0%_5%)] px-5 py-2.5 text-xs text-[hsl(0_0%_50%)] transition-all hover:border-cyan/30 hover:text-cyan">
          <PlusCircle className="h-4 w-4" />
          Creer sans entreprise
        </button>
      </div>
    </section>
  )
}
