"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  CheckSquare,
  Compass,
  Dumbbell,
  Flag,
  LayoutDashboard,
  LineChart,
  Sparkles,
  X,
} from "lucide-react";
import { navigationItems } from "@/app/lib/navigation";
import { useOsStore } from "@/app/lib/os-store";
import { ALL_SECTION_HREFS } from "@/app/lib/seed-data";
import type { AkshatOsState, Goal } from "@/app/types/os";

interface TourStepConfig {
  id: string;
  title: string;
  sectionLabel: string;
  href: string;
  whatItDoes: string;
  firstAction: string;
  icon: typeof LayoutDashboard;
}

const TOUR_STEPS: TourStepConfig[] = [
  {
    id: "overview",
    title: "Overview Command Center",
    sectionLabel: "Overview",
    href: "/",
    whatItDoes:
      "Shows live daily execution, active projects, study progress, fitness sessions, spending, and upcoming deadlines calculated strictly from your real entries.",
    firstAction:
      "Check Today's Priorities and click + Add Task anytime in the top bar.",
    icon: LayoutDashboard,
  },
  {
    id: "tasks",
    title: "Daily Tasks & Execution",
    sectionLabel: "Daily Tasks",
    href: "/tasks",
    whatItDoes:
      "Organize daily, weekly, and upcoming commitments with priorities, categories, due dates, and completion tracking.",
    firstAction:
      "Add 1–3 concrete tasks for today so your completion bar begins tracking.",
    icon: CheckSquare,
  },
  {
    id: "goals-projects",
    title: "Goals & Projects",
    sectionLabel: "Goals & Builds",
    href: "/goals",
    whatItDoes:
      "Turn long-term ambitions into milestone-tracked goals and link concrete projects, repositories, and deliverables directly to them.",
    firstAction:
      "Open Goals or Projects to create your first milestone roadmap.",
    icon: Flag,
  },
  {
    id: "growth",
    title: "Learning, GitHub & Prep Tracks",
    sectionLabel: "Growth",
    href: "/learning",
    whatItDoes:
      "Track skill hours, study sessions, real GitHub contribution activity via the GitHub API, academics, and optional prep tracks (SIH, GSoC, Polity).",
    firstAction: "Create a custom skill track or sync your GitHub username.",
    icon: BookOpen,
  },
  {
    id: "lifestyle",
    title: "Fitness, Finance & Habits",
    sectionLabel: "Lifestyle",
    href: "/fitness",
    whatItDoes:
      "Log workouts and weight trends, set a monthly spending cap to spot impulse leaks, and build daily habit streaks and sleep consistency.",
    firstAction:
      "Add your core daily habits, set a budget cap, or log your first session.",
    icon: Dumbbell,
  },
  {
    id: "review-settings",
    title: "Weekly Review & Settings",
    sectionLabel: "Insights & System",
    href: "/settings",
    whatItDoes:
      "Review real weekly performance across every module, export/import backups, toggle visible sidebar sections, or replay this guided tour anytime.",
    firstAction:
      "Visit Settings whenever you want to customize sections or sync to cloud.",
    icon: LineChart,
  },
];

let persistedTourStep = 0;

function SetupDialog({
  state,
  onUpdate,
}: {
  state: AkshatOsState;
  onUpdate: (updater: (prev: AkshatOsState) => AkshatOsState) => void;
}) {
  const optionalSections = navigationItems.filter(
    (item) => item.href !== "/" && item.href !== "/settings"
  );

  const [displayName, setDisplayName] = useState(state.settings.name || "");
  const [githubHandle, setGithubHandle] = useState(
    state.settings.githubUsername || ""
  );
  const [goalInputs, setGoalInputs] = useState<string[]>(["", ""]);
  const [selectedSections, setSelectedSections] = useState<string[]>(
    state.settings.enabledSections && state.settings.enabledSections.length > 0
      ? state.settings.enabledSections
      : [...ALL_SECTION_HREFS]
  );

  function finishSetup(skip: boolean) {
    const today = new Date().toISOString().slice(0, 10);
    const createdGoals: Goal[] = skip
      ? []
      : goalInputs
          .map((g) => g.trim())
          .filter(Boolean)
          .slice(0, 3)
          .map((title) => ({
            id: crypto.randomUUID(),
            title,
            pillar: "Career" as const,
            priority: "P0" as const,
            horizon: "Long-Term" as const,
            description: "",
            deadline: "",
            milestones: [
              {
                id: crypto.randomUUID(),
                title: "Define first actionable milestone",
                completed: false,
              },
            ],
            createdAt: `${today}T00:00:00.000Z`,
          }));

    persistedTourStep = 0;
    onUpdate((prev) => ({
      ...prev,
      goals: createdGoals.length > 0 ? [...createdGoals, ...prev.goals] : prev.goals,
      settings: {
        ...prev.settings,
        name: skip ? prev.settings.name : displayName.trim() || prev.settings.name,
        githubUsername: skip
          ? prev.settings.githubUsername
          : githubHandle.trim().replace(/^@/, ""),
        enabledSections: skip
          ? prev.settings.enabledSections ?? [...ALL_SECTION_HREFS]
          : Array.from(new Set(["/", ...selectedSections, "/settings"])),
        onboardingCompleted: true,
        tourCompleted: false,
      },
    }));
  }

  function toggleSection(href: string) {
    setSelectedSections((prev) =>
      prev.includes(href) ? prev.filter((h) => h !== href) : [...prev, href]
    );
  }

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        persistedTourStep = 0;
        onUpdate((prev) => ({
          ...prev,
          settings: {
            ...prev.settings,
            enabledSections:
              prev.settings.enabledSections ?? [...ALL_SECTION_HREFS],
            onboardingCompleted: true,
            tourCompleted: false,
          },
        }));
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onUpdate]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-setup-title"
      className="fixed inset-0 z-[90] flex items-center justify-center bg-[#090D1D]/75 p-4 backdrop-blur-md"
    >
      <div className="glass-card max-h-[90vh] w-full max-w-xl overflow-y-auto p-6 md:p-7">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[#DDD4FF]">
              <Sparkles size={13} /> Welcome Setup (Optional)
            </p>
            <h2
              id="onboarding-setup-title"
              className="mt-1 font-display text-2xl font-semibold text-[#DEE1F8]"
            >
              Personalize your workspace
            </h2>
            <p className="mt-1 text-xs leading-5 text-[#C2C5DB]">
              Answer what you like or skip anytime—your workspace starts completely
              clean and private to your account.
            </p>
          </div>
          <button
            type="button"
            onClick={() => finishSetup(true)}
            aria-label="Skip initial setup"
            className="rounded-full p-1.5 text-[#8C90A4] hover:bg-[#25293A] hover:text-[#DEE1F8]"
          >
            <X size={16} />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            finishSetup(false);
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="setup-name"
                className="mb-1 block text-xs font-semibold text-[#C2C5DB]"
              >
                Your Name
              </label>
              <input
                id="setup-name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="How should we greet you?"
                className="w-full rounded-xl border border-[#424658]/70 bg-[#25293A] px-3 py-2 text-xs text-[#DEE1F8] outline-none focus:border-[#C6B8FF]"
              />
            </div>
            <div>
              <label
                htmlFor="setup-github"
                className="mb-1 block text-xs font-semibold text-[#C2C5DB]"
              >
                GitHub Username (optional)
              </label>
              <input
                id="setup-github"
                value={githubHandle}
                onChange={(e) => setGithubHandle(e.target.value)}
                placeholder="e.g., octocat"
                className="w-full rounded-xl border border-[#424658]/70 bg-[#25293A] px-3 py-2 font-mono text-xs text-[#DEE1F8] outline-none focus:border-[#C6B8FF]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#C2C5DB]">
              Main Goals (optional)
            </label>
            <div className="space-y-2">
              {goalInputs.map((val, idx) => (
                <input
                  key={idx}
                  value={val}
                  onChange={(e) =>
                    setGoalInputs((prev) =>
                      prev.map((item, i) => (i === idx ? e.target.value : item))
                    )
                  }
                  placeholder={
                    idx === 0
                      ? "Goal 1 (e.g., Land software internship)"
                      : "Goal 2 (e.g., Ship 5 portfolio projects)"
                  }
                  className="w-full rounded-xl border border-[#424658]/70 bg-[#25293A] px-3 py-2 text-xs text-[#DEE1F8] outline-none focus:border-[#C6B8FF]"
                />
              ))}
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#C2C5DB]">
                Sections You Want
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedSections([...ALL_SECTION_HREFS])}
                  className="text-[11px] font-semibold text-[#DDD4FF] hover:underline"
                >
                  Select all
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedSections([
                      "/",
                      "/tasks",
                      "/goals",
                      "/projects",
                      "/learning",
                      "/habits",
                      "/weekly-review",
                      "/settings",
                    ])
                  }
                  className="text-[11px] text-[#C2C5DB] hover:underline"
                >
                  Essentials
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {optionalSections.map((sec) => {
                const active = selectedSections.includes(sec.href);
                return (
                  <button
                    key={sec.href}
                    type="button"
                    onClick={() => toggleSection(sec.href)}
                    aria-pressed={active}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${
                      active
                        ? "bg-[#C6B8FF] text-[#1D0E4D]"
                        : "border border-[#424658]/60 bg-[#25293A] text-[#C2C5DB] hover:text-[#DEE1F8]"
                    }`}
                  >
                    {active && <CheckCircle2 size={12} />}
                    {sec.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#424658]/40 pt-4">
            <button
              type="button"
              onClick={() => finishSetup(true)}
              className="rounded-full border border-[#424658]/70 bg-[#25293A] px-4 py-2 text-xs font-semibold text-[#C2C5DB] hover:text-[#DEE1F8]"
            >
              Skip Setup
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#C6B8FF] px-5 py-2 text-xs font-bold text-[#1D0E4D] hover:bg-[#DDD4FF]"
            >
              Save & Start Guided Tour <ArrowRight size={14} />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function GuidedTourDialog({
  onUpdate,
}: {
  onUpdate: (updater: (prev: AkshatOsState) => AkshatOsState) => void;
}) {
  const router = useRouter();
  const [tourIndex, setTourIndex] = useState<number>(persistedTourStep);

  function goToTourStep(nextIdx: number) {
    const clamped = Math.max(0, Math.min(TOUR_STEPS.length - 1, nextIdx));
    persistedTourStep = clamped;
    setTourIndex(clamped);
  }

  function completeOrSkipTour() {
    persistedTourStep = 0;
    onUpdate((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        onboardingCompleted: true,
        tourCompleted: true,
      },
    }));
  }

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        persistedTourStep = 0;
        onUpdate((prev) => ({
          ...prev,
          settings: {
            ...prev.settings,
            onboardingCompleted: true,
            tourCompleted: true,
          },
        }));
        return;
      }
      if (e.key === "ArrowRight") {
        if (tourIndex >= TOUR_STEPS.length - 1) {
          persistedTourStep = 0;
          onUpdate((prev) => ({
            ...prev,
            settings: {
              ...prev.settings,
              onboardingCompleted: true,
              tourCompleted: true,
            },
          }));
        } else {
          goToTourStep(tourIndex + 1);
        }
      } else if (e.key === "ArrowLeft" && tourIndex > 0) {
        goToTourStep(tourIndex - 1);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onUpdate, tourIndex]);

  const step = TOUR_STEPS[tourIndex] ?? TOUR_STEPS[0];
  const StepIcon = step.icon;
  const isFirst = tourIndex === 0;
  const isLast = tourIndex === TOUR_STEPS.length - 1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="guided-tour-title"
      className="fixed inset-0 z-[90] flex items-end justify-center bg-[#090D1D]/70 p-4 backdrop-blur-sm sm:items-center"
    >
      <div className="glass-card w-full max-w-lg p-6">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#C6B8FF]/20 text-[#DDD4FF] ring-1 ring-[#C6B8FF]/40">
              <StepIcon size={18} />
            </span>
            <div>
              <p className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[#8FCBFF]">
                <Compass size={12} /> Guided Tour · Step {tourIndex + 1} of{" "}
                {TOUR_STEPS.length}
              </p>
              <h2
                id="guided-tour-title"
                className="font-display text-2xl font-semibold text-[#DEE1F8]"
              >
                {step.title}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={completeOrSkipTour}
            aria-label="Skip guided tour"
            className="rounded-full p-1.5 text-[#8C90A4] hover:bg-[#25293A] hover:text-[#DEE1F8]"
          >
            <X size={16} />
          </button>
        </div>

        <div className="space-y-3">
          <p className="text-xs leading-6 text-[#DEE1F8]">{step.whatItDoes}</p>
          <div className="glass-subcard p-3.5">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#DDD4FF]">
              What to do first
            </p>
            <p className="mt-1 text-xs leading-5 text-[#C2C5DB]">
              {step.firstAction}
            </p>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5" aria-label="Tour progress">
            {TOUR_STEPS.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Jump to ${s.title}`}
                onClick={() => goToTourStep(idx)}
                className={`h-2 rounded-full transition-all ${
                  idx === tourIndex
                    ? "w-6 bg-[#C6B8FF]"
                    : "w-2 bg-[#424658] hover:bg-[#8C90A4]"
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => router.push(step.href)}
            className="text-xs font-semibold text-[#8FCBFF] hover:underline"
          >
            Preview {step.sectionLabel} →
          </button>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#424658]/40 pt-4">
          <button
            type="button"
            onClick={completeOrSkipTour}
            className="rounded-full px-3 py-1.5 text-xs font-semibold text-[#C2C5DB] hover:bg-[#25293A] hover:text-[#DEE1F8]"
          >
            Skip
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isFirst}
              onClick={() => goToTourStep(tourIndex - 1)}
              className="inline-flex items-center gap-1 rounded-full border border-[#424658]/70 bg-[#25293A] px-4 py-1.5 text-xs font-semibold text-[#DEE1F8] hover:bg-[#303445] disabled:opacity-40"
            >
              <ArrowLeft size={13} /> Back
            </button>
            <button
              type="button"
              onClick={() => {
                if (isLast) {
                  completeOrSkipTour();
                } else {
                  goToTourStep(tourIndex + 1);
                }
              }}
              className="inline-flex items-center gap-1 rounded-full bg-[#C6B8FF] px-5 py-1.5 text-xs font-bold text-[#1D0E4D] hover:bg-[#DDD4FF]"
            >
              {isLast ? "Finish Tour" : "Next"} <ArrowRight size={13} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function OnboardingAndTour() {
  const { state, isLoaded, updateState } = useOsStore();

  if (!isLoaded) return null;

  if (state.settings.onboardingCompleted === false) {
    return (
      <SetupDialog
        key={state.settings.email || "setup"}
        state={state}
        onUpdate={updateState}
      />
    );
  }

  if (state.settings.tourCompleted === false) {
    return <GuidedTourDialog onUpdate={updateState} />;
  }

  return null;
}
