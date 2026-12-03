#!/usr/bin/env node
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { homedir, platform } from "node:os";
import { extname, join, resolve } from "node:path";

const args = process.argv.slice(2);
const getArg = (flag, fallback = "") => {
  const idx = args.indexOf(flag);
  return idx !== -1 && args[idx + 1] ? args[idx + 1] : fallback;
};

const year = Number(getArg("--year", "2026"));
const exportDir = getArg("--export-dir", "");
const home = homedir();
const osName = platform();

function isModifiedInYear(filePath) {
  try {
    const st = statSync(filePath);
    return st.mtime.getUTCFullYear() === year;
  } catch {
    return false;
  }
}

function countLinesInYearFiles(targetPath, maxFiles = 2000) {
  if (!existsSync(targetPath)) return { sessions: 0, prompts: 0 };

  let sessions = 0;
  let prompts = 0;
  let visited = 0;

  function walk(current) {
    if (visited >= maxFiles) return;
    let st;
    try {
      st = statSync(current);
    } catch {
      return;
    }

    if (st.isFile()) {
      visited += 1;
      if (!isModifiedInYear(current)) return;
      const ext = extname(current).toLowerCase();
      if (ext === ".jsonl") {
        sessions += 1;
        try {
          const lines = readFileSync(current, "utf8").split("\n").filter(Boolean);
          const userTurns = lines.filter((l) => /"role"\s*:\s*"user"|"type"\s*:\s*"user"/i.test(l)).length;
          prompts += userTurns > 0 ? userTurns : Math.max(1, Math.round(lines.length / 4));
        } catch {
          prompts += 1;
        }
      } else if (ext === ".json") {
        sessions += 1;
        try {
          const raw = readFileSync(current, "utf8");
          const matches = raw.match(/"role"\s*:\s*"user"|"author"\s*:\s*"user"/gi);
          prompts += matches ? matches.length : 1;
        } catch {
          prompts += 1;
        }
      } else if (ext === ".md") {
        sessions += 1;
        try {
          const raw = readFileSync(current, "utf8");
          const matches = raw.match(/^####\s/gm);
          prompts += matches ? matches.length : 1;
        } catch {
          prompts += 1;
        }
      }
      return;
    }

    if (st.isDirectory()) {
      let items = [];
      try {
        items = readdirSync(current);
      } catch {
        return;
      }
      for (const item of items) {
        if (visited >= maxFiles) break;
        walk(join(current, item));
      }
    }
  }

  walk(targetPath);
  return { sessions, prompts };
}

function getAppConfigBase() {
  if (osName === "darwin") return join(home, "Library", "Application Support");
  if (osName === "win32") return process.env.APPDATA || join(home, "AppData", "Roaming");
  return join(home, ".config");
}

function detectCodingAgents() {
  const appBase = getAppConfigBase();
  const candidates = [
    {
      name: "OpenCode",
      paths: [
        join(home, ".local", "share", "opencode"),
        join(home, ".opencode"),
        join(appBase, "opencode"),
      ],
    },
    {
      name: "Claude Code",
      paths: [join(home, ".claude", "projects"), join(home, ".claude", "history.jsonl")],
    },
    {
      name: "Codex",
      paths: [join(home, ".codex", "sessions"), join(home, ".codex", "history.jsonl")],
    },
    {
      name: "Gemini CLI",
      paths: [join(home, ".gemini", "tmp"), join(home, ".gemini", "history")],
    },
    {
      name: "Aider",
      paths: [join(home, ".aider.chat.history.md")],
    },
    {
      name: "Cursor Agent",
      paths: [join(appBase, "Cursor", "User", "workspaceStorage")],
    },
  ];

  const results = [];
  for (const agent of candidates) {
    let sessions = 0;
    let prompts = 0;
    for (const p of agent.paths) {
      const counts = countLinesInYearFiles(p);
      sessions += counts.sessions;
      prompts += counts.prompts;
    }
    if (sessions > 0 || prompts > 0) {
      results.push({ name: agent.name, sessions, prompts });
    }
  }

  return results.sort((a, b) => b.prompts - a.prompts);
}

function countRecentEntries(dirPath) {
  if (!existsSync(dirPath)) return 0;
  try {
    const st = statSync(dirPath);
    if (st.isFile()) return isModifiedInYear(dirPath) ? 5 : 0;
    const entries = readdirSync(dirPath);
    let score = 0;
    for (const entry of entries.slice(0, 300)) {
      if (isModifiedInYear(join(dirPath, entry))) score += 1;
    }
    return score;
  } catch {
    return 0;
  }
}

function detectIdes() {
  const appBase = getAppConfigBase();
  const candidates = [
    { name: "Cursor", paths: [join(appBase, "Cursor", "User", "workspaceStorage")] },
    { name: "VS Code", paths: [join(appBase, "Code", "User", "workspaceStorage")] },
    { name: "Windsurf", paths: [join(appBase, "Windsurf", "User", "workspaceStorage")] },
    { name: "Zed", paths: [join(home, ".config", "zed"), join(home, ".local", "share", "zed")] },
    {
      name: "Neovim",
      paths: [join(home, ".local", "state", "nvim", "shada"), join(home, ".config", "nvim")],
    },
    { name: "Vim", paths: [join(home, ".viminfo")] },
    { name: "JetBrains", paths: [join(appBase, "JetBrains"), join(home, ".config", "JetBrains")] },
  ];

  const detected = [];
  for (const ide of candidates) {
    let activityScore = 0;
    for (const p of ide.paths) activityScore += countRecentEntries(p);
    if (activityScore > 0) detected.push({ name: ide.name, activityScore });
  }

  return detected.sort((a, b) => b.activityScore - a.activityScore);
}

function scanOptionalWebExports(dir) {
  if (!dir) return { webPrompts: 0, providers: {} };
  const resolved = resolve(dir);
  if (!existsSync(resolved)) return { webPrompts: 0, providers: {} };

  const providers = {};
  let webPrompts = 0;
  const files = readdirSync(resolved).filter((f) => f.endsWith(".json"));

  for (const file of files) {
    const full = join(resolved, file);
    try {
      const raw = readFileSync(full, "utf8");
      const matches = raw.match(/"role"\s*:\s*"user"|"sender"\s*:\s*"human"|"title"\s*:\s*"Prompted/gi);
      const count = matches ? matches.length : 0;
      if (count === 0) continue;

      let provider = "Web LLM";
      const lower = file.toLowerCase();
      if (lower.includes("gemini") || raw.includes("Gemini Apps")) provider = "Gemini";
      else if (lower.includes("claude") || raw.includes('"sender":"human"')) provider = "Claude";
      else if (lower.includes("conversations") || raw.includes('"mapping"')) provider = "ChatGPT";

      providers[provider] = (providers[provider] || 0) + count;
      webPrompts += count;
    } catch {
      // Ignorar archivos ilegibles
    }
  }

  return { webPrompts, providers };
}

function main() {
  const agents = detectCodingAgents();
  const ides = detectIdes();
  const web = scanOptionalWebExports(exportDir);

  const agentPrompts = agents.reduce((acc, item) => acc + item.prompts, 0);
  const totalPrompts = agentPrompts + web.webPrompts;

  const result = {
    year,
    primaryCodingAgent: agents[0]?.name || "OpenCode",
    codingAgents: agents,
    primaryIde: ides[0]?.name || "VS Code",
    secondaryIde: ides[1]?.name || null,
    ides,
    webExports: web.providers,
    totalPrompts,
    collectedAt: new Date().toISOString(),
  };

  const cacheDir = join(process.cwd(), ".dev-wrapped-cache");
  mkdirSync(cacheDir, { recursive: true });
  writeFileSync(join(cacheDir, "ai-ide.json"), JSON.stringify(result, null, 2));

  console.log(
    `[OK] IA & IDE: Agente #1 ${result.primaryCodingAgent}, IDE #1 ${result.primaryIde}, ${totalPrompts} prompts contabilizados`
  );
}

main();
