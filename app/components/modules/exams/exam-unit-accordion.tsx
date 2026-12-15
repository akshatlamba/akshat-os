"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { formatShortDate } from "@/app/lib/date-utils";
import { computeUnitProgress } from "@/app/lib/exam-utils";
import type { ExamTopic, ExamTopicStatus, ExamUnit } from "@/app/types/os";
import { ProgressBar } from "../../ui/glass-primitives";

interface TopicRowProps {
  topic: ExamTopic;
  chapterTitle?: string;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onCycleStatus: (topic: ExamTopic) => void;
  onMarkRevised: (topicId: string) => void;
  onUpdateNotes: (topicId: string, notes: string) => void;
  onRenameAndDate: (topicId: string, title: string, targetDate: string) => void;
  onMove: (direction: "up" | "down") => void;
  onDelete: (topicId: string) => void;
}

function TopicRowCard({
  topic,
  chapterTitle,
  canMoveUp,
  canMoveDown,
  onCycleStatus,
  onMarkRevised,
  onUpdateNotes,
  onRenameAndDate,
  onMove,
  onDelete,
}: TopicRowProps) {
  const [editing, setEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(topic.title);
  const [draftTargetDate, setDraftTargetDate] = useState(topic.targetDate ?? "");

  function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!draftTitle.trim()) return;
    onRenameAndDate(topic.id, draftTitle.trim(), draftTargetDate);
    setEditing(false);
  }

  return (
    <li className="glass-subcard space-y-2.5 p-4">
      {editing ? (
        <form onSubmit={saveEdit} className="flex flex-wrap items-center gap-2">
          <input
            required
            value={draftTitle}
            onChange={(e) => setDraftTitle(e.target.value)}
            className="min-w-[180px] flex-1 rounded-xl border border-[#D4D4CE]/70 bg-white px-3 py-1.5 text-sm text-[#111111]"
          />
          <input
            type="date"
            value={draftTargetDate}
            onChange={(e) => setDraftTargetDate(e.target.value)}
            aria-label="Target date"
            className="rounded-xl border border-[#D4D4CE]/70 bg-white px-2.5 py-1.5 font-mono text-xs text-[#111111]"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-full bg-[#111111] px-3 py-1.5 text-xs font-semibold text-white"
          >
            <Check size={12} /> Save
          </button>
          <button
            type="button"
            onClick={() => {
              setDraftTitle(topic.title);
              setDraftTargetDate(topic.targetDate ?? "");
              setEditing(false);
            }}
            className="rounded-full bg-[#EFEFE9] px-3 py-1.5 text-xs text-[#5F5F5F]"
          >
            Cancel
          </button>
        </form>
      ) : (
        <div className="flex items-start justify-between gap-3">
          <button
            type="button"
            onClick={() => onCycleStatus(topic)}
            className="flex min-w-0 flex-1 items-start gap-3 text-left"
          >
            {topic.status === "Completed" ? (
              <CheckCircle2
                size={18}
                className="mt-0.5 shrink-0 text-[#111111]"
              />
            ) : (
              <Circle
                size={18}
                className={`mt-0.5 shrink-0 ${
                  topic.status === "In Progress"
                    ? "text-[#B45309]"
                    : "text-[#7B7B7B]"
                }`}
              />
            )}
            <div className="min-w-0">
              <p
                className={`text-sm font-medium ${
                  topic.status === "Completed"
                    ? "text-[#7B7B7B] line-through"
                    : "text-[#111111]"
                }`}
              >
                {topic.title}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[11px] text-[#7B7B7B]">
                {chapterTitle && (
                  <span className="text-[#3B76B8]">{chapterTitle}</span>
                )}
                <span>· {topic.status}</span>
                <span>· Revisions: {topic.revisionCount}</span>
                {topic.lastRevisedAt && (
                  <span>(Rev: {formatShortDate(topic.lastRevisedAt)})</span>
                )}
                {topic.lastStudiedAt && (
                  <span>(Studied: {formatShortDate(topic.lastStudiedAt)})</span>
                )}
                {topic.targetDate && (
                  <span className="text-[#92400E]">
                    · Target: {formatShortDate(topic.targetDate)}
                  </span>
                )}
              </div>
            </div>
          </button>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => onMarkRevised(topic.id)}
              title="Log a revision pass"
              className="inline-flex items-center gap-1 rounded-full bg-[#E8EFF7]/75 px-2.5 py-1 font-mono text-[10px] font-semibold text-[#1E3A5F] hover:bg-[#E8EFF7]"
            >
              <RotateCcw size={11} /> +1 Rev
            </button>
            <button
              type="button"
              disabled={!canMoveUp}
              onClick={() => onMove("up")}
              aria-label="Move topic up"
              className="rounded-full p-1 text-[#7B7B7B] hover:text-[#111111] disabled:opacity-25"
            >
              <ArrowUp size={13} />
            </button>
            <button
              type="button"
              disabled={!canMoveDown}
              onClick={() => onMove("down")}
              aria-label="Move topic down"
              className="rounded-full p-1 text-[#7B7B7B] hover:text-[#111111] disabled:opacity-25"
            >
              <ArrowDown size={13} />
            </button>
            <button
              type="button"
              onClick={() => setEditing(true)}
              aria-label="Edit topic"
              className="rounded-full p-1 text-[#7B7B7B] hover:text-[#111111]"
            >
              <Pencil size={13} />
            </button>
            <button
              type="button"
              onClick={() => onDelete(topic.id)}
              aria-label="Delete topic"
              className="rounded-full p-1 text-[#7B7B7B] hover:text-[#DC2626]"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>
      )}

      <textarea
        rows={2}
        value={topic.notes}
        onChange={(e) => onUpdateNotes(topic.id, e.target.value)}
        placeholder="Key definitions, formulas, PYQ angles, mistakes, or revision notes..."
        className="w-full rounded-xl border border-[#D4D4CE]/45 bg-[#F5F5F2]/70 px-3 py-1.5 text-xs text-[#111111] outline-none focus:border-[#111111]"
      />
    </li>
  );
}

interface UnitAccordionProps {
  unit: ExamUnit;
  expanded: boolean;
  filterStatus: ExamTopicStatus | "All";
  searchQuery: string;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onToggleExpand: () => void;
  onRenameUnit: (unitId: string, title: string, subjectPaper?: string) => void;
  onMoveUnit: (direction: "up" | "down") => void;
  onDeleteUnit: (unitId: string) => void;
  onAddTopic: (unitId: string, chapterId?: string) => void;
  onAddChapter: (unitId: string) => void;
  onCycleTopicStatus: (topic: ExamTopic) => void;
  onMarkTopicRevised: (topicId: string) => void;
  onUpdateTopicNotes: (topicId: string, notes: string) => void;
  onRenameTopicAndDate: (topicId: string, title: string, targetDate: string) => void;
  onMoveTopic: (
    unitId: string,
    topicIndex: number,
    direction: "up" | "down",
    chapterId?: string
  ) => void;
  onDeleteTopic: (topicId: string) => void;
}

export default function ExamUnitAccordion({
  unit,
  expanded,
  filterStatus,
  searchQuery,
  canMoveUp,
  canMoveDown,
  onToggleExpand,
  onRenameUnit,
  onMoveUnit,
  onDeleteUnit,
  onAddTopic,
  onAddChapter,
  onCycleTopicStatus,
  onMarkTopicRevised,
  onUpdateTopicNotes,
  onRenameTopicAndDate,
  onMoveTopic,
  onDeleteTopic,
}: UnitAccordionProps) {
  const [editingUnit, setEditingUnit] = useState(false);
  const [draftTitle, setDraftTitle] = useState(unit.title);
  const [draftPaper, setDraftPaper] = useState(unit.subjectPaper ?? "");

  const progress = computeUnitProgress(unit);
  const normalizedQuery = searchQuery.trim().toLowerCase();

  function matchesTopic(topic: ExamTopic) {
    const statusMatch =
      filterStatus === "All" || topic.status === filterStatus;
    const textMatch =
      !normalizedQuery ||
      topic.title.toLowerCase().includes(normalizedQuery) ||
      topic.notes.toLowerCase().includes(normalizedQuery);
    return statusMatch && textMatch;
  }

  const visibleDirectTopics = [...unit.topics]
    .sort((a, b) => a.order - b.order)
    .filter(matchesTopic);

  const visibleChapters = (unit.chapters ?? [])
    .slice()
    .sort((a, b) => a.order - b.order)
    .map((ch) => ({
      chapter: ch,
      topics: [...ch.topics].sort((a, b) => a.order - b.order).filter(matchesTopic),
    }))
    .filter(
      (entry) =>
        entry.topics.length > 0 ||
        (filterStatus === "All" && !normalizedQuery)
    );

  const hasVisibleContent =
    visibleDirectTopics.length > 0 || visibleChapters.length > 0;

  if ((filterStatus !== "All" || normalizedQuery) && !hasVisibleContent) {
    return null;
  }

  function submitUnitEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!draftTitle.trim()) return;
    onRenameUnit(unit.id, draftTitle.trim(), draftPaper.trim() || undefined);
    setEditingUnit(false);
  }

  return (
    <div
      id={`exam-unit-${unit.id}`}
      className="rounded-2xl border border-[#111111]/10 bg-[#FFFFFD]/70 p-4 transition"
    >
      {editingUnit ? (
        <form
          onSubmit={submitUnitEdit}
          className="flex flex-wrap items-center gap-2"
        >
          <input
            value={draftPaper}
            onChange={(e) => setDraftPaper(e.target.value)}
            placeholder="Subject / Paper (optional)"
            className="w-40 rounded-xl border border-[#D4D4CE]/70 bg-[#F1F1EE] px-3 py-1.5 text-xs text-[#111111]"
          />
          <input
            required
            value={draftTitle}
            onChange={(e) => setDraftTitle(e.target.value)}
            className="min-w-[200px] flex-1 rounded-xl border border-[#D4D4CE]/70 bg-[#F1F1EE] px-3 py-1.5 text-sm font-semibold text-[#111111]"
          />
          <button
            type="submit"
            className="rounded-full bg-[#111111] px-3.5 py-1.5 text-xs font-semibold text-white"
          >
            Save
          </button>
          <button
            type="button"
            onClick={() => {
              setDraftTitle(unit.title);
              setDraftPaper(unit.subjectPaper ?? "");
              setEditingUnit(false);
            }}
            className="rounded-full bg-[#EFEFE9] px-3 py-1.5 text-xs text-[#5F5F5F]"
          >
            Cancel
          </button>
        </form>
      ) : (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={onToggleExpand}
            aria-expanded={expanded}
            className="flex min-w-0 flex-1 items-start gap-2.5 text-left"
          >
            <span className="mt-0.5 shrink-0 text-[#5F5F5F]">
              {expanded ? (
                <ChevronDown size={17} />
              ) : (
                <ChevronRight size={17} />
              )}
            </span>
            <div className="min-w-0 flex-1">
              {unit.subjectPaper && (
                <span className="mb-1 inline-block rounded-full bg-[#E8EFF7] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#1E3A5F]">
                  {unit.subjectPaper}
                </span>
              )}
              <h3 className="text-sm font-semibold text-[#111111] md:text-base">
                {unit.title}
              </h3>
              <div className="mt-1.5 flex items-center gap-3">
                <div className="w-28">
                  <ProgressBar
                    percent={progress.pct}
                    height="h-1.5"
                    tone={progress.pct === 100 ? "primary" : "secondary"}
                  />
                </div>
                <span className="font-mono text-[11px] text-[#5F5F5F]">
                  {progress.completed}/{progress.total} completed ({progress.pct}%)
                </span>
              </div>
            </div>
          </button>

          <div className="flex shrink-0 flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => onAddTopic(unit.id)}
              className="inline-flex items-center gap-1 rounded-full border border-[#D4D4CE]/70 bg-[#F5F5F2] px-2.5 py-1 text-[11px] font-semibold text-[#111111] hover:bg-[#EFEFE9]"
            >
              <Plus size={12} /> Topic
            </button>
            <button
              type="button"
              onClick={() => onAddChapter(unit.id)}
              className="inline-flex items-center gap-1 rounded-full border border-[#D4D4CE]/70 bg-[#F5F5F2] px-2.5 py-1 text-[11px] font-medium text-[#5F5F5F] hover:text-[#111111]"
            >
              <Plus size={12} /> Chapter
            </button>
            <button
              type="button"
              disabled={!canMoveUp}
              onClick={() => onMoveUnit("up")}
              aria-label="Move unit up"
              className="rounded-full p-1 text-[#7B7B7B] hover:text-[#111111] disabled:opacity-25"
            >
              <ArrowUp size={13} />
            </button>
            <button
              type="button"
              disabled={!canMoveDown}
              onClick={() => onMoveUnit("down")}
              aria-label="Move unit down"
              className="rounded-full p-1 text-[#7B7B7B] hover:text-[#111111] disabled:opacity-25"
            >
              <ArrowDown size={13} />
            </button>
            <button
              type="button"
              onClick={() => setEditingUnit(true)}
              aria-label="Edit unit"
              className="rounded-full p-1 text-[#7B7B7B] hover:text-[#111111]"
            >
              <Pencil size={13} />
            </button>
            <button
              type="button"
              onClick={() => onDeleteUnit(unit.id)}
              aria-label="Delete unit"
              className="rounded-full p-1 text-[#7B7B7B] hover:text-[#DC2626]"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>
      )}

      {expanded && (
        <div className="mt-4 space-y-3 border-t border-[#D4D4CE]/45 pt-4">
          {visibleDirectTopics.length === 0 && visibleChapters.length === 0 ? (
            <p className="py-2 text-xs text-[#7B7B7B]">
              No topics in this unit yet. Click &ldquo;+ Topic&rdquo; to add one.
            </p>
          ) : (
            <>
              {visibleDirectTopics.length > 0 && (
                <ul className="space-y-2.5">
                  {visibleDirectTopics.map((topic, idx) => (
                    <TopicRowCard
                      key={topic.id}
                      topic={topic}
                      canMoveUp={
                        filterStatus === "All" && !normalizedQuery && idx > 0
                      }
                      canMoveDown={
                        filterStatus === "All" &&
                        !normalizedQuery &&
                        idx < visibleDirectTopics.length - 1
                      }
                      onCycleStatus={onCycleTopicStatus}
                      onMarkRevised={onMarkTopicRevised}
                      onUpdateNotes={onUpdateTopicNotes}
                      onRenameAndDate={onRenameTopicAndDate}
                      onMove={(dir) => onMoveTopic(unit.id, idx, dir)}
                      onDelete={onDeleteTopic}
                    />
                  ))}
                </ul>
              )}

              {visibleChapters.map(({ chapter, topics }) => (
                <div
                  key={chapter.id}
                  className="space-y-2.5 rounded-xl border border-[#D4D4CE]/55 bg-[#F5F5F2]/55 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#3B76B8]">
                      {chapter.title}
                    </p>
                    <button
                      type="button"
                      onClick={() => onAddTopic(unit.id, chapter.id)}
                      className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-medium text-[#111111]"
                    >
                      <Plus size={11} /> Add Topic
                    </button>
                  </div>
                  {topics.length === 0 ? (
                    <p className="text-xs text-[#7B7B7B]">
                      No matching topics in this chapter.
                    </p>
                  ) : (
                    <ul className="space-y-2.5">
                      {topics.map((topic, idx) => (
                        <TopicRowCard
                          key={topic.id}
                          topic={topic}
                          chapterTitle={chapter.title}
                          canMoveUp={
                            filterStatus === "All" && !normalizedQuery && idx > 0
                          }
                          canMoveDown={
                            filterStatus === "All" &&
                            !normalizedQuery &&
                            idx < topics.length - 1
                          }
                          onCycleStatus={onCycleTopicStatus}
                          onMarkRevised={onMarkTopicRevised}
                          onUpdateNotes={onUpdateTopicNotes}
                          onRenameAndDate={onRenameTopicAndDate}
                          onMove={(dir) =>
                            onMoveTopic(unit.id, idx, dir, chapter.id)
                          }
                          onDelete={onDeleteTopic}
                        />
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}
