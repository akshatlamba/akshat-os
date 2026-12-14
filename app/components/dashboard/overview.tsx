
import {
  CheckCircle2,
  Code2,
  Moon,
  Target,
  ArrowUpRight,
  CalendarDays,
  Dumbbell,
  GraduationCap,
  Wallet,
} from "lucide-react";

const stats = [
  {
    title: "Daily Execution",
    value: "0%",
    subtitle: "Tasks completed",
    icon: CheckCircle2,
  },
  {
    title: "Coding Activity",
    value: "0",
    subtitle: "Contributions tracked",
    icon: Code2,
  },
  {
    title: "Sleep & Recovery",
    value: "--",
    subtitle: "Hours tracked",
    icon: Moon,
  },
  {
    title: "Active Goals",
    value: "0",
    subtitle: "Goals in progress",
    icon: Target,
  },
];

const areas = [
  { name: "Career & Coding", icon: Code2, href: "/career" },
  { name: "Academics", icon: GraduationCap, href: "/academics" },
  { name: "Fitness", icon: Dumbbell, href: "/fitness" },
  { name: "Finance", icon: Wallet, href: "/finance" },
];

export default function Overview() {
  return (
    <div className="mx-auto max-w-[1600px] px-6 py-8 md:px-10 md:py-10">
      {/* Welcome */}
      <section className="mb-9">
        <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.25em] text-[#CCFF80]">
          Your personal operating system
        </p>

        <h1 className="font-display text-4xl font-semibold tracking-tight text-[#E0E4D2] md:text-6xl">
          Build your <span className="italic text-[#CCFF80]">best self.</span>
        </h1>

        <p className="mt-4 max-w-xl text-sm leading-7 text-[#A5AA98]">
          Every day is an opportunity to become the person you said you
          would be. Track your actions. Measure your progress. Stay
          accountable.
        </p>
      </section>

      {/* Statistics */}
      <section className="mb-10">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-xl text-[#E0E4D2]">
            Your overview
          </h2>
          <span className="text-[10px] uppercase tracking-widest text-[#9DA58D]">
            Live metrics coming soon
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <div key={stat.title} className="glass-card p-5">
                <div className="mb-5 flex items-center justify-between">
                  <span className="text-xs text-[#A5AA98]">
                    {stat.title}
                  </span>
                  <Icon size={19} className="text-[#CCFF80]" />
                </div>

                <p className="font-display text-4xl text-[#E0E4D2]">
                  {stat.value}
                </p>

                <p className="mt-2 text-[11px] text-[#89917D]">
                  {stat.subtitle}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Main dashboard */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="glass-card p-6 xl:col-span-2">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="font-display text-xl text-[#E0E4D2]">
                Today's priorities
              </h2>
              <p className="mt-1 text-xs text-[#9DA58D]">
                The commitments that move you forward.
              </p>
            </div>

            <CalendarDays size={19} className="text-[#CCFF80]" />
          </div>

          <div className="flex min-h-40 flex-col items-center justify-center text-center">
            <CheckCircle2 size={30} className="mb-3 text-[#CCFF80]/60" />

            <p className="text-sm text-[#D8DDC9]">
              Your day starts with a commitment.
            </p>

            <p className="mt-2 max-w-xs text-xs leading-6 text-[#89917D]">
              No priorities added yet. Your task system will appear here
              once we implement Daily Tasks.
            </p>
          </div>
        </div>

        <div className="glass-card p-6">
          <h2 className="font-display text-xl text-[#E0E4D2]">
            Areas of growth
          </h2>

          <p className="mb-5 mt-1 text-xs text-[#9DA58D]">
            Your life, organized into systems.
          </p>

          <div className="space-y-2">
            {areas.map((area) => {
              const Icon = area.icon;

              return (
                <a
                  key={area.name}
                  href={area.href}
                  className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.03] p-3 transition hover:border-[#CCFF80]/30 hover:bg-white/[0.06]"
                >
                  <span className="flex items-center gap-3 text-xs text-[#D8DDC9]">
                    <Icon size={17} className="text-[#CCFF80]" />
                    {area.name}
                  </span>

                  <ArrowUpRight size={15} className="text-[#89917D]" />
                </a>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
