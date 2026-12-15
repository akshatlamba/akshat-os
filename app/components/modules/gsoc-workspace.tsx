"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Circle,
  Code2,
  ExternalLink,
  Plus,
  Trash2,
} from "lucide-react";
import { useOsStore } from "@/app/lib/os-store";
import { toSafeExternalUrl } from "@/app/lib/security";
import type { GsocOrg } from "@/app/types/os";
import {
  EmptyState,
  ModalDialog,
  PageHero,
  ProgressBar,
  StatTile,
} from "../ui/glass-primitives";

export default function GsocWorkspace() {
  const { state, updateState } = useOsStore();
  const [modalOpen, setModalOpen] = useState(false);

  const [name, setName] = useState("");
  const [techStack, setTechStack] = useState("");
  const [repoUrl, setRepoUrl] = useState("");
  const [status, setStatus] = useState<GsocOrg["status"]>("Exploring");
  const [notes, setNotes] = useState("");
  const [milestoneDraft, setMilestoneDraft] = useState<Record<string, string>>({});

  const totalMerged = state.gsocOrgs.reduce((s, o) => s + o.prsMerged, 0);
  const totalOpen = state.gsocOrgs.reduce((s, o) => s + o.prsOpen, 0);
  const allMilestones = state.gsocOrgs.reduce(
    (s, o) => s + o.milestones.length,
    0
  );
  const doneMilestones = state.gsocOrgs.reduce(
    (s, o) => s + o.milestones.filter((m) => m.completed).length,
    0
  );
  const prepPct = allMilestones
    ? Math.round((doneMilestones / allMilestones) * 100)
    : 0;

  function createOrg(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    const org: GsocOrg = {
      id: crypto.randomUUID(),
      name: name.trim(),
      techStack: techStack
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      status,
      repoUrl: toSafeExternalUrl(repoUrl) ?? "",
      prsMerged: 0,
      prsOpen: 0,
      notes: notes.trim(),
      milestones: [
        { id: crypto.randomUUID(), title: "Build local dev environment", completed: false },
        { id: crypto.randomUUID(), title: "Land first good-first-issue PR", completed: false },
        { id: crypto.randomUUID(), title: "Discuss GSoC proposal with mentor", completed: false },
      ],
    };
    updateState((prev) => ({ ...prev, gsocOrgs: [org, ...prev.gsocOrgs] }));
    setName("");
    setTechStack("");
    setRepoUrl("");
    setNotes("");
    setModalOpen(false);
  }

  function adjustPrs(id: string, field: "prsMerged" | "prsOpen", delta: number) {
    updateState((prev) => ({
      ...prev,
      gsocOrgs: prev.gsocOrgs.map((o) =>
        o.id === id
          ? { ...o, [field]: Math.max(0, o[field] + delta) }
          : o
      ),
    }));
  }

  function updateStatus(id: string, nextStatus: GsocOrg["status"]) {
    updateState((prev) => ({
      ...prev,
      gsocOrgs: prev.gsocOrgs.map((o) =>
        o.id === id ? { ...o, status: nextStatus } : o
      ),
    }));
  }

  function toggleMilestone(orgId: string, milestoneId: string) {
    updateState((prev) => ({
      ...prev,
      gsocOrgs: prev.gsocOrgs.map((o) =>
        o.id === orgId
          ? {
              ...o,
              milestones: o.milestones.map((m) =>
                m.id === milestoneId ? { ...m, completed: !m.completed } : m
              ),
            }
          : o
      ),
    }));
  }

  function addMilestone(orgId: string) {
    const text = (milestoneDraft[orgId] ?? "").trim();
    if (!text) return;
    updateState((prev) => ({
      ...prev,
      gsocOrgs: prev.gsocOrgs.map((o) =>
        o.id === orgId
          ? {
              ...o,
              milestones: [
                ...o.milestones,
                { id: crypto.randomUUID(), title: text, completed: false },
              ],
            }
          : o
      ),
    }));
    setMilestoneDraft((prev) => ({ ...prev, [orgId]: "" }));
  }

  function deleteOrg(id: string) {
    updateState((prev) => ({
      ...prev,
      gsocOrgs: prev.gsocOrgs.filter((o) => o.id !== id),
    }));
  }

  return (
    <div className="animate-enter pb-10">
      <PageHero
        title="GSoC Preparation"
        description="Track target open-source organizations, merged PRs, active issues, and GSoC proposal milestones."
        actions={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#C6B8FF] px-5 py-2 text-xs font-bold text-[#1D0E4D] hover:bg-[#DDD4FF]"
          >
            <Plus size={15} />
            Add Target Org
          </button>
        }
      />

      <section className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile label="Target Orgs" value={state.gsocOrgs.length} />
        <StatTile label="Merged PRs" value={totalMerged} tone="primary" />
        <StatTile label="Open PRs" value={totalOpen} tone="secondary" />
        <StatTile label="Proposal Prep" value={`${prepPct}%`} tone="tertiary" />
      </section>

      {state.gsocOrgs.length === 0 ? (
        <EmptyState
          icon={<Code2 size={30} />}
          title="No GSoC organizations shortlisted yet"
          description="Add 2–3 organizations aligned with your Java, C, Web, or AI stack and track every real PR and proposal milestone."
          action={
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="rounded-full bg-[#C6B8FF] px-4 py-2 text-xs font-bold text-[#1D0E4D]"
            >
              + Add Target Org
            </button>
          }
        />
      ) : (
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {state.gsocOrgs.map((org) => {
            const done = org.milestones.filter((m) => m.completed).length;
            const pct = org.milestones.length
              ? Math.round((done / org.milestones.length) * 100)
              : 0;

            return (
              <article key={org.id} className="glass-card flex flex-col gap-4 p-6">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-display text-2xl font-medium text-[#DEE1F8]">
                      {org.name}
                    </h2>
                    {(() => {
                      const safeUrl = toSafeExternalUrl(org.repoUrl);
                      return safeUrl ? (
                        <a
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1 inline-flex items-center gap-1 font-mono text-xs text-[#8FCBFF] hover:underline"
                        >
                          {safeUrl.replace(/^https?:\/\//, "")}
                          <ExternalLink size={12} />
                        </a>
                      ) : null;
                    })()}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <select
                      value={org.status}
                      onChange={(e) =>
                        updateStatus(org.id, e.target.value as GsocOrg["status"])
                      }
                      aria-label="Organization status"
                      className="rounded-full border border-[#424658]/60 bg-[#25293A] px-3 py-1 text-xs text-[#DDD4FF]"
                    >
                      <option value="Exploring">Exploring</option>
                      <option value="Shortlist">Shortlist</option>
                      <option value="Active">Active</option>
                      <option value="Proposal">Proposal</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => deleteOrg(org.id)}
                      aria-label="Delete org"
                      className="rounded-full p-1.5 text-[#8C90A4] hover:text-[#FFB4AB]"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {org.techStack.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {org.techStack.map((t) => (
                      <span
                        key={t}
                        className="rounded-full bg-[#25293A] px-2.5 py-0.5 font-mono text-[11px] text-[#C2C5DB]"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div className="glass-subcard flex items-center justify-between px-3 py-2.5">
                    <span className="text-xs text-[#C2C5DB]">Merged PRs</span>
                    <div className="flex items-center gap-2 font-mono text-sm">
                      <button
                        type="button"
                        onClick={() => adjustPrs(org.id, "prsMerged", -1)}
                        className="h-6 w-6 rounded-full bg-[#303445] text-xs"
                      >
                        -
                      </button>
                      <span className="text-[#DDD4FF]">{org.prsMerged}</span>
                      <button
                        type="button"
                        onClick={() => adjustPrs(org.id, "prsMerged", 1)}
                        className="h-6 w-6 rounded-full bg-[#003D5E] text-xs text-[#CCE5FF]"
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <div className="glass-subcard flex items-center justify-between px-3 py-2.5">
                    <span className="text-xs text-[#C2C5DB]">Open PRs</span>
                    <div className="flex items-center gap-2 font-mono text-sm">
                      <button
                        type="button"
                        onClick={() => adjustPrs(org.id, "prsOpen", -1)}
                        className="h-6 w-6 rounded-full bg-[#303445] text-xs"
                      >
                        -
                      </button>
                      <span className="text-[#E6C58D]">{org.prsOpen}</span>
                      <button
                        type="button"
                        onClick={() => adjustPrs(org.id, "prsOpen", 1)}
                        className="h-6 w-6 rounded-full bg-[#4A360A] text-xs text-[#FFDEA7]"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>

                <ul className="space-y-1.5">
                  {org.milestones.map((m) => (
                    <li key={m.id}>
                      <button
                        type="button"
                        onClick={() => toggleMilestone(org.id, m.id)}
                        className="flex w-full items-center gap-2 rounded-lg bg-[#25293A]/45 px-3 py-1.5 text-left text-xs hover:bg-[#25293A]"
                      >
                        {m.completed ? (
                          <CheckCircle2 size={15} className="text-[#DDD4FF]" />
                        ) : (
                          <Circle size={15} className="text-[#8C90A4]" />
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
                    </li>
                  ))}
                </ul>

                <div className="flex gap-2">
                  <input
                    value={milestoneDraft[org.id] ?? ""}
                    onChange={(e) =>
                      setMilestoneDraft((prev) => ({
                        ...prev,
                        [org.id]: e.target.value,
                      }))
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addMilestone(org.id);
                      }
                    }}
                    placeholder="Add GSoC milestone..."
                    className="flex-1 rounded-xl border border-[#424658]/50 bg-[#25293A]/60 px-3 py-1.5 text-xs text-[#DEE1F8]"
                  />
                  <button
                    type="button"
                    onClick={() => addMilestone(org.id)}
                    className="rounded-xl bg-[#303445] px-3 py-1.5 text-xs font-semibold text-[#DDD4FF]"
                  >
                    Add
                  </button>
                </div>

                <div className="space-y-1.5 border-t border-[#424658]/35 pt-3">
                  <div className="flex justify-between font-mono text-[11px] text-[#8C90A4]">
                    <span>Readiness</span>
                    <span className="text-[#DDD4FF]">{pct}%</span>
                  </div>
                  <ProgressBar percent={pct} />
                </div>
              </article>
            );
          })}
        </section>
      )}

      <ModalDialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Target GSoC Organization"
      >
        <form onSubmit={createOrg} className="flex flex-col gap-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#C2C5DB]">
              Organization Name
            </label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., CNCF / Apache / Jenkins"
              className="w-full rounded-xl border border-[#424658]/70 bg-[#25293A] px-3.5 py-2 text-sm text-[#DEE1F8]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#C2C5DB]">
              Tech Stack (comma-separated)
            </label>
            <input
              value={techStack}
              onChange={(e) => setTechStack(e.target.value)}
              placeholder="Java, TypeScript, Docker"
              className="w-full rounded-xl border border-[#424658]/70 bg-[#25293A] px-3.5 py-2 text-xs text-[#DEE1F8]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#C2C5DB]">
                Repository URL
              </label>
              <input
                type="url"
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                placeholder="https://github.com/..."
                className="w-full rounded-xl border border-[#424658]/70 bg-[#25293A] px-3 py-2 font-mono text-xs text-[#DEE1F8]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#C2C5DB]">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as GsocOrg["status"])}
                className="w-full rounded-xl border border-[#424658]/70 bg-[#25293A] px-3 py-2 text-xs text-[#DEE1F8]"
              >
                <option value="Exploring">Exploring</option>
                <option value="Shortlist">Shortlist</option>
                <option value="Active">Active</option>
                <option value="Proposal">Proposal</option>
              </select>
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
              Add Org
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
