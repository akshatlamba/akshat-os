"use client";

import { useState } from "react";
import { Clock, Flame, Layers, Sparkles } from "lucide-react";
import { formatShortDate } from "@/app/lib/date-utils";
import { computeUnitProgress, flattenExamTopics } from "@/app/lib/exam-utils";
import type { ExamWorkspace, StudySessionLog } from "@/app/types/os";
import { ProgressBar } from "../../ui/glass-primitives";

interface Props {
  exam: ExamWorkspace;
  todayIso: string;
  examLogs: StudySessionLog[];
  onChangeDailyTarget: (minutes: number) => void;
  onLogStudySession: (payload: {
    topicId?: string;
    minutes: number;
    notes: string;
  }) => void;
  onSelectUnit: (unitId: string) => void;
}

export default function ExamStudyPanel({
  exam,
  todayIso,
  examLogs,
  onChangeDailyTarget,
  onLogStudySession,
  onSelectUnit,
}: Props) {
  const [sessionTopicId, setSessionTopicId] = useState("");
  const [sessionMinutes, setSessionMinutes] = useState(45);
  const [sessionNotes, setSessionNotes] = useState("");

  const flatTopics = flattenExamTopics(exam);
  const todayMinutes = todayIso
    ? Math.round(
        examLogs
          .filter((l) => l.date === todayIso)
          .reduce((sum, l) => sum + l.hours * 60, 0)
      )
    : 0;
  const targetMinutes = exam.dailyTargetMinutes || 45;

  // Upcoming study priorities: targetDate ascending first, then In Progress, then Pending
  const priorities = flatTopics
    .filter((item) => item.topic.status !== "Completed")
    .sort((a, b) => {
      const aDate = a.topic.targetDate || "9999-12-31";
      const bDate = b.topic.targetDate || "9999-12-31";
      if (aDate !== bDate) return aDate.localeCompare(bDate);
      if (a.topic.status !== b.topic.status) {
        return a.topic.status === "In Progress" ? -1 : 1;
      }
      return 0;
    })
    .slice(0, 4);

  // Recently studied or revised topics derived strictly from actual activity
  const recentTopics = flatTopics
    .filter((item) => item.topic.lastStudiedAt || item.topic.lastRevisedAt)
    .sort((a, b) => {
      const aTime =
        a.topic.lastStudiedAt && a.topic.lastRevisedAt
          ? a.topic.lastStudiedAt > a.topic.lastRevisedAt
            ? a.topic.lastStudiedAt
            : a.topic.lastRevisedAt
          : a.topic.lastStudiedAt || a.topic.lastRevisedAt || "";
      const bTime =
        b.topic.lastStudiedAt && b.topic.lastRevisedAt
          ? b.topic.lastStudiedAt > b.topic.lastRevisedAt
            ? b.topic.lastStudiedAt
            : b.topic.lastRevisedAt
          : b.topic.lastStudiedAt || b.topic.lastRevisedAt || "";
      return bTime.localeCompare(aTime);
    })
    .slice(0, 5);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!sessionMinutes || sessionMinutes <= 0) return;
    onLogStudySession({
      topicId: sessionTopicId || undefined,
      minutes: sessionMinutes,
      notes: sessionNotes.trim(),
    });
    setSessionNotes("");
  }

  return (
    <aside className="space-y-5 lg:col-span-4">
      {/* Unit-wise Completion */}
      <section className="glass-card p-5">
        <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-[#111111]">
          <Layers size={16} />
          Unit-wise Completion
        </h2>
        {exam.units.length === 0 ? (
          <p className="text-xs text-[#7B7B7B]">No units added yet.</p>
        ) : (
          <ul className="max-h-56 space-y-2.5 overflow-y-auto pr-1">
            {[...exam.units]
              .sort((a, b) => a.order - b.order)
              .map((unit) => {
                const p = computeUnitProgress(unit);
                return (
                  <li key={unit.id}>
                    <button
                      type="button"
                      onClick={() => onSelectUnit(unit.id)}
                      className="w-full rounded-xl border border-[#D4D4CE]/45 bg-[#F5F5F2]/70 p-2.5 text-left transition hover:border-[#111111]/25"
                    >
                      <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                        <span className="truncate font-medium text-[#111111]">
                          {unit.title}
                        </span>
                        <span className="shrink-0 font-mono text-[11px] text-[#5F5F5F]">
                          {p.completed}/{p.total} ({p.pct}%)
                        </span>
                      </div>
                      <ProgressBar
                        percent={p.pct}
                        height="h-1.5"
                        tone={p.pct === 100 ? "primary" : "secondary"}
                      />
                    </button>
                  </li>
                );
              })}
          </ul>
        )}
      </section>

      {/* Upcoming Study Priorities */}
      <section className="glass-card p-5">
        <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-[#111111]">
          <Flame size={16} className="text-[#B45309]" />
          Upcoming Study Priorities
        </h2>
        {priorities.length === 0 ? (
          <p className="text-xs text-[#7B7B7B]">
            {flatTopics.length === 0
              ? "Add syllabus topics to surface study priorities."
              : "All syllabus topics are marked completed."}
          </p>
        ) : (
          <ul className="space-y-2">
            {priorities.map((entry) => (
              <li
                key={entry.topic.id}
                className="flex items-center justify-between gap-2 rounded-xl bg-[#F1F1EE]/65 px-3 py-2 text-xs"
              >
                <button
                  type="button"
                  onClick={() => {
                    onSelectUnit(entry.unitId);
                    setSessionTopicId(entry.topic.id);
                  }}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="truncate font-medium text-[#111111]">
                    {entry.topic.title}
                  </p>
                  <p className="truncate font-mono text-[10px] text-[#7B7B7B]">
                    {entry.unitTitle}
                    {entry.topic.targetDate
                      ? ` · Target ${formatShortDate(entry.topic.targetDate)}`
                      : ""}
                  </p>
                </button>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
                    entry.topic.status === "In Progress"
                      ? "bg-[#FEF3C7] text-[#92400E]"
                      : "bg-[#E5E5E0] text-[#5F5F5F]"
                  }`}
                >
                  {entry.topic.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Study Session & Target (Reused & Upgraded from Polity) */}
      <section className="glass-card space-y-4 p-5">
        <h2 className="flex items-center gap-2 text-base font-semibold text-[#111111]">
          <Clock size={16} />
          Study Session & Target
        </h2>

        <div className="glass-subcard p-3">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="text-[#5F5F5F]">Daily Target (minutes)</span>
            <input
              type="number"
              min={5}
              max={720}
              value={targetMinutes}
              onChange={(e) =>
                onChangeDailyTarget(Math.max(5, Number(e.target.value) || 45))
              }
              className="w-16 rounded-lg border border-[#D4D4CE]/60 bg-[#F5F5F2] px-2 py-1 text-right font-mono text-xs text-[#111111]"
            />
          </div>
          <ProgressBar
            percent={Math.min(100, Math.round((todayMinutes / targetMinutes) * 100))}
          />
          <p className="mt-1.5 font-mono text-[11px] text-[#7B7B7B]">
            Today: {todayMinutes}m / {targetMinutes}m
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-2.5">
          <select
            value={sessionTopicId}
            onChange={(e) => setSessionTopicId(e.target.value)}
            className="rounded-xl border border-[#D4D4CE]/60 bg-[#F1F1EE] px-3 py-2 text-xs text-[#111111]"
          >
            <option value="">General {exam.name} Study</option>
            {flatTopics.map((item) => (
              <option key={item.topic.id} value={item.topic.id}>
                {item.unitTitle}: {item.topic.title}
              </option>
            ))}
          </select>
          <input
            type="number"
            min={5}
            max={480}
            value={sessionMinutes}
            onChange={(e) => setSessionMinutes(Number(e.target.value))}
            placeholder="Minutes studied"
            className="rounded-xl border border-[#D4D4CE]/60 bg-[#F1F1EE] px-3 py-2 font-mono text-xs text-[#111111]"
          />
          <input
            value={sessionNotes}
            onChange={(e) => setSessionNotes(e.target.value)}
            placeholder="Concepts covered, mock score, or pages..."
            className="rounded-xl border border-[#D4D4CE]/60 bg-[#F1F1EE] px-3 py-2 text-xs text-[#111111]"
          />
          <button
            type="submit"
            className="rounded-full bg-[#111111] px-4 py-2 text-xs font-bold text-[#FFFFFF] hover:bg-[#2A2A2A]"
          >
            Log Study Session
          </button>
        </form>

        <div className="border-t border-[#D4D4CE]/40 pt-3">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#5F5F5F]">
            Recent Sessions & Studied Topics
          </h3>
          {examLogs.length === 0 && recentTopics.length === 0 ? (
            <p className="text-xs text-[#7B7B7B]">
              No sessions or revisions logged yet.
            </p>
          ) : (
            <div className="space-y-3">
              {examLogs.length > 0 && (
                <ul className="space-y-1.5">
                  {examLogs.slice(0, 5).map((s) => (
                    <li
                      key={s.id}
                      className="flex items-center justify-between gap-2 rounded-lg bg-[#F1F1EE]/50 px-3 py-2 text-xs"
                    >
                      <span className="truncate text-[#111111]">{s.title}</span>
                      <span className="shrink-0 font-mono text-[#111111]">
                        {Math.round(s.hours * 60)}m · {formatShortDate(s.date)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {recentTopics.length > 0 && (
                <div className="space-y-1">
                  <p className="flex items-center gap-1 text-[11px] font-medium text-[#5F5F5F]">
                    <Sparkles size={11} /> Recently Touched Topics
                  </p>
                  <ul className="space-y-1">
                    {recentTopics.map((entry) => (
                      <li
                        key={entry.topic.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-[#D4D4CE]/45 px-2.5 py-1.5 text-[11px]"
                      >
                        <span className="truncate text-[#111111]">
                          {entry.topic.title}
                        </span>
                        <span className="shrink-0 font-mono text-[#7B7B7B]">
                          Rev {entry.topic.revisionCount}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </aside>
  );
}
