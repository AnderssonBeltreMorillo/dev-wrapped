#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const args = process.argv.slice(2);
const getArg = (flag, fallback = "") => {
  const idx = args.indexOf(flag);
  return idx !== -1 && args[idx + 1] ? args[idx + 1] : fallback;
};

const year = Number(getArg("--year", "2026"));
let username = getArg("--user", "");

function getGhToken() {
  if (process.env.GITHUB_TOKEN) return process.env.GITHUB_TOKEN.trim();
  try {
    return execFileSync("gh", ["auth", "token"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return "";
  }
}

function detectGhUser() {
  try {
    return execFileSync("gh", ["api", "user", "-q", ".login"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return "";
  }
}

async function fetchJson(url, token, body = null) {
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "dev-wrapped-local-cli",
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers["Content-Type"] = "application/json";

  const res = await fetch(url, {
    method: body ? "POST" : "GET",
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    throw new Error(`GitHub API ${res.status} en ${url}`);
  }
  return res.json();
}

async function countRepoCommitsInYear(owner, repo, author, token) {
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "dev-wrapped-local-cli",
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const url = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/commits?author=${encodeURIComponent(author)}&since=${year}-01-01T00:00:00Z&until=${year}-12-31T23:59:59Z&per_page=1`;
  try {
    const res = await fetch(url, { headers });
    if (!res.ok) return 0;
    const link = res.headers.get("link") || "";
    const match = link.match(/[?&]page=(\d+)>;\s*rel="last"/);
    if (match) return Number(match[1]);
    const data = await res.json();
    return Array.isArray(data) ? data.length : 0;
  } catch {
    return 0;
  }
}

async function fetchAchievements(user) {
  const known = {
    "pull-shark": "Pull Shark",
    yolo: "YOLO",
    "pair-extraordinaire": "Pair Extraordinaire",
    quickdraw: "Quickdraw",
    starstruck: "Starstruck",
    "galaxy-brain": "Galaxy Brain",
    "arctic-code-vault-contributor": "Arctic Code Vault",
    "public-sponsor": "Public Sponsor",
    "heart-on-your-sleeve": "Heart On Your Sleeve",
    "open-sourcerer": "Open Sourcerer",
  };

  try {
    const res = await fetch(
      `https://github.com/${encodeURIComponent(user)}?tab=achievements`,
      { headers: { "User-Agent": "dev-wrapped-local-cli" } }
    );
    if (!res.ok) return [];
    const html = await res.text();
    const found = new Set();
    for (const [slug, label] of Object.entries(known)) {
      if (html.toLowerCase().includes(`achievement=${slug}`) || html.toLowerCase().includes(`/${slug}-`)) {
        found.add(label);
      }
    }
    return [...found];
  } catch {
    return [];
  }
}

async function collectWithGraphQL(user, token) {
  const from = `${year}-01-01T00:00:00Z`;
  const to = `${year}-12-31T23:59:59Z`;

  const query = `
    query($login: String!, $from: DateTime!, $to: DateTime!) {
      user(login: $login) {
        login
        name
        createdAt
        contributionsCollection(from: $from, to: $to) {
          totalCommitContributions
          restrictedContributionsCount
          totalPullRequestContributions
          totalPullRequestReviewContributions
          commitContributionsByRepository(maxRepositories: 40) {
            repository {
              name
              isPrivate
              primaryLanguage { name }
              languages(first: 6, orderBy: { field: SIZE, direction: DESC }) {
                edges {
                  size
                  node { name }
                }
              }
            }
            contributions {
              totalCount
            }
          }
        }
      }
    }
  `;

  const data = await fetchJson("https://api.github.com/graphql", token, {
    query,
    variables: { login: user, from, to },
  });

  if (data.errors?.length) {
    throw new Error(data.errors[0].message);
  }

  const u = data.data.user;
  const col = u.contributionsCollection;
  const languages = {};

  const allRepos = col.commitContributionsByRepository.map((item) => {
    const r = item.repository;
    const c = item.contributions.totalCount;
    const edges = r.languages?.edges || [];
    const totalBytes = edges.reduce((acc, e) => acc + e.size, 0) || 1;
    for (const edge of edges) {
      if (edge.node.name === "Dockerfile") continue;
      languages[edge.node.name] =
        (languages[edge.node.name] || 0) + Math.max(1, Math.round((edge.size / totalBytes) * c * 10));
    }
    return {
      name: r.name,
      isPrivate: r.isPrivate,
      language: r.primaryLanguage?.name || null,
      commits: c,
    };
  });

  const codeRepos = allRepos.filter((r) => Boolean(r.language));
  const repos = (codeRepos.length ? codeRepos : allRepos).sort((a, b) => b.commits - a.commits);

  return {
    username: u.login,
    name: u.name || u.login,
    createdAt: u.createdAt,
    commits: col.totalCommitContributions + col.restrictedContributionsCount,
    prs: col.totalPullRequestContributions,
    reviews: col.totalPullRequestReviewContributions,
    repos,
    languages,
    source: "graphql",
  };
}

async function collectPublicFallback(user, token) {
  const profile = await fetchJson(
    `https://api.github.com/users/${encodeURIComponent(user)}`,
    token
  );
  const repoList = await fetchJson(
    `https://api.github.com/users/${encodeURIComponent(user)}/repos?per_page=100&sort=pushed`,
    token
  );

  const candidates = repoList
    .filter((r) => !r.fork && Boolean(r.language) && r.pushed_at?.startsWith(String(year)))
    .slice(0, 15);

  const languages = {};
  const repos = [];
  let totalCommits = 0;

  for (const repo of candidates) {
    const commits = await countRepoCommitsInYear(
      repo.owner?.login || profile.login,
      repo.name,
      profile.login,
      token
    );
    if (commits <= 0) continue;
    totalCommits += commits;
    if (repo.language !== "Dockerfile") {
      languages[repo.language] = (languages[repo.language] || 0) + commits;
    }
    repos.push({
      name: repo.name,
      isPrivate: Boolean(repo.private),
      language: repo.language,
      commits,
    });
  }

  repos.sort((a, b) => b.commits - a.commits);

  return {
    username: profile.login,
    name: profile.name || profile.login,
    createdAt: profile.created_at,
    commits: totalCommits,
    prs: 0,
    reviews: 0,
    repos,
    languages,
    source: "public-rest-commits",
  };
}

async function main() {
  const token = getGhToken();
  if (!username) username = detectGhUser();

  if (!username) {
    console.error("Uso: node scripts/collect-github.mjs --user <tu-usuario> --year 2026");
    process.exit(1);
  }

  let stats;
  try {
    stats = token
      ? await collectWithGraphQL(username, token)
      : await collectPublicFallback(username, token);
  } catch (err) {
    console.warn(`Aviso GraphQL (${err.message}). Usando respaldo público por commits...`);
    stats = await collectPublicFallback(username, token);
  }

  const achievements = await fetchAchievements(username);
  const createdYear = new Date(stats.createdAt).getUTCFullYear();
  const tenureYears = Math.max(1, year - createdYear);

  const result = {
    year,
    ...stats,
    tenureYears,
    achievements,
    collectedAt: new Date().toISOString(),
  };

  const cacheDir = join(process.cwd(), ".dev-wrapped-cache");
  mkdirSync(cacheDir, { recursive: true });
  writeFileSync(join(cacheDir, "github.json"), JSON.stringify(result, null, 2));

  console.log(
    `[OK] GitHub @${result.username}: ${result.commits} commits, ${result.achievements.length} insignias (${result.source})`
  );
}

main();
