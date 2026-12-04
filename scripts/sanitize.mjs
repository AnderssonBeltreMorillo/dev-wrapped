#!/usr/bin/env node
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const args = process.argv.slice(2);
const getArg = (flag, fallback = "") => {
  const idx = args.indexOf(flag);
  return idx !== -1 && args[idx + 1] ? args[idx + 1] : fallback;
};
const hasFlag = (flag) => args.includes(flag);

const favoriteLlm = getArg("--llm", "Gemini");
const lang = getArg("--lang", "es");
const anonymizeList = getArg("--anonymize", "")
  .split(",")
  .map((s) => s.trim().toLowerCase())
  .filter(Boolean);
const anonymizePrivate = hasFlag("--anonymize-private");

const MONTH_NAMES = {
  "01": "Enero",
  "02": "Febrero",
  "03": "Marzo",
  "04": "Abril",
  "05": "Mayo",
  "06": "Junio",
  "07": "Julio",
  "08": "Agosto",
  "09": "Septiembre",
  "10": "Octubre",
  "11": "Noviembre",
  "12": "Diciembre",
};

const LANGUAGE_NAMES = new Set([
  "TypeScript",
  "JavaScript",
  "Python",
  "Rust",
  "Go",
  "Java",
  "Kotlin",
  "C#",
  "PHP",
  "Ruby",
  "Swift",
  "Dart",
  "C++",
  "C",
  "Bash",
  "SQL",
  "CSS",
  "HTML",
]);

function readJsonSafe(filePath, fallback) {
  if (!existsSync(filePath)) return fallback;
  try {
    return JSON.parse(readFileSync(filePath, "utf8"));
  } catch {
    return fallback;
  }
}

function makeShortPrivateId(seed) {
  return createHash("sha256")
    .update(String(seed))
    .digest("hex")
    .slice(0, 8)
    .toUpperCase();
}

function normalizeTop5(entries) {
  const sorted = entries
    .filter((item) => item.value > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, 5);

  if (sorted.length === 0) return [];
  const total = sorted.reduce((acc, item) => acc + item.value, 0);

  const normalized = sorted.map((item) => ({
    ...item,
    percent: Math.max(1, Math.round((item.value / total) * 100)),
  }));

  const sum = normalized.reduce((acc, item) => acc + item.percent, 0);
  if (sum !== 100 && normalized.length > 0) {
    normalized[0].percent = Math.max(1, normalized[0].percent + (100 - sum));
  }
  return normalized;
}

function pickArchetype(roasts, signals) {
  const byId = Object.fromEntries(roasts.archetypes.map((a) => [a.id, a]));
  const hasYolo = signals.achievements.some((a) => a.toLowerCase().includes("yolo"));
  const usesVim = ["Neovim", "Vim"].includes(signals.primaryIde);
  const usesAgent = ["OpenCode", "Claude Code", "Codex", "Gemini CLI"].includes(
    signals.primaryCodingAgent
  );

  if (hasYolo && signals.lateNightRatio >= 0.15) {
    return {
      id: "chaos-agent",
      devAge: "NaN",
      title: byId["chaos-agent"].title[lang] || byId["chaos-agent"].title.es,
      tagline: byId["chaos-agent"].tagline[lang] || byId["chaos-agent"].tagline.es,
    };
  }

  if (usesVim || (signals.tenureYears >= 7 && signals.prompts < 300)) {
    const age = Math.min(70, Math.max(55, 52 + signals.tenureYears * 2));
    return {
      id: "terminal-legend",
      devAge: String(age),
      title: byId["terminal-legend"].title[lang] || byId["terminal-legend"].title.es,
      tagline: byId["terminal-legend"].tagline[lang] || byId["terminal-legend"].tagline.es,
    };
  }

  if (usesAgent && (signals.prompts >= 500 || signals.prs >= 20)) {
    const age = Math.min(48, Math.max(35, 34 + signals.tenureYears + Math.min(6, signals.achievements.length)));
    return {
      id: "orchestrator",
      devAge: String(age),
      title: byId["orchestrator"].title[lang] || byId["orchestrator"].title.es,
      tagline: byId["orchestrator"].tagline[lang] || byId["orchestrator"].tagline.es,
    };
  }

  if (signals.prompts >= 900 || (signals.primaryIde === "Cursor" && signals.loc >= 40000)) {
    const age = Math.min(23, Math.max(18, 22 - Math.floor(signals.prompts / 1200)));
    return {
      id: "vibe-coder",
      devAge: String(age),
      title: byId["vibe-coder"].title[lang] || byId["vibe-coder"].title.es,
      tagline: byId["vibe-coder"].tagline[lang] || byId["vibe-coder"].tagline.es,
    };
  }

  const age = Math.min(34, Math.max(25, 24 + signals.tenureYears + signals.achievements.length));
  return {
    id: "polyglot-builder",
    devAge: String(age),
    title: byId["polyglot-builder"].title[lang] || byId["polyglot-builder"].title.es,
    tagline: byId["polyglot-builder"].tagline[lang] || byId["polyglot-builder"].tagline.es,
  };
}

function pickRoast(roasts, metrics) {
  const candidates = roasts.comparisons.filter((item) => {
    if (item.metric === "commits") return metrics.commits >= item.min;
    if (item.metric === "loc") return metrics.loc >= item.min;
    if (item.metric === "prompts") return metrics.prompts >= item.min;
    return false;
  });

  if (candidates.length === 0) {
    const fallback = roasts.comparisons[roasts.comparisons.length - 1];
    return fallback[lang] || fallback.es;
  }

  candidates.sort((a, b) => b.min - a.min);
  const chosen = candidates[0];
  return chosen[lang] || chosen.es;
}

function main() {
  const root = process.cwd();
  const cacheDir = join(root, ".dev-wrapped-cache");

  const gh = readJsonSafe(join(cacheDir, "github.json"), {
    year: 2026,
    username: "developer",
    name: "Developer",
    tenureYears: 3,
    commits: 0,
    prs: 0,
    reviews: 0,
    achievements: [],
    repos: [],
    languages: {},
  });

  const localGit = readJsonSafe(join(cacheDir, "local-git.json"), {
    totalCommits: 0,
    totalLateNightCommits: 0,
    totalLoc: 0,
    languages: {},
    techCounts: {},
    repos: [],
    months: {},
  });

  const aiIde = readJsonSafe(join(cacheDir, "ai-ide.json"), {
    primaryCodingAgent: "OpenCode",
    codingAgents: [],
    primaryIde: "VS Code",
    secondaryIde: null,
    totalPrompts: 0,
    webExports: {},
  });

  const roasts = readJsonSafe(join(root, "data", "roasts.json"), {
    archetypes: [],
    comparisons: [],
  });

  const commits = Math.max(gh.commits || 0, localGit.totalCommits || 0);
  const loc = localGit.totalLoc || commits * 42;
  const prompts = aiIde.totalPrompts || 0;
  const lateNightRatio =
    localGit.totalCommits > 0 ? localGit.totalLateNightCommits / localGit.totalCommits : 0;

  // Combinar lenguajes (públicos + privados)
  const mergedLangs = {};
  const hasLocalLangs = Object.keys(localGit.languages || {}).length > 0;
  const langSource = hasLocalLangs ? localGit.languages : gh.languages || {};
  for (const [name, val] of Object.entries(langSource)) {
    mergedLangs[name] = (mergedLangs[name] || 0) + val;
  }
  const topLanguages = normalizeTop5(
    Object.entries(mergedLangs).map(([name, value]) => ({ name, value }))
  ).map(({ name, percent }) => ({ name, percent }));

  // Combinar repositorios públicos y privados
  const repoMap = new Map();
  for (const r of gh.repos || []) {
    repoMap.set(r.name, {
      name: r.name,
      commits: r.commits || 1,
      loc: 0,
      isPrivate: Boolean(r.isPrivate),
      peakMonth: "11",
    });
  }
  for (const r of localGit.repos || []) {
    const prev = repoMap.get(r.name);
    if (prev) {
      prev.commits = Math.max(prev.commits, r.commits);
      prev.loc = r.loc || prev.loc;
      prev.peakMonth = r.peakMonth || prev.peakMonth;
    } else {
      repoMap.set(r.name, {
        name: r.name,
        commits: r.commits,
        loc: r.loc || 0,
        isPrivate: true,
        peakMonth: r.peakMonth || "11",
      });
    }
  }

  const sanitizedRepos = [...repoMap.values()].map((repo) => {
    const shortId = makeShortPrivateId(`${gh.username}:${repo.name}`);
    const maskedName = `Proyecto Privado #${shortId}`;
    const mustHide =
      anonymizeList.includes(repo.name.toLowerCase()) ||
      (anonymizePrivate && repo.isPrivate);

    return {
      ...repo,
      shortId,
      maskedName,
      displayName: mustHide ? maskedName : repo.name,
      anonymized: mustHide,
    };
  });

  const topReposRaw = normalizeTop5(
    sanitizedRepos.map((r) => ({
      name: r.displayName,
      rawName: r.name,
      maskedName: r.maskedName,
      isPrivate: r.isPrivate,
      commits: r.commits,
      loc: r.loc,
      peakMonth: r.peakMonth,
      value: r.commits,
    }))
  );

  const topRepos = topReposRaw.map(({ name, rawName, maskedName, isPrivate, percent, commits: c }) => ({
    name,
    rawName,
    maskedName,
    isPrivate,
    percent,
    commits: c,
  }));

  // Obsesión del Año (Proyecto #1, público o privado)
  const top1 = topReposRaw[0] || {
    name: "dev-wrapped",
    rawName: "dev-wrapped",
    maskedName: "Proyecto Privado #00000001",
    isPrivate: false,
    commits,
    loc,
    peakMonth: "11",
    percent: 100,
  };
  const obsession = {
    project: top1.name,
    rawProject: top1.rawName,
    maskedProject: top1.maskedName,
    isPrivate: Boolean(top1.isPrivate),
    commits: top1.commits,
    prompts: Math.round((prompts * top1.percent) / 100),
    loc: top1.loc || Math.round((loc * top1.percent) / 100),
    peakMonth: MONTH_NAMES[top1.peakMonth] || "Noviembre",
    sharePercent: top1.percent,
  };

  // Dream Team (EXCLUSIVO: LLM #1, Agente #1 y Top 3 Tecnologías/Infra — SIN lenguajes)
  const nonLangTech = Object.entries(localGit.techCounts || {})
    .filter(([name]) => !LANGUAGE_NAMES.has(name))
    .sort((a, b) => b[1] - a[1])
    .map(([name, score]) => ({ name, score }));

  const fallbackTech = ["Node.js", "Docker", "GitHub Actions"];
  const top3Tech = nonLangTech.slice(0, 3).map((t) => t.name);
  for (const fb of fallbackTech) {
    if (top3Tech.length < 3 && !top3Tech.includes(fb)) top3Tech.push(fb);
  }

  const dreamTeam = [
    { role: "LLM #1", name: favoriteLlm, tag: "Arquitectura & Consultas" },
    { role: "Agente #1", name: aiIde.primaryCodingAgent, tag: "Código & Terminal" },
    { role: "Tech #1", name: top3Tech[0], tag: "Stack Principal" },
    { role: "Tech #2", name: top3Tech[1], tag: "Infraestructura" },
    { role: "Tech #3", name: top3Tech[2], tag: "Flujo Diario" },
  ];

  // Universo Tech
  const universeSet = new Set([
    favoriteLlm,
    aiIde.primaryCodingAgent,
    aiIde.primaryIde,
    ...(aiIde.secondaryIde ? [aiIde.secondaryIde] : []),
    ...topLanguages.map((l) => l.name),
    ...Object.keys(localGit.techCounts || {}),
    ...Object.keys(aiIde.webExports || {}),
  ]);
  const techUniverse = [...universeSet].filter(Boolean).slice(0, 24);

  const archetype = pickArchetype(roasts, {
    tenureYears: gh.tenureYears || 3,
    achievements: gh.achievements || [],
    primaryIde: aiIde.primaryIde,
    primaryCodingAgent: aiIde.primaryCodingAgent,
    prompts,
    prs: gh.prs || 0,
    loc,
    lateNightRatio,
  });

  const comparativeRoast = pickRoast(roasts, { commits, loc, prompts });

  const summary = {
    version: "2026.2",
    year: gh.year || 2026,
    branding: {
      left: "Desarrollado por Andersson Beltre",
      right: "github.com/AnderssonBeltreMorillo/dev-wrapped",
    },
    developer: {
      username: gh.username,
      name: gh.name,
      tenureYears: gh.tenureYears,
      achievements: gh.achievements || [],
      primaryIde: aiIde.primaryIde,
      secondaryIde: aiIde.secondaryIde,
      favoriteLlm,
      primaryCodingAgent: aiIde.primaryCodingAgent,
    },
    devAge: archetype,
    volume: {
      commits,
      prompts,
      loc,
      prs: gh.prs || 0,
      roast: comparativeRoast,
    },
    obsession,
    dreamTeam,
    topLanguages,
    topRepos,
    techUniverse,
    generatedAt: new Date().toISOString(),
  };

  writeFileSync(join(root, "summary.json"), JSON.stringify(summary, null, 2));
  console.log(
    `[OK] summary.json listo -> Edad Dev: ${archetype.devAge} (${archetype.title}) | ${commits} commits, ${prompts} prompts, ${loc.toLocaleString("en-US")} LOC`
  );
}

main();
