"use client";

import { useState, useSyncExternalStore } from "react";
import { GraduationCap, Plus, Trash2 } from "lucide-react";
import { useOsStore } from "@/app/lib/os-store";
import { daysUntil, formatShortDate, toIsoDate } from "@/app/lib/date-utils";
import type {
  AcademicAssignment,
  AcademicExam,
  AcademicSubject,
} from "@/app/types/os";
import {
  EmptyState,
  ModalDialog,
  PageHero,
  ProgressBar,
  StatTile,
} from "../ui/glass-primitives";

export default function AcademicsWorkspace() {
  const { state, updateState } = useOsStore();
  const [subjectModal, setSubjectModal] = useState(false);
  const [assignModal, setAssignModal] = useState(false);
  const [examModal, setExamModal] = useState(false);

  // Subject form
  const [code, setCode] = useState("");
  const [subName, setSubName] = useState("");
  const [credits, setCredits] = useState(4);

  // Assignment form
  const [asTitle, setAsTitle] = useState("");
  const [asSub, setAsSub] = useState("");
  const [asDue, setAsDue] = useState("");

  // Exam form
  const [exSub, setExSub] = useState("");
  const [exDate, setExDate] = useState("");
  const [exTime, setExTime] = useState("09:30 AM");

  const todayIso = useSyncExternalStore(
    () => () => {},
    () => toIsoDate(new Date()),
    () => ""
  );

  const totalAttended = state.subjects.reduce((s, x) => s + x.attendedClasses, 0);
  const totalClasses = state.subjects.reduce((s, x) => s + x.totalClasses, 0);
  const overallAttendance = totalClasses
    ? ((totalAttended / totalClasses) * 100).toFixed(1)
    : "0.0";

  const nextExam = [...state.exams]
    .filter((e) => !todayIso || e.date >= todayIso)
    .sort((a, b) => a.date.localeCompare(b.date))[0];
  const nextExamDays =
    nextExam && todayIso ? daysUntil(nextExam.date, todayIso) : null;

  function addSubject(e: React.FormEvent) {
    e.preventDefault();
    if (!subName.trim()) return;
    const subject: AcademicSubject = {
      id: crypto.randomUUID(),
      code: code.trim() || "CS",
      name: subName.trim(),
      credits: Number(credits) || 3,
      attendedClasses: 0,
      totalClasses: 0,
      internalMarks: 0,
      internalMax: 30,
      prepPercent: 0,
    };
    updateState((prev) => ({ ...prev, subjects: [...prev.subjects, subject] }));
    setCode("");
    setSubName("");
    setSubjectModal(false);
  }

  function markClass(id: string, attended: boolean) {
    updateState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) =>
        s.id === id
          ? {
              ...s,
              attendedClasses: s.attendedClasses + (attended ? 1 : 0),
              totalClasses: s.totalClasses + 1,
            }
          : s
      ),
    }));
  }

  function addAssignment(e: React.FormEvent) {
    e.preventDefault();
    if (!asTitle.trim()) return;
    const item: AcademicAssignment = {
      id: crypto.randomUUID(),
      title: asTitle.trim(),
      subjectName: asSub.trim() || "General",
      dueDate: asDue,
      status: "Pending",
    };
    updateState((prev) => ({
      ...prev,
      assignments: [item, ...prev.assignments],
    }));
    setAsTitle("");
    setAsSub("");
    setAsDue("");
    setAssignModal(false);
  }

  function cycleAssignmentStatus(item: AcademicAssignment) {
    const next: AcademicAssignment["status"] =
      item.status === "Pending"
        ? "In Progress"
        : item.status === "In Progress"
          ? "Submitted"
          : "Pending";
    updateState((prev) => ({
      ...prev,
      assignments: prev.assignments.map((a) =>
        a.id === item.id ? { ...a, status: next } : a
      ),
    }));
  }

  function addExam(e: React.FormEvent) {
    e.preventDefault();
    if (!exSub.trim() || !exDate) return;
    const item: AcademicExam = {
      id: crypto.randomUUID(),
      subjectName: exSub.trim(),
      date: exDate,
      time: exTime.trim() || "09:30 AM",
    };
    updateState((prev) => ({ ...prev, exams: [...prev.exams, item] }));
    setExSub("");
    setExDate("");
    setExamModal(false);
  }

  return (
    <div className="animate-enter pb-10">
      <PageHero
        title="Academics"
        description="B.Tech CSE attendance (75% safety threshold), internal marks, assignments, and exam countdowns."
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSubjectModal(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#C6B8FF] px-4 py-2 text-xs font-bold text-[#1D0E4D]"
            >
              <Plus size={14} /> Add Subject
            </button>
            <button
              type="button"
              onClick={() => setAssignModal(true)}
              className="rounded-full border border-[#424658]/60 bg-[#25293A] px-4 py-2 text-xs font-semibold text-[#DEE1F8]"
            >
              + Assignment
            </button>
            <button
              type="button"
              onClick={() => setExamModal(true)}
              className="rounded-full border border-[#424658]/60 bg-[#25293A] px-4 py-2 text-xs font-semibold text-[#DEE1F8]"
            >
              + Exam
            </button>
          </div>
        }
      />

      <section className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile
          label="Overall Attendance"
          value={`${overallAttendance}%`}
          sublabel="Min required: 75%"
          tone={Number(overallAttendance) >= 75 || totalClasses === 0 ? "primary" : "error"}
        />
        <StatTile label="Subjects Tracked" value={state.subjects.length} />
        <StatTile
          label="Open Assignments"
          value={state.assignments.filter((a) => a.status !== "Submitted").length}
          tone="tertiary"
        />
        <StatTile
          label="Next Exam"
          value={nextExamDays !== null ? `${nextExamDays}d` : "--"}
          sublabel={nextExam ? nextExam.subjectName : "None scheduled"}
          tone="secondary"
        />
      </section>

      {/* Subjects */}
      <section className="mb-6">
        <h2 className="mb-3 font-display text-2xl font-medium text-[#DEE1F8]">
          Subject Attendance & Prep
        </h2>
        {state.subjects.length === 0 ? (
          <EmptyState
            icon={<GraduationCap size={28} />}
            title="No semester subjects added yet"
            description="Add your current B.Tech courses to log class attendance and internal preparation."
            action={
              <button
                type="button"
                onClick={() => setSubjectModal(true)}
                className="rounded-full bg-[#C6B8FF] px-4 py-2 text-xs font-bold text-[#1D0E4D]"
              >
                + Add Subject
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {state.subjects.map((sub) => {
              const pct = sub.totalClasses
                ? Math.round((sub.attendedClasses / sub.totalClasses) * 100)
                : 0;
              return (
                <article key={sub.id} className="glass-card space-y-3 p-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-base font-semibold text-[#DEE1F8]">
                        {sub.name}
                      </h3>
                      <p className="font-mono text-xs text-[#8C90A4]">
                        {sub.code} · {sub.credits} Credits
                      </p>
                    </div>
                    <span className="font-display text-2xl text-[#DDD4FF] tabular-nums">
                      {pct}%
                    </span>
                  </div>

                  <div>
                    <div className="mb-1 flex justify-between text-xs text-[#C2C5DB]">
                      <span>
                        Attendance ({sub.attendedClasses}/{sub.totalClasses})
                      </span>
                      <span
                        className={
                          sub.totalClasses === 0
                            ? "text-[#8C90A4]"
                            : pct >= 75
                              ? "text-[#DDD4FF]"
                              : "text-[#FFB4AB]"
                        }
                      >
                        {sub.totalClasses === 0
                          ? "Not logged"
                          : pct >= 75
                            ? "Safe"
                            : "Watch"}
                      </span>
                    </div>
                    <ProgressBar
                      percent={pct}
                      tone={pct >= 75 || sub.totalClasses === 0 ? "primary" : "error"}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-[#424658]/35 pt-3">
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => markClass(sub.id, true)}
                        className="rounded-full bg-[#003D5E] px-3 py-1 text-[11px] font-semibold text-[#CCE5FF]"
                      >
                        + Attended
                      </button>
                      <button
                        type="button"
                        onClick={() => markClass(sub.id, false)}
                        className="rounded-full bg-[#303445] px-3 py-1 text-[11px] text-[#C2C5DB]"
                      >
                        + Missed
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateState((prev) => ({
                          ...prev,
                          subjects: prev.subjects.filter((s) => s.id !== sub.id),
                        }))
                      }
                      aria-label="Delete subject"
                      className="text-[#8C90A4] hover:text-[#FFB4AB]"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Assignments + Exams */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <article className="glass-card p-6 lg:col-span-7">
          <h2 className="mb-4 text-lg font-semibold text-[#DEE1F8]">
            Assignment Tracker
          </h2>
          {state.assignments.length === 0 ? (
            <p className="text-xs text-[#8C90A4]">No assignments logged.</p>
          ) : (
            <ul className="space-y-2">
              {state.assignments.map((a) => (
                <li
                  key={a.id}
                  className="glass-subcard flex items-center justify-between gap-3 p-3"
                >
                  <div>
                    <p className="text-sm text-[#DEE1F8]">{a.title}</p>
                    <p className="font-mono text-xs text-[#8C90A4]">
                      {a.subjectName}
                      {a.dueDate ? ` · Due ${formatShortDate(a.dueDate)}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => cycleAssignmentStatus(a)}
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        a.status === "Submitted"
                          ? "bg-[#003D5E] text-[#CCE5FF]"
                          : a.status === "In Progress"
                            ? "bg-[#4A360A] text-[#FFDEA7]"
                            : "bg-[#303445] text-[#C2C5DB]"
                      }`}
                    >
                      {a.status}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateState((prev) => ({
                          ...prev,
                          assignments: prev.assignments.filter((x) => x.id !== a.id),
                        }))
                      }
                      aria-label="Delete assignment"
                      className="text-[#8C90A4] hover:text-[#FFB4AB]"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </article>

        <article className="glass-card p-6 lg:col-span-5">
          <h2 className="mb-4 text-lg font-semibold text-[#DEE1F8]">
            Upcoming Examinations
          </h2>
          {state.exams.length === 0 ? (
            <p className="text-xs text-[#8C90A4]">No exams scheduled.</p>
          ) : (
            <ul className="space-y-2">
              {state.exams.map((ex) => {
                const left = todayIso ? daysUntil(ex.date, todayIso) : null;
                return (
                  <li
                    key={ex.id}
                    className="glass-subcard flex items-center justify-between gap-3 p-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#DEE1F8]">
                        {ex.subjectName}
                      </p>
                      <p className="font-mono text-xs text-[#8C90A4]">
                        {formatShortDate(ex.date)} · {ex.time}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-[#C6B8FF] px-2.5 py-0.5 font-mono text-xs font-bold text-[#1D0E4D]">
                        {left !== null ? `${left}d` : "--"}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateState((prev) => ({
                            ...prev,
                            exams: prev.exams.filter((x) => x.id !== ex.id),
                          }))
                        }
                        aria-label="Delete exam"
                        className="text-[#8C90A4] hover:text-[#FFB4AB]"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </article>
      </div>

      <ModalDialog
        open={subjectModal}
        onClose={() => setSubjectModal(false)}
        title="Add Subject"
      >
        <form onSubmit={addSubject} className="flex flex-col gap-3">
          <input
            required
            value={subName}
            onChange={(e) => setSubName(e.target.value)}
            placeholder="Subject name (e.g., Operating Systems)"
            className="rounded-xl border border-[#424658]/70 bg-[#25293A] px-3.5 py-2 text-sm text-[#DEE1F8]"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Code (e.g., CS301)"
              className="rounded-xl border border-[#424658]/70 bg-[#25293A] px-3 py-2 font-mono text-xs text-[#DEE1F8]"
            />
            <input
              type="number"
              min={1}
              max={6}
              value={credits}
              onChange={(e) => setCredits(Number(e.target.value))}
              className="rounded-xl border border-[#424658]/70 bg-[#25293A] px-3 py-2 font-mono text-xs text-[#DEE1F8]"
            />
          </div>
          <button
            type="submit"
            className="rounded-full bg-[#C6B8FF] px-5 py-2 text-xs font-bold text-[#1D0E4D]"
          >
            Save Subject
          </button>
        </form>
      </ModalDialog>

      <ModalDialog
        open={assignModal}
        onClose={() => setAssignModal(false)}
        title="Add Assignment"
      >
        <form onSubmit={addAssignment} className="flex flex-col gap-3">
          <input
            required
            value={asTitle}
            onChange={(e) => setAsTitle(e.target.value)}
            placeholder="Assignment title"
            className="rounded-xl border border-[#424658]/70 bg-[#25293A] px-3.5 py-2 text-sm text-[#DEE1F8]"
          />
          <input
            value={asSub}
            onChange={(e) => setAsSub(e.target.value)}
            placeholder="Subject"
            className="rounded-xl border border-[#424658]/70 bg-[#25293A] px-3.5 py-2 text-xs text-[#DEE1F8]"
          />
          <input
            type="date"
            value={asDue}
            onChange={(e) => setAsDue(e.target.value)}
            className="rounded-xl border border-[#424658]/70 bg-[#25293A] px-3.5 py-2 font-mono text-xs text-[#DEE1F8]"
          />
          <button
            type="submit"
            className="rounded-full bg-[#C6B8FF] px-5 py-2 text-xs font-bold text-[#1D0E4D]"
          >
            Save Assignment
          </button>
        </form>
      </ModalDialog>

      <ModalDialog
        open={examModal}
        onClose={() => setExamModal(false)}
        title="Add Examination"
      >
        <form onSubmit={addExam} className="flex flex-col gap-3">
          <input
            required
            value={exSub}
            onChange={(e) => setExSub(e.target.value)}
            placeholder="Subject name"
            className="rounded-xl border border-[#424658]/70 bg-[#25293A] px-3.5 py-2 text-sm text-[#DEE1F8]"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              required
              type="date"
              value={exDate}
              onChange={(e) => setExDate(e.target.value)}
              className="rounded-xl border border-[#424658]/70 bg-[#25293A] px-3 py-2 font-mono text-xs text-[#DEE1F8]"
            />
            <input
              value={exTime}
              onChange={(e) => setExTime(e.target.value)}
              placeholder="09:30 AM"
              className="rounded-xl border border-[#424658]/70 bg-[#25293A] px-3 py-2 font-mono text-xs text-[#DEE1F8]"
            />
          </div>
          <button
            type="submit"
            className="rounded-full bg-[#C6B8FF] px-5 py-2 text-xs font-bold text-[#1D0E4D]"
          >
            Save Exam
          </button>
        </form>
      </ModalDialog>
    </div>
  );
}
