"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  Cloud,
  Download,
  RotateCcw,
  Save,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { useOsStore } from "@/app/lib/os-store";
import type { AkshatOsState } from "@/app/types/os";
import { isSupabaseConfigured } from "@/app/lib/supabase/config";
import { createSupabaseBrowserClient } from "@/app/lib/supabase/client";
import { PageHero } from "../ui/glass-primitives";

export default function SettingsWorkspace({
  userEmail: initialUserEmail,
}: {
  userEmail?: string | null;
}) {
  const { state, updateState, resetAllData, replaceAllData } = useOsStore();
  const [userEmail, setUserEmail] = useState<string | null>(
    initialUserEmail ?? null
  );

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => {
      if (data.user?.email) setUserEmail(data.user.email);
    });
  }, []);

  const [name, setName] = useState(state.settings.name);
  const [email, setEmail] = useState(state.settings.email);
  const [subtitle, setSubtitle] = useState(state.settings.subtitle);
  const [githubUsername, setGithubUsername] = useState(
    state.settings.githubUsername
  );
  const [targetWeight, setTargetWeight] = useState(
    String(state.fitnessProfile.targetWeightKg)
  );
  const [monthlyBudget, setMonthlyBudget] = useState(
    String(state.financeConfig.monthlyBudget)
  );
  const [savedBanner, setSavedBanner] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const supabaseReady = isSupabaseConfigured();

  function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    updateState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        name: name.trim() || "Akshat",
        email: email.trim(),
        subtitle: subtitle.trim() || "B.Tech CSE · Personal Command Center",
        githubUsername: githubUsername.trim() || "akshatlamba",
      },
      fitnessProfile: {
        ...prev.fitnessProfile,
        targetWeightKg: Number(targetWeight) || prev.fitnessProfile.targetWeightKg,
      },
      financeConfig: {
        ...prev.financeConfig,
        monthlyBudget: Number(monthlyBudget) || prev.financeConfig.monthlyBudget,
      },
    }));
    setSavedBanner("Settings saved locally.");
  }

  function exportJsonBackup() {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `akshat-os-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as AkshatOsState;
        if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.tasks)) {
          setSavedBanner("Invalid backup JSON file.");
          return;
        }
        replaceAllData(parsed);
        setSavedBanner("Backup restored successfully.");
      } catch {
        setSavedBanner("Could not parse JSON backup file.");
      }
    };
    reader.readAsText(file);
  }

  return (
    <div className="animate-enter pb-10">
      <PageHero
        title="Settings"
        description="Profile preferences, GitHub handle, Supabase authentication & database sync status, and data export/restore."
      />

      {savedBanner && (
        <div className="mb-5 rounded-2xl border border-[#CCFF80]/40 bg-[#355102]/50 px-5 py-3 text-xs font-semibold text-[#D8FE9E]">
          {savedBanner}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Profile & Targets */}
        <article className="glass-card p-6 lg:col-span-6">
          <div className="mb-5 flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#CCFF80]/50 bg-[#355102] font-display text-2xl font-bold text-[#D8FE9E]">
              {(state.settings.name || "A").charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 className="font-display text-2xl font-medium text-[#E0E4D2]">
                {state.settings.name || "Akshat"}
              </h2>
              <p className="text-xs text-[#C2CAB0]">
                {state.settings.subtitle}
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#C2CAB0]">
                  Display Name
                </label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-[#424936]/70 bg-[#272C1F] px-3 py-2 text-xs text-[#E0E4D2]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#C2CAB0]">
                  GitHub Username
                </label>
                <input
                  value={githubUsername}
                  onChange={(e) => setGithubUsername(e.target.value)}
                  className="w-full rounded-xl border border-[#424936]/70 bg-[#272C1F] px-3 py-2 font-mono text-xs text-[#E0E4D2]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#C2CAB0]">
                Subtitle / Degree Track
              </label>
              <input
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                className="w-full rounded-xl border border-[#424936]/70 bg-[#272C1F] px-3 py-2 text-xs text-[#E0E4D2]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#C2CAB0]">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@gmail.com"
                className="w-full rounded-xl border border-[#424936]/70 bg-[#272C1F] px-3 py-2 font-mono text-xs text-[#E0E4D2]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#C2CAB0]">
                  Target Weight (kg)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={targetWeight}
                  onChange={(e) => setTargetWeight(e.target.value)}
                  className="w-full rounded-xl border border-[#424936]/70 bg-[#272C1F] px-3 py-2 font-mono text-xs text-[#E0E4D2]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#C2CAB0]">
                  Monthly Budget Cap (₹)
                </label>
                <input
                  type="number"
                  value={monthlyBudget}
                  onChange={(e) => setMonthlyBudget(e.target.value)}
                  className="w-full rounded-xl border border-[#424936]/70 bg-[#272C1F] px-3 py-2 font-mono text-xs text-[#E0E4D2]"
                />
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <label className="flex items-center justify-between rounded-xl bg-[#272C1F]/60 px-3.5 py-2.5 text-xs text-[#E0E4D2]">
                <span>Daily Execution Reminders</span>
                <input
                  type="checkbox"
                  checked={state.settings.dailyExecutionReminder}
                  onChange={(e) =>
                    updateState((prev) => ({
                      ...prev,
                      settings: {
                        ...prev.settings,
                        dailyExecutionReminder: e.target.checked,
                      },
                    }))
                  }
                  className="rounded border-[#424936] bg-[#191D12] text-[#A3E635]"
                />
              </label>
              <label className="flex items-center justify-between rounded-xl bg-[#272C1F]/60 px-3.5 py-2.5 text-xs text-[#E0E4D2]">
                <span>Weekly Review Digest (Sundays)</span>
                <input
                  type="checkbox"
                  checked={state.settings.weeklyDigestReminder}
                  onChange={(e) =>
                    updateState((prev) => ({
                      ...prev,
                      settings: {
                        ...prev.settings,
                        weeklyDigestReminder: e.target.checked,
                      },
                    }))
                  }
                  className="rounded border-[#424936] bg-[#191D12] text-[#A3E635]"
                />
              </label>
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#A3E635] px-5 py-2 text-xs font-bold text-[#213600] hover:bg-[#CCFF80]"
            >
              <Save size={14} /> Save Preferences
            </button>
          </form>
        </article>

        {/* Auth, Theme & Data Management */}
        <article className="glass-card flex flex-col justify-between gap-5 p-6 lg:col-span-6">
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-[#E0E4D2]">
              Authentication, Security & Cloud Sync
            </h2>

            <div className="glass-subcard flex items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="flex items-center gap-2 text-sm font-semibold text-[#E0E4D2]">
                  <Cloud size={16} className="text-[#CCFF80]" />
                  Supabase & Google Auth
                </p>
                <p className="mt-1 font-mono text-xs text-[#C2CAB0]">
                  {userEmail
                    ? `Signed in as ${userEmail}`
                    : supabaseReady
                      ? "Configured — ready to sign in with Google"
                      : "Local-first mode (set NEXT_PUBLIC_SUPABASE_URL & ANON_KEY)"}
                </p>
              </div>
              <Link
                href="/login"
                className="shrink-0 rounded-full bg-[#355102] px-3.5 py-1.5 text-xs font-semibold text-[#D8FE9E] hover:bg-[#A3E635] hover:text-[#213600]"
              >
                {userEmail ? "Account" : "Setup / Sign In"}
              </Link>
            </div>

            <div className="glass-subcard flex items-center justify-between p-4">
              <div>
                <p className="text-sm font-semibold text-[#E0E4D2]">
                  Visual Theme & Backdrop
                </p>
                <p className="mt-0.5 text-xs text-[#C2CAB0]">
                  Dark Editorial Olive · Preserved{" "}
                  <code className="font-mono">/images/background/hero-bg.webp</code>
                </p>
              </div>
              <span className="rounded-full bg-[#A3E635] px-3 py-1 text-xs font-bold text-[#213600]">
                Active
              </span>
            </div>

            <div className="glass-subcard flex items-center justify-between p-4">
              <div>
                <p className="flex items-center gap-2 text-sm font-semibold text-[#E0E4D2]">
                  <ShieldCheck size={16} className="text-[#CCFF80]" />
                  Row Level Security (RLS)
                </p>
                <p className="mt-0.5 text-xs text-[#C2CAB0]">
                  User-owned tables scoped by <code className="font-mono">auth.uid() = user_id</code> in{" "}
                  <code className="font-mono">supabase/schema.sql</code>.
                </p>
              </div>
              <span className="font-mono text-xs text-[#CCFF80]">Ready</span>
            </div>
          </div>

          <div className="space-y-3 border-t border-[#424936]/40 pt-4">
            <div>
              <p className="text-sm font-semibold text-[#E0E4D2]">
                Data Backup & Restore
              </p>
              <p className="text-xs text-[#C2CAB0]">
                {state.tasks.length} tasks · {state.projects.length} projects ·{" "}
                {state.workouts.length} workouts · {state.transactions.length}{" "}
                finance logs
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={exportJsonBackup}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#424936]/70 bg-[#32362A] px-4 py-2 text-xs font-semibold text-[#E0E4D2] hover:border-[#CCFF80]/50"
              >
                <Download size={14} /> Export JSON
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#424936]/70 bg-[#272C1F] px-4 py-2 text-xs font-semibold text-[#E0E4D2] hover:border-[#CCFF80]/50"
              >
                <Upload size={14} /> Import JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={handleImportFile}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => {
                  if (
                    window.confirm(
                      "Reset all local AKSHAT OS data back to clean starting baseline?"
                    )
                  ) {
                    resetAllData();
                    setSavedBanner("Reset to clean starting baseline.");
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#FFB4AB]/40 bg-[#93000A]/30 px-4 py-2 text-xs font-semibold text-[#FFDAD6] hover:bg-[#93000A]/50"
              >
                <RotateCcw size={14} /> Reset Baseline
              </button>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}
