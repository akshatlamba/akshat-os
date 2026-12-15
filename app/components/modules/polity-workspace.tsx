"use client";

import { useState, useSyncExternalStore } from "react";
import {
  CheckCircle2,
  Circle,
  Clock,
  Landmark,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { useOsStore } from "@/app/lib/os-store";
import { formatShortDate, toIsoDate } from "@/app/lib/date-utils";
import type { PolityTopic } from "@/app/types/os";
import {
  EmptyState,
  ModalDialog,
  PageHero,
  ProgressBar,
  StatTile,
} from "../ui/glass-primitives";

export default function PolityWorkspace() {
  const { state, updateState } = useOsStore();
  const [filterStatus, setFilterStatus] = useState<
    PolityTopic["status"] | "All"
  >("All");
  const [modalOpen, setModalOpen] = useState(false);

  const [title, setTitle] = useState("");
  const [moduleName, setModuleName] = useState("Constitutional Framework");
  const [targetDate, setTargetDate] = useState("");
  const [notes, setNotes] = useState("");

  const [sessionTopicId, setSessionTopicId] = useState("");
  const [sessionMinutes, setSessionMinutes] = useState(45);
  const [sessionNotes, setSessionNotes] = useState("");

  const todayIso = useSyncExternalStore(
    () => () => {},
    () => toIsoDate(new Date()),
    () => ""
  );

  const completedCount = state.polityTopics.filter(
    (t) => t.status === "Completed"
  ).length;
  const pendingCount = state.polityTopics.filter(
    (t) => t.status !== "Completed"
  ).length;
  const pct = state.polityTopics.length
    ? Math.round((completedCount / state.polityTopics.length) * 100)
    : 0;

  const polityLogs = state.studyLogs.filter((l) => l.domain === "polity");
  const todayMinutes = todayIso
    ? Math.round(
        polityLogs
          .filter((l) => l.date === todayIso)
          .reduce((sum, l) => sum + l.hours * 60, 0)
      )
    : 0;
  const targetMinutes = state.settings.polityDailyTargetMinutes || 45;

  const visibleTopics = state.polityTopics.filter(
    (t) => filterStatus === "All" || t.status === filterStatus
  );

  function addTopic(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    const item: PolityTopic = {
      id: crypto.randomUUID(),
      title: title.trim(),
      module: moduleName.trim() || "General Polity",
      status: "Pending",
      revisionCount: 0,
      targetDate,
      notes: notes.trim(),
    };
    updateState((prev) => ({
      ...prev,
      polityTopics: [...prev.polityTopics, item],
    }));
    setTitle("");
    setTargetDate("");
    setNotes("");
    setModalOpen(false);
  }

  function cycleStatus(topic: PolityTopic) {
    const nextStatus: PolityTopic["status"] =
      topic.status === "Pending"
        ? "In Progress"
        : topic.status === "In Progress"
          ? "Completed"
          : "Pending";
    updateState((prev) => ({
      ...prev,
      polityTopics: prev.polityTopics.map((t) =>
        t.id === topic.id ? { ...t, status: nextStatus } : t
      ),
    }));
  }

  function markRevised(id: string) {
    updateState((prev) => ({
      ...prev,
      polityTopics: prev.polityTopics.map((t) =>
        t.id === id
          ? {
              ...t,
              revisionCount: t.revisionCount + 1,
              lastRevisedAt: todayIso,
            }
          : t
      ),
    }));
  }

  function updateNotes(id: string, val: string) {
    updateState((prev) => ({
      ...prev,
      polityTopics: prev.polityTopics.map((t) =>
        t.id === id ? { ...t, notes: val } : t
      ),
    }));
  }

  function deleteTopic(id: string) {
    updateState((prev) => ({
      ...prev,
      polityTopics: prev.polityTopics.filter((t) => t.id !== id),
    }));
  }

  function logStudySession(e: React.FormEvent) {
    e.preventDefault();
    if (!sessionMinutes || sessionMinutes <= 0) return;
    const topicObj = state.polityTopics.find((t) => t.id === sessionTopicId);
    updateState((prev) => ({
      ...prev,
      studyLogs: [
        {
          id: crypto.randomUUID(),
          domain: "polity",
          topicId: sessionTopicId || undefined,
          title: topicObj ? topicObj.title : "Polity study & revision",
          hours: Number((sessionMinutes / 60).toFixed(2)),
          date: todayIso,
          notes: sessionNotes.trim(),
        },
        ...prev.studyLogs,
      ],
    }));
    setSessionNotes("");
  }

  return (
    <div className="animate-enter pb-10">
      <PageHero
        title="Polity Preparation"
        description="Structured syllabus coverage, daily study targets, revision tracking, and notes."
        actions={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#C6B8FF] px-5 py-2 text-xs font-bold text-[#1D0E4D] hover:bg-[#DDD4FF]"
          >
            <Plus size={15} />
            Add Topic
          </button>
        }
      />

      <section className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile label="Completed Topics" value={completedCount} tone="primary" />
        <StatTile label="Pending Topics" value={pendingCount} tone="tertiary" />
        <StatTile label="Syllabus Progress" value={`${pct}%`} tone="secondary" />
        <StatTile
          label="Today's Study Target"
          value={`${todayMinutes}m / ${targetMinutes}m`}
          sublabel={`${polityLogs.length} sessions total`}
        />
      </section>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        <section className="glass-card p-6 lg:col-span-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-[#DEE1F8]">
              Topics & Revision Tracker
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {(["All", "Pending", "In Progress", "Completed"] as const).map(
                (st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setFilterStatus(st)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      filterStatus === st
                        ? "bg-[#DEE1F8] text-[#0F1322]"
                        : "border border-[#424658]/50 bg-[#25293A] text-[#C2C5DB]"
                    }`}
                  >
                    {st}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="mb-5">
            <ProgressBar percent={pct} />
          </div>

          {visibleTopics.length === 0 ? (
            <EmptyState
              icon={<Landmark size={26} />}
              title="No topics in this filter yet"
              description="Add a syllabus topic to track revisions, study time, and notes."
              action={
                <button
                  type="button"
                  onClick={() => setModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#C6B8FF] px-4 py-2 text-xs font-bold text-[#1D0E4D]"
                >
                  <Plus size={14} /> Add Topic
                </button>
              }
            />
          ) : (
            <ul className="space-y-3">
              {visibleTopics.map((topic) => (
              <li key={topic.id} className="glass-subcard space-y-2.5 p-4">
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => cycleStatus(topic)}
                    className="flex min-w-0 flex-1 items-start gap-3 text-left"
                  >
                    {topic.status === "Completed" ? (
                      <CheckCircle2
                        size={18}
                        className="mt-0.5 shrink-0 text-[#DDD4FF]"
                      />
                    ) : (
                      <Circle
                        size={18}
                        className={`mt-0.5 shrink-0 ${
                          topic.status === "In Progress"
                            ? "text-[#E6C58D]"
                            : "text-[#8C90A4]"
                        }`}
                      />
                    )}
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-medium ${
                          topic.status === "Completed"
                            ? "text-[#8C90A4] line-through"
                            : "text-[#DEE1F8]"
                        }`}
                      >
                        {topic.title}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[11px] text-[#8C90A4]">
                        <span className="text-[#8FCBFF]">{topic.module}</span>
                        <span>· {topic.status}</span>
                        <span>· Revisions: {topic.revisionCount}</span>
                        {topic.lastRevisedAt && (
                          <span>
                            (Last: {formatShortDate(topic.lastRevisedAt)})
                          </span>
                        )}
                      </div>
                    </div>
                  </button>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => markRevised(topic.id)}
                      title="Log a revision pass"
                      className="inline-flex items-center gap-1 rounded-full bg-[#003D5E]/70 px-2.5 py-1 font-mono text-[10px] font-semibold text-[#CCE5FF] hover:bg-[#003D5E]"
                    >
                      <RotateCcw size={11} /> +1 Rev
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteTopic(topic.id)}
                      aria-label="Delete topic"
                      className="rounded-full p-1 text-[#8C90A4] hover:text-[#FFB4AB]"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <textarea
                  rows={2}
                  value={topic.notes}
                  onChange={(e) => updateNotes(topic.id, e.target.value)}
                  placeholder="Articles, schedules, landmark cases, or quick revision notes..."
                  className="w-full rounded-xl border border-[#424658]/45 bg-[#171B2B]/70 px-3 py-1.5 text-xs text-[#DEE1F8] outline-none focus:border-[#DDD4FF]"
                />
              </li>
            ))}
            </ul>
          )}
        </section>

        <section className="glass-card space-y-4 p-6 lg:col-span-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-semibold text-[#DEE1F8]">
              <Clock size={16} className="text-[#DDD4FF]" />
              Study Session & Target
            </h2>
          </div>

          <div className="glass-subcard p-3">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="text-[#C2C5DB]">Daily Target (minutes)</span>
              <input
                type="number"
                min={10}
                max={360}
                value={targetMinutes}
                onChange={(e) =>
                  updateState((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      polityDailyTargetMinutes: Number(e.target.value) || 45,
                    },
                  }))
                }
                className="w-16 rounded-lg border border-[#424658]/60 bg-[#171B2B] px-2 py-1 text-right font-mono text-xs text-[#DDD4FF]"
              />
            </div>
            <ProgressBar
              percent={Math.min(
                100,
                Math.round((todayMinutes / targetMinutes) * 100)
              )}
            />
          </div>

          <form onSubmit={logStudySession} className="flex flex-col gap-2.5">
            <select
              value={sessionTopicId}
              onChange={(e) => setSessionTopicId(e.target.value)}
              className="rounded-xl border border-[#424658]/60 bg-[#25293A] px-3 py-2 text-xs text-[#DEE1F8]"
            >
              <option value="">General Polity Study</option>
              {state.polityTopics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={5}
              max={300}
              value={sessionMinutes}
              onChange={(e) => setSessionMinutes(Number(e.target.value))}
              placeholder="Minutes studied"
              className="rounded-xl border border-[#424658]/60 bg-[#25293A] px-3 py-2 font-mono text-xs text-[#DEE1F8]"
            />
            <input
              value={sessionNotes}
              onChange={(e) => setSessionNotes(e.target.value)}
              placeholder="Key summary or pages covered..."
              className="rounded-xl border border-[#424658]/60 bg-[#25293A] px-3 py-2 text-xs text-[#DEE1F8]"
            />
            <button
              type="submit"
              className="rounded-full bg-[#C6B8FF] px-4 py-2 text-xs font-bold text-[#1D0E4D] hover:bg-[#DDD4FF]"
            >
              Log Study Session
            </button>
          </form>

          <div className="border-t border-[#424658]/40 pt-3">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#C2C5DB]">
              Recent Sessions
            </h3>
            {polityLogs.length === 0 ? (
              <p className="text-xs text-[#8C90A4]">No sessions logged yet.</p>
            ) : (
              <ul className="space-y-1.5">
                {polityLogs.slice(0, 6).map((s) => (
                  <li
                    key={s.id}
                    className="flex items-center justify-between rounded-lg bg-[#25293A]/45 px-3 py-2 text-xs"
                  >
                    <span className="truncate text-[#DEE1F8]">{s.title}</span>
                    <span className="shrink-0 font-mono text-[#DDD4FF]">
                      {Math.round(s.hours * 60)}m · {formatShortDate(s.date)}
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
        title="Add Polity Topic"
      >
        <form onSubmit={addTopic} className="flex flex-col gap-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#C2C5DB]">
              Topic Title
            </label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Centre-State Relations & Federalism"
              className="w-full rounded-xl border border-[#424658]/70 bg-[#25293A] px-3.5 py-2 text-sm text-[#DEE1F8]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#C2C5DB]">
                Module
              </label>
              <input
                value={moduleName}
                onChange={(e) => setModuleName(e.target.value)}
                className="w-full rounded-xl border border-[#424658]/70 bg-[#25293A] px-3 py-2 text-xs text-[#DEE1F8]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#C2C5DB]">
                Target Date
              </label>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full rounded-xl border border-[#424658]/70 bg-[#25293A] px-3 py-2 font-mono text-xs text-[#DEE1F8]"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#C2C5DB]">
              Initial Notes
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
              Save Topic
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
