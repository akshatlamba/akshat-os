export function toIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatShortDate(isoDate: string): string {
  if (!isoDate) return "";
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
  });
}

export function formatFullDate(date: Date): string {
  return date.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function getGreeting(date: Date): string {
  const hour = date.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function getWeekStartIso(date: Date): string {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = copy.getDay();
  const diff = day === 0 ? -6 : 1 - day; // Monday start
  copy.setDate(copy.getDate() + diff);
  return toIsoDate(copy);
}

export function getWeekDays(weekStartIso: string): string[] {
  const start = new Date(`${weekStartIso}T00:00:00`);
  const days: string[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    days.push(toIsoDate(d));
  }
  return days;
}

export function addDaysIso(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00`);
  d.setDate(d.getDate() + days);
  return toIsoDate(d);
}

export function getMonthDays(year: number, monthIndex: number): {
  leadingEmpty: number;
  days: string[];
} {
  const first = new Date(year, monthIndex, 1);
  const dayOfWeek = first.getDay(); // 0=Sun..6=Sat
  const leadingEmpty = dayOfWeek === 0 ? 6 : dayOfWeek - 1; // Mon=0..Sun=6
  const totalDays = new Date(year, monthIndex + 1, 0).getDate();
  const days: string[] = [];
  for (let d = 1; d <= totalDays; d++) {
    days.push(toIsoDate(new Date(year, monthIndex, d)));
  }
  return { leadingEmpty, days };
}

export function daysUntil(isoDate: string, fromIso: string): number | null {
  if (!isoDate || !fromIso) return null;
  const target = new Date(`${isoDate}T00:00:00`).getTime();
  const from = new Date(`${fromIso}T00:00:00`).getTime();
  if (Number.isNaN(target) || Number.isNaN(from)) return null;
  return Math.round((target - from) / (1000 * 60 * 60 * 24));
}

export function computeHabitStreak(completedDates: string[], referenceIso: string): number {
  if (completedDates.length === 0 || !referenceIso) return 0;
  const set = new Set(completedDates);
  let cursor = referenceIso;
  if (!set.has(cursor)) {
    const yesterday = addDaysIso(referenceIso, -1);
    if (!set.has(yesterday)) return 0;
    cursor = yesterday;
  }
  let streak = 0;
  while (set.has(cursor)) {
    streak++;
    cursor = addDaysIso(cursor, -1);
  }
  return streak;
}

export function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}
