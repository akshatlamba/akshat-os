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
import { toSafeExternalUrl } from "@/app/lib/security";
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
    totalContributions?: number | null;
  };
  restRateLimited?: boolean;
  source?: string;
  fetchedAt: string;
  error?: string;
}

export default function GitHubWorkspace() {
  const { state, updateState } = useOsStore();
  const [usernameInput, setUsernameInput] = useState(
    state.settings.githubUsername || ""
  );
  const [data, setData] = useState<GitHubApiPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const todayIso = useSyncExternalStore(
    () => () => {},
    () => toIsoDate(new Date()),
    () => ""
  );

  const activeHandle = state.settings.githubUsername?.trim() || "";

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

  // Anchor 42-day grid to todayIso if activity falls inside it, otherwise latest observed activity date
  const activityDates = Object.keys(data?.dailyActivity ?? {}).sort();
  const latestActivityIso = activityDates[activityDates.length - 1] ?? "";
  const windowHasCurrentActivity =
    todayIso &&
    activityDates.some((d) => d >= addDaysIso(todayIso, -41) && d <= todayIso);
  const anchorIso = windowHasCurrentActivity
    ? todayIso
    : latestActivityIso || todayIso;

  const heatmapDays = anchorIso
    ? Array.from({ length: 42 }).map((_, idx) => {
        const iso = addDaysIso(anchorIso, -(41 - idx));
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
              className="w-40 rounded-full border border-[#424658]/70 bg-[#25293A]/80 px-4 py-1.5 font-mono text-xs text-[#DEE1F8] outline-none focus:border-[#DDD4FF]"
            />
            <button
              type="submit"
              className="rounded-full bg-[#C6B8FF] px-4 py-1.5 text-xs font-bold text-[#1D0E4D] hover:bg-[#DDD4FF]"
            >
              Sync
            </button>
            <button
              type="button"
              onClick={() => activeHandle && fetchGitHub(activeHandle)}
              disabled={!activeHandle}
              aria-label="Refresh GitHub data"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[#424658]/60 bg-[#25293A] text-[#DDD4FF] disabled:opacity-40"
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            </button>
          </form>
        }
      />

      {!activeHandle && !error && (
        <div className="mb-6">
          <EmptyState
            icon={<GitBranch size={28} />}
            title="Connect your GitHub handle"
            description="Enter your GitHub username above and click Sync to pull your live contribution calendar, repositories, and activity."
          />
        </div>
      )}

      {error && (
        <div className="mb-6 rounded-2xl border border-[#FFB4AB]/40 bg-[#93000A]/30 p-4 text-xs text-[#FFDAD6]">
          {error}
        </div>
      )}

      {!error && data?.restRateLimited && (
        <div className="mb-6 rounded-2xl border border-[#E6C58D]/40 bg-[#4A360A]/35 p-4 text-xs text-[#FFDEA7]">
          Showing your live public contribution calendar ({data.stats.totalContributions ?? 0} contributions in the last year) without an API key. Public repo/event list is temporarily paused by GitHub&apos;s unauthenticated 60/hr IP limit.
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
          label={
            data?.stats.totalContributions != null
              ? "Contributions (1Y)"
              : "Recent Push Commits"
          }
          value={
            data?.stats.totalContributions != null
              ? data.stats.totalContributions
              : (data?.stats.recentCommits ?? "--")
          }
          sublabel={
            data?.source === "rest+graphql"
              ? "GitHub GraphQL calendar"
              : "Observed in public events"
          }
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
              <h2 className="text-lg font-semibold text-[#DEE1F8]">
                Observed Contribution Heatmap (42 Days)
              </h2>
              <p className="mt-0.5 text-xs text-[#C2C5DB]">
                {heatmapDays.length > 0
                  ? `${formatShortDate(heatmapDays[0].iso)} – ${formatShortDate(
                      heatmapDays[heatmapDays.length - 1].iso
                    )} · live GitHub API (no fabricated data)`
                  : "Built strictly from live GitHub API—no fabricated green squares."}
              </p>
            </div>
            {(() => {
              const safeUrl = toSafeExternalUrl(data?.profile.htmlUrl);
              return safeUrl ? (
                <a
                  href={safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-mono text-xs text-[#DDD4FF] hover:underline"
                >
                  github.com/{data?.profile.login}
                  <ExternalLink size={12} />
                </a>
              ) : null;
            })()}
          </div>

          <div className="grid grid-cols-7 gap-2">
            {heatmapDays.map((cell) => {
              const tone =
                cell.count === 0
                  ? "bg-[#303445]/70 text-[#8C90A4]"
                  : cell.count === 1
                    ? "bg-[#003D5E] text-[#CCE5FF]"
                    : cell.count <= 3
                      ? "bg-[#8FCBFF]/75 text-[#1D0E4D]"
                      : "bg-[#DDD4FF] text-[#1D0E4D]";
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

          <div className="mt-5 border-t border-[#424658]/40 pt-4">
            <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#C2C5DB]">
              Recent GitHub Events
            </h3>
            {!data || data.events.length === 0 ? (
              <p className="text-xs text-[#8C90A4]">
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
                        <GitPullRequest size={14} className="shrink-0 text-[#DDD4FF]" />
                      ) : (
                        <GitCommitHorizontal size={14} className="shrink-0 text-[#8FCBFF]" />
                      )}
                      <span className="truncate text-[#DEE1F8]">
                        <span className="font-mono text-[#DDD4FF]">{ev.repo}</span>
                        {ev.commitMessage
                          ? ` — ${ev.commitMessage}`
                          : ev.prTitle
                            ? ` — ${ev.prTitle}`
                            : ` (${ev.type.replace("Event", "")})`}
                      </span>
                    </div>
                    <span className="shrink-0 font-mono text-[11px] text-[#8C90A4]">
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
              <h2 className="text-lg font-semibold text-[#DEE1F8]">
                Repositories
              </h2>
              <Link
                href="/gsoc"
                className="text-xs font-semibold text-[#DDD4FF] hover:underline"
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
                      {(() => {
                        const safeRepoUrl = toSafeExternalUrl(repo.url);
                        return safeRepoUrl ? (
                          <a
                            href={safeRepoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm font-semibold text-[#DEE1F8] hover:text-[#DDD4FF]"
                          >
                            {repo.name}
                          </a>
                        ) : (
                          <span className="text-sm font-semibold text-[#DEE1F8]">
                            {repo.name}
                          </span>
                        );
                      })()}
                      <span className="inline-flex items-center gap-1 font-mono text-xs text-[#E6C58D]">
                        <Star size={12} /> {repo.stars}
                      </span>
                    </div>
                    {repo.description && (
                      <p className="mt-1 line-clamp-2 text-xs text-[#C2C5DB]">
                        {repo.description}
                      </p>
                    )}
                    <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-[#8C90A4]">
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
