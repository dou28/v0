import { Car, Users, Wrench, ShieldCheck } from "lucide-react"

const stats = [
  {
    label: "Parc Totale",
    value: "22",
    sub: "Vehicules",
    icon: Car,
    color: "cyan" as const,
  },
  {
    label: "Chauffeurs",
    value: "15",
    sub: "Manuteneurs",
    icon: Users,
    color: "cyan" as const,
  },
  {
    label: "Chauffeurs Connectes",
    value: "15",
    sub: "Maintenance",
    icon: ShieldCheck,
    color: "violet" as const,
  },
  {
    label: "Assures",
    value: "4",
    sub: "Renouvele",
    icon: Wrench,
    color: "orange" as const,
  },
]

const colorMap = {
  cyan: {
    border: "border-cyan/30",
    shadow: "shadow-[0_0_20px_hsl(187_100%_50%/0.08)]",
    glow: "bg-cyan/10",
    text: "text-cyan",
    valueText: "text-cyan",
    iconBg: "bg-cyan/10",
  },
  violet: {
    border: "border-violet/30",
    shadow: "shadow-[0_0_20px_hsl(270_80%_60%/0.08)]",
    glow: "bg-violet/10",
    text: "text-violet",
    valueText: "text-violet",
    iconBg: "bg-violet/10",
  },
  orange: {
    border: "border-neon-orange/30",
    shadow: "shadow-[0_0_20px_hsl(15_100%_55%/0.08)]",
    glow: "bg-neon-orange/10",
    text: "text-neon-orange",
    valueText: "text-neon-orange",
    iconBg: "bg-neon-orange/10",
  },
}

export function StatCards() {
  return (
    <div className="grid grid-cols-4 gap-4">
      {stats.map((stat) => {
        const colors = colorMap[stat.color]
        const Icon = stat.icon
        return (
          <div
            key={stat.label}
            className={`relative overflow-hidden rounded-xl border ${colors.border} ${colors.shadow} bg-[hsl(0_0%_4%/0.8)] p-5 backdrop-blur-sm transition-all duration-300 hover:scale-[1.02]`}
          >
            {/* Subtle glow in corner */}
            <div
              className={`absolute -right-4 -top-4 h-16 w-16 rounded-full ${colors.glow} blur-2xl`}
            />
            <div className="relative">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-wider text-[hsl(0_0%_50%)]">
                  {stat.label}
                </p>
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-lg ${colors.iconBg}`}
                >
                  <Icon className={`h-4 w-4 ${colors.text}`} strokeWidth={1.8} />
                </div>
              </div>
              <p className={`mt-2 text-4xl font-bold tracking-tight ${colors.valueText}`}>
                {stat.value}
              </p>
              <p className="mt-1 text-xs text-[hsl(0_0%_45%)]">{stat.sub}</p>
            </div>
          </div>
        )
      })}
    </div>
  )
}
