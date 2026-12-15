"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  FileText,
  FileUp,
  Layers,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { parseSyllabusText } from "@/app/lib/syllabus-parser";
import {
  appendTopicToUnit,
  deleteTopicInUnits,
  reorderOrderedItems,
  updateTopicInUnits,
} from "@/app/lib/exam-utils";
import type { ExamTopic, ExamUnit, ExamWorkspace } from "@/app/types/os";
import { ModalDialog } from "../../ui/glass-primitives";

export type BuilderStartMode = "pdf" | "paste" | "manual";

interface Props {
  open: boolean;
  initialMode?: BuilderStartMode;
  onClose: () => void;
  onCreateExam: (exam: ExamWorkspace) => void;
}

function makeEmptyUnit(index: number): ExamUnit {
  return {
    id: crypto.randomUUID(),
    title: `Unit ${index + 1}`,
    order: index,
    topics: [],
  };
}

function makeTopic(title: string, order: number): ExamTopic {
  return {
    id: crypto.randomUUID(),
    title,
    status: "Pending",
    revisionCount: 0,
    notes: "",
    order,
  };
}

export default function SyllabusBuilderModal({
  open,
  initialMode = "pdf",
  onClose,
  onCreateExam,
}: Props) {
  const [step, setStep] = useState<"intake" | "preview">(
    initialMode === "manual" ? "preview" : "intake"
  );
  const [mode, setMode] = useState<BuilderStartMode>(initialMode);

  const [examName, setExamName] = useState("");
  const [category, setCategory] = useState("");
  const [examDate, setExamDate] = useState("");
  const [dailyTarget, setDailyTarget] = useState(45);

  const [rawText, setRawText] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [sourceType, setSourceType] = useState<"manual" | "pdf">(
    initialMode === "pdf" ? "pdf" : "manual"
  );
  const [sourceFileName, setSourceFileName] = useState<string | undefined>(
    undefined
  );

  const [units, setUnits] = useState<ExamUnit[]>(() =>
    initialMode === "manual" ? [makeEmptyUnit(0)] : []
  );
  const [warnings, setWarnings] = useState<string[]>([]);
  const [showRawText, setShowRawText] = useState(false);

  const [parsing, setParsing] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  function resetForMode(nextMode: BuilderStartMode) {
    setMode(nextMode);
    setErrorMsg("");
    setWarnings([]);
    if (nextMode === "manual") {
      setSourceType("manual");
      setSourceFileName(undefined);
      if (units.length === 0) {
        setUnits([makeEmptyUnit(0)]);
      }
      setStep("preview");
    } else {
      setStep("intake");
    }
  }

  async function handleExtractFromPdf(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedFile) {
      setErrorMsg("Choose a PDF syllabus file first.");
      return;
    }
    setErrorMsg("");
    setParsing(true);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      if (examName.trim()) {
        formData.append("examName", examName.trim());
      }

      const res = await fetch("/api/exams/parse-syllabus", {
        method: "POST",
        body: formData,
      });

      const json = (await res.json()) as {
        error?: string;
        examNameSuggestion?: string;
        units?: ExamUnit[];
        warnings?: string[];
        rawExtractedText?: string;
        sourceFileName?: string;
      };

      if (!res.ok) {
        setErrorMsg(json.error || "Could not extract syllabus from this PDF.");
        return;
      }

      if (!examName.trim() && json.examNameSuggestion) {
        setExamName(json.examNameSuggestion);
      }
      setUnits(
        Array.isArray(json.units) && json.units.length > 0
          ? json.units
          : [makeEmptyUnit(0)]
      );
      setWarnings(Array.isArray(json.warnings) ? json.warnings : []);
      setRawText(json.rawExtractedText ?? "");
      setSourceType("pdf");
      setSourceFileName(json.sourceFileName || selectedFile.name);
      setStep("preview");
    } catch {
      setErrorMsg("Network error while uploading PDF. Please try again.");
    } finally {
      setParsing(false);
    }
  }

  function handleOrganizeManualText(e: React.FormEvent) {
    e.preventDefault();
    if (!rawText.trim()) {
      setErrorMsg("Paste or type your syllabus text first.");
      return;
    }
    setErrorMsg("");
    const parsed = parseSyllabusText(rawText, examName);
    if (!examName.trim() && parsed.examNameSuggestion) {
      setExamName(parsed.examNameSuggestion);
    }
    setUnits(parsed.units.length > 0 ? parsed.units : [makeEmptyUnit(0)]);
    setWarnings(parsed.warnings);
    setSourceType("manual");
    setSourceFileName(undefined);
    setStep("preview");
  }

  function handleFinalizeExam(e: React.FormEvent) {
    e.preventDefault();
    const cleanName = examName.trim();
    if (!cleanName) {
      setErrorMsg("Please enter an examination name.");
      return;
    }

    const cleanedUnits: ExamUnit[] = units
      .map((unit, uIdx) => ({
        ...unit,
        title: unit.title.trim() || `Unit ${uIdx + 1}`,
        subjectPaper: unit.subjectPaper?.trim() || undefined,
        order: uIdx,
        topics: unit.topics
          .filter((t) => t.title.trim().length > 0)
          .map((t, tIdx) => ({ ...t, title: t.title.trim(), order: tIdx })),
        chapters: unit.chapters
          ?.map((ch, cIdx) => ({
            ...ch,
            title: ch.title.trim() || `Chapter ${cIdx + 1}`,
            order: cIdx,
            topics: ch.topics
              .filter((t) => t.title.trim().length > 0)
              .map((t, tIdx) => ({ ...t, title: t.title.trim(), order: tIdx })),
          }))
          .filter((ch) => ch.title.length > 0),
      }))
      .filter((u) => u.title.length > 0);

    if (cleanedUnits.length === 0) {
      setErrorMsg("Add at least one unit before creating the workspace.");
      return;
    }

    const now = new Date().toISOString();
    const workspace: ExamWorkspace = {
      id: crypto.randomUUID(),
      name: cleanName,
      category: category.trim() || undefined,
      examDate: examDate || undefined,
      dailyTargetMinutes:
        Number.isFinite(dailyTarget) && dailyTarget >= 5 ? dailyTarget : 45,
      archived: false,
      sourceType,
      sourceFileName,
      createdAt: now,
      updatedAt: now,
      units: cleanedUnits,
    };

    onCreateExam(workspace);
  }

  function reparseRawTextInPreview() {
    if (!rawText.trim()) return;
    const parsed = parseSyllabusText(rawText, examName);
    setUnits(parsed.units.length > 0 ? parsed.units : [makeEmptyUnit(0)]);
    setWarnings(parsed.warnings);
  }

  const totalPreviewTopics = units.reduce(
    (sum, u) =>
      sum +
      u.topics.length +
      (u.chapters?.reduce((cs, ch) => cs + ch.topics.length, 0) ?? 0),
    0
  );

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={
        step === "intake"
          ? "New Exam Workspace"
          : "Review & Organize Exam Syllabus"
      }
      maxWidth="max-w-3xl"
    >
      <div className="mb-4 flex flex-wrap items-center gap-1.5 rounded-full border border-[#D4D4CE]/60 bg-[#F1F1EE] p-1">
        {(
          [
            { id: "pdf", label: "Upload Syllabus PDF", icon: FileUp },
            { id: "paste", label: "Paste Complete Syllabus", icon: Sparkles },
            { id: "manual", label: "Manual Unit Builder", icon: Layers },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = mode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => resetForMode(tab.id)}
              className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                active
                  ? "bg-[#111111] text-white"
                  : "text-[#5F5F5F] hover:text-[#111111]"
              }`}
            >
              <Icon size={13} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-[#DC2626]/25 bg-[#DC2626]/8 px-3.5 py-2.5 text-xs text-[#991B1B]"
        >
          {errorMsg}
        </div>
      )}

      {step === "intake" && mode === "pdf" && (
        <form onSubmit={handleExtractFromPdf} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5F5F5F]">
                Examination Name
              </label>
              <input
                value={examName}
                onChange={(e) => setExamName(e.target.value)}
                placeholder="e.g., Basic Electronics, GATE 2027, UPSC CSE"
                className="w-full rounded-xl border border-[#D4D4CE]/70 bg-[#F1F1EE] px-3.5 py-2 text-sm text-[#111111]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5F5F5F]">
                Exam Date (Optional)
              </label>
              <input
                type="date"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className="w-full rounded-xl border border-[#D4D4CE]/70 bg-[#F1F1EE] px-3.5 py-2 font-mono text-xs text-[#111111]"
              />
            </div>
          </div>

          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[#111111]/25 bg-[#F5F5F2]/80 px-6 py-8 text-center transition hover:border-[#111111]/50 hover:bg-[#EFEFE9]">
            <FileUp size={24} className="text-[#111111]" />
            <div>
              <p className="text-sm font-semibold text-[#111111]">
                {selectedFile ? selectedFile.name : "Choose syllabus PDF file"}
              </p>
              <p className="mt-0.5 text-xs text-[#666666]">
                {selectedFile
                  ? `${(selectedFile.size / 1024).toFixed(1)} KB · Ready to extract`
                  : "Supports digital text PDFs up to 5 MB. Exact wording preserved for editable preview."}
              </p>
            </div>
            <input
              type="file"
              accept="application/pdf,.pdf"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0] ?? null;
                setSelectedFile(file);
                setErrorMsg("");
              }}
            />
          </label>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full bg-[#F1F1EE] px-4 py-2 text-xs font-medium text-[#111111]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={parsing}
              className="inline-flex items-center gap-2 rounded-full bg-[#111111] px-5 py-2 text-xs font-bold text-white disabled:opacity-55"
            >
              {parsing ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  Extracting Syllabus...
                </>
              ) : (
                <>
                  <Sparkles size={14} />
                  Extract & Organize
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {step === "intake" && mode === "paste" && (
        <form onSubmit={handleOrganizeManualText} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5F5F5F]">
                Examination Name
              </label>
              <input
                value={examName}
                onChange={(e) => setExamName(e.target.value)}
                placeholder="e.g., Basic Electronics Engineering"
                className="w-full rounded-xl border border-[#D4D4CE]/70 bg-[#F1F1EE] px-3.5 py-2 text-sm text-[#111111]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5F5F5F]">
                Exam Date (Optional)
              </label>
              <input
                type="date"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className="w-full rounded-xl border border-[#D4D4CE]/70 bg-[#F1F1EE] px-3.5 py-2 font-mono text-xs text-[#111111]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#5F5F5F]">
              Complete Syllabus Text
            </label>
            <textarea
              rows={9}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={`Unit I — Diode Theory and Applications\n- PN Junction Diode\n- Forward and Reverse Biasing\n- V-I Characteristics\n- Zener Diode\n- Rectifiers\n\nUnit II — BJT and Biasing\n- NPN and PNP Transistors\n- CE, CB and CC Configurations`}
              className="w-full rounded-xl border border-[#D4D4CE]/70 bg-[#F1F1EE] px-3.5 py-2.5 font-mono text-xs leading-5 text-[#111111]"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full bg-[#F1F1EE] px-4 py-2 text-xs font-medium text-[#111111]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#111111] px-5 py-2 text-xs font-bold text-white"
            >
              <Sparkles size={14} />
              Structure Into Units & Preview
            </button>
          </div>
        </form>
      )}

      {step === "preview" && (
        <form onSubmit={handleFinalizeExam} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#5F5F5F]">
                Examination Name *
              </label>
              <input
                required
                value={examName}
                onChange={(e) => setExamName(e.target.value)}
                placeholder="e.g., GATE CS 2027, End-Sem BTech, UPSC CSE"
                className="w-full rounded-xl border border-[#D4D4CE]/70 bg-[#F1F1EE] px-3 py-2 text-sm text-[#111111]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5F5F5F]">
                Exam Date
              </label>
              <input
                type="date"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className="w-full rounded-xl border border-[#D4D4CE]/70 bg-[#F1F1EE] px-3 py-2 font-mono text-xs text-[#111111]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5F5F5F]">
                Daily Target (min)
              </label>
              <input
                type="number"
                min={5}
                max={720}
                value={dailyTarget}
                onChange={(e) => setDailyTarget(Number(e.target.value) || 45)}
                className="w-full rounded-xl border border-[#D4D4CE]/70 bg-[#F1F1EE] px-3 py-2 font-mono text-xs text-[#111111]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#D4D4CE]/55 bg-[#F5F5F2]/80 px-3.5 py-2 text-xs">
            <div className="flex flex-wrap items-center gap-2 text-[#5F5F5F]">
              <span className="font-semibold text-[#111111]">
                {units.length} unit{units.length === 1 ? "" : "s"} ·{" "}
                {totalPreviewTopics} topic{totalPreviewTopics === 1 ? "" : "s"}
              </span>
              {sourceFileName && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#E8EFF7] px-2 py-0.5 font-mono text-[10px] text-[#1E3A5F]">
                  <FileText size={11} /> {sourceFileName}
                </span>
              )}
              <input
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Optional label (e.g., University / Competitive)"
                className="rounded-lg border border-[#D4D4CE]/60 bg-white/80 px-2.5 py-1 text-[11px] text-[#111111]"
              />
            </div>
            <div className="flex items-center gap-2">
              {rawText && (
                <button
                  type="button"
                  onClick={() => setShowRawText((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-full border border-[#D4D4CE]/60 bg-white px-2.5 py-1 text-[11px] font-medium text-[#111111]"
                >
                  {showRawText ? <EyeOff size={12} /> : <Eye size={12} />}
                  {showRawText ? "Hide Raw Text" : "Raw Text"}
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  setUnits((prev) => [...prev, makeEmptyUnit(prev.length)])
                }
                className="inline-flex items-center gap-1 rounded-full bg-[#111111] px-3 py-1 text-[11px] font-semibold text-white"
              >
                <Plus size={12} /> Add Unit
              </button>
            </div>
          </div>

          {warnings.length > 0 && (
            <div className="rounded-xl border border-[#B45309]/25 bg-[#FEF3C7]/60 px-3.5 py-2 text-xs text-[#92400E]">
              {warnings.map((w, i) => (
                <p key={i}>{w}</p>
              ))}
            </div>
          )}

          {showRawText && (
            <div className="space-y-2 rounded-xl border border-[#D4D4CE]/60 bg-[#F5F5F2] p-3">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5F5F5F]">
                  Extracted / Raw Text
                </p>
                <button
                  type="button"
                  onClick={reparseRawTextInPreview}
                  className="rounded-full bg-[#111111] px-3 py-1 text-[11px] font-semibold text-white"
                >
                  Re-parse Text
                </button>
              </div>
              <textarea
                rows={5}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                className="w-full rounded-lg border border-[#D4D4CE]/60 bg-white p-2.5 font-mono text-[11px] text-[#111111]"
              />
            </div>
          )}

          <div className="max-h-[42vh] space-y-3 overflow-y-auto pr-1">
            {units.map((unit, uIdx) => (
              <div
                key={unit.id}
                className="rounded-2xl border border-[#D4D4CE]/65 bg-[#F7F7F5] p-3.5"
              >
                <div className="mb-2.5 flex flex-wrap items-center gap-2">
                  <input
                    value={unit.subjectPaper ?? ""}
                    onChange={(e) =>
                      setUnits((prev) =>
                        prev.map((u) =>
                          u.id === unit.id
                            ? { ...u, subjectPaper: e.target.value }
                            : u
                        )
                      )
                    }
                    placeholder="Subject / Paper (optional)"
                    className="w-40 rounded-lg border border-[#D4D4CE]/60 bg-white px-2.5 py-1.5 text-[11px] text-[#5F5F5F]"
                  />
                  <input
                    value={unit.title}
                    onChange={(e) =>
                      setUnits((prev) =>
                        prev.map((u) =>
                          u.id === unit.id ? { ...u, title: e.target.value } : u
                        )
                      )
                    }
                    placeholder="Unit / Module title"
                    className="min-w-[180px] flex-1 rounded-lg border border-[#D4D4CE]/60 bg-white px-3 py-1.5 text-xs font-semibold text-[#111111]"
                  />
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={uIdx === 0}
                      onClick={() =>
                        setUnits((prev) =>
                          reorderOrderedItems(prev, uIdx, "up")
                        )
                      }
                      aria-label="Move unit up"
                      className="rounded-lg p-1.5 text-[#5F5F5F] hover:bg-white disabled:opacity-30"
                    >
                      <ArrowUp size={13} />
                    </button>
                    <button
                      type="button"
                      disabled={uIdx === units.length - 1}
                      onClick={() =>
                        setUnits((prev) =>
                          reorderOrderedItems(prev, uIdx, "down")
                        )
                      }
                      aria-label="Move unit down"
                      className="rounded-lg p-1.5 text-[#5F5F5F] hover:bg-white disabled:opacity-30"
                    >
                      <ArrowDown size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setUnits((prev) =>
                          prev
                            .filter((u) => u.id !== unit.id)
                            .map((u, idx) => ({ ...u, order: idx }))
                        )
                      }
                      aria-label="Delete unit"
                      className="rounded-lg p-1.5 text-[#7B7B7B] hover:text-[#DC2626]"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5 pl-2">
                  {unit.topics.map((topic, tIdx) => (
                    <div key={topic.id} className="flex items-center gap-1.5">
                      <input
                        value={topic.title}
                        onChange={(e) =>
                          setUnits((prev) =>
                            updateTopicInUnits(prev, topic.id, (t) => ({
                              ...t,
                              title: e.target.value,
                            }))
                          )
                        }
                        placeholder="Topic name"
                        className="flex-1 rounded-lg border border-[#D4D4CE]/55 bg-white px-2.5 py-1 text-xs text-[#111111]"
                      />
                      <button
                        type="button"
                        disabled={tIdx === 0}
                        onClick={() =>
                          setUnits((prev) =>
                            prev.map((u) =>
                              u.id === unit.id
                                ? {
                                    ...u,
                                    topics: reorderOrderedItems(
                                      u.topics,
                                      tIdx,
                                      "up"
                                    ),
                                  }
                                : u
                            )
                          )
                        }
                        aria-label="Move topic up"
                        className="rounded p-1 text-[#7B7B7B] hover:bg-white disabled:opacity-30"
                      >
                        <ArrowUp size={12} />
                      </button>
                      <button
                        type="button"
                        disabled={tIdx === unit.topics.length - 1}
                        onClick={() =>
                          setUnits((prev) =>
                            prev.map((u) =>
                              u.id === unit.id
                                ? {
                                    ...u,
                                    topics: reorderOrderedItems(
                                      u.topics,
                                      tIdx,
                                      "down"
                                    ),
                                  }
                                : u
                            )
                          )
                        }
                        aria-label="Move topic down"
                        className="rounded p-1 text-[#7B7B7B] hover:bg-white disabled:opacity-30"
                      >
                        <ArrowDown size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setUnits((prev) => deleteTopicInUnits(prev, topic.id))
                        }
                        aria-label="Delete topic"
                        className="rounded p-1 text-[#7B7B7B] hover:text-[#DC2626]"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}

                  {unit.chapters?.map((ch) => (
                    <div
                      key={ch.id}
                      className="mt-2 space-y-1.5 rounded-xl border border-[#D4D4CE]/55 bg-white/75 p-2.5"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          value={ch.title}
                          onChange={(e) =>
                            setUnits((prev) =>
                              prev.map((u) =>
                                u.id === unit.id
                                  ? {
                                      ...u,
                                      chapters: u.chapters?.map((c) =>
                                        c.id === ch.id
                                          ? { ...c, title: e.target.value }
                                          : c
                                      ),
                                    }
                                  : u
                              )
                            )
                          }
                          placeholder="Chapter title"
                          className="flex-1 rounded-lg border border-[#D4D4CE]/55 bg-[#F7F7F5] px-2.5 py-1 text-xs font-medium text-[#111111]"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setUnits((prev) =>
                              appendTopicToUnit(
                                prev,
                                unit.id,
                                makeTopic("New topic", ch.topics.length),
                                ch.id
                              )
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-full bg-[#F1F1EE] px-2.5 py-1 text-[11px] font-medium text-[#111111]"
                        >
                          <Plus size={11} /> Topic
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setUnits((prev) =>
                              prev.map((u) =>
                                u.id === unit.id
                                  ? {
                                      ...u,
                                      chapters: u.chapters?.filter(
                                        (c) => c.id !== ch.id
                                      ),
                                    }
                                  : u
                              )
                            )
                          }
                          aria-label="Delete chapter"
                          className="rounded p-1 text-[#7B7B7B] hover:text-[#DC2626]"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                      {ch.topics.map((topic) => (
                        <div key={topic.id} className="flex items-center gap-1.5 pl-2">
                          <input
                            value={topic.title}
                            onChange={(e) =>
                              setUnits((prev) =>
                                updateTopicInUnits(prev, topic.id, (t) => ({
                                  ...t,
                                  title: e.target.value,
                                }))
                              )
                            }
                            className="flex-1 rounded-lg border border-[#D4D4CE]/55 bg-white px-2.5 py-1 text-xs text-[#111111]"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setUnits((prev) => deleteTopicInUnits(prev, topic.id))
                            }
                            aria-label="Delete topic"
                            className="rounded p-1 text-[#7B7B7B] hover:text-[#DC2626]"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  ))}

                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        setUnits((prev) =>
                          appendTopicToUnit(
                            prev,
                            unit.id,
                            makeTopic("New topic", unit.topics.length)
                          )
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-full border border-[#D4D4CE]/70 bg-white px-3 py-1 text-[11px] font-medium text-[#111111] hover:bg-[#EFEFE9]"
                    >
                      <Plus size={11} /> Add Topic
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            {mode !== "manual" ? (
              <button
                type="button"
                onClick={() => setStep("intake")}
                className="rounded-full bg-[#F1F1EE] px-4 py-2 text-xs font-medium text-[#111111]"
              >
                ← Back
              </button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full bg-[#F1F1EE] px-4 py-2 text-xs font-medium text-[#111111]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#111111] px-5 py-2 text-xs font-bold text-white hover:bg-[#2A2A2A]"
              >
                Create Exam Workspace
              </button>
            </div>
          </div>
        </form>
      )}
    </ModalDialog>
  );
}
