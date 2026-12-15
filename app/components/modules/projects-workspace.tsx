"use client";

import { useState, useSyncExternalStore } from "react";
import {
  CheckCircle2,
  Circle,
  ExternalLink,
  Flame,
  FolderKanban,
  Plus,
  Trash2,
} from "lucide-react";
import { useOsStore } from "@/app/lib/os-store";
import { toSafeExternalUrl } from "@/app/lib/security";
import { addDaysIso, daysUntil, formatShortDate, toIsoDate } from "@/app/lib/date-utils";
import type { Project, ProjectStatus } from "@/app/types/os";
import {
  EmptyState,
  ModalDialog,
  PageHero,
  ProgressBar,
  StatTile,
} from "../ui/glass-primitives";

const STATUSES: Array<ProjectStatus | "All"> = [
  "All",
  "Planning",
  "In Progress",
  "Shipped",
  "Paused",
];

function statusBadge(status: ProjectStatus) {
  if (status === "Shipped") return "bg-[#003D5E] text-[#CCE5FF]";
  if (status === "In Progress") return "bg-[#4A360A] text-[#FFDEA7]";
  if (status === "Paused") return "bg-[#303445] text-[#C2C5DB]";
  return "bg-[#25293A] text-[#8FCBFF]";
}

export default function ProjectsWorkspace() {
  const { state, updateState } = useOsStore();
  const [filterStatus, setFilterStatus] = useState<ProjectStatus | "All">("All");
  const [modalOpen, setModalOpen] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [techInput, setTechInput] = useState("");
  const [status, setStatus] = useState<ProjectStatus>("In Progress");
  const [startDate, setStartDate] = useState("");
  const [deadline, setDeadline] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [sprint21Day, setSprint21Day] = useState(true);
  const [milestonesText, setMilestonesText] = useState("");
  const [milestoneDraft, setMilestoneDraft] = useState<Record<string, string>>({});

  const todayIso = useSyncExternalStore(
    () => () => {},
    () => toIsoDate(new Date()),
    () => ""
  );

  const sprintStart = state.settings.sprint21StartDate || todayIso;
  const sprintEnd = sprintStart ? addDaysIso(sprintStart, 21) : "";
  const sprintDaysRemaining =
    sprintEnd && todayIso ? Math.max(0, daysUntil(sprintEnd, todayIso) ?? 0) : 21;

  const sprintProjects = state.projects.filter((p) => p.sprint21Day);
  const sprintShipped = sprintProjects.filter((p) => p.status === "Shipped").length;

  const visibleProjects = state.projects.filter(
    (p) => filterStatus === "All" || p.status === filterStatus
  );

  function handleCreateProject(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;

    const project: Project = {
      id: crypto.randomUUID(),
      name: name.trim(),
      description: description.trim(),
      technologies: techInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      status,
      startDate: startDate || todayIso,
      deadline,
      githubUrl: toSafeExternalUrl(githubUrl) ?? "",
      notes: notes.trim(),
      sprint21Day,
      sprintSlot: sprint21Day ? sprintProjects.length + 1 : undefined,
      milestones: milestonesText
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)
        .map((l) => ({ id: crypto.randomUUID(), title: l, completed: false })),
      createdAt: new Date().toISOString(),
    };

    updateState((prev) => ({ ...prev, projects: [project, ...prev.projects] }));
    setName("");
    setDescription("");
    setTechInput("");
    setDeadline("");
    setGithubUrl("");
    setNotes("");
    setMilestonesText("");
    setModalOpen(false);
  }

  function updateProjectStatus(id: string, nextStatus: ProjectStatus) {
    updateState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === id ? { ...p, status: nextStatus } : p
      ),
    }));
  }

  function toggleMilestone(projectId: string, milestoneId: string) {
    updateState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId
          ? {
              ...p,
              milestones: p.milestones.map((m) =>
                m.id === milestoneId ? { ...m, completed: !m.completed } : m
              ),
            }
          : p
      ),
    }));
  }

  function addMilestone(projectId: string) {
    const title = (milestoneDraft[projectId] ?? "").trim();
    if (!title) return;
    updateState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId
          ? {
              ...p,
              milestones: [
                ...p.milestones,
                { id: crypto.randomUUID(), title, completed: false },
              ],
            }
          : p
      ),
    }));
    setMilestoneDraft((prev) => ({ ...prev, [projectId]: "" }));
  }

  function deleteProject(id: string) {
    updateState((prev) => ({
      ...prev,
      projects: prev.projects.filter((p) => p.id !== id),
    }));
  }

  return (
    <div className="animate-enter pb-10">
      <PageHero
        title="Projects & 21-Day Sprint"
        description="Build real software, track milestones, link GitHub repositories, and execute your 10 Projects in 21 Days target."
        actions={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#C6B8FF] px-5 py-2 text-xs font-bold text-[#1D0E4D] hover:bg-[#DDD4FF]"
          >
            <Plus size={15} />
            New Project
          </button>
        }
      />

      <section className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile label="Total Projects" value={state.projects.length} />
        <StatTile
          label="Shipped"
          value={state.projects.filter((p) => p.status === "Shipped").length}
          tone="primary"
        />
        <StatTile
          label="21-Day Sprint"
          value={`${sprintShipped} / 10`}
          sublabel={`${sprintProjects.length} assigned · ${sprintDaysRemaining}d left`}
          tone="secondary"
        />
        <StatTile
          label="In Progress"
          value={state.projects.filter((p) => p.status === "In Progress").length}
          tone="tertiary"
        />
      </section>

      {/* 10 Projects in 21 Days Sprint Board */}
      <section className="glass-card mb-6 p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Flame size={18} className="text-[#DDD4FF]" />
              <h2 className="text-lg font-semibold text-[#DEE1F8]">
                10 Projects in 21 Days Challenge
              </h2>
            </div>
            <p className="mt-1 text-xs text-[#C2C5DB]">
              Started {sprintStart ? formatShortDate(sprintStart) : "Today"} ·{" "}
              {sprintShipped} shipped out of 10 slots
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs text-[#C2C5DB]">Sprint Start:</label>
            <input
              type="date"
              value={sprintStart}
              onChange={(e) =>
                updateState((prev) => ({
                  ...prev,
                  settings: {
                    ...prev.settings,
                    sprint21StartDate: e.target.value,
                  },
                }))
              }
              className="rounded-xl border border-[#424658]/60 bg-[#25293A] px-3 py-1 font-mono text-xs text-[#DEE1F8]"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5 lg:grid-cols-10">
          {Array.from({ length: 10 }).map((_, idx) => {
            const proj = sprintProjects[idx];
            const shipped = proj?.status === "Shipped";
            const active = proj?.status === "In Progress";
            return (
              <div
                key={`slot-${idx + 1}`}
                className={`rounded-xl border p-3 text-center transition ${
                  shipped
                    ? "border-[#C6B8FF]/60 bg-[#003D5E]/70"
                    : active
                      ? "border-[#E6C58D]/60 bg-[#4A360A]/60"
                      : "border-[#424658]/40 bg-[#171B2B]/60"
                }`}
              >
                <p className="font-mono text-[10px] text-[#8C90A4]">
                  #{String(idx + 1).padStart(2, "0")}
                </p>
                <p className="mt-1 truncate text-xs font-semibold text-[#DEE1F8]">
                  {proj ? proj.name : "Open Slot"}
                </p>
                <p className="mt-1 font-mono text-[10px] text-[#DDD4FF]">
                  {proj ? proj.status : "Unassigned"}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Filter Pills */}
      <div className="mb-5 flex flex-wrap gap-2">
        {STATUSES.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setFilterStatus(s)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              filterStatus === s
                ? "bg-[#DEE1F8] text-[#0F1322]"
                : "border border-[#424658]/50 bg-[#25293A]/75 text-[#C2C5DB] hover:text-[#DEE1F8]"
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {visibleProjects.length === 0 ? (
        <EmptyState
          icon={<FolderKanban size={30} />}
          title="No projects recorded yet"
          description="Add your first real software project—each card tracks tech stack, milestones, GitHub repo, linked tasks, and sprint status."
          action={
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#C6B8FF] px-4 py-2 text-xs font-bold text-[#1D0E4D]"
            >
              <Plus size={14} />
              Create Project
            </button>
          }
        />
      ) : (
        <section className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {visibleProjects.map((project) => {
            const doneM = project.milestones.filter((m) => m.completed).length;
            const pct = project.milestones.length
              ? Math.round((doneM / project.milestones.length) * 100)
              : project.status === "Shipped"
                ? 100
                : 0;
            const linkedTasks = state.tasks.filter(
              (t) => t.projectId === project.id
            );

            return (
              <article
                key={project.id}
                className="glass-card flex flex-col justify-between gap-4 p-6"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-lg font-semibold text-[#DEE1F8]">
                      {project.name}
                    </h3>
                    <div className="flex items-center gap-1">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusBadge(
                          project.status
                        )}`}
                      >
                        {project.status}
                      </span>
                      <button
                        type="button"
                        onClick={() => deleteProject(project.id)}
                        aria-label={`Delete ${project.name}`}
                        className="rounded-full p-1 text-[#8C90A4] hover:text-[#FFB4AB]"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {project.description && (
                    <p className="text-xs leading-5 text-[#C2C5DB]">
                      {project.description}
                    </p>
                  )}

                  {project.technologies.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {project.technologies.map((tech) => (
                        <span
                          key={tech}
                          className="rounded-full bg-[#25293A] px-2.5 py-0.5 font-mono text-[11px] text-[#C2C5DB]"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-[#8C90A4]">
                    {project.startDate && (
                      <span>Start: {formatShortDate(project.startDate)}</span>
                    )}
                    {project.deadline && (
                      <span className="text-[#E6C58D]">
                        Due: {formatShortDate(project.deadline)}
                      </span>
                    )}
                    {project.sprint21Day && (
                      <span className="text-[#DDD4FF]">21d Sprint</span>
                    )}
                  </div>

                  {/* Milestones */}
                  <div className="space-y-1.5 pt-1">
                    {project.milestones.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => toggleMilestone(project.id, m.id)}
                        className="flex w-full items-start gap-2 rounded-lg bg-[#25293A]/45 px-2.5 py-1.5 text-left text-xs hover:bg-[#25293A]"
                      >
                        {m.completed ? (
                          <CheckCircle2
                            size={15}
                            className="mt-0.5 shrink-0 text-[#DDD4FF]"
                          />
                        ) : (
                          <Circle
                            size={15}
                            className="mt-0.5 shrink-0 text-[#8C90A4]"
                          />
                        )}
                        <span
                          className={
                            m.completed
                              ? "text-[#8C90A4] line-through"
                              : "text-[#DEE1F8]"
                          }
                        >
                          {m.title}
                        </span>
                      </button>
                    ))}
                    <div className="flex gap-1.5 pt-1">
                      <input
                        type="text"
                        value={milestoneDraft[project.id] ?? ""}
                        onChange={(e) =>
                          setMilestoneDraft((prev) => ({
                            ...prev,
                            [project.id]: e.target.value,
                          }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addMilestone(project.id);
                          }
                        }}
                        placeholder="Add milestone..."
                        className="flex-1 rounded-lg border border-[#424658]/50 bg-[#25293A]/60 px-2.5 py-1 text-xs text-[#DEE1F8] outline-none focus:border-[#DDD4FF]"
                      />
                      <button
                        type="button"
                        onClick={() => addMilestone(project.id)}
                        className="rounded-lg bg-[#303445] px-2.5 py-1 text-xs font-semibold text-[#DDD4FF]"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {project.notes && (
                    <p className="rounded-xl bg-[#171B2B]/60 p-2.5 text-[11px] leading-5 text-[#C2C5DB]">
                      {project.notes}
                    </p>
                  )}
                </div>

                <div className="space-y-3 border-t border-[#424658]/40 pt-3">
                  <div className="flex items-center justify-between gap-2">
                    <select
                      value={project.status}
                      onChange={(e) =>
                        updateProjectStatus(
                          project.id,
                          e.target.value as ProjectStatus
                        )
                      }
                      aria-label="Project status"
                      className="rounded-lg border border-[#424658]/60 bg-[#25293A] px-2.5 py-1 text-xs text-[#DEE1F8]"
                    >
                      <option value="Planning">Planning</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Shipped">Shipped</option>
                      <option value="Paused">Paused</option>
                    </select>

                    <span className="font-mono text-xs text-[#DDD4FF] tabular-nums">
                      {pct}% · {linkedTasks.length} tasks
                    </span>
                  </div>

                  <ProgressBar
                    percent={pct}
                    tone={project.status === "Shipped" ? "primary" : "secondary"}
                  />

                  {(() => {
                    const safeUrl = toSafeExternalUrl(project.githubUrl);
                    return safeUrl ? (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#8FCBFF] hover:underline"
                      >
                        <ExternalLink size={12} />
                        {safeUrl.replace(/^https?:\/\//, "")}
                      </a>
                    ) : null;
                  })()}
                </div>
              </article>
            );
          })}
        </section>
      )}

      <ModalDialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="New Project"
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleCreateProject} className="flex flex-col gap-3.5">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#C2C5DB]">
              Project Name
            </label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Distributed Rate Limiter in Go"
              className="w-full rounded-xl border border-[#424658]/70 bg-[#25293A] px-3.5 py-2 text-sm text-[#DEE1F8]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#C2C5DB]">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Core architecture and problem solved..."
              className="w-full rounded-xl border border-[#424658]/70 bg-[#25293A] px-3.5 py-2 text-xs text-[#DEE1F8]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#C2C5DB]">
                Technologies (comma-separated)
              </label>
              <input
                value={techInput}
                onChange={(e) => setTechInput(e.target.value)}
                placeholder="Next.js, TypeScript, Postgres"
                className="w-full rounded-xl border border-[#424658]/70 bg-[#25293A] px-3 py-2 text-xs text-[#DEE1F8]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#C2C5DB]">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                className="w-full rounded-xl border border-[#424658]/70 bg-[#25293A] px-3 py-2 text-xs text-[#DEE1F8]"
              >
                <option value="Planning">Planning</option>
                <option value="In Progress">In Progress</option>
                <option value="Shipped">Shipped</option>
                <option value="Paused">Paused</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#C2C5DB]">
                Start Date
              </label>
              <input
                type="date"
                value={startDate || todayIso}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-xl border border-[#424658]/70 bg-[#25293A] px-3 py-2 font-mono text-xs text-[#DEE1F8]"
              />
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
              GitHub Repository URL
            </label>
            <input
              type="url"
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
              placeholder="https://github.com/username/repository"
              className="w-full rounded-xl border border-[#424658]/70 bg-[#25293A] px-3.5 py-2 font-mono text-xs text-[#DEE1F8]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#C2C5DB]">
              Milestones (one per line)
            </label>
            <textarea
              rows={2}
              value={milestonesText}
              onChange={(e) => setMilestonesText(e.target.value)}
              placeholder={"Design schema\nDeploy MVP\nWrite README"}
              className="w-full rounded-xl border border-[#424658]/70 bg-[#25293A] px-3.5 py-2 text-xs text-[#DEE1F8]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#C2C5DB]">
              Notes
            </label>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Architecture decisions or next step..."
              className="w-full rounded-xl border border-[#424658]/70 bg-[#25293A] px-3.5 py-2 text-xs text-[#DEE1F8]"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-[#DEE1F8]">
            <input
              type="checkbox"
              checked={sprint21Day}
              onChange={(e) => setSprint21Day(e.target.checked)}
              className="rounded border-[#424658] bg-[#25293A] text-[#C6B8FF]"
            />
            Count toward &ldquo;10 Projects in 21 Days&rdquo; sprint
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-full bg-[#25293A] px-4 py-2 text-xs font-semibold text-[#DEE1F8]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#C6B8FF] px-5 py-2 text-xs font-bold text-[#1D0E4D]"
            >
              Save Project
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
