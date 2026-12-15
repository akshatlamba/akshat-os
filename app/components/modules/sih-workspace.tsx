"use client";

import { useState, useSyncExternalStore } from "react";
import { CheckCircle2, Circle, Clock, Plus, Trash2, Trophy } from "lucide-react";
import { useOsStore } from "@/app/lib/os-store";
import { formatShortDate, toIsoDate } from "@/app/lib/date-utils";
import type { SihPrepItem } from "@/app/types/os";
import {
  EmptyState,
  ModalDialog,
  PageHero,
  ProgressBar,
  StatTile,
} from "../ui/glass-primitives";

const SIH_CATEGORIES: SihPrepItem["category"][] = [
  "Problem Statement",
  "Research",
  "Architecture",
  "Prototype",
  "Pitch Deck",
];

export default function SihWorkspace() {
  const { state, updateState } = useOsStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] =
    useState<SihPrepItem["category"]>("Problem Statement");
  const [deadline, setDeadline] = useState("");
  const [notes, setNotes] = useState("");
  const [studyTitle, setStudyTitle] = useState("");
  const [studyHours, setStudyHours] = useState("1.5");

  const todayIso = useSyncExternalStore(
    () => () => {},
    () => toIsoDate(new Date()),
    () => ""
  );

  const doneCount = state.sihItems.filter((i) => i.completed).length;
  const pct = state.sihItems.length
    ? Math.round((doneCount / state.sihItems.length) * 100)
    : 0;

  const sihLogs = state.studyLogs.filter((l) => l.domain === "sih");
  const sihHours = sihLogs.reduce((sum, l) => sum + l.hours, 0);

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    const item: SihPrepItem = {
      id: crypto.randomUUID(),
      title: title.trim(),
      category,
      deadline,
      notes: notes.trim(),
      completed: false,
    };
    updateState((prev) => ({
      ...prev,
      sihItems: [item, ...prev.sihItems],
    }));
    setTitle("");
    setDeadline("");
    setNotes("");
    setModalOpen(false);
  }

  function toggleItem(id: string) {
    updateState((prev) => ({
      ...prev,
      sihItems: prev.sihItems.map((i) =>
        i.id === id ? { ...i, completed: !i.completed } : i
      ),
    }));
  }

  function deleteItem(id: string) {
    updateState((prev) => ({
      ...prev,
      sihItems: prev.sihItems.filter((i) => i.id !== id),
    }));
  }

  function logSihSession(e: React.FormEvent) {
    e.preventDefault();
    const hrs = Number(studyHours);
    if (!hrs || hrs <= 0) return;
    updateState((prev) => ({
      ...prev,
      studyLogs: [
        {
          id: crypto.randomUUID(),
          domain: "sih",
          title: studyTitle.trim() || "SIH prototype & problem statement work",
          hours: hrs,
          date: todayIso,
        },
        ...prev.studyLogs,
      ],
    }));
    setStudyTitle("");
  }

  return (
    <div className="animate-enter pb-10">
      <PageHero
        title="SIH Preparation"
        description="Smart India Hackathon execution: problem statement breakdown, system architecture, prototype milestones, and pitch readiness."
        actions={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#C6B8FF] px-5 py-2 text-xs font-bold text-[#1D0E4D] hover:bg-[#DDD4FF]"
          >
            <Plus size={15} />
            Add SIH Deliverable
          </button>
        }
      />

      <section className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile label="Deliverables" value={state.sihItems.length} />
        <StatTile label="Completed" value={doneCount} tone="primary" />
        <StatTile label="Readiness" value={`${pct}%`} tone="secondary" />
        <StatTile label="Prep Hours Logged" value={`${sihHours}h`} tone="tertiary" />
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="glass-card p-6 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[#DEE1F8]">
              SIH Execution Checklist
            </h2>
            <span className="font-mono text-xs text-[#DDD4FF]">{pct}%</span>
          </div>
          <div className="mb-4">
            <ProgressBar percent={pct} />
          </div>

          {state.sihItems.length === 0 ? (
            <EmptyState
              icon={<Trophy size={28} />}
              title="No SIH deliverables added yet"
              description="Add problem statement shortlists, architecture diagrams, MVP builds, and PPT pitch milestones."
              action={
                <button
                  type="button"
                  onClick={() => setModalOpen(true)}
                  className="rounded-full bg-[#C6B8FF] px-4 py-2 text-xs font-bold text-[#1D0E4D]"
                >
                  + Add Deliverable
                </button>
              }
            />
          ) : (
            <ul className="space-y-2.5">
              {state.sihItems.map((item) => (
                <li
                  key={item.id}
                  className="glass-subcard flex items-start justify-between gap-3 p-4"
                >
                  <button
                    type="button"
                    onClick={() => toggleItem(item.id)}
                    className="flex min-w-0 flex-1 items-start gap-3 text-left"
                  >
                    {item.completed ? (
                      <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-[#DDD4FF]" />
                    ) : (
                      <Circle size={18} className="mt-0.5 shrink-0 text-[#8C90A4]" />
                    )}
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-medium ${
                          item.completed
                            ? "text-[#8C90A4] line-through"
                            : "text-[#DEE1F8]"
                        }`}
                      >
                        {item.title}
                      </p>
                      {item.notes && (
                        <p className="mt-1 text-xs text-[#C2C5DB]">{item.notes}</p>
                      )}
                      <div className="mt-2 flex flex-wrap gap-2">
                        <span className="rounded-full bg-[#4A360A] px-2.5 py-0.5 text-[10px] font-semibold text-[#FFDEA7]">
                          {item.category}
                        </span>
                        {item.deadline && (
                          <span className="font-mono text-[11px] text-[#C2C5DB]">
                            Due {formatShortDate(item.deadline)}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteItem(item.id)}
                    aria-label="Delete deliverable"
                    className="text-[#8C90A4] hover:text-[#FFB4AB]"
                  >
                    <Trash2 size={15} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="glass-card flex flex-col gap-4 p-6 lg:col-span-5">
          <div className="flex items-center gap-2">
            <Clock size={17} className="text-[#DDD4FF]" />
            <h2 className="text-lg font-semibold text-[#DEE1F8]">
              Log SIH Build / Research Session
            </h2>
          </div>

          <form onSubmit={logSihSession} className="flex flex-col gap-2.5">
            <input
              value={studyTitle}
              onChange={(e) => setStudyTitle(e.target.value)}
              placeholder="e.g., Drafted hardware/software architecture & API spec"
              className="rounded-xl border border-[#424658]/60 bg-[#25293A] px-3.5 py-2 text-xs text-[#DEE1F8]"
            />
            <div className="flex gap-2">
              <input
                type="number"
                step="0.5"
                min="0.25"
                value={studyHours}
                onChange={(e) => setStudyHours(e.target.value)}
                className="w-24 rounded-xl border border-[#424658]/60 bg-[#25293A] px-3 py-2 font-mono text-xs text-[#DEE1F8]"
              />
              <button
                type="submit"
                className="flex-1 rounded-xl bg-[#C6B8FF] px-4 py-2 text-xs font-bold text-[#1D0E4D]"
              >
                Log SIH Hours
              </button>
            </div>
          </form>

          <div className="border-t border-[#424658]/40 pt-4">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#C2C5DB]">
              Recent SIH Sessions
            </h3>
            {sihLogs.length === 0 ? (
              <p className="text-xs text-[#8C90A4]">No sessions logged yet.</p>
            ) : (
              <ul className="space-y-2">
                {sihLogs.slice(0, 6).map((l) => (
                  <li
                    key={l.id}
                    className="glass-subcard flex items-center justify-between px-3 py-2 text-xs"
                  >
                    <span className="truncate text-[#DEE1F8]">{l.title}</span>
                    <span className="shrink-0 font-mono text-[#DDD4FF]">
                      {l.hours}h · {formatShortDate(l.date)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      <ModalDialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add SIH Deliverable"
      >
        <form onSubmit={handleCreate} className="flex flex-col gap-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#C2C5DB]">
              Title
            </label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Shortlist top 3 SIH software problem statements"
              className="w-full rounded-xl border border-[#424658]/70 bg-[#25293A] px-3.5 py-2 text-sm text-[#DEE1F8]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#C2C5DB]">
                Stage
              </label>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as SihPrepItem["category"])
                }
                className="w-full rounded-xl border border-[#424658]/70 bg-[#25293A] px-3 py-2 text-xs text-[#DEE1F8]"
              >
                {SIH_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#C2C5DB]">
                Deadline
              </label>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full rounded-xl border border-[#424658]/70 bg-[#25293A] px-3 py-2 font-mono text-xs text-[#DEE1F8]"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#C2C5DB]">
              Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-[#424658]/70 bg-[#25293A] px-3.5 py-2 text-xs text-[#DEE1F8]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-full bg-[#25293A] px-4 py-2 text-xs text-[#DEE1F8]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#C6B8FF] px-5 py-2 text-xs font-bold text-[#1D0E4D]"
            >
              Save
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
