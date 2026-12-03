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
          commitContributionsByRepository(maxRepositories: 25) {
            repository {
              name
              isPrivate
              primaryLanguage { name }
            }
            contributions {
              totalCount
            }
          }
        }
        repositories(first: 50, orderBy: { field: PUSHED_AT, direction: DESC }, ownerAffiliations: OWNER) {
          nodes {
            name
            isPrivate
            pushedAt
            languages(first: 8, orderBy: { field: SIZE, direction: DESC }) {
              edges {
                size
                node { name }
              }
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
  for (const repo of u.repositories.nodes) {
    if (!repo.pushedAt || !repo.pushedAt.startsWith(String(year))) continue;
    for (const edge of repo.languages.edges) {
      languages[edge.node.name] = (languages[edge.node.name] || 0) + edge.size;
    }
  }

  const repos = col.commitContributionsByRepository
    .map((item) => ({
      name: item.repository.name,
      isPrivate: item.repository.isPrivate,
      language: item.repository.primaryLanguage?.name || "Other",
      commits: item.contributions.totalCount,
    }))
    .sort((a, b) => b.commits - a.commits);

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

  const languages = {};
  const repos = [];

  for (const repo of repoList) {
    if (!repo.pushed_at || !repo.pushed_at.startsWith(String(year))) continue;
    if (repo.language) {
      languages[repo.language] = (languages[repo.language] || 0) + Math.max(repo.size, 1);
    }
    repos.push({
      name: repo.name,
      isPrivate: Boolean(repo.private),
      language: repo.language || "Other",
      commits: Math.max(1, Math.round(repo.size / 50)),
    });
  }

  return {
    username: profile.login,
    name: profile.name || profile.login,
    createdAt: profile.created_at,
    commits: 0,
    prs: 0,
    reviews: 0,
    repos: repos.slice(0, 15),
    languages,
    source: "public-rest",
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
    console.warn(`Aviso GraphQL (${err.message}). Usando respaldo público REST...`);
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
