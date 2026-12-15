"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import {
  ExternalLink,
  GitBranch,
  GitCommitHorizontal,
  GitPullRequest,
  RefreshCw,
  Star,
} from "lucide-react";
import { useOsStore } from "@/app/lib/os-store";
import { addDaysIso, formatShortDate, toIsoDate } from "@/app/lib/date-utils";
import { EmptyState, PageHero, StatTile } from "../ui/glass-primitives";

interface GitHubApiPayload {
  profile: {
    login: string;
    name: string | null;
    avatarUrl: string;
    bio: string | null;
    htmlUrl: string;
    publicRepos: number;
    followers: number;
    following: number;
  };
  repos: Array<{
    id: number;
    name: string;
    fullName: string;
    url: string;
    description: string | null;
    language: string | null;
    stars: number;
    forks: number;
    updatedAt: string;
    fork: boolean;
  }>;
  events: Array<{
    id: string;
    type: string;
    repo: string;
    createdAt: string;
    commitCount: number;
    commitMessage: string | null;
    prTitle: string | null;
  }>;
  dailyActivity: Record<string, number>;
  stats: {
    recentCommits: number;
    recentPrEvents: number;
    recentEvents: number;
    activeDaysInWindow: number;
  };
  fetchedAt: string;
  error?: string;
}

export default function GitHubWorkspace() {
  const { state, updateState } = useOsStore();
  const [usernameInput, setUsernameInput] = useState(
    state.settings.githubUsername || "akshatlamba"
  );
  const [data, setData] = useState<GitHubApiPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const todayIso = useSyncExternalStore(
    () => () => {},
    () => toIsoDate(new Date()),
    () => ""
  );

  const activeHandle = state.settings.githubUsername || "akshatlamba";

  const fetchGitHub = useCallback(async (handle: string) => {
    const clean = handle.trim();
    if (!clean) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/github?username=${encodeURIComponent(clean)}`);
      const json = (await res.json()) as GitHubApiPayload;
      if (!res.ok || json.error) {
        setError(json.error ?? "Failed to fetch GitHub data.");
        setData(null);
      } else {
        setData(json);
      }
    } catch {
      setError("Network error while reaching GitHub API.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const clean = activeHandle.trim();
    if (!clean) return;

    fetch(`/api/github?username=${encodeURIComponent(clean)}`)
      .then(async (res) => {
        const json = (await res.json()) as GitHubApiPayload;
        if (!active) return;
        if (!res.ok || json.error) {
          setError(json.error ?? "Failed to fetch GitHub data.");
          setData(null);
        } else {
          setError(null);
          setData(json);
        }
      })
      .catch(() => {
        if (active) setError("Network error while reaching GitHub API.");
      });

    return () => {
      active = false;
    };
  }, [activeHandle]);

  function handleSaveUsername(e: React.FormEvent) {
    e.preventDefault();
    const clean = usernameInput.trim();
    if (!clean) return;
    updateState((prev) => ({
      ...prev,
      settings: { ...prev.settings, githubUsername: clean },
    }));
  }

  // Last 42 days (6 weeks) real observed activity from GitHub public events API
  const heatmapDays = todayIso
    ? Array.from({ length: 42 }).map((_, idx) => {
        const iso = addDaysIso(todayIso, -(41 - idx));
        const count = data?.dailyActivity?.[iso] ?? 0;
        return { iso, count };
      })
    : [];

  return (
    <div className="animate-enter pb-10">
      <PageHero
        title="GitHub & Contributions"
        description="Real contribution history, public repositories, and open-source momentum pulled directly from the official GitHub API."
        actions={
          <form onSubmit={handleSaveUsername} className="flex items-center gap-2">
            <input
              value={usernameInput}
              onChange={(e) => setUsernameInput(e.target.value)}
              placeholder="GitHub username"
              className="w-40 rounded-full border border-[#424936]/70 bg-[#272C1F]/80 px-4 py-1.5 font-mono text-xs text-[#E0E4D2] outline-none focus:border-[#CCFF80]"
            />
            <button
              type="submit"
              className="rounded-full bg-[#A3E635] px-4 py-1.5 text-xs font-bold text-[#213600] hover:bg-[#CCFF80]"
            >
              Sync
            </button>
            <button
              type="button"
              onClick={() => fetchGitHub(state.settings.githubUsername || "akshatlamba")}
              aria-label="Refresh GitHub data"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[#424936]/60 bg-[#272C1F] text-[#CCFF80]"
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            </button>
          </form>
        }
      />

      {error && (
        <div className="mb-6 rounded-2xl border border-[#FFB4AB]/40 bg-[#93000A]/30 p-4 text-xs text-[#FFDAD6]">
          {error} (Unauthenticated GitHub API requests are rate-limited to 60/hour;
          set <code className="font-mono">GITHUB_TOKEN</code> in{" "}
          <code className="font-mono">.env.local</code> for higher limits.)
        </div>
      )}

      <section className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile
          label="Public Repositories"
          value={data?.profile.publicRepos ?? "--"}
          sublabel={data?.profile.login ? `@${data.profile.login}` : "GitHub API"}
          tone="primary"
        />
        <StatTile
          label="Recent Push Commits"
          value={data?.stats.recentCommits ?? "--"}
          sublabel="Observed in public events"
          tone="secondary"
        />
        <StatTile
          label="Active Days (Window)"
          value={data?.stats.activeDaysInWindow ?? "--"}
          sublabel="Honest API event days"
          tone="tertiary"
        />
        <StatTile
          label="GSoC Orgs Tracked"
          value={state.gsocOrgs.length}
          sublabel="Manage in GSoC Prep"
        />
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Real Activity Matrix */}
        <article className="glass-card p-6 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-[#E0E4D2]">
                Observed Public Event Heatmap (Last 42 Days)
              </h2>
              <p className="mt-0.5 text-xs text-[#C2CAB0]">
                Built strictly from live GitHub public events—no fabricated green squares.
              </p>
            </div>
            {data?.profile.htmlUrl && (
              <a
                href={data.profile.htmlUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-mono text-xs text-[#CCFF80] hover:underline"
              >
                github.com/{data.profile.login}
                <ExternalLink size={12} />
              </a>
            )}
          </div>

          <div className="grid grid-cols-7 gap-2">
            {heatmapDays.map((cell) => {
              const tone =
                cell.count === 0
                  ? "bg-[#32362A]/70 text-[#8C947C]"
                  : cell.count === 1
                    ? "bg-[#355102] text-[#D8FE9E]"
                    : cell.count <= 3
                      ? "bg-[#AED278]/75 text-[#213600]"
                      : "bg-[#CCFF80] text-[#213600]";
              return (
                <div
                  key={cell.iso}
                  title={`${cell.iso}: ${cell.count} public events`}
                  className={`flex h-10 flex-col items-center justify-center rounded-lg font-mono text-[10px] ${tone}`}
                >
                  <span>{cell.iso.slice(8)}</span>
                  <span className="text-[9px] opacity-80">
                    {cell.count > 0 ? cell.count : "·"}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-5 border-t border-[#424936]/40 pt-4">
            <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#C2CAB0]">
              Recent GitHub Events
            </h3>
            {!data || data.events.length === 0 ? (
              <p className="text-xs text-[#8C947C]">
                {loading
                  ? "Loading live GitHub events..."
                  : "No recent public events returned by GitHub API for this window."}
              </p>
            ) : (
              <ul className="space-y-2">
                {data.events.slice(0, 6).map((ev) => (
                  <li
                    key={ev.id}
                    className="glass-subcard flex items-center justify-between gap-3 px-3 py-2 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      {ev.type === "PullRequestEvent" ? (
                        <GitPullRequest size={14} className="shrink-0 text-[#CCFF80]" />
                      ) : (
                        <GitCommitHorizontal size={14} className="shrink-0 text-[#AED278]" />
                      )}
                      <span className="truncate text-[#E0E4D2]">
                        <span className="font-mono text-[#CCFF80]">{ev.repo}</span>
                        {ev.commitMessage
                          ? ` — ${ev.commitMessage}`
                          : ev.prTitle
                            ? ` — ${ev.prTitle}`
                            : ` (${ev.type.replace("Event", "")})`}
                      </span>
                    </div>
                    <span className="shrink-0 font-mono text-[11px] text-[#8C947C]">
                      {formatShortDate(ev.createdAt.slice(0, 10))}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </article>

        {/* Repositories + Open Source Link */}
        <article className="glass-card flex flex-col justify-between gap-4 p-6 lg:col-span-5">
          <div>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#E0E4D2]">
                Repositories
              </h2>
              <Link
                href="/gsoc"
                className="text-xs font-semibold text-[#CCFF80] hover:underline"
              >
                GSoC Prep →
              </Link>
            </div>

            {!data || data.repos.length === 0 ? (
              <EmptyState
                icon={<GitBranch size={26} />}
                title="No repositories loaded"
                description="Sync a valid GitHub handle above to inspect live repositories."
              />
            ) : (
              <ul className="space-y-2.5">
                {data.repos.slice(0, 6).map((repo) => (
                  <li key={repo.id} className="glass-subcard p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <a
                        href={repo.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sm font-semibold text-[#E0E4D2] hover:text-[#CCFF80]"
                      >
                        {repo.name}
                      </a>
                      <span className="inline-flex items-center gap-1 font-mono text-xs text-[#C4A47C]">
                        <Star size={12} /> {repo.stars}
                      </span>
                    </div>
                    {repo.description && (
                      <p className="mt-1 line-clamp-2 text-xs text-[#C2CAB0]">
                        {repo.description}
                      </p>
                    )}
                    <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-[#8C947C]">
                      <span>{repo.language || "Mixed"}</span>
                      <span>Updated {formatShortDate(repo.updatedAt.slice(0, 10))}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </article>
      </div>
    </div>
  );
}
