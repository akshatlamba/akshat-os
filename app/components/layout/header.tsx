
"use client";

import { useEffect, useState } from "react";
import { Bell, Plus, ChevronDown, CalendarDays } from "lucide-react";

export default function Header() {
  const [formattedDate, setFormattedDate] = useState("");

  useEffect(() => {
    const today = new Date();

    setFormattedDate(
      today.toLocaleDateString("en-IN", {
        weekday: "short",
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    );
  }, []);

  return (
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.07] px-6 py-5 md:px-10">
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#CCFF80]">
          Personal Command Center
        </p>

        <p className="mt-1 text-xs text-[#A5AA98]">
          <CalendarDays className="mr-1 inline" size={13} />
          {formattedDate || "Loading date..."}
        </p>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs text-[#D8DDC9] transition hover:bg-white/10 sm:flex"
        >
          Weekly Review
        </button>

        <button
          type="button"
          className="flex items-center gap-2 rounded-full bg-[#CCFF80] px-4 py-2 text-xs font-bold text-[#213600] transition hover:bg-[#B9ED6A]"
        >
          <Plus size={15} />
          Add Task
        </button>

        <button
          type="button"
          aria-label="Notifications"
          className="rounded-full border border-white/10 bg-white/5 p-2 text-[#A5AA98] hover:text-[#CCFF80]"
        >
          <Bell size={17} />
        </button>

        <button
          type="button"
          className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-2 text-xs text-[#D8DDC9]"
        >
          Akshat
          <ChevronDown size={14} />
        </button>
      </div>
    </header>
  );
}
