import { NextRequest } from "next/server";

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
    commits?: Array<{ sha: string; message: string }>;
    action?: string;
    pull_request?: { title: string; html_url: string; merged?: boolean };
  };
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const username = (searchParams.get("username") || "akshatlamba").trim();

  if (!/^[a-zA-Z0-9-]{1,39}$/.test(username)) {
    return Response.json(
      { error: "Invalid GitHub username format." },
      { status: 400 }
    );
  }

  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "AKSHAT-OS",
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  try {
    const [userRes, reposRes, eventsRes] = await Promise.all([
      fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, {
        headers,
      }),
      fetch(
        `https://api.github.com/users/${encodeURIComponent(
          username
        )}/repos?sort=updated&per_page=12`,
        { headers }
      ),
      fetch(
        `https://api.github.com/users/${encodeURIComponent(
          username
        )}/events/public?per_page=100`,
        { headers }
      ),
    ]);

    if (!userRes.ok) {
      return Response.json(
        {
          error:
            userRes.status === 404
              ? `GitHub user "${username}" not found.`
              : `GitHub API returned ${userRes.status}.`,
        },
        { status: userRes.status }
      );
    }

    const user = (await userRes.json()) as GitHubUserResponse;
    const repos = reposRes.ok
      ? ((await reposRes.json()) as GitHubRepoResponse[])
      : [];
    const events = eventsRes.ok
      ? ((await eventsRes.json()) as GitHubEventResponse[])
      : [];

    const dailyActivity: Record<string, number> = {};
    let recentCommits = 0;
    let recentPrEvents = 0;

    for (const ev of events) {
      const day = ev.created_at.slice(0, 10);
      if (ev.type === "PushEvent") {
        const count = ev.payload?.commits?.length ?? 1;
        recentCommits += count;
        dailyActivity[day] = (dailyActivity[day] ?? 0) + count;
      } else if (ev.type === "PullRequestEvent") {
        recentPrEvents += 1;
        dailyActivity[day] = (dailyActivity[day] ?? 0) + 1;
      } else {
        dailyActivity[day] = (dailyActivity[day] ?? 0) + 1;
      }
    }

    return Response.json({
      profile: {
        login: user.login,
        name: user.name,
        avatarUrl: user.avatar_url,
        bio: user.bio,
        htmlUrl: user.html_url,
        publicRepos: user.public_repos,
        followers: user.followers,
        following: user.following,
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
        commitCount: ev.payload?.commits?.length ?? 0,
        commitMessage: ev.payload?.commits?.[0]?.message ?? null,
        prTitle: ev.payload?.pull_request?.title ?? null,
      })),
      dailyActivity,
      stats: {
        recentCommits,
        recentPrEvents,
        recentEvents: events.length,
        activeDaysInWindow: Object.keys(dailyActivity).length,
      },
      fetchedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error("GitHub API fetch failed:", err);
    return Response.json(
      { error: "Unable to reach GitHub API right now." },
      { status: 502 }
    );
  }
}
