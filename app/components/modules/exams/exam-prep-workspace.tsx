"use client";

import { useState, useSyncExternalStore } from "react";
import {
  Archive,
  ArchiveRestore,
  BookOpenCheck,
  Calendar,
  ChevronsDownUp,
  ChevronsUpDown,
  FileUp,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { useOsStore } from "@/app/lib/os-store";
import { daysUntil, formatShortDate, toIsoDate } from "@/app/lib/date-utils";
import {
  addChapterToUnit,
  appendTopicToUnit,
  computeExamProgress,
  deleteTopicInUnits,
  flattenExamTopics,
  nextTopicStatus,
  reorderOrderedItems,
  updateTopicInUnits,
} from "@/app/lib/exam-utils";
import type {
  ExamTopic,
  ExamTopicStatus,
  ExamUnit,
  ExamWorkspace,
} from "@/app/types/os";
import {
  EmptyState,
  ModalDialog,
  PageHero,
  ProgressBar,
  StatTile,
} from "../../ui/glass-primitives";
import ExamStudyPanel from "./exam-study-panel";
import ExamUnitAccordion from "./exam-unit-accordion";
import SyllabusBuilderModal, {
  type BuilderStartMode,
} from "./syllabus-builder-modal";

export default function ExamPrepWorkspace() {
  const { state, updateState } = useOsStore();

  const todayIso = useSyncExternalStore(
    () => () => {},
    () => toIsoDate(new Date()),
    () => ""
  );

  const activeExams = state.examWorkspaces.filter((e) => !e.archived);
  const archivedExams = state.examWorkspaces.filter((e) => e.archived);

  const [selectedExamId, setSelectedExamId] = useState<string>("");
  const currentExam =
    state.examWorkspaces.find((e) => e.id === selectedExamId) ??
    activeExams[0] ??
    archivedExams[0] ??
    null;

  // Filters & unit expansion state
  const [filterStatus, setFilterStatus] = useState<ExamTopicStatus | "All">(
    "All"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedUnitIds, setExpandedUnitIds] = useState<
    Record<string, boolean>
  >({});
  const [showArchived, setShowArchived] = useState(false);

  // Builder Modal state (remounted via key when mode/opening changes)
  const [builderOpen, setBuilderOpen] = useState(false);
  const [builderMode, setBuilderMode] = useState<BuilderStartMode>("pdf");
  const [builderInstance, setBuilderInstance] = useState(0);

  // Quick modals for active exam management
  const [editExamModal, setEditExamModal] = useState(false);
  const [editName, setEditName] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editExamDate, setEditExamDate] = useState("");
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  // Add Unit / Chapter / Topic modals
  const [addUnitModal, setAddUnitModal] = useState(false);
  const [newUnitTitle, setNewUnitTitle] = useState("");
  const [newUnitPaper, setNewUnitPaper] = useState("");

  const [addChapterUnitId, setAddChapterUnitId] = useState<string | null>(null);
  const [newChapterTitle, setNewChapterTitle] = useState("");

  const [addTopicTarget, setAddTopicTarget] = useState<{
    unitId: string;
    chapterId?: string;
  } | null>(null);
  const [newTopicTitle, setNewTopicTitle] = useState("");
  const [newTopicDate, setNewTopicDate] = useState("");
  const [newTopicNotes, setNewTopicNotes] = useState("");

  function openBuilder(mode: BuilderStartMode) {
    setBuilderMode(mode);
    setBuilderInstance((k) => k + 1);
    setBuilderOpen(true);
  }

  function mutateExam(
    examId: string,
    updater: (exam: ExamWorkspace) => ExamWorkspace
  ) {
    const now = new Date().toISOString();
    updateState((prev) => ({
      ...prev,
      examWorkspaces: prev.examWorkspaces.map((ex) =>
        ex.id === examId ? { ...updater(ex), updatedAt: now } : ex
      ),
    }));
  }

  function handleCreateExam(exam: ExamWorkspace) {
    updateState((prev) => ({
      ...prev,
      examWorkspaces: [exam, ...prev.examWorkspaces],
    }));
    setSelectedExamId(exam.id);
    // Automatically expand the first 2 units for immediate clarity
    const initialExpanded: Record<string, boolean> = {};
    exam.units.slice(0, 2).forEach((u) => {
      initialExpanded[u.id] = true;
    });
    setExpandedUnitIds((prev) => ({ ...prev, ...initialExpanded }));
    setBuilderOpen(false);
  }

  function openEditCurrentExam() {
    if (!currentExam) return;
    setEditName(currentExam.name);
    setEditCategory(currentExam.category ?? "");
    setEditExamDate(currentExam.examDate ?? "");
    setEditExamModal(true);
  }

  function handleSaveExamMeta(e: React.FormEvent) {
    e.preventDefault();
    if (!currentExam || !editName.trim()) return;
    mutateExam(currentExam.id, (ex) => ({
      ...ex,
      name: editName.trim(),
      category: editCategory.trim() || undefined,
      examDate: editExamDate || undefined,
    }));
    setEditExamModal(false);
  }

  function handleToggleArchive(exam: ExamWorkspace) {
    mutateExam(exam.id, (ex) => ({ ...ex, archived: !ex.archived }));
    if (!exam.archived && currentExam?.id === exam.id) {
      const nextActive = activeExams.find((a) => a.id !== exam.id);
      if (nextActive) setSelectedExamId(nextActive.id);
    }
  }

  function handleDeleteCurrentExam() {
    if (!currentExam) return;
    const removedId = currentExam.id;
    updateState((prev) => ({
      ...prev,
      examWorkspaces: prev.examWorkspaces.filter((ex) => ex.id !== removedId),
    }));
    setSelectedExamId("");
    setDeleteConfirmOpen(false);
  }

  function handleAddUnit(e: React.FormEvent) {
    e.preventDefault();
    if (!currentExam || !newUnitTitle.trim()) return;
    const unit: ExamUnit = {
      id: crypto.randomUUID(),
      title: newUnitTitle.trim(),
      subjectPaper: newUnitPaper.trim() || undefined,
      order: currentExam.units.length,
      topics: [],
    };
    mutateExam(currentExam.id, (ex) => ({
      ...ex,
      units: [...ex.units, unit],
    }));
    setExpandedUnitIds((prev) => ({ ...prev, [unit.id]: true }));
    setNewUnitTitle("");
    setNewUnitPaper("");
    setAddUnitModal(false);
  }

  function handleAddChapter(e: React.FormEvent) {
    e.preventDefault();
    if (!currentExam || !addChapterUnitId || !newChapterTitle.trim()) return;
    mutateExam(currentExam.id, (ex) => ({
      ...ex,
      units: addChapterToUnit(ex.units, addChapterUnitId, newChapterTitle),
    }));
    setExpandedUnitIds((prev) => ({ ...prev, [addChapterUnitId]: true }));
    setNewChapterTitle("");
    setAddChapterUnitId(null);
  }

  function handleAddTopic(e: React.FormEvent) {
    e.preventDefault();
    if (!currentExam || !addTopicTarget || !newTopicTitle.trim()) return;
    const topic: ExamTopic = {
      id: crypto.randomUUID(),
      title: newTopicTitle.trim(),
      status: "Pending",
      revisionCount: 0,
      targetDate: newTopicDate || undefined,
      notes: newTopicNotes.trim(),
      order: 0,
    };
    mutateExam(currentExam.id, (ex) => ({
      ...ex,
      units: appendTopicToUnit(
        ex.units,
        addTopicTarget.unitId,
        topic,
        addTopicTarget.chapterId
      ),
    }));
    setExpandedUnitIds((prev) => ({ ...prev, [addTopicTarget.unitId]: true }));
    setNewTopicTitle("");
    setNewTopicDate("");
    setNewTopicNotes("");
    setAddTopicTarget(null);
  }

  function isUnitExpanded(unitId: string, idx: number): boolean {
    if (filterStatus !== "All" || searchQuery.trim()) return true;
    if (unitId in expandedUnitIds) return expandedUnitIds[unitId];
    return idx === 0;
  }

  function setAllUnitsExpanded(expand: boolean) {
    if (!currentExam) return;
    const next: Record<string, boolean> = {};
    for (const u of currentExam.units) {
      next[u.id] = expand;
    }
    setExpandedUnitIds(next);
  }

  // Metrics strictly derived from real data for the active exam
  const examProgress = currentExam
    ? computeExamProgress(currentExam)
    : { total: 0, completed: 0, inProgress: 0, pending: 0, pct: 0 };

  const remainingCount = examProgress.pending + examProgress.inProgress;

  const examLogs = currentExam
    ? state.studyLogs.filter(
        (l) =>
          (l.domain === "exams" || l.domain === "polity") &&
          (!l.examId || l.examId === currentExam.id)
      )
    : [];

  const todayMinutes =
    currentExam && todayIso
      ? Math.round(
          examLogs
            .filter((l) => l.date === todayIso)
            .reduce((sum, l) => sum + l.hours * 60, 0)
        )
      : 0;

  const examDaysLeft =
    currentExam?.examDate && todayIso
      ? daysUntil(currentExam.examDate, todayIso)
      : null;

  return (
    <div className="animate-enter pb-10">
      <PageHero
        title={currentExam ? currentExam.name : "Exam Preparation"}
        eyebrow={
          currentExam?.category
            ? `Exam Workspace · ${currentExam.category}`
            : "Universal Syllabus & Revision Command"
        }
        description={
          currentExam
            ? `${examProgress.completed} of ${examProgress.total} topics completed across ${currentExam.units.length} unit${currentExam.units.length === 1 ? "" : "s"}.${
                currentExam.examDate
                  ? ` Exam Date: ${formatShortDate(currentExam.examDate)}${
                      examDaysLeft !== null
                        ? ` (${examDaysLeft === 0 ? "Today" : examDaysLeft > 0 ? `${examDaysLeft} days left` : `${Math.abs(examDaysLeft)} days ago`})`
                        : ""
                    }.`
                  : ""
              }`
            : "Upload a syllabus PDF or structure any examination manually into expandable units, revision logs, and daily study targets."
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openBuilder("pdf")}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#111111] px-4 py-2 text-xs font-bold text-[#FFFFFF] hover:bg-[#2A2A2A]"
            >
              <FileUp size={14} /> Upload Syllabus PDF
            </button>
            <button
              type="button"
              onClick={() => openBuilder("paste")}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D4D4CE]/70 bg-[#FFFFFF]/80 px-4 py-2 text-xs font-semibold text-[#111111] hover:bg-[#F1F1EE]"
            >
              <Plus size={14} /> New Manual Exam
            </button>
          </div>
        }
      />

      {/* Multi-Examination Switcher Bar */}
      {state.examWorkspaces.length > 0 && (
        <section className="mb-6 glass-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {activeExams.map((ex) => {
                const prog = computeExamProgress(ex);
                const left =
                  ex.examDate && todayIso
                    ? daysUntil(ex.examDate, todayIso)
                    : null;
                const active = currentExam?.id === ex.id;
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => setSelectedExamId(ex.id)}
                    className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "bg-[#111111] text-white"
                        : "border border-[#D4D4CE]/70 bg-[#F5F5F2] text-[#111111] hover:bg-[#EFEFE9]"
                    }`}
                  >
                    <span>{ex.name}</span>
                    <span
                      className={`font-mono text-[11px] ${
                        active ? "text-white/80" : "text-[#5F5F5F]"
                      }`}
                    >
                      {prog.pct}%
                      {left !== null && left >= 0 ? ` · ${left}d` : ""}
                    </span>
                  </button>
                );
              })}

              {archivedExams.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowArchived((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-full border border-[#D4D4CE]/70 bg-[#F1F1EE] px-3 py-1.5 text-xs text-[#5F5F5F] hover:text-[#111111]"
                >
                  <Archive size={12} /> Archived ({archivedExams.length})
                </button>
              )}
            </div>

            {currentExam && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={openEditCurrentExam}
                  className="inline-flex items-center gap-1 rounded-full border border-[#D4D4CE]/70 bg-[#F5F5F2] px-3 py-1.5 text-xs font-medium text-[#111111] hover:bg-[#EFEFE9]"
                >
                  <Pencil size={12} /> Edit Exam
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleArchive(currentExam)}
                  className="inline-flex items-center gap-1 rounded-full border border-[#D4D4CE]/70 bg-[#F5F5F2] px-3 py-1.5 text-xs font-medium text-[#5F5F5F] hover:text-[#111111]"
                >
                  {currentExam.archived ? (
                    <>
                      <ArchiveRestore size={12} /> Restore
                    </>
                  ) : (
                    <>
                      <Archive size={12} /> Archive
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteConfirmOpen(true)}
                  aria-label="Delete examination workspace"
                  className="rounded-full border border-[#D4D4CE]/70 bg-[#F5F5F2] p-1.5 text-[#7B7B7B] hover:text-[#DC2626]"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            )}
          </div>

          {showArchived && archivedExams.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#D4D4CE]/45 pt-3">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#7B7B7B]">
                Archived:
              </span>
              {archivedExams.map((ex) => {
                const active = currentExam?.id === ex.id;
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => setSelectedExamId(ex.id)}
                    className={`rounded-full px-3 py-1 text-xs font-medium ${
                      active
                        ? "bg-[#111111] text-white"
                        : "border border-[#D4D4CE]/70 bg-[#F1F1EE] text-[#5F5F5F]"
                    }`}
                  >
                    {ex.name}
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* First-Time / Empty State */}
      {!currentExam ? (
        <section className="glass-card p-8">
          <EmptyState
            icon={<BookOpenCheck size={28} />}
            title="Create your first Exam Preparation workspace"
            description="Prepare for any examination—University end-semester exams, GATE, UPSC, SSC, CAT, JEE, or custom subjects. Upload a syllabus PDF or organize it manually."
            action={
              <div className="flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => openBuilder("pdf")}
                  className="inline-flex items-center gap-2 rounded-full bg-[#111111] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#2A2A2A]"
                >
                  <FileUp size={15} /> Option A: Upload Syllabus PDF
                </button>
                <button
                  type="button"
                  onClick={() => openBuilder("paste")}
                  className="inline-flex items-center gap-2 rounded-full border border-[#D4D4CE]/80 bg-[#FFFFFF] px-5 py-2.5 text-xs font-semibold text-[#111111] hover:bg-[#F1F1EE]"
                >
                  <Plus size={15} /> Option B: Enter Syllabus Manually
                </button>
              </div>
            }
          />
        </section>
      ) : (
        <>
          {/* KPI Strip */}
          <section className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatTile
              label="Overall Progress"
              value={`${examProgress.pct}%`}
              sublabel={`${examProgress.completed}/${examProgress.total} topics covered`}
              tone="secondary"
            />
            <StatTile
              label="Completed Topics"
              value={examProgress.completed}
              sublabel={`${examProgress.inProgress} in progress`}
              tone="primary"
            />
            <StatTile
              label="Remaining Topics"
              value={remainingCount}
              sublabel={`${examProgress.pending} pending`}
              tone="tertiary"
            />
            <StatTile
              label="Today's Study Target"
              value={`${todayMinutes}m / ${currentExam.dailyTargetMinutes}m`}
              sublabel={
                currentExam.examDate
                  ? `${formatShortDate(currentExam.examDate)}${
                      examDaysLeft !== null && examDaysLeft >= 0
                        ? ` · ${examDaysLeft}d left`
                        : ""
                    }`
                  : `${examLogs.length} sessions total`
              }
              icon={currentExam.examDate ? <Calendar size={15} /> : undefined}
            />
          </section>

          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
            {/* Expandable Syllabus Interface */}
            <section className="glass-card p-6 lg:col-span-8">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-semibold text-[#111111]">
                  Structured Syllabus & Revision
                </h2>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(["All", "Pending", "In Progress", "Completed"] as const).map(
                    (st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setFilterStatus(st)}
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          filterStatus === st
                            ? "bg-[#111111] text-white"
                            : "border border-[#D4D4CE]/50 bg-[#F1F1EE] text-[#5F5F5F]"
                        }`}
                      >
                        {st}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div className="mb-4">
                <ProgressBar percent={examProgress.pct} />
              </div>

              <div className="mb-5 flex flex-wrap items-center justify-between gap-2.5">
                <div className="relative min-w-[200px] flex-1">
                  <Search
                    size={14}
                    className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#7B7B7B]"
                  />
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter topics or notes..."
                    className="w-full rounded-full border border-[#D4D4CE]/70 bg-[#F5F5F2] py-1.5 pr-4 pl-8 text-xs text-[#111111]"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAllUnitsExpanded(true)}
                    className="inline-flex items-center gap-1 rounded-full border border-[#D4D4CE]/60 bg-[#F5F5F2] px-3 py-1.5 text-[11px] font-medium text-[#5F5F5F] hover:text-[#111111]"
                  >
                    <ChevronsUpDown size={12} /> Expand All
                  </button>
                  <button
                    type="button"
                    onClick={() => setAllUnitsExpanded(false)}
                    className="inline-flex items-center gap-1 rounded-full border border-[#D4D4CE]/60 bg-[#F5F5F2] px-3 py-1.5 text-[11px] font-medium text-[#5F5F5F] hover:text-[#111111]"
                  >
                    <ChevronsDownUp size={12} /> Collapse All
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddUnitModal(true)}
                    className="inline-flex items-center gap-1 rounded-full bg-[#111111] px-3.5 py-1.5 text-xs font-bold text-white"
                  >
                    <Plus size={13} /> Add Unit
                  </button>
                </div>
              </div>

              {currentExam.units.length === 0 ? (
                <EmptyState
                  icon={<BookOpenCheck size={24} />}
                  title="No units in this exam yet"
                  description="Add a unit or module to start tracking individual syllabus topics."
                  action={
                    <button
                      type="button"
                      onClick={() => setAddUnitModal(true)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#111111] px-4 py-2 text-xs font-bold text-white"
                    >
                      <Plus size={14} /> Add Unit
                    </button>
                  }
                />
              ) : (
                <div className="space-y-3.5">
                  {[...currentExam.units]
                    .sort((a, b) => a.order - b.order)
                    .map((unit, uIdx) => (
                      <ExamUnitAccordion
                        key={unit.id}
                        unit={unit}
                        expanded={isUnitExpanded(unit.id, uIdx)}
                        filterStatus={filterStatus}
                        searchQuery={searchQuery}
                        canMoveUp={uIdx > 0}
                        canMoveDown={uIdx < currentExam.units.length - 1}
                        onToggleExpand={() =>
                          setExpandedUnitIds((prev) => ({
                            ...prev,
                            [unit.id]: !isUnitExpanded(unit.id, uIdx),
                          }))
                        }
                        onRenameUnit={(unitId, title, subjectPaper) =>
                          mutateExam(currentExam.id, (ex) => ({
                            ...ex,
                            units: ex.units.map((u) =>
                              u.id === unitId
                                ? { ...u, title, subjectPaper }
                                : u
                            ),
                          }))
                        }
                        onMoveUnit={(direction) =>
                          mutateExam(currentExam.id, (ex) => ({
                            ...ex,
                            units: reorderOrderedItems(
                              [...ex.units].sort((a, b) => a.order - b.order),
                              uIdx,
                              direction
                            ),
                          }))
                        }
                        onDeleteUnit={(unitId) =>
                          mutateExam(currentExam.id, (ex) => ({
                            ...ex,
                            units: ex.units
                              .filter((u) => u.id !== unitId)
                              .map((u, idx) => ({ ...u, order: idx })),
                          }))
                        }
                        onAddTopic={(unitId, chapterId) =>
                          setAddTopicTarget({ unitId, chapterId })
                        }
                        onAddChapter={(unitId) => setAddChapterUnitId(unitId)}
                        onCycleTopicStatus={(topic) =>
                          mutateExam(currentExam.id, (ex) => ({
                            ...ex,
                            units: updateTopicInUnits(ex.units, topic.id, (t) => ({
                              ...t,
                              status: nextTopicStatus(t.status),
                            })),
                          }))
                        }
                        onMarkTopicRevised={(topicId) =>
                          mutateExam(currentExam.id, (ex) => ({
                            ...ex,
                            units: updateTopicInUnits(ex.units, topicId, (t) => ({
                              ...t,
                              revisionCount: t.revisionCount + 1,
                              lastRevisedAt: todayIso || t.lastRevisedAt,
                            })),
                          }))
                        }
                        onUpdateTopicNotes={(topicId, notes) =>
                          mutateExam(currentExam.id, (ex) => ({
                            ...ex,
                            units: updateTopicInUnits(ex.units, topicId, (t) => ({
                              ...t,
                              notes,
                            })),
                          }))
                        }
                        onRenameTopicAndDate={(topicId, title, targetDate) =>
                          mutateExam(currentExam.id, (ex) => ({
                            ...ex,
                            units: updateTopicInUnits(ex.units, topicId, (t) => ({
                              ...t,
                              title,
                              targetDate: targetDate || undefined,
                            })),
                          }))
                        }
                        onMoveTopic={(unitId, topicIndex, direction, chapterId) =>
                          mutateExam(currentExam.id, (ex) => ({
                            ...ex,
                            units: ex.units.map((u) => {
                              if (u.id !== unitId) return u;
                              if (chapterId && u.chapters) {
                                return {
                                  ...u,
                                  chapters: u.chapters.map((ch) =>
                                    ch.id === chapterId
                                      ? {
                                          ...ch,
                                          topics: reorderOrderedItems(
                                            [...ch.topics].sort(
                                              (a, b) => a.order - b.order
                                            ),
                                            topicIndex,
                                            direction
                                          ),
                                        }
                                      : ch
                                  ),
                                };
                              }
                              return {
                                ...u,
                                topics: reorderOrderedItems(
                                  [...u.topics].sort(
                                    (a, b) => a.order - b.order
                                  ),
                                  topicIndex,
                                  direction
                                ),
                              };
                            }),
                          }))
                        }
                        onDeleteTopic={(topicId) =>
                          mutateExam(currentExam.id, (ex) => ({
                            ...ex,
                            units: deleteTopicInUnits(ex.units, topicId),
                          }))
                        }
                      />
                    ))}
                </div>
              )}
            </section>

            {/* Right Panel: Unit Progress, Priorities, Study Timer & History */}
            <ExamStudyPanel
              exam={currentExam}
              todayIso={todayIso}
              examLogs={examLogs}
              onChangeDailyTarget={(minutes) =>
                mutateExam(currentExam.id, (ex) => ({
                  ...ex,
                  dailyTargetMinutes: minutes,
                }))
              }
              onLogStudySession={({ topicId, minutes, notes }) => {
                const flat = flattenExamTopics(currentExam);
                const match = topicId
                  ? flat.find((entry) => entry.topic.id === topicId)
                  : undefined;

                updateState((prev) => ({
                  ...prev,
                  studyLogs: [
                    {
                      id: crypto.randomUUID(),
                      domain: "exams",
                      examId: currentExam.id,
                      topicId,
                      title: match
                        ? match.topic.title
                        : `${currentExam.name} study session`,
                      hours: Number((minutes / 60).toFixed(2)),
                      date: todayIso,
                      notes,
                    },
                    ...prev.studyLogs,
                  ],
                  examWorkspaces: prev.examWorkspaces.map((ex) => {
                    if (ex.id !== currentExam.id || !topicId) return ex;
                    return {
                      ...ex,
                      updatedAt: new Date().toISOString(),
                      units: updateTopicInUnits(ex.units, topicId, (t) => ({
                        ...t,
                        lastStudiedAt: todayIso || t.lastStudiedAt,
                        status: t.status === "Pending" ? "In Progress" : t.status,
                      })),
                    };
                  }),
                }));
              }}
              onSelectUnit={(unitId) => {
                setExpandedUnitIds((prev) => ({ ...prev, [unitId]: true }));
                const el = document.getElementById(`exam-unit-${unitId}`);
                el?.scrollIntoView({ behavior: "smooth", block: "nearest" });
              }}
            />
          </div>
        </>
      )}

      {/* Syllabus Builder / PDF & Manual Intake Modal */}
      <SyllabusBuilderModal
        key={builderInstance}
        open={builderOpen}
        initialMode={builderMode}
        onClose={() => setBuilderOpen(false)}
        onCreateExam={handleCreateExam}
      />

      {/* Edit Exam Metadata Modal */}
      <ModalDialog
        open={editExamModal}
        onClose={() => setEditExamModal(false)}
        title="Edit Exam Details"
      >
        <form onSubmit={handleSaveExamMeta} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#5F5F5F]">
              Examination Name *
            </label>
            <input
              required
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full rounded-xl border border-[#D4D4CE]/70 bg-[#F1F1EE] px-3.5 py-2 text-sm text-[#111111]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5F5F5F]">
                Category (Optional)
              </label>
              <input
                value={editCategory}
                onChange={(e) => setEditCategory(e.target.value)}
                placeholder="e.g., University, Competitive"
                className="w-full rounded-xl border border-[#D4D4CE]/70 bg-[#F1F1EE] px-3 py-2 text-xs text-[#111111]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5F5F5F]">
                Exam Date
              </label>
              <input
                type="date"
                value={editExamDate}
                onChange={(e) => setEditExamDate(e.target.value)}
                className="w-full rounded-xl border border-[#D4D4CE]/70 bg-[#F1F1EE] px-3 py-2 font-mono text-xs text-[#111111]"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditExamModal(false)}
              className="rounded-full bg-[#F1F1EE] px-4 py-2 text-xs text-[#111111]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#111111] px-5 py-2 text-xs font-bold text-white"
            >
              Save Changes
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Delete Exam Confirmation Modal */}
      <ModalDialog
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        title="Delete Exam Workspace"
      >
        <div className="space-y-4">
          <p className="text-sm text-[#5F5F5F]">
            Delete{" "}
            <span className="font-semibold text-[#111111]">
              {currentExam?.name}
            </span>{" "}
            and all of its units, topics, and notes? Your general study log
            hours remain in Weekly Review, or you can Archive this exam instead.
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeleteConfirmOpen(false)}
              className="rounded-full bg-[#F1F1EE] px-4 py-2 text-xs text-[#111111]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDeleteCurrentExam}
              className="rounded-full bg-[#DC2626] px-5 py-2 text-xs font-bold text-white"
            >
              Delete Permanently
            </button>
          </div>
        </div>
      </ModalDialog>

      {/* Add Unit Modal */}
      <ModalDialog
        open={addUnitModal}
        onClose={() => setAddUnitModal(false)}
        title="Add Syllabus Unit / Module"
      >
        <form onSubmit={handleAddUnit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#5F5F5F]">
              Unit / Module Title *
            </label>
            <input
              required
              value={newUnitTitle}
              onChange={(e) => setNewUnitTitle(e.target.value)}
              placeholder="e.g., Unit I — Diode Theory and Applications"
              className="w-full rounded-xl border border-[#D4D4CE]/70 bg-[#F1F1EE] px-3.5 py-2 text-sm text-[#111111]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#5F5F5F]">
              Subject / Paper (Optional)
            </label>
            <input
              value={newUnitPaper}
              onChange={(e) => setNewUnitPaper(e.target.value)}
              placeholder="e.g., Paper I / Part A"
              className="w-full rounded-xl border border-[#D4D4CE]/70 bg-[#F1F1EE] px-3.5 py-2 text-xs text-[#111111]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAddUnitModal(false)}
              className="rounded-full bg-[#F1F1EE] px-4 py-2 text-xs text-[#111111]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#111111] px-5 py-2 text-xs font-bold text-white"
            >
              Add Unit
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Add Chapter Modal */}
      <ModalDialog
        open={Boolean(addChapterUnitId)}
        onClose={() => setAddChapterUnitId(null)}
        title="Add Chapter Inside Unit"
      >
        <form onSubmit={handleAddChapter} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#5F5F5F]">
              Chapter Title *
            </label>
            <input
              required
              value={newChapterTitle}
              onChange={(e) => setNewChapterTitle(e.target.value)}
              placeholder="e.g., Chapter 1 — Fundamentals"
              className="w-full rounded-xl border border-[#D4D4CE]/70 bg-[#F1F1EE] px-3.5 py-2 text-sm text-[#111111]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAddChapterUnitId(null)}
              className="rounded-full bg-[#F1F1EE] px-4 py-2 text-xs text-[#111111]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#111111] px-5 py-2 text-xs font-bold text-white"
            >
              Add Chapter
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Add Topic Modal */}
      <ModalDialog
        open={Boolean(addTopicTarget)}
        onClose={() => setAddTopicTarget(null)}
        title="Add Syllabus Topic"
      >
        <form onSubmit={handleAddTopic} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#5F5F5F]">
              Topic Title *
            </label>
            <input
              required
              value={newTopicTitle}
              onChange={(e) => setNewTopicTitle(e.target.value)}
              placeholder="e.g., PN Junction Diode"
              className="w-full rounded-xl border border-[#D4D4CE]/70 bg-[#F1F1EE] px-3.5 py-2 text-sm text-[#111111]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#5F5F5F]">
              Target Date (Optional)
            </label>
            <input
              type="date"
              value={newTopicDate}
              onChange={(e) => setNewTopicDate(e.target.value)}
              className="w-full rounded-xl border border-[#D4D4CE]/70 bg-[#F1F1EE] px-3 py-2 font-mono text-xs text-[#111111]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#5F5F5F]">
              Initial Notes
            </label>
            <textarea
              rows={2}
              value={newTopicNotes}
              onChange={(e) => setNewTopicNotes(e.target.value)}
              className="w-full rounded-xl border border-[#D4D4CE]/70 bg-[#F1F1EE] px-3.5 py-2 text-xs text-[#111111]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAddTopicTarget(null)}
              className="rounded-full bg-[#F1F1EE] px-4 py-2 text-xs text-[#111111]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#111111] px-5 py-2 text-xs font-bold text-white"
            >
              Save Topic
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
