"use client"

import Image from "next/image"

type InspectionStatus = "new" | "auto" | "pending" | "complete"

interface InspectionItem {
  id: string
  image: string
  plate: string
  status: InspectionStatus
  date: string
}

const inspections: InspectionItem[] = [
  {
    id: "1",
    image: "/vehicles/van-white-1.jpg",
    plate: "NANO BB-CH-01 DE-AB-120",
    status: "new",
    date: "12 Jan 2026",
  },
  {
    id: "2",
    image: "/vehicles/van-white-2.jpg",
    plate: "NANO 22 INSQAL AB-T03",
    status: "auto",
    date: "10 Jan 2026",
  },
  {
    id: "3",
    image: "/vehicles/sedan-dark-1.jpg",
    plate: "NANO 20 SULFLOR 20M 51-22",
    status: "auto",
    date: "08 Jan 2026",
  },
  {
    id: "4",
    image: "/vehicles/van-blue-1.jpg",
    plate: "NANO 24 VOCATUR ROS",
    status: "pending",
    date: "05 Jan 2026",
  },
  {
    id: "5",
    image: "/vehicles/van-white-3.jpg",
    plate: "NANO BB-TR-05 FL-MN-320",
    status: "complete",
    date: "03 Jan 2026",
  },
]

const statusConfig: Record<
  InspectionStatus,
  { label: string; bg: string; text: string; border: string }
> = {
  new: {
    label: "NEW",
    bg: "bg-cyan/10",
    text: "text-cyan",
    border: "border-cyan/40",
  },
  auto: {
    label: "AUTO",
    bg: "bg-neon-orange/10",
    text: "text-neon-orange",
    border: "border-neon-orange/40",
  },
  pending: {
    label: "EN ATTENTE",
    bg: "bg-violet/10",
    text: "text-violet",
    border: "border-violet/40",
  },
  complete: {
    label: "COMPLET",
    bg: "bg-emerald-500/10",
    text: "text-emerald-400",
    border: "border-emerald-500/40",
  },
}

export function InspectionJournal() {
  return (
    <section>
      <h3 className="mb-4 text-xs font-bold uppercase tracking-widest text-[hsl(0_0%_50%)]">
        {"HISTORICE D'INSPECTION"}
      </h3>
      <div className="flex gap-3 overflow-x-auto pb-2">
        {inspections.map((item) => {
          const status = statusConfig[item.status]
          return (
            <div
              key={item.id}
              className="group relative flex-shrink-0 cursor-pointer overflow-hidden rounded-xl border border-[hsl(187_40%_15%/0.2)] bg-[hsl(0_0%_4%)] transition-all duration-300 hover:border-cyan/30 hover:shadow-[0_0_20px_hsl(187_100%_50%/0.06)]"
              style={{ width: 160 }}
            >
              {/* Image */}
              <div className="relative h-24 w-full overflow-hidden">
                <Image
                  src={item.image || "/placeholder.svg"}
                  alt={`Inspection ${item.plate}`}
                  fill
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
                {/* Status badge */}
                <div className="absolute left-2 top-2">
                  <span
                    className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[9px] font-bold tracking-wider ${status.bg} ${status.text} ${status.border}`}
                  >
                    {status.label}
                  </span>
                </div>
              </div>
              {/* Info */}
              <div className="p-2.5">
                <p className="truncate text-[10px] font-medium text-[hsl(0_0%_60%)]">
                  {item.plate}
                </p>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
