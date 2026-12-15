import { NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/app/lib/supabase/server";

interface GitHubUserResponse {
  login: string;
  name: string | null;
  avatar_url: string;
  bio: string | null;
  html_url: string;
  public_repos: number;
  followers: number;
  following: number;
}

interface GitHubRepoResponse {
  id: number;
  name: string;
  full_name: string;
  html_url: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  updated_at: string;
  fork: boolean;
}

interface GitHubEventResponse {
  id: string;
  type: string;
  created_at: string;
  repo: { name: string };
  payload?: {
    size?: number;
    distinct_size?: number;
    commits?: Array<{ sha: string; message: string }>;
    action?: string;
    pull_request?: { title: string; html_url: string; merged?: boolean };
  };
}

interface CachedPayload {
  data: Record<string, unknown>;
  expiresAt: number;
}

const CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_CACHE_ENTRIES = 100;
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 30;
const MAX_RATE_LIMIT_ENTRIES = 500;
const UPSTREAM_TIMEOUT_MS = 8000;

const githubCache = new Map<string, CachedPayload>();
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function checkUserRateLimit(userId: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const existing = rateLimitMap.get(userId);
  if (!existing || existing.resetAt <= now) {
    if (!existing && rateLimitMap.size >= MAX_RATE_LIMIT_ENTRIES) {
      const oldestKey = rateLimitMap.keys().next().value;
      if (oldestKey) rateLimitMap.delete(oldestKey);
    }
    rateLimitMap.set(userId, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (existing.count >= RATE_LIMIT_MAX_REQUESTS) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }
  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

function setBoundedCache(key: string, value: CachedPayload) {
  const now = Date.now();
  if (githubCache.size >= MAX_CACHE_ENTRIES) {
    for (const [k, entry] of githubCache) {
      if (entry.expiresAt <= now) githubCache.delete(k);
    }
    if (githubCache.size >= MAX_CACHE_ENTRIES) {
      const oldest = githubCache.keys().next().value;
      if (oldest) githubCache.delete(oldest);
    }
  }
  githubCache.set(key, value);
}

async function fetchPublicContributionsCalendar(
  username: string
): Promise<{
  totalContributions: number;
  dailyActivity: Record<string, number>;
} | null> {
  try {
    const res = await fetch(
      `https://github.com/users/${encodeURIComponent(username)}/contributions`,
      {
        signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
        headers: {
          "User-Agent": "AKSHAT-OS",
          Accept: "text/html",
        },
      }
    );
    if (!res.ok) return null;
    const html = await res.text();

    const idToDate = new Map<string, string>();
    const dayRegex =
      /data-date="(\d{4}-\d{2}-\d{2})"[^>]*id="([^"]+)"|id="([^"]+)"[^>]*data-date="(\d{4}-\d{2}-\d{2})"/g;
    for (const match of html.matchAll(dayRegex)) {
      const date = match[1] || match[4];
      const id = match[2] || match[3];
      if (date && id) idToDate.set(id, date);
    }

    const dailyActivity: Record<string, number> = {};
    const tipRegex =
      /<tool-tip[^>]*for="([^"]+)"[^>]*>([^<]+)<\/tool-tip>/g;
    for (const match of html.matchAll(tipRegex)) {
      const cellId = match[1];
      const text = match[2].trim();
      const date = idToDate.get(cellId);
      if (!date) continue;
      const numMatch = text.match(/^(\d+)\s+contribution/i);
      if (numMatch) {
        const count = Number(numMatch[1]);
        if (count > 0) dailyActivity[date] = count;
      }
    }

    const totalMatch = html.match(
      /([\d,]+)\s+contributions?\s+in the last year/i
    );
    const totalFromHeading = totalMatch
      ? Number(totalMatch[1].replace(/,/g, ""))
      : null;
    const summed = Object.values(dailyActivity).reduce((s, c) => s + c, 0);

    return {
      totalContributions: totalFromHeading ?? summed,
      dailyActivity,
    };
  } catch {
    return null;
  }
}

async function fetchGraphQlCalendar(
  username: string,
  token: string
): Promise<{
  totalContributions: number;
  dailyActivity: Record<string, number>;
} | null> {
  try {
    const query = `query($login: String!) {
      user(login: $login) {
        contributionsCollection {
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                date
                contributionCount
              }
            }
          }
        }
      }
    }`;

    const res = await fetch("https://api.github.com/graphql", {
      method: "POST",
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "User-Agent": "AKSHAT-OS",
      },
      body: JSON.stringify({ query, variables: { login: username } }),
    });

    if (!res.ok) return null;
    const json = (await res.json()) as {
      data?: {
        user?: {
          contributionsCollection?: {
            contributionCalendar?: {
              totalContributions: number;
              weeks: Array<{
                contributionDays: Array<{
                  date: string;
                  contributionCount: number;
                }>;
              }>;
            };
          };
        };
      };
    };

    const cal = json.data?.user?.contributionsCollection?.contributionCalendar;
    if (!cal) return null;

    const dailyActivity: Record<string, number> = {};
    for (const week of cal.weeks) {
      for (const day of week.contributionDays) {
        if (day.contributionCount > 0) {
          dailyActivity[day.date] = day.contributionCount;
        }
      }
    }
    return { totalContributions: cal.totalContributions, dailyActivity };
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return Response.json(
      { error: "Authentication service not configured." },
      { status: 503 }
    );
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return Response.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }

  const rate = checkUserRateLimit(user.id);
  if (!rate.allowed) {
    return Response.json(
      {
        rateLimited: true,
        error: "Rate limit exceeded. Please retry shortly.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSec) },
      }
    );
  }

  const { searchParams } = new URL(request.url);
  const username = (searchParams.get("username") || "").trim();

  if (!username) {
    return Response.json(
      { error: "GitHub username is required." },
      { status: 400 }
    );
  }

  if (!/^[a-zA-Z0-9-]{1,39}$/.test(username)) {
    return Response.json(
      { error: "Invalid GitHub username format." },
      { status: 400 }
    );
  }

  const cacheKey = username.toLowerCase();
  const cached = githubCache.get(cacheKey);
  const now = Date.now();
  if (cached && cached.expiresAt > now) {
    return Response.json({ ...cached.data, cached: true });
  }

  const token = process.env.GITHUB_TOKEN?.trim() || "";
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "AKSHAT-OS",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    // Always fetch token-free public contribution calendar in parallel with REST API
    const [publicCal, userRes, reposRes, eventsRes] = await Promise.all([
      fetchPublicContributionsCalendar(username),
      fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, {
        signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
        headers,
      }),
      fetch(
        `https://api.github.com/users/${encodeURIComponent(
          username
        )}/repos?sort=updated&per_page=12`,
        { signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS), headers }
      ),
      fetch(
        `https://api.github.com/users/${encodeURIComponent(
          username
        )}/events/public?per_page=100`,
        { signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS), headers }
      ),
    ]);

    const restRateLimited =
      userRes.status === 403 || userRes.status === 429;

    if (!userRes.ok && !publicCal) {
      if (restRateLimited && cached) {
        return Response.json({ ...cached.data, stale: true });
      }
      return Response.json(
        {
          rateLimited: restRateLimited,
          error:
            userRes.status === 404
              ? `GitHub user "${username}" not found.`
              : restRateLimited
                ? "GitHub REST rate limit reached. Public contributions will resume shortly."
                : `GitHub API returned ${userRes.status}.`,
        },
        { status: restRateLimited ? 200 : userRes.status }
      );
    }

    const user = userRes.ok
      ? ((await userRes.json()) as GitHubUserResponse)
      : null;
    const repos = reposRes.ok
      ? ((await reposRes.json()) as GitHubRepoResponse[])
      : [];
    const events = eventsRes.ok
      ? ((await eventsRes.json()) as GitHubEventResponse[])
      : [];

    const dailyActivity: Record<string, number> = {
      ...(publicCal?.dailyActivity ?? {}),
    };
    let recentCommits = 0;
    let recentPrEvents = 0;

    for (const ev of events) {
      const day = ev.created_at.slice(0, 10);
      if (ev.type === "PushEvent") {
        const count =
          ev.payload?.size ??
          ev.payload?.distinct_size ??
          ev.payload?.commits?.length ??
          1;
        recentCommits += count;
        dailyActivity[day] = Math.max(dailyActivity[day] ?? 0, count);
      } else if (ev.type === "PullRequestEvent") {
        recentPrEvents += 1;
        dailyActivity[day] = Math.max(dailyActivity[day] ?? 0, 1);
      } else {
        dailyActivity[day] = Math.max(dailyActivity[day] ?? 0, 1);
      }
    }

    let totalContributions: number | null =
      publicCal?.totalContributions ?? null;
    let source: "rest+graphql" | "public-calendar" | "rest" = publicCal
      ? "public-calendar"
      : "rest";

    if (token) {
      const gql = await fetchGraphQlCalendar(username, token);
      if (gql) {
        source = "rest+graphql";
        totalContributions = gql.totalContributions;
        for (const [date, count] of Object.entries(gql.dailyActivity)) {
          dailyActivity[date] = Math.max(dailyActivity[date] ?? 0, count);
        }
      }
    }

    const payload = {
      profile: {
        login: user?.login ?? username,
        name: user?.name ?? username,
        avatarUrl: user?.avatar_url ?? "",
        bio: user?.bio ?? null,
        htmlUrl: user?.html_url ?? `https://github.com/${username}`,
        publicRepos: user?.public_repos ?? null,
        followers: user?.followers ?? null,
        following: user?.following ?? null,
      },
      repos: repos.map((r) => ({
        id: r.id,
        name: r.name,
        fullName: r.full_name,
        url: r.html_url,
        description: r.description,
        language: r.language,
        stars: r.stargazers_count,
        forks: r.forks_count,
        updatedAt: r.updated_at,
        fork: r.fork,
      })),
      events: events.slice(0, 15).map((ev) => ({
        id: ev.id,
        type: ev.type,
        repo: ev.repo.name,
        createdAt: ev.created_at,
        commitCount: ev.payload?.size ?? ev.payload?.commits?.length ?? 0,
        commitMessage: ev.payload?.commits?.[0]?.message ?? null,
        prTitle: ev.payload?.pull_request?.title ?? null,
      })),
      dailyActivity,
      stats: {
        recentCommits,
        recentPrEvents,
        recentEvents: events.length,
        activeDaysInWindow: Object.keys(dailyActivity).length,
        totalContributions,
      },
      restRateLimited,
      source,
      fetchedAt: new Date().toISOString(),
    };

    setBoundedCache(cacheKey, {
      data: payload,
      expiresAt: now + CACHE_TTL_MS,
    });
    return Response.json(payload);
  } catch (err) {
    console.error(
      "GitHub API fetch failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    if (cached) {
      return Response.json({ ...cached.data, stale: true });
    }
    return Response.json(
      { error: "Unable to reach GitHub right now." },
      { status: 502 }
    );
  }
}
