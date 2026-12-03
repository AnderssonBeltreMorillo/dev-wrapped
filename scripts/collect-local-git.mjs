#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { basename, extname, join, resolve } from "node:path";

const args = process.argv.slice(2);
const getArg = (flag, fallback = "") => {
  const idx = args.indexOf(flag);
  return idx !== -1 && args[idx + 1] ? args[idx + 1] : fallback;
};

const year = Number(getArg("--year", "2026"));
const rootDir = resolve(getArg("--dir", process.cwd()));
const maxDepth = Number(getArg("--depth", "3"));

const SKIP_DIRS = new Set([
  "node_modules",
  ".git",
  "dist",
  "build",
  ".next",
  ".nuxt",
  "vendor",
  "target",
  "coverage",
  ".venv",
  "venv",
  "__pycache__",
  ".dev-wrapped-cache",
]);

const NOISE_FILE_PATTERNS = [
  /package-lock\.json$/i,
  /pnpm-lock\.yaml$/i,
  /yarn\.lock$/i,
  /bun\.lockb?$/i,
  /composer\.lock$/i,
  /Cargo\.lock$/i,
  /\.min\.(js|css)$/i,
  /\.map$/i,
  /(^|\/)(dist|build|coverage|vendor|node_modules|\.next)\//i,
];

const EXT_TO_LANG = {
  ".ts": "TypeScript",
  ".tsx": "TypeScript",
  ".mts": "TypeScript",
  ".js": "JavaScript",
  ".jsx": "JavaScript",
  ".mjs": "JavaScript",
  ".cjs": "JavaScript",
  ".py": "Python",
  ".rs": "Rust",
  ".go": "Go",
  ".java": "Java",
  ".kt": "Kotlin",
  ".cs": "C#",
  ".php": "PHP",
  ".rb": "Ruby",
  ".swift": "Swift",
  ".dart": "Dart",
  ".cpp": "C++",
  ".c": "C",
  ".sh": "Bash",
  ".zsh": "Bash",
  ".sql": "SQL",
  ".css": "CSS",
  ".scss": "CSS",
  ".html": "HTML",
  ".vue": "Vue",
  ".svelte": "Svelte",
};

const PKG_TO_TECH = {
  next: "Next.js",
  react: "React",
  vue: "Vue",
  svelte: "Svelte",
  astro: "Astro",
  tailwindcss: "Tailwind CSS",
  prisma: "Prisma",
  "@prisma/client": "Prisma",
  "drizzle-orm": "Drizzle",
  "@supabase/supabase-js": "Supabase",
  firebase: "Firebase",
  express: "Express",
  fastify: "Fastify",
  "@nestjs/core": "NestJS",
  hono: "Hono",
  vite: "Vite",
  vitest: "Vitest",
  jest: "Jest",
  playwright: "Playwright",
  mongoose: "MongoDB",
  pg: "PostgreSQL",
  redis: "Redis",
  ioredis: "Redis",
  graphql: "GraphQL",
  zod: "Zod",
  electron: "Electron",
  "react-native": "React Native",
  expo: "Expo",
  openai: "OpenAI SDK",
  "@anthropic-ai/sdk": "Anthropic SDK",
  "@google/genai": "Gemini SDK",
  ai: "Vercel AI SDK",
};

function getGlobalAuthor() {
  try {
    return execFileSync("git", ["config", "--global", "user.email"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return "";
  }
}

function findGitRepos(dir, depth = 0, found = []) {
  if (depth > maxDepth || !existsSync(dir)) return found;
  if (existsSync(join(dir, ".git"))) {
    found.push(dir);
    return found;
  }

  let entries = [];
  try {
    entries = readdirSync(dir);
  } catch {
    return found;
  }

  for (const name of entries) {
    if (SKIP_DIRS.has(name) || name.startsWith(".")) continue;
    const full = join(dir, name);
    try {
      if (statSync(full).isDirectory()) {
        findGitRepos(full, depth + 1, found);
      }
    } catch {
      // Ignorar rutas sin permisos
    }
  }
  return found;
}

function detectRepoTech(repoPath) {
  const tech = new Set();

  if (existsSync(join(repoPath, "Dockerfile")) || existsSync(join(repoPath, "docker-compose.yml"))) {
    tech.add("Docker");
  }
  if (existsSync(join(repoPath, "Cargo.toml"))) tech.add("Rust");
  if (existsSync(join(repoPath, "go.mod"))) tech.add("Go");
  if (existsSync(join(repoPath, "pyproject.toml")) || existsSync(join(repoPath, "requirements.txt"))) {
    tech.add("Python");
  }
  if (existsSync(join(repoPath, "bun.lockb")) || existsSync(join(repoPath, "bun.lock"))) {
    tech.add("Bun");
  }
  if (existsSync(join(repoPath, "vercel.json"))) tech.add("Vercel");
  if (existsSync(join(repoPath, "wrangler.toml")) || existsSync(join(repoPath, "wrangler.jsonc"))) {
    tech.add("Cloudflare");
  }
  if (existsSync(join(repoPath, ".github", "workflows"))) tech.add("GitHub Actions");

  const pkgPath = join(repoPath, "package.json");
  if (existsSync(pkgPath)) {
    tech.add("Node.js");
    try {
      const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
      const allDeps = { ...pkg.dependencies, ...pkg.devDependencies };
      for (const [dep, label] of Object.entries(PKG_TO_TECH)) {
        if (allDeps[dep]) tech.add(label);
      }
    } catch {
      // package.json inválido
    }
  }

  return [...tech];
}

function isNoiseFile(filePath) {
  return NOISE_FILE_PATTERNS.some((re) => re.test(filePath));
}

function inspectRepo(repoPath, authorFilter) {
  const repoName = basename(repoPath);
  const since = `${year}-01-01 00:00:00`;
  const until = `${year}-12-31 23:59:59`;

  const gitArgs = [
    "-C",
    repoPath,
    "log",
    `--since=${since}`,
    `--until=${until}`,
    "--date=format:%Y-%m-%H",
    "--pretty=format:COMMIT|%ad",
    "--numstat",
  ];
  if (authorFilter) gitArgs.push(`--author=${authorFilter}`);

  let output = "";
  try {
    output = execFileSync("git", gitArgs, {
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
      stdio: ["ignore", "pipe", "ignore"],
    });
  } catch {
    return null;
  }

  if (!output.trim()) return null;

  let commits = 0;
  let lateNightCommits = 0;
  let linesAdded = 0;
  let linesDeleted = 0;
  const months = {};
  const languages = {};

  for (const line of output.split("\n")) {
    if (line.startsWith("COMMIT|")) {
      commits += 1;
      const parts = line.split("|")[1]?.split("-") || [];
      const month = parts[1];
      const hour = Number(parts[2]);
      if (month) months[month] = (months[month] || 0) + 1;
      if (!Number.isNaN(hour) && hour >= 0 && hour <= 4) lateNightCommits += 1;
      continue;
    }

    const parts = line.split("\t");
    if (parts.length !== 3) continue;
    const [addStr, delStr, filePath] = parts;
    if (addStr === "-" || delStr === "-" || isNoiseFile(filePath)) continue;

    const add = Number(addStr) || 0;
    const del = Number(delStr) || 0;
    linesAdded += add;
    linesDeleted += del;

    const lang = EXT_TO_LANG[extname(filePath).toLowerCase()];
    if (lang) {
      languages[lang] = (languages[lang] || 0) + add + del;
    }
  }

  if (commits === 0) return null;

  return {
    name: repoName,
    commits,
    lateNightCommits,
    linesAdded,
    linesDeleted,
    loc: linesAdded + linesDeleted,
    months,
    languages,
    technologies: detectRepoTech(repoPath),
  };
}

function main() {
  const authorFilter = getArg("--author", getGlobalAuthor());
  const repoDirs = findGitRepos(rootDir);

  let totalCommits = 0;
  let totalLateNightCommits = 0;
  let totalLoc = 0;
  let totalAdded = 0;
  let totalDeleted = 0;
  const globalMonths = {};
  const globalLanguages = {};
  const techCounts = {};
  const repos = [];

  for (const dir of repoDirs) {
    const info = inspectRepo(dir, authorFilter);
    if (!info) continue;

    totalCommits += info.commits;
    totalLateNightCommits += info.lateNightCommits;
    totalLoc += info.loc;
    totalAdded += info.linesAdded;
    totalDeleted += info.linesDeleted;

    for (const [m, c] of Object.entries(info.months)) {
      globalMonths[m] = (globalMonths[m] || 0) + c;
    }
    for (const [l, count] of Object.entries(info.languages)) {
      globalLanguages[l] = (globalLanguages[l] || 0) + count;
    }
    for (const t of info.technologies) {
      techCounts[t] = (techCounts[t] || 0) + info.commits;
    }

    repos.push({
      name: info.name,
      commits: info.commits,
      loc: info.loc,
      peakMonth:
        Object.entries(info.months).sort((a, b) => b[1] - a[1])[0]?.[0] || "11",
    });
  }

  repos.sort((a, b) => b.commits - a.commits);

  const result = {
    year,
    scannedRoot: rootDir,
    reposScanned: repoDirs.length,
    activeRepos: repos.length,
    totalCommits,
    totalLateNightCommits,
    totalLoc,
    totalAdded,
    totalDeleted,
    months: globalMonths,
    languages: globalLanguages,
    techCounts,
    repos,
    collectedAt: new Date().toISOString(),
  };

  const cacheDir = join(process.cwd(), ".dev-wrapped-cache");
  mkdirSync(cacheDir, { recursive: true });
  writeFileSync(join(cacheDir, "local-git.json"), JSON.stringify(result, null, 2));

  console.log(
    `[OK] Git Local (${repos.length} repos activos): ${totalCommits} commits, ${totalLoc.toLocaleString("en-US")} LOC limpias`
  );
}

main();
