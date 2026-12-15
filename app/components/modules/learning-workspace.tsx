"use client";

import { useState, useSyncExternalStore } from "react";
import {
  BookOpen,
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  Plus,
  Trash2,
} from "lucide-react";
import { useOsStore } from "@/app/lib/os-store";
import { toSafeExternalUrl } from "@/app/lib/security";
import { toIsoDate } from "@/app/lib/date-utils";
import type { SkillTrack } from "@/app/types/os";
import {
  EmptyState,
  ModalDialog,
  PageHero,
  ProgressBar,
  StatTile,
} from "../ui/glass-primitives";

export default function LearningWorkspace() {
  const { state, updateState } = useOsStore();
  const [selectedSkillId, setSelectedSkillId] = useState<string>(
    state.skills[0]?.id ?? ""
  );
  const [newSkillModal, setNewSkillModal] = useState(false);

  const [skillName, setSkillName] = useState("");
  const [skillCategory, setSkillCategory] = useState("Engineering");
  const [targetHours, setTargetHours] = useState(50);

  const [topicInput, setTopicInput] = useState("");
  const [resourceTitle, setResourceTitle] = useState("");
  const [resourceUrl, setResourceUrl] = useState("");
  const [logHoursInput, setLogHoursInput] = useState("1.5");
  const [logTitleInput, setLogTitleInput] = useState("");

  const todayIso = useSyncExternalStore(
    () => () => {},
    () => toIsoDate(new Date()),
    () => ""
  );

  const selectedSkill =
    state.skills.find((s) => s.id === selectedSkillId) ?? state.skills[0];

  const totalHours = state.skills.reduce((sum, s) => sum + s.hoursLogged, 0);
  const completedTopics = state.skills.reduce(
    (sum, s) => sum + s.topics.filter((t) => t.completed).length,
    0
  );
  const totalTopics = state.skills.reduce((sum, s) => sum + s.topics.length, 0);
  const overallPct = totalTopics
    ? Math.round((completedTopics / totalTopics) * 100)
    : 0;

  function createSkill(e: React.FormEvent) {
    e.preventDefault();
    if (!skillName.trim()) return;
    const item: SkillTrack = {
      id: crypto.randomUUID(),
      name: skillName.trim(),
      category: skillCategory,
      level: "Beginner",
      hoursLogged: 0,
      targetHours: Number(targetHours) || 50,
      topics: [],
      resources: [],
      notes: "",
      linkedProjectIds: [],
    };
    updateState((prev) => ({ ...prev, skills: [...prev.skills, item] }));
    setSelectedSkillId(item.id);
    setSkillName("");
    setNewSkillModal(false);
  }

  function toggleTopic(skillId: string, topicId: string) {
    updateState((prev) => ({
      ...prev,
      skills: prev.skills.map((s) =>
        s.id === skillId
          ? {
              ...s,
              topics: s.topics.map((t) =>
                t.id === topicId ? { ...t, completed: !t.completed } : t
              ),
            }
          : s
      ),
    }));
  }

  function addTopic(skillId: string) {
    const title = topicInput.trim();
    if (!title) return;
    updateState((prev) => ({
      ...prev,
      skills: prev.skills.map((s) =>
        s.id === skillId
          ? {
              ...s,
              topics: [
                ...s.topics,
                { id: crypto.randomUUID(), title, completed: false },
              ],
            }
          : s
      ),
    }));
    setTopicInput("");
  }

  function addResource(skillId: string) {
    if (!resourceTitle.trim()) return;
    updateState((prev) => ({
      ...prev,
      skills: prev.skills.map((s) =>
        s.id === skillId
          ? {
              ...s,
              resources: [
                ...s.resources,
                {
                  id: crypto.randomUUID(),
                  title: resourceTitle.trim(),
                  url: toSafeExternalUrl(resourceUrl) ?? "",
                  completed: false,
                },
              ],
            }
          : s
      ),
    }));
    setResourceTitle("");
    setResourceUrl("");
  }

  function logStudyHours(skillId: string) {
    const hrs = Number(logHoursInput);
    if (!hrs || hrs <= 0) return;
    const skill = state.skills.find((s) => s.id === skillId);
    if (!skill) return;

    updateState((prev) => ({
      ...prev,
      skills: prev.skills.map((s) =>
        s.id === skillId
          ? { ...s, hoursLogged: Number((s.hoursLogged + hrs).toFixed(2)) }
          : s
      ),
      studyLogs: [
        {
          id: crypto.randomUUID(),
          domain: skill.name.toLowerCase().includes("dsa") ||
            skill.name.toLowerCase().includes("java") ||
            skill.name.toLowerCase().includes("c ") ||
            skill.name.toLowerCase().includes("competitive")
            ? "coding"
            : "learning",
          topicId: skill.id,
          title: logTitleInput.trim() || `${skill.name} study session`,
          hours: hrs,
          date: todayIso,
        },
        ...prev.studyLogs,
      ],
    }));
    setLogTitleInput("");
  }

  function updateNotes(skillId: string, notes: string) {
    updateState((prev) => ({
      ...prev,
      skills: prev.skills.map((s) => (s.id === skillId ? { ...s, notes } : s)),
    }));
  }

  function updateLevel(
    skillId: string,
    level: SkillTrack["level"]
  ) {
    updateState((prev) => ({
      ...prev,
      skills: prev.skills.map((s) => (s.id === skillId ? { ...s, level } : s)),
    }));
  }

  function toggleLinkedProject(skillId: string, projectId: string) {
    updateState((prev) => ({
      ...prev,
      skills: prev.skills.map((s) => {
        if (s.id !== skillId) return s;
        const exists = s.linkedProjectIds.includes(projectId);
        return {
          ...s,
          linkedProjectIds: exists
            ? s.linkedProjectIds.filter((id) => id !== projectId)
            : [...s.linkedProjectIds, projectId],
        };
      }),
    }));
  }

  return (
    <div className="animate-enter pb-10">
      <PageHero
        title="Learning & Skills"
        description="Structured mastery across programming languages, algorithms, engineering stacks, and custom skill tracks."
        actions={
          <button
            type="button"
            onClick={() => setNewSkillModal(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#C6B8FF] px-5 py-2 text-xs font-bold text-[#1D0E4D] hover:bg-[#DDD4FF]"
          >
            <Plus size={15} />
            Add Skill Track
          </button>
        }
      />

      <section className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile label="Skill Tracks" value={state.skills.length} />
        <StatTile
          label="Total Hours Logged"
          value={`${totalHours}h`}
          tone="primary"
        />
        <StatTile
          label="Topics Completed"
          value={`${completedTopics} / ${totalTopics}`}
          tone="secondary"
        />
        <StatTile
          label="Mastery Progress"
          value={`${overallPct}%`}
          tone="tertiary"
        />
      </section>

      {state.skills.length === 0 ? (
        <EmptyState
          icon={<BookOpen size={30} />}
          title="No skill tracks added yet"
          description="Create your first learning track to organize topics, study hours, resources, and notes."
          action={
            <button
              type="button"
              onClick={() => setNewSkillModal(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#C6B8FF] px-4 py-2 text-xs font-bold text-[#1D0E4D] hover:bg-[#DDD4FF]"
            >
              <Plus size={14} /> Add Skill Track
            </button>
          }
        />
      ) : (
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* Left List of Skills */}
        <section className="glass-card space-y-2.5 p-5 lg:col-span-5">
          <h2 className="mb-3 text-base font-semibold text-[#DEE1F8]">
            Skill Matrix
          </h2>
          {state.skills.map((skill) => {
            const done = skill.topics.filter((t) => t.completed).length;
            const pct = skill.topics.length
              ? Math.round((done / skill.topics.length) * 100)
              : 0;
            const active = selectedSkill?.id === skill.id;

            return (
              <button
                key={skill.id}
                type="button"
                onClick={() => setSelectedSkillId(skill.id)}
                className={`w-full rounded-2xl border p-4 text-left transition ${
                  active
                    ? "border-[#DDD4FF]/60 bg-[#25293A]/90"
                    : "border-[#424658]/40 bg-[#202333]/60 hover:border-[#DDD4FF]/30"
                }`}
              >
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#DEE1F8]">
                    {skill.name}
                  </span>
                  <span className="font-mono text-xs text-[#DDD4FF]">
                    {pct}% · {skill.hoursLogged}h
                  </span>
                </div>
                <div className="mb-2 flex items-center justify-between text-[11px] text-[#8C90A4]">
                  <span>
                    {skill.category} · {skill.level}
                  </span>
                  <span className="font-mono">
                    {done}/{skill.topics.length} topics
                  </span>
                </div>
                <ProgressBar percent={pct} height="h-1.5" />
              </button>
            );
          })}
        </section>

        {/* Selected Skill Detail Workspace */}
        {selectedSkill && (
          <section className="glass-card space-y-5 p-6 lg:col-span-7">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#424658]/40 pb-4">
              <div>
                <p className="font-mono text-xs uppercase tracking-wider text-[#8FCBFF]">
                  {selectedSkill.category}
                </p>
                <h2 className="font-display text-3xl font-medium text-[#DEE1F8]">
                  {selectedSkill.name}
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={selectedSkill.level}
                  onChange={(e) =>
                    updateLevel(
                      selectedSkill.id,
                      e.target.value as SkillTrack["level"]
                    )
                  }
                  aria-label="Skill level"
                  className="rounded-xl border border-[#424658]/60 bg-[#25293A] px-3 py-1.5 text-xs text-[#DEE1F8]"
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
                <button
                  type="button"
                  onClick={() =>
                    updateState((prev) => ({
                      ...prev,
                      skills: prev.skills.filter((s) => s.id !== selectedSkill.id),
                    }))
                  }
                  aria-label="Delete skill track"
                  className="rounded-full p-2 text-[#8C90A4] hover:bg-[#93000A]/50 hover:text-[#FFDAD6]"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>

            {/* Log Study Hours */}
            <div className="glass-subcard p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-[#DEE1F8]">
                  <Clock size={14} className="text-[#DDD4FF]" />
                  Log Learning Session
                </span>
                <span className="font-mono text-xs text-[#DDD4FF]">
                  {selectedSkill.hoursLogged}h / {selectedSkill.targetHours}h target
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={logTitleInput}
                  onChange={(e) => setLogTitleInput(e.target.value)}
                  placeholder="What did you study or practice?"
                  className="min-w-[180px] flex-1 rounded-xl border border-[#424658]/60 bg-[#171B2B] px-3 py-1.5 text-xs text-[#DEE1F8]"
                />
                <input
                  type="number"
                  step="0.5"
                  min="0.25"
                  value={logHoursInput}
                  onChange={(e) => setLogHoursInput(e.target.value)}
                  className="w-20 rounded-xl border border-[#424658]/60 bg-[#171B2B] px-3 py-1.5 font-mono text-xs text-[#DEE1F8]"
                />
                <button
                  type="button"
                  onClick={() => logStudyHours(selectedSkill.id)}
                  className="rounded-xl bg-[#C6B8FF] px-4 py-1.5 text-xs font-bold text-[#1D0E4D] hover:bg-[#DDD4FF]"
                >
                  + Log Hours
                </button>
              </div>
            </div>

            {/* Topics Completed / Pending */}
            <div>
              <h3 className="mb-2.5 text-sm font-semibold text-[#DEE1F8]">
                Topics Checklist
              </h3>
              <ul className="mb-2.5 space-y-1.5">
                {selectedSkill.topics.map((topic) => (
                  <li key={topic.id}>
                    <button
                      type="button"
                      onClick={() => toggleTopic(selectedSkill.id, topic.id)}
                      className="flex w-full items-center gap-2.5 rounded-xl bg-[#25293A]/55 px-3 py-2 text-left text-xs hover:bg-[#25293A]"
                    >
                      {topic.completed ? (
                        <CheckCircle2 size={16} className="text-[#DDD4FF]" />
                      ) : (
                        <Circle size={16} className="text-[#8C90A4]" />
                      )}
                      <span
                        className={
                          topic.completed
                            ? "text-[#8C90A4] line-through"
                            : "text-[#DEE1F8]"
                        }
                      >
                        {topic.title}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <div className="flex gap-2">
                <input
                  value={topicInput}
                  onChange={(e) => setTopicInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addTopic(selectedSkill.id);
                    }
                  }}
                  placeholder="Add topic (e.g., Dijkstra & Bellman-Ford)..."
                  className="flex-1 rounded-xl border border-[#424658]/60 bg-[#25293A]/70 px-3 py-2 text-xs text-[#DEE1F8]"
                />
                <button
                  type="button"
                  onClick={() => addTopic(selectedSkill.id)}
                  className="rounded-xl bg-[#303445] px-4 py-2 text-xs font-semibold text-[#DDD4FF]"
                >
                  Add Topic
                </button>
              </div>
            </div>

            {/* Learning Resources */}
            <div>
              <h3 className="mb-2 text-sm font-semibold text-[#DEE1F8]">
                Learning Resources
              </h3>
              {selectedSkill.resources.length > 0 && (
                <ul className="mb-2.5 space-y-1.5">
                  {selectedSkill.resources.map((res) => (
                    <li
                      key={res.id}
                      className="flex items-center justify-between rounded-xl bg-[#25293A]/45 px-3 py-2 text-xs"
                    >
                      <span className="text-[#DEE1F8]">{res.title}</span>
                      {(() => {
                        const safeUrl = toSafeExternalUrl(res.url);
                        return safeUrl ? (
                          <a
                            href={safeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-mono text-[11px] text-[#8FCBFF] hover:underline"
                          >
                            Open <ExternalLink size={12} />
                          </a>
                        ) : null;
                      })()}
                    </li>
                  ))}
                </ul>
              )}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                <input
                  value={resourceTitle}
                  onChange={(e) => setResourceTitle(e.target.value)}
                  placeholder="Resource title (e.g., Striver A2Z / Java Docs)"
                  className="rounded-xl border border-[#424658]/60 bg-[#25293A]/70 px-3 py-2 text-xs text-[#DEE1F8] sm:col-span-5"
                />
                <input
                  value={resourceUrl}
                  onChange={(e) => setResourceUrl(e.target.value)}
                  placeholder="https://..."
                  className="rounded-xl border border-[#424658]/60 bg-[#25293A]/70 px-3 py-2 font-mono text-xs text-[#DEE1F8] sm:col-span-5"
                />
                <button
                  type="button"
                  onClick={() => addResource(selectedSkill.id)}
                  className="rounded-xl bg-[#303445] px-3 py-2 text-xs font-semibold text-[#DDD4FF] sm:col-span-2"
                >
                  Add
                </button>
              </div>
            </div>

            {/* Linked Projects + Notes */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#C2C5DB]">
                  Linked Projects
                </h3>
                {state.projects.length === 0 ? (
                  <p className="text-xs text-[#8C90A4]">
                    Create projects in the Projects tab to link them here.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {state.projects.map((p) => {
                      const linked = selectedSkill.linkedProjectIds.includes(p.id);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => toggleLinkedProject(selectedSkill.id, p.id)}
                          className={`rounded-full px-3 py-1 text-xs transition ${
                            linked
                              ? "bg-[#003D5E] text-[#CCE5FF]"
                              : "border border-[#424658]/60 bg-[#25293A] text-[#C2C5DB]"
                          }`}
                        >
                          {p.name}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#C2C5DB]">
                  Notes
                </h3>
                <textarea
                  rows={3}
                  value={selectedSkill.notes}
                  onChange={(e) => updateNotes(selectedSkill.id, e.target.value)}
                  placeholder="Key takeaways, pitfalls, revision cues..."
                  className="w-full rounded-xl border border-[#424658]/60 bg-[#25293A]/70 p-3 text-xs text-[#DEE1F8] outline-none focus:border-[#DDD4FF]"
                />
              </div>
            </div>
          </section>
        )}
      </div>
      )}

      <ModalDialog
        open={newSkillModal}
        onClose={() => setNewSkillModal(false)}
        title="Add Skill Track"
      >
        <form onSubmit={createSkill} className="flex flex-col gap-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#C2C5DB]">
              Skill Name
            </label>
            <input
              required
              value={skillName}
              onChange={(e) => setSkillName(e.target.value)}
              placeholder="e.g., Rust / SQL / Docker"
              className="w-full rounded-xl border border-[#424658]/70 bg-[#25293A] px-3.5 py-2 text-sm text-[#DEE1F8]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#C2C5DB]">
                Category
              </label>
              <input
                value={skillCategory}
                onChange={(e) => setSkillCategory(e.target.value)}
                className="w-full rounded-xl border border-[#424658]/70 bg-[#25293A] px-3 py-2 text-xs text-[#DEE1F8]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#C2C5DB]">
                Target Hours
              </label>
              <input
                type="number"
                min={5}
                value={targetHours}
                onChange={(e) => setTargetHours(Number(e.target.value))}
                className="w-full rounded-xl border border-[#424658]/70 bg-[#25293A] px-3 py-2 font-mono text-xs text-[#DEE1F8]"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setNewSkillModal(false)}
              className="rounded-full bg-[#25293A] px-4 py-2 text-xs text-[#DEE1F8]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#C6B8FF] px-5 py-2 text-xs font-bold text-[#1D0E4D]"
            >
              Create Track
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
