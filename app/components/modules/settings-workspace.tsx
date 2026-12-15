"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Cloud,
  Compass,
  Download,
  LogOut,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Upload,
} from "lucide-react";
import { signOutFromAkshatOs, useOsStore } from "@/app/lib/os-store";
import { isSectionEnabled, navigationItems } from "@/app/lib/navigation";
import { ALL_SECTION_HREFS } from "@/app/lib/seed-data";
import { MAX_OS_STATE_BYTES, validateAndSanitizeOsState } from "@/app/lib/security";
import { isSupabaseConfigured } from "@/app/lib/supabase/config";
import { createSupabaseBrowserClient } from "@/app/lib/supabase/client";
import { PageHero } from "../ui/glass-primitives";

export default function SettingsWorkspace({
  userEmail: initialUserEmail,
}: {
  userEmail?: string | null;
}) {
  const router = useRouter();
  const { state, updateState, resetAllData, replaceAllData } = useOsStore();
  const [userEmail, setUserEmail] = useState<string | null>(
    initialUserEmail ?? null
  );
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOutFromAkshatOs();
      router.push("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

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
        name: name.trim() || prev.settings.name || "Member",
        email: email.trim(),
        subtitle: subtitle.trim() || "Personal Command Center",
        githubUsername: githubUsername.trim(),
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
    setSavedBanner("Settings saved to your account.");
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
    if (file.size > MAX_OS_STATE_BYTES) {
      setSavedBanner("Backup file exceeds the 2 MB limit.");
      e.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as unknown;
        const validated = validateAndSanitizeOsState(parsed);
        if (!validated.ok) {
          setSavedBanner(validated.error);
          return;
        }
        replaceAllData(validated.state);
        setSavedBanner("Backup restored and sanitized successfully.");
      } catch {
        setSavedBanner("Could not parse JSON backup file.");
      }
    };
    reader.readAsText(file);
  }

  const configurableSections = navigationItems.filter(
    (item) => item.href !== "/" && item.href !== "/settings"
  );

  function toggleSectionVisibility(href: string) {
    updateState((prev) => {
      const current =
        prev.settings.enabledSections && prev.settings.enabledSections.length > 0
          ? prev.settings.enabledSections
          : [...ALL_SECTION_HREFS];
      const exists = current.includes(href);
      const next = exists
        ? current.filter((h) => h !== href)
        : [...current, href];
      return {
        ...prev,
        settings: {
          ...prev.settings,
          enabledSections: Array.from(new Set(["/", ...next, "/settings"])),
        },
      };
    });
  }

  return (
    <div className="animate-enter pb-10">
      <PageHero
        title="Settings"
        description="Profile preferences, GitHub handle, Supabase authentication & database sync status, and data export/restore."
      />

      {savedBanner && (
        <div className="mb-5 rounded-2xl border border-[#111111]/40 bg-[#E8EFF7]/50 px-5 py-3 text-xs font-semibold text-[#1E3A5F]">
          {savedBanner}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Profile & Targets */}
        <article className="glass-card p-6 lg:col-span-6">
          <div className="mb-5 flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#111111]/50 bg-[#E8EFF7] font-display text-2xl font-bold text-[#1E3A5F]">
              {(state.settings.name || "M").charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 className="font-display text-2xl font-medium text-[#111111]">
                {state.settings.name || "Command Center Member"}
              </h2>
              <p className="text-xs text-[#5F5F5F]">
                {state.settings.subtitle}
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#5F5F5F]">
                  Display Name
                </label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-[#D4D4CE]/70 bg-[#F1F1EE] px-3 py-2 text-xs text-[#111111]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#5F5F5F]">
                  GitHub Username
                </label>
                <input
                  value={githubUsername}
                  onChange={(e) => setGithubUsername(e.target.value)}
                  className="w-full rounded-xl border border-[#D4D4CE]/70 bg-[#F1F1EE] px-3 py-2 font-mono text-xs text-[#111111]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5F5F5F]">
                Subtitle / Degree Track
              </label>
              <input
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                className="w-full rounded-xl border border-[#D4D4CE]/70 bg-[#F1F1EE] px-3 py-2 text-xs text-[#111111]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5F5F5F]">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@gmail.com"
                className="w-full rounded-xl border border-[#D4D4CE]/70 bg-[#F1F1EE] px-3 py-2 font-mono text-xs text-[#111111]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#5F5F5F]">
                  Target Weight (kg)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={targetWeight}
                  onChange={(e) => setTargetWeight(e.target.value)}
                  className="w-full rounded-xl border border-[#D4D4CE]/70 bg-[#F1F1EE] px-3 py-2 font-mono text-xs text-[#111111]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#5F5F5F]">
                  Monthly Budget Cap (₹)
                </label>
                <input
                  type="number"
                  value={monthlyBudget}
                  onChange={(e) => setMonthlyBudget(e.target.value)}
                  className="w-full rounded-xl border border-[#D4D4CE]/70 bg-[#F1F1EE] px-3 py-2 font-mono text-xs text-[#111111]"
                />
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <label className="flex items-center justify-between rounded-xl bg-[#F1F1EE]/60 px-3.5 py-2.5 text-xs text-[#111111]">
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
                  className="rounded border-[#D4D4CE] bg-[#F5F5F2] text-[#111111]"
                />
              </label>
              <label className="flex items-center justify-between rounded-xl bg-[#F1F1EE]/60 px-3.5 py-2.5 text-xs text-[#111111]">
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
                  className="rounded border-[#D4D4CE] bg-[#F5F5F2] text-[#111111]"
                />
              </label>
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#111111] px-5 py-2 text-xs font-bold text-[#FFFFFF] hover:bg-[#2A2A2A]"
            >
              <Save size={14} /> Save Preferences
            </button>
          </form>
        </article>

        {/* Auth, Theme & Data Management */}
        <article className="glass-card flex flex-col justify-between gap-5 p-6 lg:col-span-6">
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-[#111111]">
              Authentication, Security & Cloud Sync
            </h2>

            <div className="glass-subcard flex items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="flex items-center gap-2 text-sm font-semibold text-[#111111]">
                  <Cloud size={16} className="text-[#111111]" />
                  Supabase Email Auth
                </p>
                <p className="mt-1 font-mono text-xs text-[#5F5F5F]">
                  {userEmail
                    ? `Signed in as ${userEmail}`
                    : supabaseReady
                      ? "Configured — sign in with email & password"
                      : "Authentication required — set NEXT_PUBLIC_SUPABASE_URL & ANON_KEY"}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Link
                  href="/login"
                  className="rounded-full bg-[#E8EFF7] px-3.5 py-1.5 text-xs font-semibold text-[#1E3A5F] hover:bg-[#111111] hover:text-white"
                >
                  {userEmail ? "Account" : "Setup / Sign In"}
                </Link>
                {userEmail && (
                  <button
                    type="button"
                    disabled={signingOut}
                    onClick={handleSignOut}
                    className="inline-flex items-center gap-1 rounded-full border border-[#DC2626]/40 bg-[#FEE2E2]/30 px-3 py-1.5 text-xs font-semibold text-[#991B1B] hover:bg-[#FEE2E2]/50 disabled:opacity-60"
                  >
                    <LogOut size={12} />
                    {signingOut ? "..." : "Sign Out"}
                  </button>
                )}
              </div>
            </div>

            <div className="glass-subcard flex items-center justify-between p-4">
              <div>
                <p className="text-sm font-semibold text-[#111111]">
                  Visual Theme & Backdrop
                </p>
                <p className="mt-0.5 text-xs text-[#5F5F5F]">
                  Monochrome Editorial ·{" "}
                  <code className="font-mono">/images/background/hero-bg.jpeg</code>
                </p>
              </div>
              <span className="rounded-full bg-[#111111] px-3 py-1 text-xs font-bold text-[#FFFFFF]">
                Active
              </span>
            </div>

            <div className="glass-subcard flex items-center justify-between p-4">
              <div>
                <p className="flex items-center gap-2 text-sm font-semibold text-[#111111]">
                  <ShieldCheck size={16} className="text-[#111111]" />
                  Row Level Security (RLS)
                </p>
                <p className="mt-0.5 text-xs text-[#5F5F5F]">
                  User-owned tables scoped by <code className="font-mono">auth.uid() = user_id</code> in{" "}
                  <code className="font-mono">supabase/schema.sql</code>.
                </p>
              </div>
              <span className="font-mono text-xs text-[#111111]">Ready</span>
            </div>

            <div className="glass-subcard flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p className="text-sm font-semibold text-[#111111]">
                  Onboarding & Guided Tour
                </p>
                <p className="mt-0.5 text-xs text-[#5F5F5F]">
                  Replay the walkthrough or re-open initial setup anytime.
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    updateState((prev) => ({
                      ...prev,
                      settings: {
                        ...prev.settings,
                        onboardingCompleted: true,
                        tourCompleted: false,
                      },
                    }))
                  }
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#111111] px-3.5 py-1.5 text-xs font-bold text-[#FFFFFF] hover:bg-[#2A2A2A]"
                >
                  <Compass size={13} /> Replay Tour
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateState((prev) => ({
                      ...prev,
                      settings: {
                        ...prev.settings,
                        onboardingCompleted: false,
                      },
                    }))
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#D4D4CE]/70 bg-[#F1F1EE] px-3.5 py-1.5 text-xs font-semibold text-[#111111] hover:border-[#111111]/50"
                >
                  <Sparkles size={13} /> Setup
                </button>
              </div>
            </div>

            <div className="glass-subcard space-y-2.5 p-4">
              <div>
                <p className="text-sm font-semibold text-[#111111]">
                  Workspace Sections
                </p>
                <p className="mt-0.5 text-xs text-[#5F5F5F]">
                  Choose which optional sections appear in your sidebar.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {configurableSections.map((sec) => {
                  const enabled = isSectionEnabled(
                    state.settings.enabledSections,
                    sec.href
                  );
                  return (
                    <button
                      key={sec.href}
                      type="button"
                      onClick={() => toggleSectionVisibility(sec.href)}
                      aria-pressed={enabled}
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                        enabled
                          ? "bg-[#E8EFF7] text-[#1E3A5F] ring-1 ring-[#3B76B8]/40"
                          : "border border-[#D4D4CE]/60 bg-[#F5F5F2]/70 text-[#7B7B7B] hover:text-[#111111]"
                      }`}
                    >
                      {sec.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="space-y-3 border-t border-[#D4D4CE]/40 pt-4">
            <div>
              <p className="text-sm font-semibold text-[#111111]">
                Data Backup & Restore
              </p>
              <p className="text-xs text-[#5F5F5F]">
                {state.tasks.length} tasks · {state.projects.length} projects ·{" "}
                {state.workouts.length} workouts · {state.transactions.length}{" "}
                finance logs
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={exportJsonBackup}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#D4D4CE]/70 bg-[#E5E5E0] px-4 py-2 text-xs font-semibold text-[#111111] hover:border-[#111111]/50"
              >
                <Download size={14} /> Export JSON
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#D4D4CE]/70 bg-[#F1F1EE] px-4 py-2 text-xs font-semibold text-[#111111] hover:border-[#111111]/50"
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
                className="inline-flex items-center gap-1.5 rounded-full border border-[#DC2626]/40 bg-[#FEE2E2]/30 px-4 py-2 text-xs font-semibold text-[#991B1B] hover:bg-[#FEE2E2]/50"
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
